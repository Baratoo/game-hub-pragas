using GameHub.Collector.App;

namespace GameHub.Collector.Tests;

public sealed class InstallerTests : IDisposable
{
    private readonly string _folder = Directory.CreateTempSubdirectory("gamehub-teste-").FullName;
    private string Old => Path.Combine(_folder, "instalado.exe");
    private string New => Path.Combine(_folder, "novo.exe");

    public InstallerTests()
    {
        File.WriteAllText(Old, "antigo");
        File.WriteAllText(New, "novo");
    }

    public void Dispose() => Directory.Delete(_folder, recursive: true);

    [Theory]
    [InlineData("gamehub-pragas://atualizar", true)]
    [InlineData("gamehub-pragas://atualizar/", true)] // alguns navegadores acrescentam a barra
    [InlineData("gamehub-pragas://atualizar?de=https://example.com", false)]
    [InlineData("--desinstalar", false)]
    public void Endereco_do_site_so_aceita_o_pedido_exato(string text, bool accepted) =>
        Assert.Equal(accepted, Installer.IsUpdateLink(text));

    [Fact]
    public async Task Atualizacao_espera_o_programa_antigo_liberar_o_arquivo()
    {
        var busy = new FileStream(Old, FileMode.Open, FileAccess.Read, FileShare.Read);
        var update = Task.Run(() => Installer.Replace(New, Old, TimeSpan.FromSeconds(20)));
        await Task.Delay(500);
        Assert.False(update.IsCompleted);
        busy.Dispose();
        await update;
        Assert.Equal("novo", File.ReadAllText(Old));
    }

    [Fact]
    public void Atualizacao_desiste_se_o_arquivo_nunca_for_liberado()
    {
        using var busy = new FileStream(Old, FileMode.Open, FileAccess.Read, FileShare.Read);
        Assert.ThrowsAny<SystemException>(() => Installer.Replace(New, Old, TimeSpan.FromMilliseconds(300)));
        // O programa antigo continua inteiro, sem sobras ao lado.
        Assert.Equal("antigo", new StreamReader(busy).ReadToEnd());
        Assert.Equal(2, Directory.GetFiles(_folder).Length);
    }
}
