using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using GameHub.Collector.Sessions;

namespace GameHub.Collector.Sync;

/// <summary>Tudo o que sai do computador sobre uma sessão. Qualquer campo novo aqui exige decisão.</summary>
public sealed record SessionPayload(
    uint AppId, string? Name, long StartedAt, long EndedAt, string Source, bool EndApprox)
{
    public static SessionPayload From(PendingSession item, IReadOnlyDictionary<uint, string> names) => new(
        item.Session.AppId, names.GetValueOrDefault(item.Session.AppId), item.Session.Start, item.Session.End,
        item.Live ? "live" : "history", item.Session.EndApprox);
}

public sealed record DeviceCredentials(string Token, string SteamId);

public enum SyncResult { Ok, Retry, Disconnected }

public sealed class ApiClient(HttpClient http)
{
    private sealed record PairingRequest(string Code, string Verifier);
    private sealed record SyncRequest(string SteamId, IReadOnlyList<SessionPayload> Sessions);

    /// <summary>Endereço do site. HTTPS é obrigatório; HTTP só vale para testes neste computador.</summary>
    public static HttpClient CreateHttp(string address)
    {
        var uri = new Uri(address);
        if (uri.Scheme != Uri.UriSchemeHttps && !uri.IsLoopback)
            throw new InvalidOperationException("O endereço do site precisa usar HTTPS.");
        // Sem redirecionamento: o token nunca segue para outro endereço.
        var http = new HttpClient(new SocketsHttpHandler { AllowAutoRedirect = false })
        {
            BaseAddress = uri,
            Timeout = TimeSpan.FromSeconds(30),
        };
        http.DefaultRequestHeaders.UserAgent.ParseAdd("GameHubColetor");
        return http;
    }

    public async Task<DeviceCredentials> FinishPairing(string code, string verifier, CancellationToken stop)
    {
        using var response = await http.PostAsJsonAsync("/api/pairing/token", new PairingRequest(code, verifier), stop);
        response.EnsureSuccessStatusCode();
        return await response.Content.ReadFromJsonAsync<DeviceCredentials>(stop)
            ?? throw new HttpRequestException("Resposta vazia.");
    }

    public async Task<SyncResult> Send(DeviceCredentials device, IReadOnlyList<SessionPayload> sessions, CancellationToken stop)
    {
        using var request = new HttpRequestMessage(HttpMethod.Post, "/api/sync/sessions")
        {
            Content = JsonContent.Create(new SyncRequest(device.SteamId, sessions)),
        };
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", device.Token);
        // O tamanho precisa ir no cabeçalho para o servidor recusar excessos antes de ler.
        await request.Content.LoadIntoBufferAsync(stop);
        try
        {
            using var response = await http.SendAsync(request, stop);
            if (response.IsSuccessStatusCode) return SyncResult.Ok;
            Log.Write($"Envio recusado: {(int)response.StatusCode}");
            return response.StatusCode is HttpStatusCode.Unauthorized or HttpStatusCode.Conflict
                ? SyncResult.Disconnected : SyncResult.Retry;
        }
        catch (Exception error) when (error is HttpRequestException
            || (error is OperationCanceledException && !stop.IsCancellationRequested))
        {
            return SyncResult.Retry; // Sem internet: a fila continua guardada.
        }
    }
}
