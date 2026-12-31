namespace GameHub.Collector;

/// <summary>Registro curto de problemas do próprio coletor. Não recebe jogos, contas ou tokens.</summary>
public static class Log
{
    private const long MaxBytes = 200_000;
    private static readonly Lock Gate = new();

    public static string? File { get; set; }

    public static void Write(string message)
    {
        if (File is null) return;
        lock (Gate)
        {
            try
            {
                if (new FileInfo(File) is { Exists: true, Length: > MaxBytes }) System.IO.File.Delete(File);
                System.IO.File.AppendAllText(File, $"{DateTime.Now:yyyy-MM-dd HH:mm:ss} {message}{Environment.NewLine}");
            }
            catch (IOException)
            {
                // Falhar ao registrar um problema não pode parar a coleta.
            }
        }
    }
}
