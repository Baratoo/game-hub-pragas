using GameHub.Collector.Family;

namespace GameHub.Collector.App;

/// <summary>Mostra o QR Code até a pessoa aprovar no aplicativo da Steam ou fechar a janela.</summary>
public sealed class QrWindow : Form
{
    private readonly SteamSession _session;
    private readonly CancellationTokenSource _stop = new();
    private readonly PictureBox _code = new() { Dock = DockStyle.Fill, BackColor = Color.White };
    private readonly Label _status = new()
    {
        Dock = DockStyle.Bottom, Height = 124, Padding = new(16, 12, 16, 12),
        ForeColor = Color.FromArgb(250, 248, 248), Text = "Pedindo o QR Code à Steam…",
    };
    private bool[,]? _cells;

    public SteamLogin? Login { get; private set; }

    public QrWindow(SteamSession session)
    {
        _session = session;
        (Text, ClientSize) = ("Conectar a Família Steam", new Size(360, 484));
        (FormBorderStyle, MaximizeBox, StartPosition) = (FormBorderStyle.FixedDialog, false, FormStartPosition.CenterScreen);
        (BackColor, Font, TopMost) = (Color.FromArgb(18, 12, 13), new Font("Segoe UI", 10), true);
        if (Environment.ProcessPath is { } path) Icon = Icon.ExtractAssociatedIcon(path);
        Controls.AddRange([_code, _status]);
        _code.Paint += (_, args) => Draw(args.Graphics);
        Shown += async (_, _) => await Wait();
        FormClosed += (_, _) => _stop.Cancel();
    }

    private async Task Wait()
    {
        while (!_stop.IsCancellationRequested)
            try
            {
                var challenge = await _session.Begin(_stop.Token);
                _status.Text = "No celular, abra o aplicativo da Steam, toque no escudo do Steam Guard e leia este código.\n\n"
                    + "Sua senha não é pedida, e a sessão fica só neste computador, protegida pelo Windows.";
                while (true)
                {
                    Show(challenge.Url);
                    await Task.Delay(challenge.Interval, _stop.Token);
                    (Login, challenge) = await _session.Poll(challenge, _stop.Token);
                    if (Login is null) continue;
                    DialogResult = DialogResult.OK;
                    Close();
                    return;
                }
            }
            catch (SessionExpired)
            {
                // Código vencido: pede outro.
            }
            catch (Exception error) when (error is HttpRequestException or TaskCanceledException)
            {
                if (_stop.IsCancellationRequested) return;
                _status.Text = "Sem resposta da Steam. Tentando de novo…";
                try
                {
                    await Task.Delay(TimeSpan.FromSeconds(5), _stop.Token);
                }
                catch (OperationCanceledException)
                {
                    return;
                }
            }
            catch (OperationCanceledException)
            {
                return;
            }
    }

    private void Show(string url)
    {
        _cells = QrCode.Encode(url);
        _code.Invalidate();
    }

    private void Draw(Graphics graphics)
    {
        if (_cells is null) return;
        var size = _cells.GetLength(0);
        var cell = Math.Min(_code.Width, _code.Height) / (size + 8); // 4 casas claras de cada lado
        var (left, top) = ((_code.Width - cell * size) / 2, (_code.Height - cell * size) / 2);
        for (var row = 0; row < size; row++)
            for (var column = 0; column < size; column++)
                if (_cells[row, column])
                    graphics.FillRectangle(Brushes.Black, left + column * cell, top + row * cell, cell, cell);
    }

    protected override void Dispose(bool disposing)
    {
        if (disposing) _stop.Dispose();
        base.Dispose(disposing);
    }
}
