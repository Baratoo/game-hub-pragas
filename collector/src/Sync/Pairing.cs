using System.Net;
using System.Net.Sockets;
using System.Security.Cryptography;
using System.Text;
using System.Web;

namespace GameHub.Collector.Sync;

/// <summary>
/// Conecta o coletor pelo navegador (mesmo desenho do PKCE, RFC 7636 e RFC 8252): a pessoa confirma
/// no site e um código de uso único volta para este programa, que só atende este computador.
/// </summary>
public static class Pairing
{
    public static async Task<DeviceCredentials> Run(
        string site, ApiClient api, Action<string> openBrowser, CancellationToken stop)
    {
        var verifier = Token();
        var state = Token();
        using var listener = new TcpListener(IPAddress.Loopback, 0);
        listener.Start();
        var port = ((IPEndPoint)listener.LocalEndpoint).Port;
        openBrowser($"{site.TrimEnd('/')}/conectar?porta={port}&desafio={Hash(verifier)}&estado={state}");

        while (true)
        {
            using var client = await listener.AcceptTcpClientAsync(stop);
            try
            {
                using var limit = CancellationTokenSource.CreateLinkedTokenSource(stop);
                limit.CancelAfter(TimeSpan.FromSeconds(10));
                await using var stream = client.GetStream();
                var code = ReadCode(await ReadRequestLine(stream, limit.Token), state);
                if (code is null)
                {
                    await Reply(stream, "404 Not Found", "Endereço desconhecido.", limit.Token);
                    continue;
                }
                try
                {
                    var device = await api.FinishPairing(code, verifier, stop);
                    await Reply(stream, "200 OK", "Computador conectado. Pode fechar esta página.", limit.Token);
                    return device;
                }
                catch (HttpRequestException)
                {
                    await Reply(stream, "200 OK", "Não foi possível conectar. Abra o coletor e tente de novo.", limit.Token);
                    throw;
                }
            }
            catch (Exception error) when (error is IOException or SocketException
                || (error is OperationCanceledException && !stop.IsCancellationRequested))
            {
                // Conexão incompleta, comum em navegadores: continua esperando a confirmação.
            }
        }
    }

    public static string? ReadCode(string requestLine, string state)
    {
        var parts = requestLine.Split(' ');
        if (parts.Length != 3 || parts[0] != "GET" || !parts[1].StartsWith("/?", StringComparison.Ordinal)) return null;
        var query = HttpUtility.ParseQueryString(parts[1][2..]);
        var valid = CryptographicOperations.FixedTimeEquals(
            Encoding.UTF8.GetBytes(query["estado"] ?? ""), Encoding.UTF8.GetBytes(state));
        return valid && query["codigo"] is { Length: > 0 and <= 100 } code ? code : null;
    }

    private static async Task<string> ReadRequestLine(NetworkStream stream, CancellationToken stop)
    {
        var buffer = new byte[4096];
        var length = 0;
        while (length < buffer.Length)
        {
            var read = await stream.ReadAsync(buffer.AsMemory(length), stop);
            if (read == 0) break;
            length += read;
            var end = Array.IndexOf(buffer, (byte)'\r', 0, length);
            if (end >= 0) return Encoding.ASCII.GetString(buffer, 0, end);
        }
        return "";
    }

    private static async Task Reply(NetworkStream stream, string status, string message, CancellationToken stop)
    {
        var body = Encoding.UTF8.GetBytes(
            "<!doctype html><html lang=\"pt-BR\"><meta charset=\"utf-8\"><title>Game Hub Pragas</title>"
            + "<style>body{background:#120c0d;color:#faf8f8;font:1.5rem system-ui;padding:3rem}</style>"
            + $"<p>{message}</p></html>");
        var head = Encoding.ASCII.GetBytes(
            $"HTTP/1.1 {status}\r\nContent-Type: text/html; charset=utf-8\r\nContent-Length: {body.Length}\r\n"
            + "Cache-Control: no-store\r\nReferrer-Policy: no-referrer\r\nConnection: close\r\n\r\n");
        await stream.WriteAsync(head, stop);
        await stream.WriteAsync(body, stop);
    }

    private static string Token() => Encode(RandomNumberGenerator.GetBytes(32));
    public static string Hash(string text) => Encode(SHA256.HashData(Encoding.UTF8.GetBytes(text)));
    private static string Encode(byte[] bytes) => System.Buffers.Text.Base64Url.EncodeToString(bytes);
}
