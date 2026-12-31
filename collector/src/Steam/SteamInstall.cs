using Microsoft.Win32;

namespace GameHub.Collector.Steam;

/// <param name="Owner">Conta dona da licença, ou null quando a Steam não informa.</param>
public sealed record InstalledApp(uint AppId, string? Name, long SizeBytes, long? UpdatedAt, uint? Owner, bool Ready, string File);

public sealed record PlayTime(uint AppId, long? Minutes, long? LastPlayedAt);

/// <param name="Subscriber">Conta que assinou o item, ou null quando a Steam não informa.</param>
public sealed record WorkshopItem(string ItemId, long? UpdatedAt, uint? Subscriber);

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

    /// <summary>Há um jogo da Steam aberto agora?</summary>
    public static bool IsPlaying() =>
        Registry.GetValue(@"HKEY_CURRENT_USER\Software\Valve\Steam", "RunningAppID", null) is int id && id != 0;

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

    /// <summary>
    /// Jogos de cada biblioteca. Uma biblioteca fora do ar (disco externo) ou um arquivo sendo gravado
    /// mantém o que se sabia antes: não é desinstalação.
    /// </summary>
    /// <returns>Null quando a lista de bibliotecas não pôde ser lida.</returns>
    public Dictionary<string, List<InstalledApp>>? ReadLibraries(IReadOnlyDictionary<string, List<InstalledApp>> known)
    {
        if (TryRead(LibraryList) is null) return null;
        var result = new Dictionary<string, List<InstalledApp>>();
        foreach (var library in Libraries())
        {
            var before = known.GetValueOrDefault(library) ?? [];
            try
            {
                result[library] = Directory.EnumerateFiles(Path.Combine(library, "steamapps"), "appmanifest_*.acf")
                    .Select(file => ReadManifest(file) ?? before.Find(app => app.File == Path.GetFileName(file)))
                    .OfType<InstalledApp>().Where(app => app.AppId != Sessions.SessionTracker.SteamworksShared)
                    .OrderBy(app => app.AppId).ToList();
            }
            catch (Exception error) when (error is IOException or UnauthorizedAccessException)
            {
                result[library] = before;
            }
        }
        return result;
    }

    private static InstalledApp? ReadManifest(string file)
    {
        var app = TryRead(file)?["AppState"];
        if (!uint.TryParse(app?["appid"]?.Value, out var id) || id is 0 or > int.MaxValue) return null;
        var name = app["name"]?.Value;
        var owner = long.TryParse(app["LastOwner"]?.Value, out var steamId) ? steamId - AccountBase : 0;
        _ = int.TryParse(app["StateFlags"]?.Value, out var flags);
        return new(id, string.IsNullOrEmpty(name) ? null : name[..Math.Min(name.Length, 200)],
            Math.Max(Number(app["SizeOnDisk"]) ?? 0, 0), Number(app["LastUpdated"]),
            owner is > 0 and <= uint.MaxValue ? (uint)owner : null, (flags & 4) != 0, Path.GetFileName(file));
    }

    /// <summary>Itens da Oficina instalados, por jogo. Null se algum arquivo não pôde ser lido agora.</summary>
    public Dictionary<uint, List<WorkshopItem>>? WorkshopItems()
    {
        if (TryRead(LibraryList) is null) return null;
        var games = new Dictionary<uint, Dictionary<string, WorkshopItem>>();
        foreach (var library in Libraries())
        {
            if (!Directory.Exists(Path.Combine(library, "steamapps"))) return null;
            var folder = Path.Combine(library, "steamapps", "workshop");
            if (!Directory.Exists(folder)) continue;
            foreach (var file in Directory.EnumerateFiles(folder, "appworkshop_*.acf"))
            {
                if (TryRead(file)?["AppWorkshop"] is not { } data) return null;
                if (!uint.TryParse(data["appid"]?.Value, out var app) || app is 0 or > int.MaxValue) continue;
                if (!games.TryGetValue(app, out var items)) games[app] = items = [];
                foreach (var (id, item) in data["WorkshopItemsInstalled"]?.Children ?? new Dictionary<string, Vdf>())
                {
                    if (!ulong.TryParse(id, out var number) || number == 0) continue;
                    var subscriber = uint.TryParse(data["WorkshopItemDetails"]?[id]?["subscribedby"]?.Value, out var account)
                        && account != 0 ? account : (uint?)null;
                    items[number.ToString()] = new(number.ToString(), Number(item["timeupdated"]), subscriber);
                }
            }
        }
        return games.ToDictionary(game => game.Key, game => game.Value.Values.ToList());
    }

    private static long? Number(Vdf? field) => long.TryParse(field?.Value, out var value) ? value : null;

    private string LibraryList => Path.Combine(Root, "steamapps", "libraryfolders.vdf");

    private IEnumerable<string> Libraries()
    {
        var folders = TryRead(LibraryList)?["libraryfolders"];
        var paths = folders?.Children.Values.Select(f => f["path"]?.Value).OfType<string>() ?? [];
        return paths.Append(Root).Select(Path.GetFullPath).Distinct(StringComparer.OrdinalIgnoreCase);
    }

    /// <summary>Minutos oficiais por jogo.</summary>
    public Dictionary<uint, long> OfficialMinutes(uint account) =>
        (PlayTimes(account) ?? []).Where(item => item.Minutes is not null)
            .ToDictionary(item => item.AppId, item => item.Minutes!.Value);

    /// <summary>
    /// Tempo total e última vez jogado. Lê só esses campos do arquivo da conta, que tem outros dados pessoais.
    /// </summary>
    public List<PlayTime>? PlayTimes(uint account)
    {
        var file = Path.Combine(Root, "userdata", account.ToString(), "config", "localconfig.vdf");
        var apps = TryRead(file)?["UserLocalConfigStore"]?["Software"]?["Valve"]?["Steam"]?["apps"];
        if (apps is null) return null;
        var times = new List<PlayTime>();
        foreach (var (key, app) in apps.Children)
            if (uint.TryParse(key, out var id) && id is > 0 and <= int.MaxValue)
                times.Add(new(id, Number(app["Playtime"]) is >= 0 and var minutes ? minutes : null, Number(app["LastPlayed"])));
        return times;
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
