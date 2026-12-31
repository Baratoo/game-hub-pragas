using System.Diagnostics;
using GameHub.Collector.Sync;

namespace GameHub.Collector.App;

/// <summary>Ícone perto do relógio: mostra a situação e as poucas ações disponíveis.</summary>
public sealed class Tray : ApplicationContext
{
    private readonly NotifyIcon _icon;
    private readonly ToolStripMenuItem _status = new() { Enabled = false };
    private readonly ToolStripMenuItem _unidentified = new() { Enabled = false, Visible = false };
    private readonly ToolStripMenuItem _lastSync = new() { Enabled = false, Visible = false };
    private readonly ToolStripMenuItem _pending = new() { Enabled = false, Visible = false };
    private readonly ToolStripMenuItem _problem = new("", null, (_, _) => OpenLog()) { Visible = false };
    private readonly ToolStripMenuItem _connect = new("Conectar");
    private readonly SynchronizationContext _ui;
    private readonly Engine _engine;
    private readonly ApiClient _api;
    private readonly string _site;
    private readonly CancellationTokenSource _stop = new();
    private readonly Task _loop;
    private CancellationTokenSource? _pairing;
    private bool _invited;

    public Tray(Engine engine, ApiClient api, string site)
    {
        (_engine, _api, _site) = (engine, api, site);
        _ui = SynchronizationContext.Current ?? new WindowsFormsSynchronizationContext();
        _connect.Click += async (_, _) => await Connect();

        var startup = new ToolStripMenuItem("Iniciar com o Windows") { Checked = Installer.StartsWithWindows };
        startup.Click += (_, _) => startup.Checked = Installer.StartsWithWindows = !startup.Checked;

        var menu = new ContextMenuStrip();
        menu.Items.AddRange([_status, _problem, _pending, _lastSync, _unidentified, new ToolStripSeparator(),
            new ToolStripMenuItem("Abrir o site", null, (_, _) => OpenBrowser(_site)), _connect, startup,
            new ToolStripSeparator(),
            new ToolStripMenuItem($"Versão {Application.ProductVersion.Split('+')[0]}") { Enabled = false }, new ToolStripMenuItem("Sair", null, (_, _) => Quit())]);
        _icon = new NotifyIcon
        {
            Icon = Icon.ExtractAssociatedIcon(Environment.ProcessPath!),
            ContextMenuStrip = menu,
            Visible = true,
        };
        _icon.DoubleClick += (_, _) => OpenBrowser(_site);
        _icon.BalloonTipClicked += async (_, _) =>
        {
            if (_engine.Current.Status == Status.NotConnected) await Connect();
        };

        Render();
        _engine.Changed += () => _ui.Post(_ => Render(), null);
        _loop = Task.Run(() => _engine.Run(_stop.Token));
    }

    private void Render()
    {
        var current = _engine.Current;
        var (status, counts) = (current.Status, current.Counts);
        _status.Text = status switch
        {
            Status.Starting => "Lendo os registros da Steam…",
            Status.SteamNotFound => "Steam não encontrada neste computador",
            Status.NotConnected => "Falta conectar ao site",
            Status.WaitingInternet => "Aguardando para enviar; nada foi perdido",
            _ => counts is { Sent: var sent } ? $"Tudo em dia: {sent} sessões no site" : "Tudo em dia",
        };
        _icon.Text = "Game Hub Pragas: " + (current.Problem is not null ? "há um problema" : status == Status.UpToDate ? "tudo em dia" : _status.Text);
        _problem.Visible = current.Problem is not null;
        _problem.Text = $"{current.Problem}. Ver detalhes";
        _pending.Visible = current.Pending > 0;
        _pending.Text = current.Pending == 1 ? "1 registro aguardando envio" : $"{current.Pending} registros aguardando envio";
        _lastSync.Visible = current.LastSync is not null;
        _lastSync.Text = $"Último envio: {current.LastSync?.LocalDateTime:dd/MM/yyyy HH:mm}";
        _connect.Text = counts is null ? "Conectar" : "Conectar de novo";
        _unidentified.Visible = counts is { Unidentified: > 0 };
        _unidentified.Text = $"{counts?.Unidentified} sessões sem conta comprovada (não enviadas)";

        if (status != Status.NotConnected) _invited = false;
        else if (!_invited)
        {
            _invited = true;
            Notify("Conecte o coletor ao site para ver suas sessões. Clique aqui.");
        }
    }

    private async Task Connect()
    {
        // Um novo pedido substitui o anterior, caso a página tenha sido fechada.
        _pairing?.Cancel();
        using var pairing = CancellationTokenSource.CreateLinkedTokenSource(_stop.Token);
        _pairing = pairing;
        pairing.CancelAfter(TimeSpan.FromMinutes(10));
        try
        {
            var device = await Pairing.Run(_site, _api, OpenBrowser, pairing.Token);
            Notify("Computador conectado. Enviando seu histórico.");
            await _engine.Connect(device, _stop.Token);
        }
        catch (OperationCanceledException)
        {
            // Tempo esgotado, novo pedido ou programa fechando.
        }
        catch (Exception error)
        {
            Log.Write($"Falha ao conectar: {error.GetType().Name}");
            Notify("Não foi possível conectar. Confira a internet e tente de novo.");
        }
        finally
        {
            if (_pairing == pairing) _pairing = null;
        }
    }

    private void Notify(string text) => _icon.ShowBalloonTip(10_000, "Game Hub Pragas", text, ToolTipIcon.None);

    private static void OpenLog()
    {
        if (File.Exists(Log.File)) Process.Start("notepad.exe", [Log.File!])?.Dispose();
    }

    private static void OpenBrowser(string url) =>
        Process.Start(new ProcessStartInfo(url) { UseShellExecute = true })?.Dispose();

    public void RequestQuit() => _ui.Post(_ => Quit(), null);

    private void Quit()
    {
        _icon.Visible = false;
        _stop.Cancel();
        try
        {
            _loop.Wait(TimeSpan.FromSeconds(10));
        }
        catch (AggregateException)
        {
            // Cancelamento esperado.
        }
        ExitThread();
    }

    protected override void Dispose(bool disposing)
    {
        if (disposing) _icon.Dispose();
        base.Dispose(disposing);
    }
}
