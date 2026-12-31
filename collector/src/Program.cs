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
            if (args.Contains("--desinstalar")) Installer.Uninstall();
            else if (Installer.IsInstalled || args.Contains("--sem-instalar")) RunTray();
            else
            {
                SingleInstance.CloseOther();
                Installer.Install();
            }
        }
        catch (Exception error)
        {
            Log.Write($"Falha ao abrir: {error}");
            MessageBox.Show("O coletor não conseguiu abrir. Os detalhes estão em:\n" + Log.File, "Game Hub Pragas");
        }
    }

    private static void RunTray()
    {
        using var instance = SingleInstance.TryAcquire(TimeSpan.Zero);
        if (instance is null) return;
        var site = SiteAddress();
        using var store = Store.Open(Path.Combine(Installer.DataFolder, "coletor.db"));
        using var http = ApiClient.CreateHttp(site);
        var api = new ApiClient(http);
        using var steamHttp = SteamSession.CreateHttp();
        var steam = new SteamSession(steamHttp);
        var family = new FamilySync(store, steam, new FamilyClient(steamHttp), TimeProvider.System);
        var engine = new Engine(store, api, SteamInstall.Find, SteamInstall.ActiveAccount, TimeProvider.System, family);
        SynchronizationContext.SetSynchronizationContext(new WindowsFormsSynchronizationContext());
        using var tray = new Tray(engine, api, steam, site);
        instance.OnCloseRequested(tray.RequestQuit);
        Application.Run(tray);
    }

    /// <summary>Gravado na compilação. A variável só serve para testar com o servidor local.</summary>
    private static string SiteAddress() =>
        Environment.GetEnvironmentVariable("GAMEHUB_SITE")
        ?? Assembly.GetExecutingAssembly().GetCustomAttributes<AssemblyMetadataAttribute>()
            .First(item => item.Key == "Site").Value!;
}
