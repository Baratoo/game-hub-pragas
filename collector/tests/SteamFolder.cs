using GameHub.Collector.Steam;

namespace GameHub.Collector.Tests;

/// <summary>Pasta temporária que imita a da Steam. Só contas e jogos fictícios.</summary>
public sealed class SteamFolder : IDisposable
{
    public const uint Ana = 1001;
    public const uint Bia = 2002;

    // Fuso sem horário de verão: a hora escrita no registro é a hora UTC.
    public static readonly TimeZoneInfo Zone = TimeZoneInfo.Utc;

    public string Path { get; } = Directory.CreateTempSubdirectory("gamehub-teste-").FullName;
    public SteamInstall Steam => new(Path);
    public string DatabasePath => System.IO.Path.Combine(Path, "coletor.db");

    public SteamFolder() => Directory.CreateDirectory(System.IO.Path.Combine(Path, "logs"));

    public static long At(string time) =>
        DateTimeOffset.Parse($"2026-05-03 {time}+00:00", System.Globalization.CultureInfo.InvariantCulture).ToUnixTimeSeconds();

    public SteamFolder Game(params string[] lines) => Append("gameprocess_log.txt", lines);
    public SteamFolder LoggedIn(string time, uint account) => Append("connection_log.txt",
        [$"{time} [Logged On, 0, 0] [U:1:{account}] RecvMsgClientLogOnResponse() : processing complete"]);

    public SteamFolder Content(params string[] lines) => Append("content_log.txt", lines);
    public SteamFolder Family(params string[] lines) => Append("librarysharing_log.txt", lines);

    public static string SteamId(uint account) => (GameHub.Collector.Steam.SteamInstall.AccountBase + account).ToString();

    /// <summary>Declara as bibliotecas. "." é a própria pasta da Steam.</summary>
    public SteamFolder Libraries(params string[] folders)
    {
        var items = folders.Select((folder, i) => $"\"{i}\" {{ \"path\" \"{Library(folder).Replace("\\", "\\\\")}\" }}");
        Write("steamapps/libraryfolders.vdf", $"\"libraryfolders\" {{ {string.Join(' ', items)} }}");
        return this;
    }

    public string Library(string folder) => System.IO.Path.GetFullPath(System.IO.Path.Combine(Path, folder));

    public SteamFolder Installed(uint app, uint owner = Ana, string library = ".", int flags = 4)
    {
        Write($"{library}/steamapps/appmanifest_{app}.acf",
            $"\"AppState\" {{ \"appid\" \"{app}\" \"name\" \"Jogo {app}\" \"StateFlags\" \"{flags}\" \"SizeOnDisk\" \"5000\" \"LastUpdated\" \"0\" \"LastOwner\" \"{SteamId(owner)}\" }}");
        return this;
    }

    private SteamFolder Append(string file, string[] lines)
    {
        File.AppendAllLines(Steam.Log(file), lines.Select(line => $"[2026-05-03 {line[..8]}]{line[8..]}"));
        return this;
    }

    public void Write(string relative, string text)
    {
        var file = System.IO.Path.Combine(Path, relative);
        Directory.CreateDirectory(System.IO.Path.GetDirectoryName(file)!);
        File.WriteAllText(file, text);
    }

    public void Dispose() => Directory.Delete(Path, recursive: true);
}
