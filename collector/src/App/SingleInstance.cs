namespace GameHub.Collector.App;

/// <summary>Um coletor por usuário. Uma instalação nova pede para o antigo fechar.</summary>
public sealed class SingleInstance : IDisposable
{
    private const string Prefix = @"Local\GameHubColetor.";
    private readonly Mutex _mutex;
    private readonly EventWaitHandle _close = new(false, EventResetMode.AutoReset, Prefix + "Fechar");

    private SingleInstance(Mutex mutex) => _mutex = mutex;

    public static SingleInstance? TryAcquire(TimeSpan wait)
    {
        var mutex = new Mutex(false, Prefix + "Ativo");
        try
        {
            if (mutex.WaitOne(wait)) return new(mutex);
        }
        catch (AbandonedMutexException)
        {
            return new(mutex); // O anterior foi encerrado à força.
        }
        mutex.Dispose();
        return null;
    }

    public static void CloseOther()
    {
        if (!EventWaitHandle.TryOpenExisting(Prefix + "Fechar", out var close)) return;
        using (close) close.Set();
        using var turn = TryAcquire(TimeSpan.FromSeconds(20));
    }

    public void OnCloseRequested(Action action) =>
        ThreadPool.RegisterWaitForSingleObject(_close, (_, _) => action(), null, Timeout.Infinite, executeOnlyOnce: true);

    public void Dispose()
    {
        _mutex.ReleaseMutex();
        _mutex.Dispose();
        _close.Dispose();
    }
}
