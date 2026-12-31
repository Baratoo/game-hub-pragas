using System.Diagnostics;
using GameHub.Collector.Family;
using GameHub.Collector.Steam;
using GameHub.Collector.Sync;

namespace GameHub.Collector.App;

/// <summary>Ícone perto do relógio: mostra a situação e as poucas ações disponíveis.</summary>
public sealed class Tray : ApplicationContext
{
    private static readonly TimeSpan UpdateInterval = TimeSpan.FromHours(1);
    private readonly NotifyIcon _icon;
    private readonly ToolStripMenuItem _status = new() { Enabled = false };
    private readonly ToolStripMenuItem _unidentified = new() { Enabled = false, Visible = false };
    private readonly ToolStripMenuItem _lastSync = new() { Enabled = false, Visible = false };
    private readonly ToolStripMenuItem _pending = new() { Enabled = false, Visible = false };
    private readonly ToolStripMenuItem _problem = new("", null, (_, _) => OpenLog()) { Visible = false };
    private readonly ToolStripMenuItem _connect = new("Conectar");
    private readonly ToolStripMenuItem _family = new("Conectar a Família Steam…");
    private readonly SynchronizationContext _ui;
    private readonly Engine _engine;
    private readonly ApiClient _api;
    private readonly SteamSession _steam;
    private readonly Updater _updater;
    private readonly ToolStripMenuItem _update = new("Procurar atualização");
    private readonly string _site;
    private readonly CancellationTokenSource _stop = new();
    private readonly Task _loop;
    private CancellationTokenSource? _pairing;
    private bool _invited;
    private bool _familyWarned;
    private QrWindow? _qr;

    public Tray(Engine engine, ApiClient api, SteamSession steam, Updater updater, string site)
    {
        (_engine, _api, _steam, _updater, _site) = (engine, api, steam, updater, site);
        _ui = SynchronizationContext.Current ?? new WindowsFormsSynchronizationContext();
        _connect.Click += async (_, _) => await Connect();
        _update.Click += async (_, _) => await Update(asked: true);
        _family.Click += async (_, _) => await ToggleFamily();

        var startup = new ToolStripMenuItem("Iniciar com o Windows") { Checked = Installer.StartsWithWindows };
        startup.Click += (_, _) => startup.Checked = Installer.StartsWithWindows = !startup.Checked;

        var menu = new ContextMenuStrip();
        menu.Items.AddRange([_status, _problem, _pending, _lastSync, _unidentified, new ToolStripSeparator(),
            new ToolStripMenuItem("Abrir o site", null, (_, _) => OpenBrowser(_site)), _connect, _family, startup,
            new ToolStripSeparator(),
            new ToolStripMenuItem($"Versão {Installer.Version}") { Enabled = false }, _update, new ToolStripMenuItem("Sair", null, (_, _) => Quit())]);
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
            else if (_engine.Current.Family is FamilyStatus.Expired or FamilyStatus.OtherAccount) await ToggleFamily();
        };

        Render();
        _engine.Changed += () => _ui.Post(_ => Render(), null);
        _loop = Task.Run(() => _engine.Run(_stop.Token));
        if (_updater.Finish()) Notify($"Coletor atualizado para a versão {Installer.Version}.");
        // Fora da instalação, como nos testes, o programa não se troca.
        _update.Visible = Installer.IsInstalled;
        if (!Installer.IsInstalled) return;
        try
        {
            Installer.RegisterLink();
        }
        catch (Exception error) when (error is UnauthorizedAccessException or IOException)
        {
            Log.Write($"Falha ao registrar o endereço do site: {error.GetType().Name}"); // Resta o menu do ícone.
        }
        _ = KeepUpdated();
    }

    private async Task KeepUpdated()
    {
        try
        {
            await Task.Delay(TimeSpan.FromMinutes(2), _stop.Token);
            while (true)
            {
                await UntilFree();
                await Update(asked: false);
                await Task.Delay(UpdateInterval, _stop.Token);
            }
        }
        catch (OperationCanceledException)
        {
            // Programa fechando.
        }
    }

    /// <summary>Procura, baixa e troca o programa. Sozinho, espera a pessoa parar de jogar.</summary>
    private async Task Update(bool asked)
    {
        if (!_update.Enabled) return;
        _update.Enabled = false;
        try
        {
            if (await _updater.Find(asked, _stop.Token) is not { } release)
            {
                if (asked) Notify($"Você já tem a versão mais nova, a {Installer.Version}.");
                return;
            }
            _update.Text = $"Baixando a versão {release.Version}…";
            if (asked) Notify($"Baixando a versão {release.Version}. O coletor vai se trocar sozinho.");
            var file = await Task.Run(() => _updater.Download(release, _stop.Token), _stop.Token);
            _update.Text = $"Versão {release.Version} pronta: troca ao fechar o jogo";
            await UntilFree();
            _updater.MarkTried(release);
            // O arquivo novo pede para este fechar, ocupa o lugar dele e abre de novo.
            Process.Start(new ProcessStartInfo(file, "--atualizar") { UseShellExecute = true })?.Dispose();
            Log.Write($"Atualizando para a versão {release.Version}");
            // Se em um minuto este ainda estiver aberto, a troca não aconteceu: o menu volta ao normal.
            await Task.Delay(TimeSpan.FromMinutes(1), _stop.Token);
        }
        catch (OperationCanceledException) when (_stop.IsCancellationRequested)
        {
            // Programa fechando, inclusive para ser trocado.
        }
        catch (Exception error)
        {
            Log.Write($"Falha ao atualizar: {(error is InvalidDataException ? error.Message : error.GetType().Name)}");
            if (asked) Notify("Não foi possível atualizar agora. O coletor continua funcionando e tenta de novo depois.");
        }
        finally
        {
            _update.Text = "Procurar atualização";
            _update.Enabled = true;
        }
    }

    /// <summary>Não baixa nem fecha durante um jogo, nem com uma conexão em andamento.</summary>
    private async Task UntilFree()
    {
        while (SteamInstall.IsPlaying() || _qr is not null || _pairing is not null)
            await Task.Delay(TimeSpan.FromMinutes(1), _stop.Token);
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

        _family.Visible = counts is not null;
        _family.Text = current.Family switch
        {
            FamilyStatus.NotConnected => "Conectar a Família Steam…",
            FamilyStatus.Expired or FamilyStatus.OtherAccount => "Conectar a Família Steam de novo…",
            FamilyStatus.Reading => "Família Steam: lendo…",
            FamilyStatus.Retrying => "Família Steam: a Steam não respondeu, tentando de novo",
            _ => "Família Steam conectada. Desconectar…",
        };
        var lost = current.Family is FamilyStatus.Expired or FamilyStatus.OtherAccount;
        if (lost && !_familyWarned)
            Notify(current.Family == FamilyStatus.Expired
                ? "A Steam encerrou a sessão da família. Clique aqui para ler um novo QR Code."
                : "A conta do QR Code é diferente da conta conectada ao site. Clique aqui para tentar de novo.");
        _familyWarned = lost;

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

    /// <summary>Entra por QR Code ou, se já estiver conectada, esquece a sessão.</summary>
    private async Task ToggleFamily()
    {
        if (_qr is not null)
        {
            _qr.Activate();
            return;
        }
        try
        {
            if (_engine.Current.Family is FamilyStatus.Reading or FamilyStatus.Retrying or FamilyStatus.UpToDate)
            {
                var answer = MessageBox.Show(
                    "Esquecer a sessão da Família Steam neste computador?\n\nO que já está no site continua lá, sem se atualizar. "
                    + "Para encerrar também na Steam: Detalhes da conta, Dispositivos autorizados, \"Game Hub Pragas\".",
                    "Game Hub Pragas", MessageBoxButtons.OKCancel, MessageBoxIcon.None, MessageBoxDefaultButton.Button2);
                if (answer == DialogResult.OK) await _engine.ConnectFamily(null, _stop.Token);
                return;
            }
            using var window = _qr = new QrWindow(_steam);
            if (window.ShowDialog() != DialogResult.OK || window.Login is not { } login) return;
            await _engine.ConnectFamily(login, _stop.Token);
            if (_engine.Current.Family == FamilyStatus.UpToDate) Notify("Família Steam conectada. Os jogos já estão no site.");
        }
        catch (OperationCanceledException)
        {
            // Programa fechando.
        }
        catch (Exception error)
        {
            Log.Write($"Falha ao conectar a família: {error.GetType().Name}");
            Notify("Não foi possível conectar a Família Steam. Tente de novo.");
        }
        finally
        {
            _qr = null;
        }
    }

    private void Notify(string text) => _icon.ShowBalloonTip(10_000, "Game Hub Pragas", text, ToolTipIcon.None);

    private static void OpenLog()
    {
        if (File.Exists(Log.File)) Process.Start("notepad.exe", [Log.File!])?.Dispose();
    }

    private static void OpenBrowser(string url) =>
        Process.Start(new ProcessStartInfo(url) { UseShellExecute = true })?.Dispose();

    /// <summary>Pedido pelo botão do site.</summary>
    public void RequestUpdate() => _ui.Post(async _ =>
    {
        if (Installer.IsInstalled) await Update(asked: true);
    }, null);

    public void RequestQuit() => _ui.Post(_ => Quit(), null);

    private void Quit()
    {
        _icon.Visible = false;
        _qr?.Close();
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
