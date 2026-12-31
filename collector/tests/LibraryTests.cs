using System.Text.Json;
using GameHub.Collector.Library;
using GameHub.Collector.Sync;
using static GameHub.Collector.Tests.SteamFolder;

namespace GameHub.Collector.Tests;

public sealed class LibraryTests : IDisposable
{
    private readonly SteamFolder _folder = new();
    private readonly Store _store;
    private readonly LibraryCollector _collector;

    public LibraryTests()
    {
        _store = new Store(_folder.DatabasePath);
        _collector = new LibraryCollector(_store, _folder.Steam, Zone);
    }

    public void Dispose()
    {
        _store.Dispose();
        _folder.Dispose();
    }

    private LocalPart? Part(string key, uint account = Ana) => _collector.Parts(account).Find(part => part.Key == key);
    private uint[] InstalledApps() => [.. Part("installed")!.Items.Cast<InstalledPayload>().Select(item => item.AppId)];
    private List<InstallEvent> Events()
    {
        _collector.Collect();
        return _store.InstallEvents(100);
    }

    [Fact]
    public void Le_todas_as_bibliotecas_e_ignora_download_incompleto()
    {
        _folder.Libraries(".", "disco2").Installed(10).Installed(20, library: "disco2")
            .Installed(30, flags: 1026).Installed(228980);
        Assert.Equal([10u, 20u], InstalledApps());
    }

    [Fact]
    public void Disco_desconectado_nao_vira_desinstalacao()
    {
        _folder.Libraries(".", "disco2").Installed(10).Installed(20, library: "disco2");
        InstalledApps();
        Directory.Move(_folder.Library("disco2"), _folder.Library("guardado"));
        Assert.Equal([10u, 20u], InstalledApps());
        Assert.DoesNotContain(_collector.Parts(Ana), part => part.Part == "workshop");

        Directory.Move(_folder.Library("guardado"), _folder.Library("disco2"));
        File.Delete(Path.Combine(_folder.Library("disco2"), "steamapps", "appmanifest_20.acf"));
        Assert.Equal([10u], InstalledApps());
    }

    [Fact]
    public void Arquivo_sendo_gravado_mantem_o_que_se_sabia()
    {
        _folder.Libraries(".").Installed(10);
        InstalledApps();
        _folder.Write("steamapps/appmanifest_10.acf", "\"AppState\" { \"appid\" \"10");
        Assert.Equal([10u], InstalledApps());
        _folder.Write("steamapps/libraryfolders.vdf", "\"libraryfolders\" {");
        Assert.Null(Part("installed"));
    }

    [Fact]
    public void Licenca_so_e_da_familia_com_comprovacao()
    {
        _folder.Libraries(".").Installed(10).Installed(20, owner: Bia).Installed(30, owner: Bia);
        _folder.Family("10:00:00 Client version: 1",
            $"10:00:01 Loaded cached family info for account {Ana} ( groupID=1, name=\"x', role=1)",
            $"10:05:00 Launching shared app 20 : using preferred owner {Bia}");
        _collector.Collect();
        Assert.Equal(["own", "family", null], Part("installed")!.Items.Cast<InstalledPayload>().Select(item => item.License));
    }

    [Fact]
    public void Jogo_proprio_ou_de_conta_incerta_nao_conta_como_da_familia()
    {
        string Login(string time, uint account) => $"{time} Loaded cached family info for account {account} ( groupID=1, role=1)";
        _folder.Family($"09:00:00 Launching shared app 1 : using preferred owner {Bia}", // antes de saber a conta
            "10:00:00 Client version: 1", Login("10:00:01", Ana),
            $"10:05:00 Launching shared app 2 : using preferred owner {Ana}", // jogo próprio
            $"10:06:00 Launching shared app 3 : using available owner {Bia} (preferred owner {Ana})",
            $"10:09:00 Launching shared app 3 : using preferred owner {Bia}",
            $"10:07:00 Shared lock for app 4 changed : available owner 0, preferred owner {Ana}, current player {Bia}",
            "11:00:00 Client version: 1", Login("11:00:01", Ana),
            "11:05:00 Launching shared app 5 : using preferred owner 777", Login("11:30:00", Bia)); // duas contas
        _collector.Collect();
        var game = Assert.Single(Part("family")!.Items.Cast<FamilyPayload>());
        Assert.Equal(new FamilyPayload(3, At("10:06:00"), At("10:09:00")), game);
        Assert.Empty(Part("family", Bia)!.Items);
    }

    [Fact]
    public void Instalacao_e_desinstalacao_sem_contar_download_cancelado()
    {
        _folder.Content(
            "10:00:00 AppID 10 state changed : Update Required,Update Queued,Update Running,",
            "10:30:00 AppID 10 state changed : Fully Installed,Update Queued,",
            "10:30:00 AppID 10 state changed : Fully Installed,",
            "11:00:00 AppID 20 state changed : Fully Installed,", // já estava instalado
            "11:01:00 AppID 20 state changed : Update Required,Fully Installed,Files Missing,Uninstalling,",
            "11:02:00 AppID 20 state changed : Uninstalled,",
            "11:02:00 AppID 20 finished uninstall (No Error)",
            "12:00:00 AppID 30 state changed : Update Required,Update Queued,", // cancelado
            "12:01:00 AppID 30 state changed : Update Required,Update Queued,Uninstalling,",
            "12:02:00 AppID 30 state changed : Uninstalled,",
            "12:02:00 AppID 30 finished uninstall (No Error)");
        Assert.Equal([new(20, false, At("11:02:00")), new(10, true, At("10:30:00"))], Events());
    }

    [Fact]
    public void Troca_do_registro_pela_Steam_nao_repete_nem_perde_instalacoes()
    {
        _folder.Content("10:00:00 AppID 10 state changed : Update Required,", "10:30:00 AppID 10 state changed : Fully Installed,");
        Assert.Single(Events());
        // Linhas novas chegam e, antes da próxima leitura, a Steam troca o arquivo.
        _folder.Content("11:00:00 AppID 10 finished uninstall (No Error)");
        File.Move(_folder.Steam.Log("content_log.txt"), _folder.Steam.Log("content_log.previous.txt"));
        _folder.Content("12:00:00 AppID 10 state changed : Update Required,", "12:30:00 AppID 10 state changed : Fully Installed,");
        Assert.Equal([At("12:30:00"), At("11:00:00"), At("10:30:00")], Events().Select(item => item.Time));
        Assert.Equal(3, Events().Count);
    }

    [Fact]
    public void Horas_vem_so_da_conta_conectada_e_desconhecido_nao_vira_zero()
    {
        void Config(uint account, string apps) => _folder.Write($"userdata/{account}/config/localconfig.vdf",
            "\"UserLocalConfigStore\" { \"friends\" { \"nome\" \"segredo\" } \"Software\" { \"Valve\" { \"Steam\" { \"apps\" { " + apps + " } } } } }");
        Config(Ana, "\"10\" { \"Playtime\" \"90\" \"LastPlayed\" \"1700000000\" } \"20\" { \"LastPlayed\" \"1700000001\" } \"30\" { \"cloud\" \"1\" } \"40\" { \"Playtime\" \"5\" \"LastPlayed\" \"0\" }");
        Config(Bia, "\"99\" { \"Playtime\" \"1\" }");
        var part = Part("totals")!;
        Assert.Equal([new TotalPayload(10, 90, 1700000000), new TotalPayload(20, null, 1700000001), new TotalPayload(40, 5, null)],
            part.Items.Cast<TotalPayload>());
        Assert.DoesNotContain("segredo", JsonSerializer.Serialize(part.Items));
        Assert.Null(Part("totals", 555));
    }

    [Fact]
    public void Oficina_deixa_de_fora_itens_de_outra_conta_e_retira_os_removidos()
    {
        void Workshop(string installed) => _folder.Write("steamapps/workshop/appworkshop_10.acf",
            "\"AppWorkshop\" { \"appid\" \"10\" \"WorkshopItemsInstalled\" { " + installed + " } \"WorkshopItemDetails\" { "
            + $"\"1\" {{ \"subscribedby\" \"{Ana}\" }} \"2\" {{ \"subscribedby\" \"{Bia}\" }} \"3\" {{ \"manifest\" \"-1\" }} }} }}");
        _folder.Libraries(".");
        Workshop("\"1\" { \"size\" \"5\" \"timeupdated\" \"1700000000\" } \"2\" { \"size\" \"5\" } \"3\" { \"size\" \"5\" }");
        var part = Part("workshop:10")!;
        Assert.Equal([new WorkshopPayload("1", 1700000000, true), new WorkshopPayload("3", null, false)],
            part.Items.Cast<WorkshopPayload>());

        _store.MarkPart(part);
        File.Delete(Path.Combine(_folder.Path, "steamapps", "workshop", "appworkshop_10.acf"));
        Assert.Empty(Part("workshop:10")!.Items);
    }
}
