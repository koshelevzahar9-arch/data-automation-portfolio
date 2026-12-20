using System.Text.Json;

record SkuPricingInput(
    string Sku,
    decimal CurrentPrice,
    decimal CompetitorPrice,
    decimal UnitCost,
    decimal FeePct,
    decimal MinMarginPct
);

record PriceDecision(
    string Sku,
    decimal OldPrice,
    decimal NewPrice,
    decimal MarginPct,
    string Reason
);

static class Repricer
{
    public static decimal RoundPsychological90(decimal price)
    {
        var baseRub = Math.Floor(price / 100m) * 100m;
        var candidate = baseRub + 90m;
        return candidate < price ? candidate + 100m : candidate;
    }

    public static PriceDecision Compute(SkuPricingInput input)
    {
        var feeRate = input.FeePct / 100m;
        var minMarginRate = input.MinMarginPct / 100m;
        var denominator = 1m - feeRate - minMarginRate;
        if (denominator <= 0m)
            throw new InvalidOperationException($"Impossible margin/fee config for {input.Sku}");

        var floorPrice = Math.Ceiling(input.UnitCost / denominator);
        var targetUndercut = input.CompetitorPrice - 10m;

        decimal chosen;
        string reason;
        if (targetUndercut >= floorPrice)
        {
            chosen = RoundPsychological90(targetUndercut);
            if (chosen > input.CompetitorPrice) chosen = Math.Max(floorPrice, targetUndercut);
            reason = "UNDERCUT_COMPETITOR";
        }
        else
        {
            chosen = RoundPsychological90(floorPrice);
            reason = "PROTECT_MIN_MARGIN";
        }

        var marginPct = Math.Round(((chosen * (1m - feeRate)) - input.UnitCost) / chosen * 100m, 2);
        return new PriceDecision(input.Sku, input.CurrentPrice, chosen, marginPct, reason);
    }
}

class Program
{
    static int Main(string[] args)
    {
        var inputs = new[]
        {
            new SkuPricingInput("WB-MUG-1", 1490m, 1390m, 450m, 25m, 20m),
            new SkuPricingInput("OZ-LAMP-2", 2190m, 1100m, 750m, 25m, 20m)
        };
        var decisions = inputs.Select(Repricer.Compute).ToList();

        if (args.Contains("--self-test"))
        {
            // Case 1: floor = ceil(450 / 0.55) = 819; undercut = 1380 -> fits margin comfortably
            if (decisions[0].Reason != "UNDERCUT_COMPETITOR" || decisions[0].NewPrice > 1390m)
                throw new Exception($"Unexpected decision 0: {decisions[0]}");
            // Case 2: floor = ceil(750 / 0.55) = 1364; competitor 1100 is below floor -> protect margin!
            if (decisions[1].Reason != "PROTECT_MIN_MARGIN" || decisions[1].MarginPct < 20m)
                throw new Exception($"Unexpected decision 1: {decisions[1]}");
            Console.WriteLine("C# PricingRules self-tests passed: 4/4 assertions OK");
            return 0;
        }

        Console.WriteLine(JsonSerializer.Serialize(decisions, new JsonSerializerOptions { WriteIndented = true }));
        return 0;
    }
}
