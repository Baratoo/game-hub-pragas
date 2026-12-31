using System.Security.Cryptography;
using System.Text.Json;
using GameHub.Collector.Steam;
using GameHub.Collector.Sync;

namespace GameHub.Collector.Library;

/// <summary>Uma parte dos dados do computador, sempre completa. Só é enviada quando muda.</summary>
/// <param name="Version">Quando muda, a parte vai de novo mesmo com os itens iguais.</param>
public sealed record LocalPart(string Part, uint? AppId, IReadOnlyList<object> Items, string Version = "")
{
    public string Key => AppId is { } app ? $"{Part}:{app}" : Part;
    public string Hash { get; } = Version + Convert.ToHexString(SHA256.HashData(JsonSerializer.SerializeToUtf8Bytes(Items)));
}

/// <summary>Lê o que a Steam guarda sobre a biblioteca. Nunca altera nem abre arquivos de credenciais.</summary>
public sealed class LibraryCollector(Store store, SteamInstall steam, TimeZoneInfo zone)
{
    /// <summary>Limite do servidor por parte.</summary>
    private const int MaxItems = 5000;
    private const long SteamLaunch = 1_063_324_800; // 12/09/2003

    /// <summary>Guarda o que os registros contam, mesmo antes de conectar: a Steam os corta com o tempo.</summary>
    public void Collect()
    {
        var chunks = InstallLog.Files.Select(name => (Name: name, Chunk: LogReader.Read(steam.Log(name), Position(name)))).ToList();
        var family = FamilyChange();
        if (chunks.All(item => item.Chunk.Lines.Count == 0) && family is null) return;

        store.InTransaction(() =>
        {
            var state = store.Get<InstallState>("installs") ?? new();
            foreach (var (name, chunk) in chunks)
            {
                store.AddInstallEvents(InstallLog.Process(state, chunk.Lines, chunk.Restarted, zone));
                store.Set("log:" + name, chunk.Position);
            }
            store.Set("installs", state);
            if (family is not { } change) return;
            store.AddFamilyUses(FamilyLog.Parse(change.Lines, zone));
            store.Set("family-file", change.Signature);
        });
    }

    private LogPosition Position(string name) => store.Get<LogPosition>("log:" + name) ?? LogPosition.Start;

    /// <summary>Arquivo pequeno e que muda pouco: é relido inteiro para nunca perder a qual uso da Steam pertence.</summary>
    private (string[] Lines, string Signature)? FamilyChange()
    {
        var file = new FileInfo(steam.Log(FamilyLog.File));
        if (!file.Exists) return null;
        var signature = $"{file.Length}:{file.LastWriteTimeUtc.Ticks}";
        return signature == store.Get<string>("family-file") ? null
            : (SharedFile.ReadAllText(file.FullName).Split('\n').Select(line => line.TrimEnd('\r')).ToArray(), signature);
    }

    /// <summary>Tudo o que pode sair do computador, já limitado à conta conectada.</summary>
    /// <returns>Null para cada fonte que não pôde ser lida agora: melhor não enviar do que enviar vazio.</returns>
    public List<LocalPart> Parts(uint account)
    {
        var parts = new List<LocalPart>();
        var uses = store.FamilyUses(account);
        if (steam.ReadLibraries(store.Get<Dictionary<string, List<InstalledApp>>>("libraries") ?? []) is { } libraries)
        {
            store.Set("libraries", libraries);
            var lent = uses.Select(use => (use.AppId, use.Owner)).ToHashSet();
            parts.Add(new("installed", null, [.. libraries.Values.SelectMany(apps => apps)
                .Where(app => app.Ready).GroupBy(app => app.AppId).Select(group => group.First()).OrderBy(app => app.AppId)
                .Select(app => new InstalledPayload(app.AppId, app.Name, app.SizeBytes, Valid(app.UpdatedAt),
                    app.Owner == account ? "own" : app.Owner is { } owner && lent.Contains((app.AppId, owner)) ? "family" : null))]));
        }
        if (steam.PlayTimes(account) is { } times)
            parts.Add(new("totals", null, [.. times.OrderBy(item => item.AppId)
                .Select(item => new TotalPayload(item.AppId, item.Minutes, Valid(item.LastPlayedAt)))
                .Where(item => item.Minutes is not null || item.LastPlayedAt is not null).Take(MaxItems)]));
        parts.Add(new("family", null, [.. uses.GroupBy(use => use.AppId).OrderBy(group => group.Key)
            .Select(group => new FamilyPayload(group.Key, group.Min(use => use.Time), group.Max(use => use.Time)))]));
        parts.Add(new("events", null, [.. store.InstallEvents(MaxItems)
            .Select(item => new InstallEventPayload(item.AppId, item.Installed ? "installed" : "uninstalled", item.Time))]));
        if (steam.WorkshopItems() is { } workshop)
        {
            var games = workshop.ToDictionary(game => game.Key, game => game.Value
                // Item assinado só por outra conta deste computador não é desta pessoa.
                .Where(item => item.Subscriber is null || item.Subscriber == account)
                .OrderBy(item => item.ItemId, StringComparer.Ordinal).Take(MaxItems)
                .Select(item => (object)new WorkshopPayload(item.ItemId, Valid(item.UpdatedAt), item.Subscriber == account)).ToList());
            // Um jogo já enviado e que ficou sem itens precisa ir vazio, para sair do site.
            foreach (var app in store.SentWorkshopApps()) games.TryAdd(app, []);
            parts.AddRange(games.OrderBy(game => game.Key).Select(game => new LocalPart("workshop", game.Key, game.Value)));
        }
        return parts;
    }

    private static long? Valid(long? time) => time >= SteamLaunch ? time : null;
}
