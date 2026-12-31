using System.Security.Cryptography;
using System.Text.Json;
using GameHub.Collector.Library;

namespace GameHub.Collector.Family;

public enum FamilyStatus { NotConnected, Reading, UpToDate, Retrying, Expired, OtherAccount }

/// <summary>Guarda a sessão da Steam cifrada pelo Windows e relê a família sozinho, algumas vezes por dia.</summary>
public sealed class FamilySync(Store store, SteamSession session, FamilyClient client, TimeProvider clock)
{
    private const string Key = "steam-login";
    private static readonly TimeSpan Interval = TimeSpan.FromHours(6);
    private static readonly TimeSpan RetryInterval = TimeSpan.FromMinutes(30);

    private DateTimeOffset _next;

    public FamilyStatus Status { get; private set; } = store.Get<byte[]>(Key) is null ? FamilyStatus.NotConnected : FamilyStatus.Reading;
    public List<LocalPart> Parts { get; private set; } = [];

    public void Connect(SteamLogin login)
    {
        store.Set(Key, ProtectedData.Protect(JsonSerializer.SerializeToUtf8Bytes(login), null, DataProtectionScope.CurrentUser));
        (_next, Status) = (default, FamilyStatus.Reading);
    }

    public void Disconnect()
    {
        store.Remove(Key);
        (Parts, Status) = ([], FamilyStatus.NotConnected);
    }

    /// <summary>Quem chama não precisa tratar falhas: a leitura anterior continua valendo no site.</summary>
    public async Task Refresh(string steamId, CancellationToken stop)
    {
        if (clock.GetUtcNow() < _next || Load() is not { } login) return;
        if (login.SteamId != steamId)
        {
            Disconnect();
            Status = FamilyStatus.OtherAccount;
            return;
        }
        _next = clock.GetUtcNow() + RetryInterval;
        try
        {
            Parts = await client.Read(steamId, await session.AccessToken(login, stop), clock.GetUtcNow(), stop);
            (_next, Status) = (clock.GetUtcNow() + Interval, FamilyStatus.UpToDate);
        }
        catch (SessionExpired)
        {
            Log.Write("A sessão da Família Steam terminou: é preciso ler um novo QR Code.");
            Disconnect();
            Status = FamilyStatus.Expired;
        }
        catch (Exception error) when (!stop.IsCancellationRequested && error is not OutOfMemoryException)
        {
            // Só o tipo: a mensagem poderia trazer o endereço, que leva o token.
            if (Status != FamilyStatus.Retrying) Log.Write($"Falha ao ler a Família Steam: {error.GetType().Name}");
            Status = FamilyStatus.Retrying;
        }
    }

    private SteamLogin? Load()
    {
        if (store.Get<byte[]>(Key) is not { } encrypted) return null;
        try
        {
            return JsonSerializer.Deserialize<SteamLogin>(ProtectedData.Unprotect(encrypted, null, DataProtectionScope.CurrentUser));
        }
        catch (Exception error) when (error is CryptographicException or JsonException)
        {
            Disconnect(); // Banco copiado de outro computador.
            return null;
        }
    }
}
