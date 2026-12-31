using System.Globalization;
using System.Text.RegularExpressions;

namespace GameHub.Collector.Sessions;

/// <summary>Uma sessão de jogo. Horários em segundos UTC.</summary>
/// <param name="Run">Início do uso da Steam em que a sessão aconteceu; serve para descobrir a conta.</param>
public sealed record PlaySession(uint AppId, long Start, long End, bool EndApprox, long Run);

public sealed class OpenSession
{
    public long Start { get; set; }
    public long Run { get; set; }
    public long LastAlive { get; set; }
    /// <summary>Processos do jogo e quando cada um foi visto.</summary>
    public Dictionary<int, long> Pids { get; set; } = [];
}

/// <summary>Situação salva entre uma leitura e outra, para continuar de onde parou.</summary>
public sealed class TrackerState
{
    public long LastLine { get; set; }
    public long Run { get; set; }
    public Dictionary<uint, OpenSession> Open { get; set; } = [];
    /// <summary>Última sessão encerrada de cada jogo, para unir reaberturas rápidas.</summary>
    public Dictionary<uint, PlaySession> Closed { get; set; } = [];
}

/// <summary>
/// Transforma linhas do gameprocess_log.txt em sessões. O histórico e a coleta contínua usam este
/// mesmo caminho, por isso a mesma sessão sempre tem o mesmo início e não se repete.
/// </summary>
public sealed partial class SessionTracker(TrackerState state, TimeZoneInfo zone)
{
    private const long MergeSeconds = 60;
    private const long MinSeconds = 60;
    private const long MaxSeconds = 24 * 60 * 60;
    private const uint SteamworksShared = 228980;
    // Acima disso ficam atalhos de programas de fora da Steam, sem identificação confiável.
    private const uint MaxAppId = 0x7fffffff;

    [GeneratedRegex(@"^\[(\d{4}-\d\d-\d\d \d\d:\d\d:\d\d)\] (.*)$")]
    private static partial Regex Line();
    [GeneratedRegex(@"^AppID (\d+) adding PID (\d+) as a tracked process")]
    private static partial Regex Added();
    [GeneratedRegex(@"^(?:AppID|Game) (\d+) (?:no longer tracking PID (\d+)|going away; no longer tracking PID (\d+))")]
    private static partial Regex Ended();
    [GeneratedRegex(@"^Remove (\d+) from running list")]
    private static partial Regex Removed();

    public TrackerState State { get; } = state;

    public static bool TryParseTime(string line, TimeZoneInfo zone, out long time, out string text)
    {
        time = 0;
        text = "";
        var match = Line().Match(line);
        if (!match.Success || !DateTime.TryParseExact(match.Groups[1].Value, "yyyy-MM-dd HH:mm:ss",
            CultureInfo.InvariantCulture, DateTimeStyles.None, out var local)) return false;
        // O registro usa a hora do Windows. Uma hora pulada pelo horário de verão avança uma hora.
        if (zone.IsInvalidTime(local)) local = local.AddHours(1);
        time = new DateTimeOffset(local, zone.GetUtcOffset(local)).ToUnixTimeSeconds();
        text = match.Groups[2].Value;
        return true;
    }

    /// <param name="restarted">O arquivo foi cortado: ignora o que já tinha sido lido.</param>
    public List<PlaySession> Process(IEnumerable<string> lines, bool restarted)
    {
        var result = new Dictionary<(uint, long), PlaySession>();
        var seen = restarted ? State.LastLine : long.MinValue;
        foreach (var line in lines)
        {
            if (!TryParseTime(line, zone, out var time, out var text) || time <= seen) continue;
            foreach (var session in Apply(time, text)) result[(session.AppId, session.Start)] = session;
            State.LastLine = time;
        }
        return [.. result.Values];
    }

    private IEnumerable<PlaySession> Apply(long time, string text)
    {
        if (text.StartsWith("Client version:", StringComparison.Ordinal))
        {
            // A Steam reabriu: o que estava aberto terminou sem aviso.
            var closed = State.Open.Keys.ToList()
                .Select(app => Close(app, Math.Min(time, Math.Max(State.LastLine, State.Open[app].LastAlive)), approx: true))
                .OfType<PlaySession>().ToList();
            State.Run = time;
            return closed;
        }
        if (Added().Match(text) is { Success: true } added)
        {
            if (AppId(added) is { } app && int.TryParse(added.Groups[2].Value, out var pid)) Open(app, pid, time);
            return [];
        }
        if (Ended().Match(text) is { Success: true } ended)
        {
            var pid = ended.Groups[2].Success ? ended.Groups[2].Value : ended.Groups[3].Value;
            if (AppId(ended) is not { } app || !State.Open.TryGetValue(app, out var open)) return [];
            if (int.TryParse(pid, out var id)) open.Pids.Remove(id);
            return open.Pids.Count == 0 && Close(app, time, approx: false) is { } session ? [session] : [];
        }
        if (Removed().Match(text) is { Success: true } removed && AppId(removed) is { } gone)
            return Close(gone, time, approx: false) is { } session ? [session] : [];
        return [];
    }

    private static uint? AppId(Match match) =>
        uint.TryParse(match.Groups[1].Value, out var id) && id is > 0 and <= MaxAppId and not SteamworksShared ? id : null;

    private void Open(uint app, int pid, long time)
    {
        if (!State.Open.TryGetValue(app, out var open))
        {
            var previous = State.Closed.GetValueOrDefault(app);
            var resumes = previous is not null && previous.Run == State.Run
                && time >= previous.End && time - previous.End <= MergeSeconds;
            open = new OpenSession { Start = resumes ? previous!.Start : time, Run = State.Run };
            State.Open[app] = open;
        }
        open.Pids[pid] = time;
        open.LastAlive = Math.Max(open.LastAlive, time);
    }

    private PlaySession? Close(uint app, long end, bool approx)
    {
        if (!State.Open.Remove(app, out var open)) return null;
        var session = new PlaySession(app, open.Start, end, approx, open.Run);
        State.Closed[app] = session;
        return end - open.Start is >= MinSeconds and <= MaxSeconds ? session : null;
    }

    /// <summary>
    /// Anota que o jogo continua aberto. Se o PC desligar de repente, o fim aproximado parte daqui.
    /// </summary>
    public void Heartbeat(long now, Func<int, long, bool> isAlive)
    {
        foreach (var open in State.Open.Values)
            if (open.Pids.Any(pid => isAlive(pid.Key, pid.Value))) open.LastAlive = now;
    }
}
