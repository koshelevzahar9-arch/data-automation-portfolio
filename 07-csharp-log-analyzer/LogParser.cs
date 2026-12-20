using System.Globalization;
using System.Text.RegularExpressions;

namespace LogAnalyzer;

public sealed record LogEntry(
    string Timestamp,
    string Ip,
    string Method,
    string Path,
    int StatusCode,
    int LatencyMs
);

public sealed record EndpointStats(string Path, int Hits, int Errors, double AvgLatencyMs, int P95LatencyMs);

public sealed record AnalysisReport(
    int TotalLines,
    int ParsedEntries,
    int MalformedLines,
    int Error4xxCount,
    int Error5xxCount,
    double ErrorRatePct,
    int P50LatencyMs,
    int P95LatencyMs,
    IReadOnlyList<EndpointStats> TopEndpoints,
    IReadOnlyList<string> HighTrafficIps
);

public static partial class LogParser
{
    [GeneratedRegex(@"^(?<ts>\S+)\s+(?<ip>\d{1,3}(?:\.\d{1,3}){3})\s+(?<method>GET|POST|PUT|DELETE|PATCH)\s+(?<path>\S+)\s+(?<status>\d{3})\s+(?<ms>\d+)ms$", RegexOptions.Compiled)]
    private static partial Regex LinePattern();

    public static LogEntry? ParseLine(string line)
    {
        if (string.IsNullOrWhiteSpace(line)) return null;
        var m = LinePattern().Match(line.Trim());
        if (!m.Success) return null;

        if (!int.TryParse(m.Groups["status"].Value, NumberStyles.None, CultureInfo.InvariantCulture, out var status))
            return null;
        if (!int.TryParse(m.Groups["ms"].Value, NumberStyles.None, CultureInfo.InvariantCulture, out var latency))
            return null;

        return new LogEntry(
            m.Groups["ts"].Value,
            m.Groups["ip"].Value,
            m.Groups["method"].Value,
            m.Groups["path"].Value,
            status,
            latency
        );
    }

    public static int Percentile(IReadOnlyList<int> sortedValues, double p)
    {
        if (sortedValues.Count == 0) return 0;
        var index = (int)Math.Ceiling(p * sortedValues.Count) - 1;
        index = Math.Clamp(index, 0, sortedValues.Count - 1);
        return sortedValues[index];
    }

    public static AnalysisReport Analyze(IEnumerable<string> lines, int burstThreshold = 4)
    {
        var entries = new List<LogEntry>();
        var totalLines = 0;
        var malformed = 0;

        foreach (var raw in lines)
        {
            if (string.IsNullOrWhiteSpace(raw)) continue;
            totalLines++;
            var parsed = ParseLine(raw);
            if (parsed is null) malformed++;
            else entries.Add(parsed);
        }

        var latencies = entries.Select(e => e.LatencyMs).OrderBy(x => x).ToList();
        var err4xx = entries.Count(e => e.StatusCode is >= 400 and < 500);
        var err5xx = entries.Count(e => e.StatusCode >= 500);
        var errRate = entries.Count > 0
            ? Math.Round((err4xx + err5xx) * 100.0 / entries.Count, 2)
            : 0.0;

        var endpoints = entries
            .GroupBy(e => e.Path)
            .Select(g =>
            {
                var epLat = g.Select(x => x.LatencyMs).OrderBy(x => x).ToList();
                return new EndpointStats(
                    g.Key,
                    g.Count(),
                    g.Count(x => x.StatusCode >= 400),
                    Math.Round(epLat.Average(), 2),
                    Percentile(epLat, 0.95)
                );
            })
            .OrderByDescending(s => s.Hits)
            .ThenBy(s => s.Path, StringComparer.Ordinal)
            .ToList();

        var burstIps = entries
            .GroupBy(e => e.Ip)
            .Where(g => g.Count() >= burstThreshold)
            .OrderByDescending(g => g.Count())
            .Select(g => $"{g.Key} ({g.Count()} hits)")
            .ToList();

        return new AnalysisReport(
            totalLines,
            entries.Count,
            malformed,
            err4xx,
            err5xx,
            errRate,
            Percentile(latencies, 0.50),
            Percentile(latencies, 0.95),
            endpoints,
            burstIps
        );
    }
}
