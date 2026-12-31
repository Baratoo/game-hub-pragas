using GameHub.Collector.Family;
using GameHub.Collector.Library;
using GameHub.Collector.Sessions;
using GameHub.Collector.Steam;
using GameHub.Collector.Sync;

namespace GameHub.Collector;

public enum Status { Starting, SteamNotFound, NotConnected, UpToDate, WaitingInternet }

/// <param name="Pending">Sessões e grupos de dados que ainda não chegaram ao site.</param>
/// <param name="LastSync">Último envio aceito pelo site.</param>
/// <param name="Family">Situação da Família Steam, que é opcional.</param>
/// <param name="Problem">O que não está funcionando, em palavras simples.</param>
public sealed record Snapshot(
    Status Status, StoreCounts? Counts, int Pending = 0, DateTimeOffset? LastSync = null, string? Problem = null,
    FamilyStatus Family = FamilyStatus.NotConnected);

/// <summary>Ciclo do coletor: ler a Steam, guardar no computador e enviar o que falta.</summary>
public sealed class Engine(
    Store store, ApiClient api, Func<SteamInstall?> findSteam, Func<uint?> activeAccount, TimeProvider clock,
    FamilySync family)
{
    private const int BatchSize = 100;
    private static readonly TimeSpan Interval = TimeSpan.FromSeconds(15);
    private static readonly TimeSpan MaxWait = TimeSpan.FromMinutes(15);
    /// <summary>A biblioteca muda pouco; ler menos vezes poupa o computador.</summary>
    private static readonly TimeSpan LibraryInterval = TimeSpan.FromMinutes(5);

    private const string VersionKey = "version-sent";

    private const string ReadProblem = "Não foi possível ler parte dos dados da Steam";
    private const string RejectedProblem = "O site recusou parte dos dados";
    private const string DatabaseProblem = "Não foi possível gravar neste computador";

    private readonly SemaphoreSlim _turn = new(1, 1);
    private readonly DeviceVault _vault = new(store);
    // Já reconhecidas como programa auxiliar: não precisam ser analisadas a cada ciclo.
    private readonly HashSet<PlaySession> _ignored = [];
    // Recusados pelo site: ficam guardados, mas não travam os outros nem se repetem até reabrir.
    private readonly HashSet<PlaySession> _rejected = [];
    private readonly HashSet<string> _rejectedParts = [];
    private bool _partRefused;
    private List<LocalPart> _parts = [];
    private DateTimeOffset _nextLibrary;
    private DateTimeOffset _nextTry;
    private TimeSpan _wait;
    private string? _lastError;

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
                Report("no ciclo", error);
                Update(Current with { Problem = DatabaseProblem });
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
            var device = _vault.Load();
            var read = steam is null || Read(steam, device);
            var status = steam is null ? Status.SteamNotFound
                : device is null ? Status.NotConnected
                : await Send(steam, device, stop);
            Publish(status, status == Status.NotConnected ? null : device, read);
            // Por último: a Steam pode demorar, e isso não atrasa as sessões. O envio fica para o próximo ciclo.
            if (device is null || status == Status.NotConnected) return;
            await family.Refresh(device.SteamId, stop);
            Update(Current with { Family = family.Status });
        }
        finally
        {
            _turn.Release();
        }
    }

    /// <summary>Guarda ou esquece a sessão da Família Steam. O que já está no site continua lá.</summary>
    public async Task ConnectFamily(SteamLogin? login, CancellationToken stop)
    {
        await _turn.WaitAsync(stop);
        try
        {
            if (login is null) family.Disconnect();
            else family.Connect(login);
            Update(Current with { Family = family.Status });
        }
        finally
        {
            _turn.Release();
        }
        await Tick(stop);
        await Tick(stop);
    }

    /// <summary>Lê sessões e biblioteca em separado: a falha de uma não impede a outra nem o envio do que já existe.</summary>
    private bool Read(SteamInstall steam, DeviceCredentials? device)
    {
        var sessions = Try("ao ler as sessões", () =>
            new SteamCollector(store, steam, clock.LocalTimeZone).Collect(Now, activeAccount()));
        if (clock.GetUtcNow() < _nextLibrary) return sessions;
        var library = Try("ao ler a biblioteca", () =>
        {
            var collector = new LibraryCollector(store, steam, clock.LocalTimeZone);
            collector.Collect();
            _parts = device is not null && TryAccount(device.SteamId, out var account) ? collector.Parts(account) : [];
        });
        var copy = Try("ao copiar o banco", () => store.BackupDaily(clock.GetUtcNow()));
        // Se algo falhou, tenta de novo já no próximo ciclo.
        if (library && copy) _nextLibrary = clock.GetUtcNow() + LibraryInterval;
        return sessions && library && copy;
    }

    private bool Try(string where, Action action)
    {
        try
        {
            action();
            return true;
        }
        catch (Exception error)
        {
            Report(where, error);
            return false;
        }
    }

    /// <summary>Anota o problema uma vez, não a cada ciclo. Sem a mensagem, que pode trazer caminhos.</summary>
    private void Report(string where, Exception error)
    {
        var text = $"Falha {where}: {error.GetType().Name} (0x{error.HResult:X8})";
        if (text == _lastError) return;
        _lastError = text;
        Log.Write(text);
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
                store.Remove(VersionKey);
            });
            _ignored.Clear();
            _rejected.Clear();
            _rejectedParts.Clear();
            _partRefused = false;
            _nextLibrary = default;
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
        pending.RemoveAll(item => _ignored.Contains(item.Session) || _rejected.Contains(item.Session));
        var parts = PendingParts();
        var announce = api.Version is not null && store.Get<string>(VersionKey) != api.Version;
        if (pending.Count == 0 && parts.Count == 0 && !announce) return Status.UpToDate;
        if (clock.GetUtcNow() < _nextTry) return Status.WaitingInternet;

        if (announce)
        {
            // Um envio vazio basta: a versão vai no cabeçalho, e o site libera as telas que dependem dela.
            if (await api.Send(device, [], stop) is var result and (SyncResult.Retry or SyncResult.Disconnected)) return Stop(result);
            store.Set(VersionKey, api.Version);
        }

        if (pending.Count > 0)
        {
            var auxiliary = AuxiliaryPrograms.Find(store.SessionsOf(account), steam.OfficialMinutes(account));
            _ignored.UnionWith(pending.Select(item => item.Session).Where(s => auxiliary.Contains(s.AppId)));
            pending.RemoveAll(item => _ignored.Contains(item.Session));
            var names = steam.InstalledNames();
            foreach (var batch in pending.Chunk(BatchSize))
                if (await SendSessions(device, batch, names, stop) is var result and not SyncResult.Ok) return Stop(result);
        }
        foreach (var part in parts)
        {
            var result = await api.Send(device, Computer(), part, stop);
            if (result == SyncResult.Unsupported)
            {
                // Coletor mais novo que o site: as sessões seguem normalmente, e isto espera a próxima abertura.
                _rejectedParts.UnionWith(parts.Select(Id));
                break;
            }
            if (result == SyncResult.Rejected) _partRefused = _rejectedParts.Add(Id(part)) || _partRefused;
            else if (result == SyncResult.Ok) store.InTransaction(() => { store.MarkPart(part); MarkContact(); });
            else return Stop(result);
        }
        _wait = default;
        return Status.UpToDate;
    }

    /// <summary>Se o site recusar um lote, divide até achar a sessão com problema. As outras seguem.</summary>
    private async Task<SyncResult> SendSessions(
        DeviceCredentials device, PendingSession[] batch, Dictionary<uint, string> names, CancellationToken stop)
    {
        var result = await api.Send(device, [.. batch.Select(item => SessionPayload.From(item, names))], stop);
        if (result == SyncResult.Ok)
        {
            store.MarkSent(batch.Select(item => item.Session));
            MarkContact();
            return result;
        }
        if (result != SyncResult.Rejected) return result;
        if (batch.Length == 1)
        {
            _rejected.Add(batch[0].Session);
            return SyncResult.Ok;
        }
        foreach (var half in batch.Chunk((batch.Length + 1) / 2))
            if (await SendSessions(device, half, names, stop) is var partial and not SyncResult.Ok) return partial;
        return SyncResult.Ok;
    }

    private Status Stop(SyncResult result)
    {
        if (result == SyncResult.Disconnected)
        {
            _vault.Clear();
            return Status.NotConnected;
        }
        // Espera cada vez mais, até 15 minutos, para não insistir à toa.
        _wait = _wait == default ? Interval : TimeSpan.FromTicks(Math.Min(_wait.Ticks * 2, MaxWait.Ticks));
        _nextTry = clock.GetUtcNow() + _wait;
        return Status.WaitingInternet;
    }

    private static string Id(LocalPart part) => $"{part.Key}={part.Hash}";

    private List<LocalPart> PendingParts() =>
        // Uma parte vazia só interessa quando o site tem algo dela para retirar.
        [.. _parts.Concat(family.Parts).Where(part => store.SentHash(part.Key) is var sent && sent != part.Hash
            && (sent is not null || part.Items.Count > 0) && !_rejectedParts.Contains(Id(part)))];

    /// <summary>Número aleatório, sem relação com o hardware: só evita repetir este computador no site ao reconectar.</summary>
    private string Computer()
    {
        if (store.Get<string>("computer") is { } known) return known;
        var created = Guid.NewGuid().ToString("N");
        store.Set("computer", created);
        return created;
    }

    private void MarkContact() => store.Set("last-sync", Now);

    public static bool TryAccount(string steamId, out uint account)
    {
        account = 0;
        if (!long.TryParse(steamId, out var id) || id - SteamInstall.AccountBase is <= 0 or > uint.MaxValue) return false;
        account = (uint)(id - SteamInstall.AccountBase);
        return true;
    }

    private long Now => clock.GetUtcNow().ToUnixTimeSeconds();

    private void Publish(Status status, DeviceCredentials? device, bool read)
    {
        var next = new Snapshot(status, null, Problem: read ? null : ReadProblem, Family: family.Status);
        if (read) _lastError = null;
        if (device is not null && TryAccount(device.SteamId, out var account))
            next = next with
            {
                Counts = store.Count(account),
                Pending = store.Pending(account).Count(item => !_ignored.Contains(item.Session)) + PendingParts().Count,
                LastSync = store.Get<long?>("last-sync") is { } time ? DateTimeOffset.FromUnixTimeSeconds(time) : null,
                Problem = next.Problem ?? (_rejected.Count > 0 || _partRefused ? RejectedProblem : null),
            };
        Update(next);
    }

    private void Update(Snapshot next)
    {
        if (next == Current) return;
        Current = next;
        Changed?.Invoke();
    }
}
