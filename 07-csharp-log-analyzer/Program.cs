using System.Text.Json;
using LogAnalyzer;

static void Assert(bool condition, string message)
{
    if (!condition) throw new InvalidOperationException($"SELF-TEST FAILED: {message}");
}

if (args.Contains("--self-test"))
{
    var sample = new[]
    {
        "2026-12-20T10:00:01Z 192.168.1.10 GET /api/orders 200 120ms",
        "2026-12-20T10:00:02Z 192.168.1.10 POST /api/orders 201 250ms",
        "2026-12-20T10:00:03Z 192.168.1.10 GET /api/orders 500 900ms",
        "2026-12-20T10:00:04Z 192.168.1.10 GET /api/health 200 15ms",
        "2026-12-20T10:00:05Z 10.0.0.5 GET /api/missing 404 40ms",
        "corrupted log line without format"
    };

    var report = LogParser.Analyze(sample, burstThreshold: 4);
    Assert(report.TotalLines == 6, $"Expected 6 total lines, got {report.TotalLines}");
    Assert(report.ParsedEntries == 5, $"Expected 5 parsed entries, got {report.ParsedEntries}");
    Assert(report.MalformedLines == 1, $"Expected 1 malformed line, got {report.MalformedLines}");
    Assert(report.Error4xxCount == 1, $"Expected 1 4xx error, got {report.Error4xxCount}");
    Assert(report.Error5xxCount == 1, $"Expected 1 5xx error, got {report.Error5xxCount}");
    Assert(report.ErrorRatePct == 40.0, $"Expected 40% error rate, got {report.ErrorRatePct}");
    Assert(report.P50LatencyMs == 120, $"Expected p50=120ms, got {report.P50LatencyMs}");
    Assert(report.P95LatencyMs == 900, $"Expected p95=900ms, got {report.P95LatencyMs}");
    Assert(report.HighTrafficIps.Count == 1 && report.HighTrafficIps[0].StartsWith("192.168.1.10"), "Expected burst IP detection");

    Console.WriteLine("C# LogAnalyzer self-tests passed: 9/9 assertions OK");
    return 0;
}

var logPath = args.Length > 0 ? args[0] : Path.Combine(AppContext.BaseDirectory, "..", "..", "..", "sample_data", "access.log");
if (!File.Exists(logPath))
{
    logPath = Path.Combine(Directory.GetCurrentDirectory(), "sample_data", "access.log");
}

var lines = File.ReadAllLines(logPath);
var result = LogParser.Analyze(lines, burstThreshold: 5);
var json = JsonSerializer.Serialize(result, new JsonSerializerOptions { WriteIndented = true });
Console.WriteLine(json);
return 0;
