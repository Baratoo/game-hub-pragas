using Microsoft.Win32;

namespace GameHub.Collector.Steam;

/// <summary>Arquivos e registro da Steam. Somente leitura.</summary>
public sealed class SteamInstall(string root)
{
    public const long AccountBase = 76561197960265728;

    public string Root { get; } = root;
    public string Log(string name) => Path.Combine(Root, "logs", name);

    public static SteamInstall? Find()
    {
        var path = Registry.GetValue(@"HKEY_CURRENT_USER\Software\Valve\Steam", "SteamPath", null) as string
            ?? Registry.GetValue(@"HKEY_LOCAL_MACHINE\SOFTWARE\WOW6432Node\Valve\Steam", "InstallPath", null) as string;
        return path is not null && Directory.Exists(path) ? new SteamInstall(Path.GetFullPath(path)) : null;
    }

    /// <summary>Conta aberta agora na Steam, ou null.</summary>
    public static uint? ActiveAccount()
    {
        var value = Registry.GetValue(@"HKEY_CURRENT_USER\Software\Valve\Steam\ActiveProcess", "ActiveUser", null);
        return value is int id && id != 0 ? unchecked((uint)id) : null;
    }

    /// <summary>Nomes dos jogos instalados, em todas as bibliotecas.</summary>
    public Dictionary<uint, string> InstalledNames()
    {
        var names = new Dictionary<uint, string>();
        foreach (var library in Libraries())
        {
            var folder = Path.Combine(library, "steamapps");
            if (!Directory.Exists(folder)) continue;
            foreach (var file in Directory.EnumerateFiles(folder, "appmanifest_*.acf"))
            {
                var app = TryRead(file)?["AppState"];
                if (uint.TryParse(app?["appid"]?.Value, out var id) && app?["name"]?.Value is { Length: > 0 } name)
                    names[id] = name;
            }
        }
        return names;
    }

    private IEnumerable<string> Libraries()
    {
        var folders = TryRead(Path.Combine(Root, "steamapps", "libraryfolders.vdf"))?["libraryfolders"];
        var paths = folders?.Children.Values.Select(f => f["path"]?.Value).OfType<string>() ?? [];
        return paths.Append(Root).Select(Path.GetFullPath).Distinct(StringComparer.OrdinalIgnoreCase);
    }

    /// <summary>Minutos oficiais por jogo. Lê só esse campo do arquivo da conta.</summary>
    public Dictionary<uint, long> OfficialMinutes(uint account)
    {
        var file = Path.Combine(Root, "userdata", account.ToString(), "config", "localconfig.vdf");
        var apps = TryRead(file)?["UserLocalConfigStore"]?["Software"]?["Valve"]?["Steam"]?["apps"];
        var minutes = new Dictionary<uint, long>();
        foreach (var (key, app) in apps?.Children ?? new Dictionary<string, Vdf>())
            if (uint.TryParse(key, out var id) && long.TryParse(app["Playtime"]?.Value, out var value))
                minutes[id] = value;
        return minutes;
    }

    private static Vdf? TryRead(string file)
    {
        try
        {
            return File.Exists(file) ? Vdf.Parse(SharedFile.ReadAllText(file)) : null;
        }
        catch (Exception error) when (error is IOException or FormatException or UnauthorizedAccessException)
        {
            return null; // A Steam pode estar gravando o arquivo; a próxima leitura resolve.
        }
    }
}
