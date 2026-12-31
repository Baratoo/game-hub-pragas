using System.Security.Cryptography;
using System.Text.Json;

namespace GameHub.Collector.Sync;

/// <summary>Guarda o token cifrado pelo Windows (DPAPI): só este usuário, neste computador, consegue abrir.</summary>
public sealed class DeviceVault(Store store)
{
    private const string Key = "device";

    public DeviceCredentials? Load()
    {
        if (store.Get<byte[]>(Key) is not { } encrypted) return null;
        try
        {
            var plain = ProtectedData.Unprotect(encrypted, null, DataProtectionScope.CurrentUser);
            return JsonSerializer.Deserialize<DeviceCredentials>(plain);
        }
        catch (Exception error) when (error is CryptographicException or JsonException)
        {
            return null; // Banco copiado de outro computador: basta conectar de novo.
        }
    }

    public void Save(DeviceCredentials device) => store.Set(Key,
        ProtectedData.Protect(JsonSerializer.SerializeToUtf8Bytes(device), null, DataProtectionScope.CurrentUser));

    public void Clear() => store.Remove(Key);
}
