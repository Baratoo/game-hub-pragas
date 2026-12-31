using System.Net;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using System.Web;
using GameHub.Collector.Family;
using GameHub.Collector.Sync;
using static GameHub.Collector.Tests.SteamFolder;

namespace GameHub.Collector.Tests;

public sealed class FamilyTests : IDisposable
{
    private const string Refresh = "renovacao-secreta";
    private const string Access = "acesso-secreto";
    private const string Group = "18446744073709551615";

    /// <summary>Imita a Steam e o site no mesmo lugar, para conferir o que vai para cada um.</summary>
    private sealed class FakeWorld : HttpMessageHandler
    {
        public List<(string Host, string Path, string All)> Calls { get; } = [];
        public string? LoginError { get; set; }
        public bool Online { get; set; } = true;
        public bool Member { get; set; } = true;

        protected override async Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken stop)
        {
            var (uri, body) = (request.RequestUri!, request.Content is null ? "" : await request.Content.ReadAsStringAsync(stop));
            Calls.Add((uri.Host, uri.AbsolutePath, uri + " " + request.Headers + " " + body));
            if (!Online && uri.Host != "site.example") throw new HttpRequestException("sem internet em " + uri);
            var response = new HttpResponseMessage(HttpStatusCode.OK) { Content = new StringContent(Answer(uri), Encoding.UTF8, "application/json") };
            if (uri.AbsolutePath == "/login/settoken")
                response.Headers.Add("Set-Cookie", $"steamLoginSecure={SteamId(Ana)}%7C%7C{Access}; Path=/; Secure; HttpOnly");
            return response;
        }

        private string Answer(Uri uri) => uri.AbsolutePath switch
        {
            "/jwt/finalizelogin" when LoginError is not null => $$"""{"success":false,"error":{{LoginError}}}""",
            "/jwt/finalizelogin" => """{"transfer_info":[{"url":"https://steamcommunity.com/login/settoken","params":{"nonce":"n","auth":"a"}},{"url":"https://store.steampowered.com/login/settoken","params":{"nonce":"n","auth":"a"}}]}""",
            "/IFamilyGroupsService/GetFamilyGroupForUser/v1/" when !Member => """{"response":{"is_not_member_of_any_group":true}}""",
            "/IFamilyGroupsService/GetFamilyGroupForUser/v1/" => $$$$"""{"response":{"family_groupid":"{{{{Group}}}}","is_not_member_of_any_group":false,"family_group":{"name":"Pragas","members":[{"steamid":"{{{{SteamId(Bia)}}}}","role":1,"time_joined":1757086826,"cooldown_seconds_remaining":0},{"steamid":"{{{{SteamId(Ana)}}}}","role":1,"time_joined":1757086000}]}}}""",
            "/IFamilyGroupsService/GetSharedLibraryApps/v1/" => $$$"""
                {"response":{"owner_steamid":"{{{SteamId(Ana)}}}","apps":[
                  {"appid":20,"owner_steamids":["{{{SteamId(Bia)}}}","{{{SteamId(Ana)}}}"],"name":"Dois donos","capsule_filename":"library_600x900.jpg","exclude_reason":0,"rt_last_played":0,"rt_playtime":0,"app_type":1},
                  {"appid":10,"owner_steamids":["{{{SteamId(Bia)}}}"],"name":"Emprestado","capsule_filename":"../fora.jpg","exclude_reason":0,"rt_last_played":1777803000,"rt_playtime":42,"app_type":1},
                  {"appid":30,"owner_steamids":["{{{SteamId(Ana)}}}"],"name":"Bloqueado","exclude_reason":1,"app_type":1},
                  {"appid":40,"owner_steamids":["{{{SteamId(Ana)}}}"],"name":"Gratuito","exclude_reason":3,"app_type":1},
                  {"appid":50,"owner_steamids":["{{{SteamId(Ana)}}}"],"name":"Ferramenta","exclude_reason":0,"app_type":4}]}}
                """,
            _ => "{}",
        };

        public List<JsonElement> Parts(string part) => [.. Calls.Where(call => call.Path == "/api/sync/local")
            .Select(call => JsonDocument.Parse(call.All[call.All.IndexOf('{')..]).RootElement)
            .Where(body => body.GetProperty("part").GetString() == part)];
    }

    private sealed class Clock : TimeProvider
    {
        public DateTimeOffset Time { get; set; } = DateTimeOffset.FromUnixTimeSeconds(At("12:00:00"));
        public override DateTimeOffset GetUtcNow() => Time;
        public override TimeZoneInfo LocalTimeZone => Zone;
    }

    private readonly SteamFolder _folder = new();
    private readonly FakeWorld _world = new();
    private readonly Clock _clock = new();
    private readonly Store _store;
    private readonly Engine _engine;
    private readonly SteamLogin _login = new(SteamId(Ana), Refresh);

    public FamilyTests()
    {
        _store = new Store(_folder.DatabasePath);
        var steam = new HttpClient(_world);
        var api = new ApiClient(new HttpClient(_world) { BaseAddress = new("https://site.example") });
        _engine = new Engine(_store, api, () => _folder.Steam, () => null, _clock,
            new FamilySync(_store, new SteamSession(steam), new FamilyClient(steam), _clock));
        _engine.Connect(new("token-do-site", SteamId(Ana)), default).GetAwaiter().GetResult();
    }

    public void Dispose()
    {
        _store.Dispose();
        _folder.Dispose();
    }

    [Fact]
    public async Task Envia_a_familia_sem_nenhum_token_da_Steam()
    {
        await _engine.ConnectFamily(_login, default);

        Assert.Equal(FamilyStatus.UpToDate, _engine.Current.Family);
        var group = Assert.Single(_world.Parts("steamFamily")).GetProperty("items")[0];
        Assert.Equal((Group, "Pragas"), (group.GetProperty("id").GetString(), group.GetProperty("name").GetString()));
        Assert.Equal(2, group.GetProperty("members").GetArrayLength());
        var apps = Assert.Single(_world.Parts("steamFamilyApps")).GetProperty("items");
        Assert.Equal(
            $$"""{"appId":10,"name":"Emprestado","capsule":null,"owners":["{{SteamId(Bia)}}"],"excluded":0}""",
            apps[0].GetRawText());
        // Gratuitos e ferramentas ficam de fora; o bloqueado vai com o motivo.
        Assert.Equal([10, 20, 30], apps.EnumerateArray().Select(app => app.GetProperty("appId").GetInt32()));
        Assert.Equal(1, apps[2].GetProperty("excluded").GetInt32());
        // Zero informado é zero; o que a Steam não informou não vai.
        var times = Assert.Single(_world.Parts("steamFamilyPlaytime")).GetProperty("items");
        Assert.Equal(
            """[{"appId":10,"minutes":42,"lastPlayedAt":1777803000},{"appId":20,"minutes":0,"lastPlayedAt":null}]""",
            times.GetRawText());

        Assert.All(_world.Calls.Where(call => call.Host == "site.example"), call =>
        {
            Assert.DoesNotContain(Refresh, call.All);
            Assert.DoesNotContain(Access, call.All);
        });
        // E o token do site nunca vai para a Steam.
        Assert.All(_world.Calls.Where(call => call.Host != "site.example"), call => Assert.DoesNotContain("token-do-site", call.All));
    }

    [Fact]
    public async Task Sessao_fica_cifrada_e_volta_ao_abrir()
    {
        await _engine.ConnectFamily(_login, default);
        Assert.DoesNotContain(Refresh, Encoding.UTF8.GetString(_store.Get<byte[]>("steam-login")!));
        Assert.DoesNotContain(Refresh, _login.ToString());
        var steam = new HttpClient(_world);
        var reopened = new FamilySync(_store, new SteamSession(steam), new FamilyClient(steam), _clock);
        Assert.Equal(FamilyStatus.Reading, reopened.Status);
        await reopened.Refresh(SteamId(Ana), default);
        Assert.Equal(FamilyStatus.UpToDate, reopened.Status);
    }

    [Fact]
    public async Task Le_de_novo_sozinho_e_so_reenvia_a_cada_dia()
    {
        await _engine.ConnectFamily(_login, default);
        int Reads() => _world.Calls.Count(call => call.Path == "/jwt/finalizelogin");
        await _engine.Tick(default);
        Assert.Equal(1, Reads());
        _clock.Time += TimeSpan.FromHours(6);
        await _engine.Tick(default);
        await _engine.Tick(default);
        Assert.Equal(2, Reads());
        Assert.Single(_world.Parts("steamFamilyApps"));
        _clock.Time += TimeSpan.FromHours(6);
        await _engine.Tick(default);
        await _engine.Tick(default);
        Assert.Equal(2, _world.Parts("steamFamily").Count);
        Assert.Equal(2, _world.Parts("steamFamilyApps").Count);
        Assert.Single(_world.Parts("steamFamilyPlaytime"));
    }

    [Fact]
    public async Task Sem_resposta_tenta_mais_tarde_e_mantem_a_sessao()
    {
        _world.Online = false;
        await _engine.ConnectFamily(_login, default);
        Assert.Equal(FamilyStatus.Retrying, _engine.Current.Family);
        Assert.Equal(Status.UpToDate, _engine.Current.Status); // o resto do coletor segue
        _world.Online = true;
        await _engine.Tick(default);
        Assert.Equal(FamilyStatus.Retrying, _engine.Current.Family);
        _clock.Time += TimeSpan.FromMinutes(31);
        await _engine.Tick(default);
        Assert.Equal(FamilyStatus.UpToDate, _engine.Current.Family);
    }

    [Fact]
    public async Task Sessao_recusada_e_esquecida_e_pede_novo_QR()
    {
        _world.LoginError = "15";
        await _engine.ConnectFamily(_login, default);
        Assert.Equal(FamilyStatus.Expired, _engine.Current.Family);
        Assert.Null(_store.Get<byte[]>("steam-login"));
        Assert.Empty(_world.Parts("steamFamily"));
    }

    [Fact]
    public async Task Conta_diferente_da_conectada_ao_site_e_recusada()
    {
        await _engine.ConnectFamily(new(SteamId(Bia), Refresh), default);
        Assert.Equal(FamilyStatus.OtherAccount, _engine.Current.Family);
        Assert.Null(_store.Get<byte[]>("steam-login"));
        Assert.DoesNotContain(_world.Calls, call => call.Path == "/jwt/finalizelogin");
    }

    [Fact]
    public async Task Sair_da_familia_avisa_o_site()
    {
        await _engine.ConnectFamily(_login, default);
        _world.Member = false;
        _clock.Time += TimeSpan.FromHours(6);
        await _engine.Tick(default);
        await _engine.Tick(default);
        Assert.Equal(0, _world.Parts("steamFamily")[^1].GetProperty("items").GetArrayLength());
    }

    private sealed class QrServer : HttpMessageHandler
    {
        public Queue<(string Body, string Result)> Answers { get; } = new();
        public List<string> Sent { get; } = [];
        protected override async Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken stop)
        {
            Sent.Add(HttpUtility.UrlDecode(await request.Content!.ReadAsStringAsync(stop)));
            var (body, result) = Answers.Dequeue();
            var response = new HttpResponseMessage(HttpStatusCode.OK) { Content = new StringContent(body, Encoding.UTF8, "application/json") };
            response.Headers.Add("x-eresult", result);
            return response;
        }
    }

    [Fact]
    public async Task QR_troca_de_codigo_ate_a_aprovacao_e_recomeca_quando_vence()
    {
        var server = new QrServer();
        var session = new SteamSession(new HttpClient(server));
        server.Answers.Enqueue(("""{"response":{"client_id":"11","request_id":"cmVx","challenge_url":"https://s.team/q/1/11","interval":5}}""", "1"));
        server.Answers.Enqueue(("""{"response":{"new_client_id":"22","new_challenge_url":"https://s.team/q/1/22"}}""", "1"));
        var subject = System.Buffers.Text.Base64Url.EncodeToString(Encoding.UTF8.GetBytes($$"""{"sub":"{{SteamId(Ana)}}"}"""));
        server.Answers.Enqueue(($$$"""{"response":{"refresh_token":"x.{{{subject}}}.y","access_token":"z"}}""", "1"));
        server.Answers.Enqueue(("""{"response":{}}""", "9"));

        var first = await session.Begin(default);
        var (none, second) = await session.Poll(first, default);
        Assert.Null(none);
        Assert.Equal("https://s.team/q/1/22", second.Url);
        var (login, _) = await session.Poll(second, default);
        Assert.Equal(SteamId(Ana), login!.SteamId);
        Assert.Contains("\"client_id\":\"22\"", server.Sent[2]);
        await Assert.ThrowsAsync<SessionExpired>(() => session.Poll(second, default));
    }

    [Fact]
    public void Desenha_o_QR_como_o_padrao()
    {
        // Exemplo publicado de versão 1-M: "HELLO WORLD".
        Assert.Equal([196, 35, 39, 119, 235, 215, 231, 226, 93, 23],
            QrCode.Correction([32, 91, 11, 120, 209, 114, 220, 77, 67, 64, 236, 17, 236, 17, 236, 17], 10));
        // O aplicativo da Steam leu códigos feitos assim em 31/12/2026: o desenho não pode mudar.
        var cells = QrCode.Encode("https://s.team/q/1/1234567890123456789");
        Assert.Equal(29, cells.GetLength(0));
        Assert.Equal("CD37444FFE15CC98913C9E2CD5D568D5AD4F6D227C63CB70488B910256D04BB6", Convert.ToHexString(SHA256.HashData([.. cells.Cast<bool>().Select(cell => cell ? (byte)1 : (byte)0)])));
        Assert.Throws<ArgumentException>(() => QrCode.Encode(new string('a', 200)));
    }
}
