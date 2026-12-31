using System.Text.RegularExpressions;
using GameHub.Collector.Sessions;

namespace GameHub.Collector.Library;

public sealed record InstallEvent(uint AppId, bool Installed, long Time);

/// <summary>Situação salva entre leituras: se cada jogo estava instalado, até onde se sabe.</summary>
public sealed class InstallState
{
    public long LastLine { get; set; }
    public Dictionary<uint, bool> Installed { get; set; } = [];
}

/// <summary>Instalações e desinstalações anotadas pela Steam no content_log.txt.</summary>
public static partial class InstallLog
{
    // O arquivo anterior vem primeiro: a Steam guarda nele o que cortou do atual.
    public static readonly string[] Files = ["content_log.previous.txt", "content_log.txt"];

    [GeneratedRegex(@"^AppID (\d+) (?:state changed : (.*)|finished uninstall \(No Error\))$")]
    private static partial Regex Line();

    public static List<InstallEvent> Process(
        InstallState state, IEnumerable<string> lines, bool restarted, TimeZoneInfo zone)
    {
        var result = new List<InstallEvent>();
        var seen = restarted ? state.LastLine : long.MinValue;
        foreach (var line in lines)
        {
            if (!line.Contains("] AppID ", StringComparison.Ordinal)
                || !SessionTracker.TryParseTime(line, zone, out var time, out var text)
                || time <= seen || Line().Match(text) is not { Success: true } match
                || !uint.TryParse(match.Groups[1].Value, out var app) || app == SessionTracker.SteamworksShared) continue;
            state.LastLine = Math.Max(state.LastLine, time);
            var known = state.Installed.TryGetValue(app, out var installed);
            if (!match.Groups[2].Success)
            {
                // Cancelar um download também "desinstala", mas o jogo nunca chegou a estar pronto.
                if (!known || installed) result.Add(new(app, false, time));
                state.Installed[app] = false;
                continue;
            }
            var flags = match.Groups[2].Value;
            if (flags.Contains("Uninstall", StringComparison.Ordinal)) continue;
            var ready = flags.Contains("Fully Installed", StringComparison.Ordinal);
            // Só há instalação quando o jogo foi visto incompleto antes. Sem isso, já estava instalado.
            if (ready && known && !installed) result.Add(new(app, true, time));
            if (ready || !known) state.Installed[app] = ready;
        }
        return result;
    }
}
