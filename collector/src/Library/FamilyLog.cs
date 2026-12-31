using System.Text.RegularExpressions;
using GameHub.Collector.Sessions;

namespace GameHub.Collector.Library;

public sealed record FamilyUse(uint Account, uint AppId, uint Owner, long Time);

/// <summary>Jogos abertos com a licença de outra pessoa, pelo librarysharing_log.txt.</summary>
public static partial class FamilyLog
{
    public const string File = "librarysharing_log.txt";

    [GeneratedRegex(@"^Launching shared app (\d+) : using (?:preferred|available) owner (\d+)")]
    private static partial Regex Launch();
    [GeneratedRegex(@"\bfor account (\d+)")]
    private static partial Regex Account();

    /// <summary>
    /// "Shared app" quer dizer que o jogo pode ser compartilhado, não que é emprestado: só conta
    /// quando a licença usada é de outra conta. Como nas sessões (D-021), o uso da Steam precisa
    /// ter uma única conta, vista antes de o jogo abrir.
    /// </summary>
    public static List<FamilyUse> Parse(IEnumerable<string> lines, TimeZoneInfo zone)
    {
        var result = new List<FamilyUse>();
        var accounts = new HashSet<uint>();
        var launches = new List<FamilyUse>();
        foreach (var line in lines)
        {
            if (!SessionTracker.TryParseTime(line, zone, out var time, out var text)) continue;
            if (text.StartsWith("Client version:", StringComparison.Ordinal))
            {
                Finish();
            }
            else if (Launch().Match(text) is { Success: true } launch)
            {
                if (accounts.Count == 1 && uint.TryParse(launch.Groups[1].Value, out var app)
                    && uint.TryParse(launch.Groups[2].Value, out var owner) && owner != 0 && !accounts.Contains(owner))
                    launches.Add(new(accounts.First(), app, owner, time));
            }
            else if (Account().Match(text) is { Success: true } match
                && uint.TryParse(match.Groups[1].Value, out var account) && account != 0)
            {
                accounts.Add(account);
            }
        }
        Finish();
        return result;

        void Finish()
        {
            if (accounts.Count == 1) result.AddRange(launches);
            accounts.Clear();
            launches.Clear();
        }
    }
}
