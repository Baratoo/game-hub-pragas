using System.Net.Http.Json;
using System.Security.Cryptography;
using System.Text.Json;
using System.Text.RegularExpressions;

namespace GameHub.Collector.App;

/// <param name="Hash">SHA-256 calculado pelo GitHub quando o arquivo foi publicado.</param>
public sealed record Release(Version Version, string Url, long Size, string Hash);

/// <summary>
/// Procura a versão publicada no GitHub do projeto, baixa e confere (D-033). Quem troca o programa é
/// o instalador do próprio arquivo baixado, o mesmo caminho de quem abre a versão nova à mão.
/// </summary>
public sealed partial class Updater(
    HttpClient http, Version current, string folder, TimeProvider clock, Func<string, string?> versionOf)
{
    private const string FileName = "GameHubColetor.exe";
    private const string Latest = "https://api.github.com/repos/Baratoo/game-hub-pragas/releases/latest";
    private const string Downloads = "https://github.com/Baratoo/game-hub-pragas/releases/download/";
    private const long MaxSize = 400_000_000;
    /// <summary>Versão que falhou não é baixada de novo a cada consulta: são mais de 100 MB.</summary>
    private static readonly TimeSpan RetryAfter = TimeSpan.FromDays(1);

    public static HttpClient CreateHttp()
    {
        var client = new HttpClient { Timeout = TimeSpan.FromMinutes(30) };
        client.DefaultRequestHeaders.UserAgent.ParseAdd("GameHubColetor"); // O GitHub exige um nome.
        return client;
    }

    /// <summary>Ao abrir: apaga o que sobrou da última troca. Devolve true se ela acabou de dar certo.</summary>
    public bool Finish()
    {
        if (!Directory.Exists(folder)) return false;
        var updated = File.Exists(Mark(current));
        try
        {
            foreach (var file in Directory.GetFiles(folder))
                if (updated || !file.EndsWith(".tentativa", StringComparison.Ordinal)) File.Delete(file);
        }
        catch (Exception error) when (error is IOException or UnauthorizedAccessException)
        {
            // O arquivo baixado pode ainda estar fechando. Fica para a próxima abertura.
        }
        return updated;
    }

    /// <summary>A versão publicada, se for mais nova que esta. Nunca volta para uma anterior.</summary>
    /// <param name="insist">A pessoa pediu: ignora a espera depois de uma falha.</param>
    public async Task<Release?> Find(bool insist, CancellationToken stop)
    {
        var found = Read(await http.GetFromJsonAsync<JsonElement>(Latest, stop));
        if (found is null || found.Version <= current) return null;
        var mark = Mark(found.Version);
        var waiting = File.Exists(mark) && clock.GetUtcNow() - File.GetLastWriteTimeUtc(mark) < RetryAfter;
        return waiting && !insist ? null : found;
    }

    private static Release? Read(JsonElement release)
    {
        if (!TagPattern().IsMatch(release.GetProperty("tag_name").GetString() ?? "")) return null;
        foreach (var asset in release.GetProperty("assets").EnumerateArray())
        {
            if (asset.GetProperty("name").GetString() != FileName) continue;
            var url = asset.GetProperty("browser_download_url").GetString() ?? "";
            var size = asset.GetProperty("size").GetInt64();
            var hash = HashPattern().Match(asset.GetProperty("digest").GetString() ?? "");
            if (!hash.Success || size is <= 0 or > MaxSize || !url.StartsWith(Downloads, StringComparison.Ordinal)) return null;
            return new(Version.Parse(release.GetProperty("tag_name").GetString()![1..]), url, size, hash.Groups[1].Value);
        }
        return null;
    }

    /// <summary>Baixa e só devolve o arquivo se o conteúdo e a versão forem exatamente os publicados.</summary>
    public async Task<string> Download(Release release, CancellationToken stop)
    {
        Directory.CreateDirectory(folder);
        var file = Path.Combine(folder, FileName);
        var matches = false;
        using (var response = await http.GetAsync(release.Url, HttpCompletionOption.ResponseHeadersRead, stop))
        {
            response.EnsureSuccessStatusCode();
            await using var source = await response.Content.ReadAsStreamAsync(stop);
            await using var target = File.Create(file);
            using var hash = IncrementalHash.CreateHash(HashAlgorithmName.SHA256);
            var buffer = new byte[81920];
            long total = 0;
            int read;
            while ((read = await source.ReadAsync(buffer, stop)) > 0 && (total += read) <= release.Size)
            {
                hash.AppendData(buffer, 0, read);
                await target.WriteAsync(buffer.AsMemory(0, read), stop);
            }
            matches = total == release.Size && Convert.ToHexStringLower(hash.GetHashAndReset()) == release.Hash;
        }
        if (!matches) Refuse("o arquivo baixado não é igual ao publicado");
        if (versionOf(file)?.Split('+')[0] != release.Version.ToString()) Refuse("a versão do arquivo não é a anunciada");
        return file;

        void Refuse(string reason)
        {
            File.Delete(file);
            MarkTried(release);
            throw new InvalidDataException($"Atualização recusada: {reason}.");
        }
    }

    public void MarkTried(Release release)
    {
        Directory.CreateDirectory(folder);
        File.WriteAllText(Mark(release.Version), "");
        File.SetLastWriteTimeUtc(Mark(release.Version), clock.GetUtcNow().UtcDateTime);
    }

    private string Mark(Version version) => Path.Combine(folder, version + ".tentativa");

    [GeneratedRegex(@"^v\d{1,4}\.\d{1,4}\.\d{1,4}$")]
    private static partial Regex TagPattern();

    [GeneratedRegex("^sha256:([0-9a-f]{64})$")]
    private static partial Regex HashPattern();
}
