using GameHub.Collector.Sessions;
using GameHub.Collector.Steam;
using GameHub.Collector.Sync;

namespace GameHub.Collector;

public enum Status { Starting, SteamNotFound, NotConnected, UpToDate, WaitingInternet }

public sealed record Snapshot(Status Status, StoreCounts? Counts);

/// <summary>Ciclo do coletor: ler a Steam, guardar no computador e enviar o que falta.</summary>
public sealed class Engine(
    Store store, ApiClient api, Func<SteamInstall?> findSteam, Func<uint?> activeAccount, TimeProvider clock)
{
    private const int BatchSize = 100;
    private static readonly TimeSpan Interval = TimeSpan.FromSeconds(15);
    private static readonly TimeSpan MaxWait = TimeSpan.FromMinutes(15);

    private readonly SemaphoreSlim _turn = new(1, 1);
    private readonly DeviceVault _vault = new(store);
    // Já reconhecidas como programa auxiliar: não precisam ser analisadas a cada ciclo.
    private readonly HashSet<PlaySession> _ignored = [];
    private DateTimeOffset _nextTry;
    private TimeSpan _wait;

    public Snapshot Current { get; private set; } = new(Status.Starting, null);
    public event Action? Changed;

    public async Task Run(CancellationToken stop)
    {
        using var timer = new PeriodicTimer(Interval, clock);
        var first = true;
        do
        {
            try
            {
                await Tick(stop);
            }
            catch (Exception error) when (error is not OperationCanceledException)
            {
                Log.Write($"Falha no ciclo: {error.GetType().Name}: {error.Message}");
            }
            // A primeira leitura passa por megabytes de registros; devolve essa memória ao Windows.
            if (first) GC.Collect(GC.MaxGeneration, GCCollectionMode.Aggressive);
            first = false;
        }
        while (await timer.WaitForNextTickAsync(stop));
    }

    public async Task Tick(CancellationToken stop)
    {
        await _turn.WaitAsync(stop);
        try
        {
            var steam = findSteam();
            if (steam is not null)
                new SteamCollector(store, steam, clock.LocalTimeZone).Collect(Now, activeAccount());

            var device = _vault.Load();
            var status = steam is null ? Status.SteamNotFound
                : device is null ? Status.NotConnected
                : await Send(steam, device, stop);
            Publish(status, device);
        }
        finally
        {
            _turn.Release();
        }
    }

    public async Task Connect(DeviceCredentials device, CancellationToken stop)
    {
        await _turn.WaitAsync(stop);
        try
        {
            store.InTransaction(() =>
            {
                _vault.Save(device);
                store.ResetSent();
            });
            _ignored.Clear();
            _nextTry = default;
            _wait = default;
        }
        finally
        {
            _turn.Release();
        }
        await Tick(stop);
    }

    private async Task<Status> Send(SteamInstall steam, DeviceCredentials device, CancellationToken stop)
    {
        if (!TryAccount(device.SteamId, out var account)) return Status.NotConnected;
        var pending = store.Pending(account);
        pending.RemoveAll(item => _ignored.Contains(item.Session));
        if (pending.Count == 0) return Status.UpToDate;
        if (clock.GetUtcNow() < _nextTry) return Status.WaitingInternet;

        var auxiliary = AuxiliaryPrograms.Find(store.SessionsOf(account), steam.OfficialMinutes(account));
        _ignored.UnionWith(pending.Select(item => item.Session).Where(s => auxiliary.Contains(s.AppId)));
        pending.RemoveAll(item => _ignored.Contains(item.Session));
        var names = steam.InstalledNames();
        foreach (var batch in pending.Chunk(BatchSize))
        {
            var result = await api.Send(device, [.. batch.Select(item => SessionPayload.From(item, names))], stop);
            if (result == SyncResult.Disconnected)
            {
                _vault.Clear();
                return Status.NotConnected;
            }
            if (result == SyncResult.Retry)
            {
                // Espera cada vez mais, até 15 minutos, para não insistir à toa.
                _wait = _wait == default ? Interval : TimeSpan.FromTicks(Math.Min(_wait.Ticks * 2, MaxWait.Ticks));
                _nextTry = clock.GetUtcNow() + _wait;
                return Status.WaitingInternet;
            }
            store.MarkSent(batch.Select(item => item.Session));
        }
        _wait = default;
        return Status.UpToDate;
    }

    public static bool TryAccount(string steamId, out uint account)
    {
        account = 0;
        if (!long.TryParse(steamId, out var id) || id - SteamInstall.AccountBase is <= 0 or > uint.MaxValue) return false;
        account = (uint)(id - SteamInstall.AccountBase);
        return true;
    }

    private long Now => clock.GetUtcNow().ToUnixTimeSeconds();

    private void Publish(Status status, DeviceCredentials? device)
    {
        StoreCounts? counts = device is not null && TryAccount(device.SteamId, out var account) ? store.Count(account) : null;
        var next = new Snapshot(status, counts);
        if (next == Current) return;
        Current = next;
        Changed?.Invoke();
    }
}
