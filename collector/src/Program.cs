using System.Diagnostics;
using System.Reflection;
using GameHub.Collector;
using GameHub.Collector.App;
using GameHub.Collector.Family;
using GameHub.Collector.Steam;
using GameHub.Collector.Sync;

internal static class Program
{
    [STAThread]
    private static void Main(string[] args)
    {
        ApplicationConfiguration.Initialize();
        Directory.CreateDirectory(Installer.DataFolder);
        Log.File = Path.Combine(Installer.DataFolder, "coletor.log");
        try
        {
            var asked = args.Any(Installer.IsUpdateLink);
            if (asked && SingleInstance.AskForUpdate()) return;
            if (args.Contains("--desinstalar")) Installer.Uninstall();
            else if (Installer.IsInstalled || args.Contains("--sem-instalar")) RunTray(asked);
            else
            {
                SingleInstance.CloseOther();
                Installer.Install();
            }
        }
        catch (Exception error)
        {
            Log.Write($"Falha ao abrir: {error}");
            // Atualização sozinha não interrompe ninguém: a versão antiga já voltou a rodar.
            if (args.Contains("--atualizar")) return;
            MessageBox.Show("O coletor não conseguiu abrir. Os detalhes estão em:\n" + Log.File, "Game Hub Pragas");
        }
    }

    private static void RunTray(bool updateNow)
    {
        using var instance = SingleInstance.TryAcquire(TimeSpan.Zero);
        if (instance is null) return;
        var site = SiteAddress();
        using var store = Store.Open(Path.Combine(Installer.DataFolder, "coletor.db"));
        using var http = ApiClient.CreateHttp(site, Installer.Version);
        var api = new ApiClient(http, Installer.Version);
        using var steamHttp = SteamSession.CreateHttp();
        var steam = new SteamSession(steamHttp);
        var family = new FamilySync(store, steam, new FamilyClient(steamHttp), TimeProvider.System);
        var engine = new Engine(store, api, SteamInstall.Find, SteamInstall.ActiveAccount, TimeProvider.System, family);
        using var updateHttp = Updater.CreateHttp();
        var updater = new Updater(updateHttp, Version.Parse(Installer.Version), Path.Combine(Installer.DataFolder, "atualizacao"),
            TimeProvider.System, file => FileVersionInfo.GetVersionInfo(file).ProductVersion);
        SynchronizationContext.SetSynchronizationContext(new WindowsFormsSynchronizationContext());
        using var tray = new Tray(engine, api, steam, updater, site);
        instance.OnCloseRequested(tray.RequestQuit);
        instance.OnUpdateRequested(tray.RequestUpdate);
        if (updateNow) tray.RequestUpdate();
        Application.Run(tray);
    }

    /// <summary>Gravado na compilação. A variável só serve para testar com o servidor local.</summary>
    private static string SiteAddress() =>
        Environment.GetEnvironmentVariable("GAMEHUB_SITE")
        ?? Assembly.GetExecutingAssembly().GetCustomAttributes<AssemblyMetadataAttribute>()
            .First(item => item.Key == "Site").Value!;
}
