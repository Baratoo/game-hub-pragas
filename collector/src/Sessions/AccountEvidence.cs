using System.Text.RegularExpressions;

namespace GameHub.Collector.Sessions;

/// <summary>
/// Sinais de qual conta estava aberta. O registro de jogos não diz a conta, mas outros
/// registros da Steam dizem, com horário (docs/DECISIONS.md, D-021).
/// </summary>
public static partial class AccountEvidence
{
    /// <summary>Um sinal pode ser gravado instantes antes da linha que marca a abertura da Steam.</summary>
    public const long RunMargin = 5;

    public static readonly string[] Files =
        ["connection_log.previous.txt", "connection_log.txt", "parental_log.txt", "librarysharing_log.txt"];

    [GeneratedRegex(@"\[U:1:(\d+)\]|\bAccount ID: (\d+)|\bfor account (\d+)")]
    private static partial Regex Account();

    public static IEnumerable<(long Time, uint Account)> Parse(IEnumerable<string> lines, TimeZoneInfo zone)
    {
        foreach (var line in lines)
        {
            if (!SessionTracker.TryParseTime(line, zone, out var time, out var text)) continue;
            foreach (Match match in Account().Matches(text))
            {
                var value = match.Groups.Values.Skip(1).First(group => group.Success).Value;
                if (uint.TryParse(value, out var account) && account != 0) yield return (time, account);
            }
        }
    }
}

/// <summary>Programas auxiliares, como papéis de parede: ficam abertos junto dos jogos.</summary>
public static class AuxiliaryPrograms
{
    public static HashSet<uint> Find(IReadOnlyList<PlaySession> sessions, IReadOnlyDictionary<uint, long> officialMinutes)
    {
        var ordered = sessions.OrderBy(s => s.Start).ToList();
        var result = new HashSet<uint>();
        foreach (var group in ordered.GroupBy(s => s.AppId))
        {
            var total = group.Sum(s => s.End - s.Start);
            var official = officialMinutes.GetValueOrDefault(group.Key) * 60;
            // O tempo oficial da Steam é a referência: só desconfia quando o registro passa muito dele.
            if (total <= 2 * official + 3600) continue;
            var shared = group.Sum(s => Overlap(s, ordered));
            if (shared >= total * 0.9) result.Add(group.Key);
        }
        return result;
    }

    private static long Overlap(PlaySession session, List<PlaySession> ordered)
    {
        long covered = 0, until = session.Start;
        foreach (var other in ordered)
        {
            if (other.Start >= session.End) break;
            if (other.AppId == session.AppId || other.End <= until) continue;
            var end = Math.Min(other.End, session.End);
            covered += end - Math.Max(other.Start, until);
            until = end;
        }
        return covered;
    }
}
