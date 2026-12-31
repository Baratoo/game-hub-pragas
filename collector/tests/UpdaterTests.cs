using System.Net;
using System.Security.Cryptography;
using System.Text;
using GameHub.Collector.App;

namespace GameHub.Collector.Tests;

public sealed class UpdaterTests : IDisposable
{
    private sealed class GitHub : HttpMessageHandler
    {
        public byte[] Published { get; } = Encoding.UTF8.GetBytes("programa novo");
        public byte[]? Delivered { get; set; }
        public string Tag { get; set; } = "v0.5.0";
        public string Url { get; set; } = "https://github.com/Baratoo/game-hub-pragas/releases/download/v0.5.0/GameHubColetor.exe";
        public int Downloads { get; private set; }

        protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken stop)
        {
            if (request.RequestUri!.Host != "api.github.com")
            {
                Downloads++;
                return Task.FromResult(new HttpResponseMessage { Content = new ByteArrayContent(Delivered ?? Published) });
            }
            var digest = Convert.ToHexStringLower(SHA256.HashData(Published));
            return Task.FromResult(new HttpResponseMessage(HttpStatusCode.OK)
            {
                Content = new StringContent($$"""
                    {"tag_name":"{{Tag}}","assets":[
                      {"name":"outro.zip","size":1,"digest":null,"browser_download_url":"https://example.com/"},
                      {"name":"GameHubColetor.exe","size":{{Published.Length}},"digest":"sha256:{{digest}}","browser_download_url":"{{Url}}"}]}
                    """, Encoding.UTF8, "application/json"),
            });
        }
    }

    private sealed class Clock : TimeProvider
    {
        public DateTimeOffset Time { get; set; } = DateTimeOffset.UnixEpoch.AddYears(56);
        public override DateTimeOffset GetUtcNow() => Time;
    }

    private readonly string _root = Directory.CreateTempSubdirectory("gamehub-teste-").FullName;
    private readonly GitHub _gitHub = new();
    private readonly Clock _clock = new();
    private string Folder => Path.Combine(_root, "atualizacao");

    public void Dispose() => Directory.Delete(_root, recursive: true);

    private Updater Create(string current = "0.4.0", string inside = "0.5.0+abc") =>
        new(new HttpClient(_gitHub), Version.Parse(current), Folder, _clock, _ => inside);

    [Fact]
    public async Task Baixa_a_versao_nova_e_reconhece_que_deu_certo()
    {
        var release = await Create().Find(false, default);
        var file = await Create().Download(release!, default);
        Assert.Equal("programa novo", File.ReadAllText(file));
        Create().MarkTried(release!);

        Assert.True(Create("0.5.0").Finish());
        Assert.Empty(Directory.GetFiles(Folder));
        Assert.False(Create("0.5.0").Finish()); // avisa uma vez só
    }

    [Theory]
    [InlineData("v0.4.0")]
    [InlineData("v0.3.9")]
    [InlineData("teste")]
    public async Task Ignora_versao_igual_anterior_ou_estranha(string tag)
    {
        _gitHub.Tag = tag;
        Assert.Null(await Create().Find(true, default));
    }

    [Fact]
    public async Task Nao_baixa_de_outro_endereco()
    {
        _gitHub.Url = "https://github.com/outra-pessoa/game-hub-pragas/releases/download/v0.5.0/GameHubColetor.exe";
        Assert.Null(await Create().Find(true, default));
    }

    [Theory]
    [InlineData("programa ruim", "0.5.0")] // mesmo tamanho, outro conteúdo
    [InlineData("programa", "0.5.0")]
    [InlineData("programa novo e maior", "0.5.0")]
    [InlineData("programa novo", "0.4.0")] // conteúdo certo, versão errada: trocaria para sempre
    public async Task Recusa_arquivo_diferente_do_publicado(string delivered, string inside)
    {
        _gitHub.Delivered = Encoding.UTF8.GetBytes(delivered);
        var updater = Create(inside: inside);
        var release = await updater.Find(false, default);
        await Assert.ThrowsAsync<InvalidDataException>(() => updater.Download(release!, default));
        Assert.DoesNotContain(Directory.GetFiles(Folder), file => file.EndsWith(".exe"));

        // Não repete o download a cada consulta: espera um dia, a não ser que a pessoa peça.
        Assert.Null(await updater.Find(false, default));
        Assert.NotNull(await updater.Find(true, default));
        _clock.Time += TimeSpan.FromHours(25);
        Assert.NotNull(await updater.Find(false, default));
        Assert.Equal(1, _gitHub.Downloads);
    }

    [Fact]
    public async Task Troca_que_nao_aconteceu_e_limpa_e_espera()
    {
        var updater = Create();
        var release = await updater.Find(false, default);
        await updater.Download(release!, default);
        updater.MarkTried(release!);

        Assert.False(Create().Finish()); // abriu de novo na versão antiga
        Assert.DoesNotContain(Directory.GetFiles(Folder), file => file.EndsWith(".exe"));
        Assert.Null(await Create().Find(false, default));
    }
}
