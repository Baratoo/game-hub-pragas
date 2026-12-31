using System.Net;
using System.Text.Json;
using GameHub.Collector.Family;
using GameHub.Collector.Sync;
using static GameHub.Collector.Tests.SteamFolder;

namespace GameHub.Collector.Tests;

/// <summary>Falhas, reinícios e atualizações: nada se perde, nada se repete.</summary>
public sealed class RecoveryTests : IDisposable
{
    /// <summary>Imita o site: recusa lotes com o jogo "Bad" e guarda o que aceitou.</summary>
    private sealed class Site : HttpMessageHandler
    {
        public uint? Bad { get; set; }
        public HttpStatusCode Local { get; set; } = HttpStatusCode.OK;
        public List<long> Sessions { get; } = [];
        public List<JsonElement> Parts { get; } = [];

        protected override async Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken stop)
        {
            var body = JsonDocument.Parse(await request.Content!.ReadAsStringAsync(stop)).RootElement;
            if (request.RequestUri!.AbsolutePath == "/api/sync/local")
            {
                if (Local == HttpStatusCode.OK) Parts.Add(body);
                return new(Local);
            }
            var items = body.GetProperty("sessions").EnumerateArray().ToList();
            if (items.Any(item => item.GetProperty("appId").GetUInt32() == Bad)) return new(HttpStatusCode.BadRequest);
            Sessions.AddRange(items.Select(item => item.GetProperty("startedAt").GetInt64()));
            return new(HttpStatusCode.OK);
        }
    }

    private sealed class Clock : TimeProvider
    {
        public DateTimeOffset Time { get; set; } = DateTimeOffset.FromUnixTimeSeconds(At("23:00:00"));
        public override DateTimeOffset GetUtcNow() => Time;
        public override TimeZoneInfo LocalTimeZone => Zone;
    }

    private static readonly DeviceCredentials Device = new("token", SteamId(Ana));
    private readonly SteamFolder _folder = new();
    private readonly Site _site = new();
    private readonly Clock _clock = new();
    private Store _store;

    public RecoveryTests()
    {
        _store = Store.Open(_folder.DatabasePath);
        _folder.Libraries(".").Installed(10);
        _folder.Game("10:00:00 Client version: 1").LoggedIn("10:00:05", Ana);
        Play(10, "11");
    }

    public void Dispose()
    {
        _store.Dispose();
        _folder.Dispose();
    }

    private void Play(uint app, string hour) => _folder.Game(
        $"{hour}:10:00 AppID {app} adding PID 1 as a tracked process", $"{hour}:50:00 AppID {app} no longer tracking PID 1, exit code 0");

    private Engine NewEngine() => new(_store,
        new ApiClient(new HttpClient(_site) { BaseAddress = new("https://site.example") }), () => _folder.Steam, () => null, _clock,
        new FamilySync(_store, new SteamSession(new HttpClient(_site)), new FamilyClient(new HttpClient(_site)), _clock));

    private Engine Restart()
    {
        _store.Dispose();
        _store = Store.Open(_folder.DatabasePath);
        return NewEngine();
    }

    [Fact]
    public async Task Reabrir_o_coletor_nao_reenvia_e_pega_o_que_houve_enquanto_fechado()
    {
        await NewEngine().Connect(Device, default);
        Assert.Single(_site.Parts);
        Play(10, "13");
        _folder.Installed(20);
        var engine = Restart();
        await engine.Tick(default);
        await engine.Tick(default);
        Assert.Equal([At("11:10:00"), At("13:10:00")], _site.Sessions);
        Assert.Equal([1, 2], _site.Parts.Select(part => part.GetProperty("items").GetArrayLength()));
        Assert.Single(_site.Parts.Select(part => part.GetProperty("computer").GetString()).Distinct());
        Assert.Equal((0, null, _clock.Time), (engine.Current.Pending, engine.Current.Problem, engine.Current.LastSync));
    }

    [Fact]
    public async Task Sessao_recusada_nao_trava_as_outras()
    {
        _site.Bad = 66;
        Play(66, "12");
        Play(30, "13");
        Play(40, "14");
        var engine = NewEngine();
        await engine.Connect(Device, default);
        await engine.Tick(default);
        Assert.Equal([At("11:10:00"), At("13:10:00"), At("14:10:00")], _site.Sessions.Order());
        Assert.Equal(1, engine.Current.Pending);
        Assert.NotNull(engine.Current.Problem);
        Assert.Single(_store.Pending(Ana)); // continua guardada
    }

    [Fact]
    public async Task Site_sem_a_rota_nova_segue_recebendo_sessoes()
    {
        _site.Local = HttpStatusCode.NotFound;
        var engine = NewEngine();
        await engine.Connect(Device, default);
        Play(10, "13");
        await engine.Tick(default);
        Assert.Equal(2, _site.Sessions.Count);
        Assert.Equal((Status.UpToDate, null), (engine.Current.Status, engine.Current.Problem));

        _site.Local = HttpStatusCode.OK;
        await Restart().Tick(default);
        Assert.Single(_site.Parts);
    }

    [Fact]
    public async Task Banco_danificado_volta_da_copia_e_rele_o_que_falta()
    {
        await NewEngine().Connect(Device, default);
        Play(10, "13");
        _store.Dispose();
        foreach (var extra in new[] { "-wal", "-shm" }) File.Delete(_folder.DatabasePath + extra);
        File.WriteAllText(_folder.DatabasePath, new string('x', 5000));

        _store = Store.Open(_folder.DatabasePath);
        Assert.True(File.Exists(_folder.DatabasePath + ".danificado"));
        var engine = NewEngine();
        await engine.Tick(default);
        Assert.Equal(Status.UpToDate, engine.Current.Status); // a conexão também voltou
        Assert.Equal(2, _store.Count(Ana).Sent);
    }

    [Fact]
    public async Task Falha_na_biblioteca_nao_impede_as_sessoes()
    {
        _folder.Content("10:00:00 AppID 10 state changed : Fully Installed,");
        using (new FileStream(_folder.Steam.Log("content_log.txt"), FileMode.Open, FileAccess.Read, FileShare.None))
        {
            var engine = NewEngine();
            await engine.Connect(Device, default);
            Assert.Single(_site.Sessions);
            Assert.NotNull(engine.Current.Problem);
        }
    }

    [Fact]
    public void Banco_da_versao_anterior_abre_sem_perder_nada()
    {
        var path = _folder.DatabasePath + "-antigo";
        using (var old = new Microsoft.Data.Sqlite.SqliteConnection($"Data Source={path};Pooling=False"))
        {
            old.Open();
            using var command = old.CreateCommand();
            command.CommandText = """
                CREATE TABLE meta (key TEXT PRIMARY KEY, value TEXT NOT NULL) WITHOUT ROWID;
                CREATE TABLE runs (start INTEGER PRIMARY KEY);
                CREATE TABLE evidence (run INTEGER NOT NULL, account INTEGER NOT NULL, first_seen INTEGER NOT NULL,
                  PRIMARY KEY (run, account)) WITHOUT ROWID;
                CREATE TABLE sessions (app INTEGER NOT NULL, started INTEGER NOT NULL, ended INTEGER NOT NULL,
                  approx INTEGER NOT NULL, live INTEGER NOT NULL, run INTEGER NOT NULL, sent_ended INTEGER,
                  PRIMARY KEY (app, started)) WITHOUT ROWID;
                INSERT INTO evidence VALUES (5, 1001, 5);
                INSERT INTO sessions VALUES (10, 100, 900, 0, 1, 5, 900);
                """;
            command.ExecuteNonQuery();
        }
        using var store = Store.Open(path);
        Assert.Equal(new StoreCounts(1, 1, 0, 0), store.Count(Ana));
        Assert.Empty(store.Pending(Ana));
    }
}
