using GameHub.Collector.Sessions;
using static GameHub.Collector.Tests.SteamFolder;

namespace GameHub.Collector.Tests;

public sealed class CollectorTests : IDisposable
{
    private readonly SteamFolder _folder = new();
    private readonly Store _store;

    public CollectorTests() => _store = new Store(_folder.DatabasePath);

    public void Dispose()
    {
        _store.Dispose();
        _folder.Dispose();
    }

    private void Collect(string now = "23:00:00", uint? active = null, bool alive = false) =>
        new SteamCollector(_store, _folder.Steam, Zone).Collect(At(now), active, (_, _) => alive);

    private void Play(string start, string end, uint app = 10) => _folder.Game(
        $"{start} AppID {app} adding PID 1 as a tracked process", $"{end} AppID {app} no longer tracking PID 1, exit code 0");

    [Fact]
    public void Atribui_a_conta_do_mesmo_uso_da_Steam()
    {
        _folder.Game("10:00:00 Client version: 1").LoggedIn("10:00:05", Ana);
        Play("10:10:00", "11:00:00");
        _folder.Game("12:00:00 Client version: 1").LoggedIn("11:59:58", Bia);
        Play("12:10:00", "13:00:00");
        Collect();
        Assert.Equal(At("10:10:00"), Assert.Single(_store.Pending(Ana)).Session.Start);
        Assert.Equal(At("12:10:00"), Assert.Single(_store.Pending(Bia)).Session.Start);
    }

    [Fact]
    public void Sem_conta_comprovada_nao_atribui_a_ninguem()
    {
        _folder.Game("08:00:00 Client version: 1");
        Play("08:10:00", "09:00:00"); // nenhum sinal
        _folder.Game("10:00:00 Client version: 1").LoggedIn("10:00:05", Ana).LoggedIn("11:30:00", Bia);
        Play("10:10:00", "11:00:00"); // duas contas no mesmo uso
        _folder.Game("12:00:00 Client version: 1").LoggedIn("12:30:00", Ana);
        Play("12:10:00", "13:00:00"); // sinal só depois do início
        Collect();
        Assert.Empty(_store.Pending(Ana));
        Assert.Empty(_store.Pending(Bia));
        Assert.Equal(new StoreCounts(3, 0, 3, 0), _store.Count(Ana));
    }

    [Fact]
    public void Historico_e_coleta_continua_nao_duplicam()
    {
        _folder.Game("10:00:00 Client version: 1").LoggedIn("10:00:05", Ana);
        Play("10:10:00", "11:00:00");
        Collect("12:00:00");
        Collect("12:00:15");
        _folder.Game("12:01:00 AppID 10 adding PID 5 as a tracked process");
        Collect("12:01:10");
        Assert.Single(_store.Pending(Ana)); // ainda jogando
        _folder.Game("12:40:00 AppID 10 no longer tracking PID 5, exit code 0");
        Collect("12:40:05");
        Assert.Equal([false, true], _store.Pending(Ana).Select(item => item.Live));

        // Banco novo lendo o mesmo registro: as mesmas sessões, com os mesmos inícios.
        using var other = new Store(_folder.DatabasePath + "2");
        new SteamCollector(other, _folder.Steam, Zone).Collect(At("23:00:00"), null, (_, _) => false);
        Assert.Equal(_store.Pending(Ana).Select(i => i.Session), other.Pending(Ana).Select(i => i.Session));
    }

    [Fact]
    public void Registro_cortado_pela_Steam_nao_repete_nem_perde()
    {
        _folder.Game("10:00:00 Client version: 1").LoggedIn("10:00:05", Ana);
        Play("10:10:00", "11:00:00");
        Collect();
        // A Steam joga fora o começo do arquivo e continua gravando.
        File.Delete(_folder.Steam.Log("gameprocess_log.txt"));
        Play("10:10:00", "11:00:00");
        Play("12:00:00", "13:00:00");
        Collect();
        Assert.Equal([At("10:10:00"), At("12:00:00")], _store.Pending(Ana).Select(i => i.Session.Start));
    }

    [Fact]
    public void Linha_pela_metade_espera_o_resto()
    {
        _folder.Game("10:00:00 Client version: 1").LoggedIn("10:00:05", Ana);
        _folder.Game("10:10:00 AppID 10 adding PID 1 as a tracked process");
        var log = _folder.Steam.Log("gameprocess_log.txt");
        File.AppendAllText(log, "[2026-05-03 11:00:00] AppID 10 no longer trac");
        Collect();
        Assert.Empty(_store.Pending(Ana));
        File.AppendAllText(log, "king PID 1, exit code 0\r\n");
        Collect();
        Assert.Equal(At("11:00:00"), Assert.Single(_store.Pending(Ana)).Session.End);
    }

    [Fact]
    public void Desligamento_repentino_usa_o_ultimo_sinal_de_vida()
    {
        _folder.Game("10:00:00 Client version: 1").LoggedIn("10:00:05", Ana);
        _folder.Game("10:10:00 AppID 10 adding PID 1 as a tracked process");
        Collect("10:10:10", Ana, alive: true);
        Collect("11:30:00", Ana, alive: true);
        _folder.Game("15:00:00 Client version: 1");
        Collect("15:00:10");
        var session = Assert.Single(_store.Pending(Ana)).Session;
        Assert.Equal((At("11:30:00"), true), (session.End, session.EndApprox));
    }

    [Fact]
    public void Sessao_que_cruza_outra_do_mesmo_jogo_e_recusada()
    {
        _store.SaveSession(new(10, 1000, 5000, false, 0), live: false);
        _store.SaveSession(new(10, 2000, 6000, false, 0), live: true);
        _store.SaveSession(new(10, 1000, 7000, false, 0), live: true);
        Assert.Equal(1, _store.Count(Ana).Total);
    }
}
