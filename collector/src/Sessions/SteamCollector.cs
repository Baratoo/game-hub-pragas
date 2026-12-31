using System.Diagnostics;
using GameHub.Collector.Steam;

namespace GameHub.Collector.Sessions;

/// <summary>Lê o que há de novo nos registros da Steam e guarda no banco local.</summary>
public sealed class SteamCollector(Store store, SteamInstall steam, TimeZoneInfo zone)
{
    private const string GameLog = "gameprocess_log.txt";
    private const long LiveSeconds = 10 * 60;

    public void Collect(long now, uint? activeAccount, Func<int, long, bool>? isAlive = null)
    {
        // Os sinais de conta são lidos antes das sessões: assim, a abertura da Steam a que
        // pertencem já estará no registro de jogos quando ele for lido.
        var evidence = AccountEvidence.Files
            .Select(name => (Name: name, Chunk: LogReader.Read(steam.Log(name), Position(name)))).ToList();
        var games = LogReader.Read(steam.Log(GameLog), Position(GameLog));

        var tracker = new SessionTracker(store.Get<TrackerState>("tracker") ?? new(), zone);
        if (games.Lines.Count == 0 && evidence.All(e => e.Chunk.Lines.Count == 0) && tracker.State.Open.Count == 0)
            return;

        store.InTransaction(() =>
        {
            var sessions = tracker.Process(games.Lines, games.Restarted);
            foreach (var line in games.Lines)
                if (line.Contains("] Client version:", StringComparison.Ordinal)
                    && SessionTracker.TryParseTime(line, zone, out var run, out _)) store.AddRun(run);
            foreach (var (time, account) in evidence.SelectMany(e => AccountEvidence.Parse(e.Chunk.Lines, zone)))
                store.AddEvidence(time, account);
            if (activeAccount is { } active && tracker.State.Open.Count > 0) store.AddEvidence(now, active);
            tracker.Heartbeat(now, isAlive ?? IsAlive);

            foreach (var session in sessions) store.SaveSession(session, live: now - session.End < LiveSeconds);
            store.Set("tracker", tracker.State);
            store.Set("log:" + GameLog, games.Position);
            foreach (var (name, chunk) in evidence) store.Set("log:" + name, chunk.Position);
        });
    }

    private LogPosition Position(string name) => store.Get<LogPosition>("log:" + name) ?? LogPosition.Start;

    /// <summary>O Windows reaproveita números de processo; por isso confere também quando ele começou.</summary>
    private static bool IsAlive(int pid, long seenAt)
    {
        try
        {
            using var process = Process.GetProcessById(pid);
            return new DateTimeOffset(process.StartTime).ToUnixTimeSeconds() <= seenAt + 5;
        }
        catch (Exception error) when (error is ArgumentException or InvalidOperationException
            or System.ComponentModel.Win32Exception)
        {
            return false;
        }
    }
}
