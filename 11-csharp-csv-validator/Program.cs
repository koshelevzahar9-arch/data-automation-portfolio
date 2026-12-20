using System.Globalization;
using System.Text.Json;
using System.Text.RegularExpressions;

record FieldRule(string Name, string Type, bool Required, string[]? AllowedValues = null);
record CellError(int Row, string Column, string Code, string RawValue);
record ValidationReport(int TotalRows, int ValidRows, int InvalidRows, IReadOnlyList<CellError> Errors);

static class Validator
{
    static readonly Regex EmailRx = new(@"^[^@\s]+@[^@\s]+\.[^@\s]+$", RegexOptions.Compiled);

    public static ValidationReport Validate(IEnumerable<string> csvLines, IReadOnlyList<FieldRule> rules, char delimiter = ';')
    {
        var list = csvLines.Where(l => !string.IsNullOrWhiteSpace(l)).ToList();
        if (list.Count == 0) return new ValidationReport(0, 0, 0, Array.Empty<CellError>());

        var headers = list[0].Split(delimiter).Select(h => h.Trim().ToLowerInvariant()).ToArray();
        var errors = new List<CellError>();
        var validRows = 0;

        for (var i = 1; i < list.Count; i++)
        {
            var cells = list[i].Split(delimiter);
            var rowHasError = false;

            foreach (var rule in rules)
            {
                var idx = Array.IndexOf(headers, rule.Name.ToLowerInvariant());
                var raw = (idx >= 0 && idx < cells.Length) ? cells[idx].Trim() : "";

                if (string.IsNullOrEmpty(raw))
                {
                    if (rule.Required)
                    {
                        errors.Add(new CellError(i + 1, rule.Name, "REQUIRED", raw));
                        rowHasError = true;
                    }
                    continue;
                }

                var ok = rule.Type switch
                {
                    "int" => int.TryParse(raw, NumberStyles.Integer, CultureInfo.InvariantCulture, out var n) && n >= 0,
                    "decimal" => decimal.TryParse(raw.Replace(',', '.'), NumberStyles.Number, CultureInfo.InvariantCulture, out var d) && d > 0,
                    "email" => EmailRx.IsMatch(raw),
                    "date" => DateOnly.TryParseExact(raw, "yyyy-MM-dd", CultureInfo.InvariantCulture, DateTimeStyles.None, out _),
                    "enum" => rule.AllowedValues is not null && rule.AllowedValues.Contains(raw, StringComparer.OrdinalIgnoreCase),
                    _ => true
                };

                if (!ok)
                {
                    errors.Add(new CellError(i + 1, rule.Name, $"INVALID_{rule.Type.ToUpperInvariant()}", raw));
                    rowHasError = true;
                }
            }

            if (!rowHasError) validRows++;
        }

        var totalRows = list.Count - 1;
        return new ValidationReport(totalRows, validRows, totalRows - validRows, errors);
    }
}

class Program
{
    static int Main(string[] args)
    {
        var rules = new List<FieldRule>
        {
            new("sku", "string", true),
            new("price", "decimal", true),
            new("qty", "int", true),
            new("email", "email", true),
            new("date", "date", true),
            new("status", "enum", true, new[] { "active", "paused", "archived" })
        };

        var lines = new[]
        {
            "sku;price;qty;email;date;status",
            "WB-1;1290,50;10;ops@shop.ru;2026-12-20;active",
            ";abc;-3;not-email;20-12-2026;unknown",
            "OZ-2;500;0;team@oz.ru;2026-12-19;paused"
        };

        var report = Validator.Validate(lines, rules);
        if (args.Contains("--self-test"))
        {
            if (report.TotalRows != 3) throw new Exception("Expected 3 rows");
            if (report.ValidRows != 2) throw new Exception("Expected 2 valid rows");
            if (report.InvalidRows != 1) throw new Exception("Expected 1 invalid row");
            if (report.Errors.Count != 6) throw new Exception($"Expected 6 cell errors, got {report.Errors.Count}");
            Console.WriteLine("C# CsvValidator self-tests passed: 4/4 assertions OK");
            return 0;
        }

        Console.WriteLine(JsonSerializer.Serialize(report, new JsonSerializerOptions { WriteIndented = true }));
        return 0;
    }
}
