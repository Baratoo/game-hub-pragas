using System.Globalization;
using System.Text.Json;
using System.Text.RegularExpressions;
using GameHub.Collector.Library;
using GameHub.Collector.Sync;

namespace GameHub.Collector.Family;

// O que sai do computador sobre a família (docs/DECISIONS.md, D-031). O token nunca faz parte.
public sealed record FamilyMemberPayload(string SteamId, long? JoinedAt);
public sealed record FamilyGroupPayload(string Id, string Name, long ObservedAt, IReadOnlyList<FamilyMemberPayload> Members);
public sealed record FamilyAppPayload(uint AppId, string Name, string? Capsule, IReadOnlyList<string> Owners, int Excluded);

/// <summary>Lê a família pela API interna da Steam, a mesma que o cliente usa. Só consulta, nunca altera.</summary>
public sealed partial class FamilyClient(HttpClient http)
{
    private const string Service = "https://api.steampowered.com/IFamilyGroupsService/";
    private const int Game = 1, Program = 2, FreeGame = 3;
    private const int MaxApps = 5000;

    /// <returns>As três partes que o site recebe. Sem família, só a primeira, vazia.</returns>
    public async Task<List<LocalPart>> Read(string steamId, string accessToken, DateTimeOffset now, CancellationToken stop)
    {
        var group = await Get("GetFamilyGroupForUser", accessToken,
            $"steamid={steamId}&include_family_group_response=true", stop);
        if (group.TryGetProperty("is_not_member_of_any_group", out var alone) && alone.GetBoolean())
            return [new("steamFamily", null, [])];

        var id = group.GetProperty("family_groupid").GetString()!;
        var family = group.GetProperty("family_group");
        var members = family.GetProperty("members").EnumerateArray()
            .Select(item => new FamilyMemberPayload(item.GetProperty("steamid").GetString()!, Time(item, "time_joined")))
            .OrderBy(item => item.SteamId, StringComparer.Ordinal).ToList();
        // Só o dia: tudo vai de novo uma vez por dia. O site sabe que a leitura continua funcionando e
        // se recupera sozinho, por exemplo de quem saiu da família e voltou.
        var today = new DateTimeOffset(now.UtcDateTime.Date, TimeSpan.Zero).ToUnixTimeSeconds();

        var library = await Get("GetSharedLibraryApps", accessToken,
            $"family_groupid={id}&steamid={steamId}&include_own=true&include_excluded=true&include_non_games=false&language=brazilian", stop);
        var apps = library.GetProperty("apps").EnumerateArray()
            // Ferramentas, demonstrações e trilhas não interessam; jogo gratuito não precisa ser emprestado.
            .Where(app => Number(app, "app_type") is Game or Program && Number(app, "exclude_reason") != FreeGame
                && app.GetProperty("name").GetString() is { Length: > 0 })
            .OrderBy(app => app.GetProperty("appid").GetUInt32()).Take(MaxApps).ToList();

        return
        [
            new("steamFamily", null,
                [new FamilyGroupPayload(id, Short(family.GetProperty("name").GetString() ?? ""), today, members)]),
            new("steamFamilyApps", null, [.. apps.Select(app => new FamilyAppPayload(
                app.GetProperty("appid").GetUInt32(), Short(app.GetProperty("name").GetString()!), Capsule(app),
                [.. app.GetProperty("owner_steamids").EnumerateArray().Select(owner => owner.GetString()!).Order(StringComparer.Ordinal)],
                (int)(Number(app, "exclude_reason") ?? 0)))], $"{today}:"),
            new("steamFamilyPlaytime", null, [.. apps
                .Select(app => new TotalPayload(app.GetProperty("appid").GetUInt32(), Number(app, "rt_playtime"), Time(app, "rt_last_played")))
                .Where(item => item.Minutes is not null || item.LastPlayedAt is not null)]),
        ];
    }

    private async Task<JsonElement> Get(string method, string accessToken, string query, CancellationToken stop)
    {
        // A Steam só aceita o token no endereço. Por isso o erro é refeito aqui: o original poderia citá-lo.
        using var response = await http.GetAsync($"{Service}{method}/v1/?access_token={Uri.EscapeDataString(accessToken)}&{query}", stop);
        if ((int)response.StatusCode is 401 or 403) throw new SessionExpired();
        if (!response.IsSuccessStatusCode) throw new HttpRequestException($"A Steam respondeu {(int)response.StatusCode}.");
        using var document = await JsonDocument.ParseAsync(await response.Content.ReadAsStreamAsync(stop), cancellationToken: stop);
        return document.RootElement.GetProperty("response").Clone();
    }

    private static long? Number(JsonElement item, string name) =>
        item.TryGetProperty(name, out var value) && value.TryGetInt64(out var number) ? number : null;

    /// <summary>Zero, para a Steam, é "sem data".</summary>
    private static long? Time(JsonElement item, string name) => Number(item, name) is > 1_063_324_800 and var time ? time : null;

    private static string Short(string text) => text.Length <= 200 ? text : text[..200];

    private static string? Capsule(JsonElement app) =>
        app.TryGetProperty("capsule_filename", out var file) && file.GetString() is { } name && Image().IsMatch(name) ? name : null;

    [GeneratedRegex(@"^([0-9a-f]{40}/)?[\w-]{1,80}\.(jpg|png)$", RegexOptions.ECMAScript)]
    private static partial Regex Image();
}
