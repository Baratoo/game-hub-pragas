using System.Text;

namespace GameHub.Collector.Steam;

/// <summary>Lê arquivos que a Steam mantém abertos, sem atrapalhar a gravação.</summary>
public static class SharedFile
{
    public static FileStream Open(string path) =>
        new(path, FileMode.Open, FileAccess.Read, FileShare.ReadWrite | FileShare.Delete);

    public static string ReadAllText(string path)
    {
        using var reader = new StreamReader(Open(path), Encoding.UTF8);
        return reader.ReadToEnd();
    }
}

/// <summary>Até onde um registro foi lido. Head identifica o arquivo pelo começo dele.</summary>
public sealed record LogPosition(long Offset, string Head)
{
    public static readonly LogPosition Start = new(0, "");
}

public sealed record LogChunk(IReadOnlyList<string> Lines, LogPosition Position, bool Restarted);

public static class LogReader
{
    private const int HeadSize = 128;

    /// <summary>
    /// Devolve só as linhas novas e completas. Se a Steam cortou ou trocou o arquivo, recomeça do início.
    /// </summary>
    public static LogChunk Read(string path, LogPosition position)
    {
        if (!File.Exists(path)) return new([], position, false);
        using var stream = SharedFile.Open(path);
        var head = ReadHead(stream);
        var same = stream.Length >= position.Offset && head.StartsWith(position.Head, StringComparison.Ordinal);
        var offset = same ? position.Offset : 0;

        stream.Position = offset;
        var buffer = new byte[stream.Length - offset];
        var count = stream.ReadAtLeast(buffer, buffer.Length, throwOnEndOfStream: false);
        var end = Array.LastIndexOf(buffer, (byte)'\n', Math.Max(count - 1, 0)) + 1;
        if (count == 0) end = 0;
        var lines = Encoding.UTF8.GetString(buffer, 0, end)
            .Split('\n', StringSplitOptions.RemoveEmptyEntries)
            .Select(line => line.TrimEnd('\r'))
            .ToList();
        return new(lines, new(offset + end, head), !same);
    }

    private static string ReadHead(FileStream stream)
    {
        var buffer = new byte[HeadSize];
        stream.Position = 0;
        return Convert.ToHexString(buffer, 0, stream.ReadAtLeast(buffer, HeadSize, throwOnEndOfStream: false));
    }
}
