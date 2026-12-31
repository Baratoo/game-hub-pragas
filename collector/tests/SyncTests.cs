using System.Net;
using System.Text;
using System.Text.Json;
using GameHub.Collector.Family;
using GameHub.Collector.Sync;
using static GameHub.Collector.Tests.SteamFolder;

namespace GameHub.Collector.Tests;

public sealed class SyncTests : IDisposable
{
    private sealed class FakeServer : HttpMessageHandler
    {
        public HttpStatusCode? Answer { get; set; } = HttpStatusCode.OK;
        public string Body { get; set; } = "{}";
        public List<(string Path, string? Token, JsonElement Body)> Calls { get; } = [];

        protected override async Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken stop)
        {
            if (Answer is null) throw new HttpRequestException("sem internet");
            var body = JsonDocument.Parse(await request.Content!.ReadAsStringAsync(stop)).RootElement;
            Calls.Add((request.RequestUri!.AbsolutePath, request.Headers.Authorization?.Parameter, body));
            return new(Answer.Value) { Content = new StringContent(Body, Encoding.UTF8, "application/json") };
        }
    }

    private sealed class Clock : TimeProvider
    {
        public DateTimeOffset Time { get; set; } = DateTimeOffset.FromUnixTimeSeconds(At("23:00:00"));
        public override DateTimeOffset GetUtcNow() => Time;
        public override TimeZoneInfo LocalTimeZone => Zone;
    }

    private static readonly DeviceCredentials Device = new("token-secreto", (76561197960265728 + Ana).ToString());

    private readonly SteamFolder _folder = new();
    private readonly FakeServer _server = new();
    private readonly Clock _clock = new();
    private readonly Store _store;
    private readonly ApiClient _api;
    private readonly Engine _engine;

    public SyncTests()
    {
        _store = new Store(_folder.DatabasePath);
        _api = new ApiClient(new HttpClient(_server) { BaseAddress = new("https://site.example") });
        _engine = new Engine(_store, _api, () => _folder.Steam, () => null, _clock,
            new FamilySync(_store, new SteamSession(new HttpClient(_server)), new FamilyClient(new HttpClient(_server)), _clock));
        _folder.Game("10:00:00 Client version: 1").LoggedIn("10:00:05", Ana);
        _folder.Write("steamapps/appmanifest_10.acf", "\"AppState\" { \"appid\" \"10\" \"name\" \"Jogo Teste\" }");
        Play(10, 0);
    }

    public void Dispose()
    {
        _store.Dispose();
        _folder.Dispose();
    }

    private void Play(uint app, int hour) => _folder.Game(
        $"1{hour}:10:00 AppID {app} adding PID 1 as a tracked process \"\"C:\\Users\\Ana\\jogo.exe\" --senha\"",
        $"1{hour}:50:00 AppID {app} no longer tracking PID 1, exit code 0");

    [Fact]
    public async Task So_os_campos_previstos_saem_do_computador()
    {
        _folder.Game("12:00:00 Client version: 1").LoggedIn("12:00:01", Bia);
        Play(20, 2); // jogo de outra conta neste computador
        await _engine.Connect(Device, default);

        var (path, token, body) = Assert.Single(_server.Calls);
        Assert.Equal(("/api/sync/sessions", "token-secreto"), (path, token));
        Assert.Equal(
            $$"""{"steamId":"{{Device.SteamId}}","sessions":[{"appId":10,"name":"Jogo Teste","startedAt":{{At("10:10:00")}},"endedAt":{{At("10:50:00")}},"source":"history","endApprox":false}]}""",
            body.GetRawText());
        Assert.Equal(Status.UpToDate, _engine.Current.Status);
        Assert.Equal(new StoreCounts(2, 1, 0, 1), _engine.Current.Counts);
    }

    [Fact]
    public async Task Versao_nova_avisa_o_site_uma_vez_mesmo_sem_nada_a_enviar()
    {
        await _engine.Connect(Device, default);
        _server.Calls.Clear();
        var updated = new Engine(_store, new ApiClient(new HttpClient(_server) { BaseAddress = new("https://site.example") }, "9.9.9"),
            () => _folder.Steam, () => null, _clock,
            new FamilySync(_store, new SteamSession(new HttpClient(_server)), new FamilyClient(new HttpClient(_server)), _clock));

        _server.Answer = null;
        await updated.Tick(default);
        Assert.Equal(Status.WaitingInternet, updated.Current.Status);
        _server.Answer = HttpStatusCode.OK;
        _clock.Time += TimeSpan.FromSeconds(16);
        await updated.Tick(default);
        await updated.Tick(default);
        var (path, _, body) = Assert.Single(_server.Calls);
        Assert.Equal("/api/sync/sessions", path);
        Assert.Equal(0, body.GetProperty("sessions").GetArrayLength());
        Assert.Equal("GameHubColetor/9.9.9", ApiClient.CreateHttp("https://site.example", "9.9.9").DefaultRequestHeaders.UserAgent.ToString());
    }

    [Fact]
    public async Task Sem_internet_guarda_espera_e_retoma()
    {
        _server.Answer = null;
        await _engine.Connect(Device, default);
        Assert.Equal(Status.WaitingInternet, _engine.Current.Status);

        _server.Answer = HttpStatusCode.OK;
        await _engine.Tick(default);
        Assert.Empty(_server.Calls); // ainda no intervalo de espera
        _clock.Time += TimeSpan.FromSeconds(16);
        await _engine.Tick(default);
        await _engine.Tick(default);
        Assert.Single(_server.Calls); // enviou uma vez e não repetiu
    }

    [Fact]
    public async Task Envia_em_lotes_de_cem()
    {
        await _engine.Tick(default); // cria o uso da Steam e o sinal da conta
        for (var i = 1; i <= 150; i++)
            _store.SaveSession(new(30, At("11:00:00") + i * 100, At("11:00:00") + i * 100 + 90, false, At("10:00:00")), false);
        await _engine.Connect(Device, default);
        Assert.Equal([100, 51], _server.Calls.Select(call => call.Body.GetProperty("sessions").GetArrayLength()));
    }

    [Theory]
    [InlineData(HttpStatusCode.Unauthorized)]
    [InlineData(HttpStatusCode.Conflict)]
    public async Task Computador_revogado_para_de_enviar_e_mantem_a_fila(HttpStatusCode answer)
    {
        _server.Answer = answer;
        await _engine.Connect(Device, default);
        await _engine.Tick(default);
        Assert.Single(_server.Calls);
        Assert.Equal(Status.NotConnected, _engine.Current.Status);
        Assert.Single(_store.Pending(Ana));
    }

    [Fact]
    public async Task Token_fica_cifrado_no_banco()
    {
        await _engine.Connect(Device, default);
        Assert.Equal(Device, new DeviceVault(_store).Load());
        Assert.DoesNotContain("token-secreto", Encoding.UTF8.GetString(_store.Get<byte[]>("device")!));
    }

    [Fact]
    public async Task Pareamento_aceita_so_o_navegador_que_recebeu_o_pedido()
    {
        _server.Answer = HttpStatusCode.Created;
        _server.Body = """{"token":"token-secreto","steamId":"1"}""";
        string? page = null;
        using var limit = new CancellationTokenSource(TimeSpan.FromSeconds(20));
        var pairing = Pairing.Run("https://site.example/", _api, url => page = url, limit.Token);

        var query = System.Web.HttpUtility.ParseQueryString(new Uri(page!).Query);
        using var browser = new HttpClient();
        var back = $"http://127.0.0.1:{query["porta"]}/";
        Assert.Equal(HttpStatusCode.NotFound, (await browser.GetAsync(back + "favicon.ico", limit.Token)).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound,
            (await browser.GetAsync(back + "?codigo=x&estado=errado", limit.Token)).StatusCode);
        Assert.Empty(_server.Calls);

        var answer = await browser.GetAsync($"{back}?codigo=abc&estado={query["estado"]}", limit.Token);
        Assert.Contains("Computador conectado", await answer.Content.ReadAsStringAsync(limit.Token));
        Assert.Equal(new DeviceCredentials("token-secreto", "1"), await pairing);
        var sent = Assert.Single(_server.Calls).Body;
        Assert.Equal("abc", sent.GetProperty("code").GetString());
        Assert.Equal(query["desafio"], Pairing.Hash(sent.GetProperty("verifier").GetString()!));
    }

    [Fact]
    public void Exige_HTTPS_fora_deste_computador()
    {
        Assert.Throws<InvalidOperationException>(() => ApiClient.CreateHttp("http://site.example"));
        ApiClient.CreateHttp("http://127.0.0.1:8787").Dispose();
    }
}
