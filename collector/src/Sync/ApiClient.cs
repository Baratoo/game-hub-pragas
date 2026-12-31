using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using GameHub.Collector.Library;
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

// O mesmo vale para os dados da biblioteca (docs/DECISIONS.md, D-022).
public sealed record InstalledPayload(uint AppId, string? Name, long SizeBytes, long? UpdatedAt, string? License);
public sealed record TotalPayload(uint AppId, long? Minutes, long? LastPlayedAt);
public sealed record FamilyPayload(uint AppId, long FirstUsedAt, long LastUsedAt);
public sealed record InstallEventPayload(uint AppId, string Kind, long At);
public sealed record WorkshopPayload(string ItemId, long? UpdatedAt, bool Subscribed);

public sealed record DeviceCredentials(string Token, string SteamId);

/// <summary>Rejected: o site entendeu e não aceitou; repetir igual não adianta. Unsupported: o site ainda não tem essa rota.</summary>
public enum SyncResult { Ok, Retry, Disconnected, Rejected, Unsupported }

/// <param name="version">Versão deste programa, para o site saber o que ele já consegue enviar.</param>
public sealed class ApiClient(HttpClient http, string? version = null)
{
    public string? Version => version;

    private sealed record PairingRequest(string Code, string Verifier);
    private sealed record SyncRequest(string SteamId, IReadOnlyList<SessionPayload> Sessions);

    private sealed record LocalRequest(string SteamId, string Computer, string Part, uint? AppId, IReadOnlyList<object> Items);

    /// <summary>Endereço do site. HTTPS é obrigatório; HTTP só vale para testes neste computador.</summary>
    public static HttpClient CreateHttp(string address, string? version = null)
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
        http.DefaultRequestHeaders.UserAgent.ParseAdd(version is null ? "GameHubColetor" : $"GameHubColetor/{version}");
        return http;
    }

    public async Task<DeviceCredentials> FinishPairing(string code, string verifier, CancellationToken stop)
    {
        using var response = await http.PostAsJsonAsync("/api/pairing/token", new PairingRequest(code, verifier), stop);
        response.EnsureSuccessStatusCode();
        return await response.Content.ReadFromJsonAsync<DeviceCredentials>(stop)
            ?? throw new HttpRequestException("Resposta vazia.");
    }

    public Task<SyncResult> Send(DeviceCredentials device, IReadOnlyList<SessionPayload> sessions, CancellationToken stop) =>
        Post(device, "/api/sync/sessions", JsonContent.Create(new SyncRequest(device.SteamId, sessions)), stop);

    public Task<SyncResult> Send(DeviceCredentials device, string computer, LocalPart part, CancellationToken stop) =>
        Post(device, "/api/sync/local",
            JsonContent.Create(new LocalRequest(device.SteamId, computer, part.Part, part.AppId, part.Items)), stop);

    private async Task<SyncResult> Post(DeviceCredentials device, string path, HttpContent content, CancellationToken stop)
    {
        using var request = new HttpRequestMessage(HttpMethod.Post, path) { Content = content };
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", device.Token);
        // O tamanho precisa ir no cabeçalho para o servidor recusar excessos antes de ler.
        await request.Content.LoadIntoBufferAsync(stop);
        try
        {
            using var response = await http.SendAsync(request, stop);
            if (response.IsSuccessStatusCode) return SyncResult.Ok;
            Log.Write($"Envio recusado: {(int)response.StatusCode}");
            return response.StatusCode switch
            {
                HttpStatusCode.Unauthorized or HttpStatusCode.Conflict => SyncResult.Disconnected,
                HttpStatusCode.BadRequest or HttpStatusCode.RequestEntityTooLarge => SyncResult.Rejected,
                HttpStatusCode.NotFound => SyncResult.Unsupported,
                _ => SyncResult.Retry,
            };
        }
        catch (Exception error) when (error is HttpRequestException
            || (error is OperationCanceledException && !stop.IsCancellationRequested))
        {
            return SyncResult.Retry; // Sem internet: a fila continua guardada.
        }
    }
}
