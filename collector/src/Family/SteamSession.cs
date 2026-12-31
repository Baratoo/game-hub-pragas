using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Nodes;

namespace GameHub.Collector.Family;

/// <summary>Sessão própria do coletor, criada quando a pessoa aprova o QR Code. O token nunca sai deste computador.</summary>
public sealed record SteamLogin(string SteamId, string RefreshToken)
{
    // Um registro comum mostraria o token ao virar texto.
    public override string ToString() => nameof(SteamLogin);
}

public sealed record QrChallenge(string ClientId, string RequestId, string Url, TimeSpan Interval);

/// <summary>A Steam não aceita mais a sessão: só um novo QR Code resolve.</summary>
public sealed class SessionExpired() : Exception("A sessão da Steam terminou.");

/// <summary>
/// Entrada na Steam por QR Code, como faz o site dela (docs/RESEARCH.md). Usa a sessão do tipo navegador:
/// vale só para páginas e consultas, não abre o cliente nem aprova outros aparelhos.
/// </summary>
public sealed class SteamSession(HttpClient http)
{
    private const string Auth = "https://api.steampowered.com/IAuthenticationService/";
    private const string DeviceName = "Game Hub Pragas";
    private const int WebBrowser = 2;

    /// <summary>Sem cookies guardados e sem redirecionamento: nada da sessão segue para outro endereço.</summary>
    public static HttpClient CreateHttp() => new(new SocketsHttpHandler { AllowAutoRedirect = false, UseCookies = false })
    {
        Timeout = TimeSpan.FromSeconds(30),
        MaxResponseContentBufferSize = 32 * 1024 * 1024,
    };

    public async Task<QrChallenge> Begin(CancellationToken stop)
    {
        var answer = await Call("BeginAuthSessionViaQR", new
        {
            device_friendly_name = DeviceName,
            platform_type = WebBrowser,
            device_details = new { device_friendly_name = DeviceName, platform_type = WebBrowser },
            website_id = "Community",
        }, stop);
        return new(Text(answer, "client_id")!, Text(answer, "request_id")!, Text(answer, "challenge_url")!,
            TimeSpan.FromSeconds(answer["interval"]?.GetValue<double>() ?? 5));
    }

    /// <returns>A sessão aprovada, ou o QR Code que vale agora: a Steam o troca de tempos em tempos.</returns>
    public async Task<(SteamLogin? Login, QrChallenge Challenge)> Poll(QrChallenge challenge, CancellationToken stop)
    {
        var answer = await Call("PollAuthSessionStatus",
            new { client_id = challenge.ClientId, request_id = challenge.RequestId }, stop);
        if (Text(answer, "refresh_token") is { Length: > 0 } token && Subject(token) is { } steamId)
            return (new(steamId, token), challenge);
        return (null, challenge with
        {
            ClientId = Text(answer, "new_client_id") ?? challenge.ClientId,
            Url = Text(answer, "new_challenge_url") ?? challenge.Url,
        });
    }

    /// <summary>Token de curta duração, pedido do mesmo jeito que o site da Steam ao abrir uma página.</summary>
    public async Task<string> AccessToken(SteamLogin login, CancellationToken stop)
    {
        var finalize = await Form("https://login.steampowered.com/jwt/finalizelogin", new()
        {
            ["nonce"] = login.RefreshToken,
            ["sessionid"] = Convert.ToHexStringLower(System.Security.Cryptography.RandomNumberGenerator.GetBytes(12)),
            ["redir"] = "https://steamcommunity.com/login/home/?goto=",
        }, stop);
        JsonNode? answer;
        using (finalize)
        {
            finalize.EnsureSuccessStatusCode();
            answer = JsonNode.Parse(await finalize.Content.ReadAsStringAsync(stop));
        }
        if (answer?["transfer_info"] is not JsonArray transfers)
        {
            // A Steam responde 200 com o código do erro; só os de acesso pedem um novo QR Code.
            if (answer?["error"]?.ToString() is "5" or "8" or "15" or "26" or "27" or "43" or "84") throw new SessionExpired();
            throw new HttpRequestException("A Steam não concluiu a entrada.");
        }
        var target = transfers.FirstOrDefault(item => item?["url"]?.ToString()
                .StartsWith("https://store.steampowered.com/", StringComparison.Ordinal) == true)
            ?? throw new HttpRequestException("A Steam mudou a entrada.");
        var fields = target["params"]!.AsObject().ToDictionary(item => item.Key, item => item.Value!.ToString());
        fields["steamID"] = login.SteamId;
        using var set = await Form(target["url"]!.ToString(), fields, stop);
        set.EnsureSuccessStatusCode();
        var cookies = set.Headers.TryGetValues("Set-Cookie", out var values) ? values : [];
        var cookie = cookies.FirstOrDefault(item => item.StartsWith("steamLoginSecure=", StringComparison.Ordinal))
            ?? throw new HttpRequestException("A Steam não devolveu a sessão.");
        return Uri.UnescapeDataString(cookie.Split(';')[0]["steamLoginSecure=".Length..]).Split("||")[^1];
    }

    /// <summary>Quem entrou, segundo o próprio token. Serve só para comparar com a conta do site.</summary>
    public static string? Subject(string token)
    {
        try
        {
            var body = System.Buffers.Text.Base64Url.DecodeFromChars(token.Split('.')[1]);
            return JsonNode.Parse(body)?["sub"]?.ToString();
        }
        catch (Exception error) when (error is FormatException or JsonException or IndexOutOfRangeException)
        {
            return null;
        }
    }

    private async Task<HttpResponseMessage> Form(string url, Dictionary<string, string> fields, CancellationToken stop)
    {
        using var request = new HttpRequestMessage(HttpMethod.Post, url) { Content = new FormUrlEncodedContent(fields) };
        request.Headers.Add("Origin", "https://steamcommunity.com");
        request.Headers.Referrer = new("https://steamcommunity.com/");
        return await http.SendAsync(request, stop);
    }

    private async Task<JsonObject> Call(string method, object input, CancellationToken stop)
    {
        using var response = await http.PostAsync($"{Auth}{method}/v1/",
            new FormUrlEncodedContent([new("input_json", JsonSerializer.Serialize(input))]), stop);
        response.EnsureSuccessStatusCode();
        // O código 1 é "certo"; 9 e 27 são pedido vencido, que recomeça com outro QR Code.
        if (response.Headers.TryGetValues("x-eresult", out var codes) && codes.First() is var code and not "1")
            throw code is "9" or "27" ? new SessionExpired() : new HttpRequestException($"A Steam respondeu {code}.");
        var body = await response.Content.ReadFromJsonAsync<JsonObject>(stop);
        return body?["response"] as JsonObject ?? throw new HttpRequestException("Resposta vazia.");
    }

    private static string? Text(JsonObject answer, string name) => answer[name]?.ToString();
}
