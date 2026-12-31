using GameHub.Collector.Sessions;
using GameHub.Collector.Steam;

namespace GameHub.Collector.Tests;

public class TrackerTests
{
    private static List<PlaySession> Track(params string[] lines) =>
        new SessionTracker(new(), TimeZoneInfo.Utc).Process(lines.Select(l => l.Length > 8 && l[2] == ':' ? $"[2026-05-03 {l[..8]}]{l[8..]}" : l), false);

    private static long At(string time) => SteamFolder.At(time);

    [Fact]
    public void Uma_sessao_vai_do_primeiro_processo_ao_ultimo()
    {
        var session = Assert.Single(Track(
            "10:00:00 Client version: 1",
            "10:05:00 AppID 10 adding PID 1 as a tracked process \"\"C:\\jogo.exe\"\"",
            "10:06:00 AppID 10 adding PID 2 as a tracked process \"\"C:\\jogo2.exe\"\"",
            "10:10:00 AppID 10 no longer tracking PID 1, exit code 0",
            "11:05:00 AppID 10 no longer tracking PID 2, exit code -1"));
        Assert.Equal(new PlaySession(10, At("10:05:00"), At("11:05:00"), false, At("10:00:00")), session);
    }

    [Theory]
    [InlineData("11:00:00 Remove 10 from running list")]
    [InlineData("11:00:00 Game 10 going away; no longer tracking PID 1")]
    public void Outras_formas_de_encerrar(string last) =>
        Assert.Equal(At("11:00:00"), Assert.Single(Track("10:00:00 AppID 10 adding PID 1 as a tracked process", last)).End);

    [Theory]
    [InlineData("10:00:09", 0)]
    [InlineData("10:00:10", 1)]
    [InlineData("10:00:24", 1)]
    public void Guarda_sessoes_a_partir_de_dez_segundos(string end, int expected) =>
        Assert.Equal(expected, Track(
            "10:00:00 AppID 10 adding PID 1 as a tracked process",
            $"{end} AppID 10 no longer tracking PID 1, exit code 0").Count);

    [Fact]
    public void Reabrir_em_ate_um_minuto_continua_a_mesma_sessao()
    {
        var sessions = Track(
            "10:00:00 AppID 10 adding PID 1 as a tracked process",
            "10:30:00 AppID 10 no longer tracking PID 1, exit code 0",
            "10:30:40 AppID 10 adding PID 2 as a tracked process",
            "11:00:00 AppID 10 no longer tracking PID 2, exit code 0",
            "11:05:00 AppID 10 adding PID 3 as a tracked process",
            "11:20:00 AppID 10 no longer tracking PID 3, exit code 0");
        Assert.Equal([(At("10:00:00"), At("11:00:00")), (At("11:05:00"), At("11:20:00"))],
            sessions.Select(s => (s.Start, s.End)));
    }

    [Fact]
    public void Steam_reaberta_encerra_com_fim_aproximado()
    {
        var session = Assert.Single(Track(
            "10:00:00 AppID 10 adding PID 1 as a tracked process",
            "10:40:00 SSGL: UI mode (0->7)",
            "15:00:00 Client version: 1"));
        Assert.True(session.EndApprox);
        Assert.Equal(At("10:40:00"), session.End);
    }

    [Fact]
    public void Ignora_ruido_e_valores_impossiveis() => Assert.Empty(Track(
        "", "lixo", "[2026-99-99 10:00:00] AppID 10 adding PID 1 as a tracked process",
        "10:00:00 AppID 10 no longer tracking PID 1, exit code 0",
        "10:00:00 AppID 0 adding PID 1 as a tracked process", "11:00:00 Remove 0 from running list",
        "10:00:00 AppID 228980 adding PID 1 as a tracked process", "11:00:00 Remove 228980 from running list",
        "10:00:00 AppID 3000000000 adding PID 1 as a tracked process", "11:00:00 Remove 3000000000 from running list",
        "12:00:00 AppID 20 adding PID 1 as a tracked process", "12:00:09 Remove 20 from running list",
        "13:00:00 AppID 30 adding PID 1 as a tracked process", "[2026-05-05 13:00:01] Remove 30 from running list"));

    [Fact]
    public void Atravessa_a_meia_noite_e_o_horario_de_verao()
    {
        // Em 04/11/2018 os relógios de São Paulo pularam de 0h para 1h.
        var zone = TimeZoneInfo.FindSystemTimeZoneById("E. South America Standard Time");
        var session = Assert.Single(new SessionTracker(new(), zone).Process([
            "[2018-11-03 23:30:00] AppID 10 adding PID 1 as a tracked process",
            "[2018-11-04 01:30:00] AppID 10 no longer tracking PID 1, exit code 0"], false));
        Assert.Equal(3600, session.End - session.Start);
    }

    [Fact]
    public void Programa_auxiliar_e_reconhecido_pelo_tempo_oficial()
    {
        PlaySession S(uint app, long start, long end) => new(app, start, end, false, 0);
        List<PlaySession> all = [S(1, 0, 10_000), S(1, 20_000, 30_000), S(2, 0, 9_800), S(2, 20_000, 29_900), S(3, 50_000, 60_000)];
        Assert.Equal([2u], AuxiliaryPrograms.Find(all, new Dictionary<uint, long> { [1] = 333, [2] = 5 }));
        Assert.Empty(AuxiliaryPrograms.Find(all, new Dictionary<uint, long> { [1] = 333, [2] = 330 }));
    }

    [Fact]
    public void Le_o_formato_da_Steam()
    {
        var root = Vdf.Parse("\"a\"\n{\n\t\"Caminho\"\t\t\"D:\\\\Jogos \\\"X\\\"\"\n\t\"b\" { \"c\" \"1\" }\n}\n");
        Assert.Equal("D:\\Jogos \"X\"", root["A"]!["caminho"]!.Value);
        Assert.Equal("1", root["a"]!["b"]!["c"]!.Value);
        Assert.Throws<FormatException>(() => Vdf.Parse("\"a\" { \"b\" \"cortado"));
    }
}
