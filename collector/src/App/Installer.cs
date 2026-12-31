using System.Diagnostics;
using Microsoft.Win32;

namespace GameHub.Collector.App;

/// <summary>Instala só para o usuário atual, sem pedir administrador.</summary>
public static class Installer
{
    private const string Name = "GameHubColetor";
    private const string Title = "Game Hub Pragas: coletor";
    private const string RunKey = @"Software\Microsoft\Windows\CurrentVersion\Run";
    private const string AppsKey = @"Software\Microsoft\Windows\CurrentVersion\Uninstall\" + Name;

    private const string LinkKey = @"Software\Classes\gamehub-pragas";
    /// <summary>Endereço do botão "Atualizar coletor" do site. Só este texto exato é aceito.</summary>
    public static bool IsUpdateLink(string text) => text.TrimEnd('/') == "gamehub-pragas://atualizar";

    private static string LocalAppData => Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData);
    public static string DataFolder => Path.Combine(LocalAppData, "GameHubPragas");
    private static string ProgramFolder => Path.Combine(LocalAppData, "Programs", "GameHubPragas");
    private static string ProgramFile => Path.Combine(ProgramFolder, Name + ".exe");

    public static string Version => Application.ProductVersion.Split('+')[0];

    public static bool IsInstalled =>
        string.Equals(Environment.ProcessPath, ProgramFile, StringComparison.OrdinalIgnoreCase);

    public static bool StartsWithWindows
    {
        get
        {
            using var key = Registry.CurrentUser.OpenSubKey(RunKey);
            return key?.GetValue(Name) is not null;
        }
        set
        {
            using var key = Registry.CurrentUser.CreateSubKey(RunKey);
            if (value) key.SetValue(Name, $"\"{ProgramFile}\"");
            else key.DeleteValue(Name, throwOnMissingValue: false);
        }
    }

    /// <summary>
    /// Ensina o Windows a abrir o coletor pelo botão do site. Qualquer página pode usar o endereço, por
    /// isso ele só manda procurar a versão publicada no GitHub, o que já acontece de hora em hora.
    /// </summary>
    public static void RegisterLink()
    {
        using var key = Registry.CurrentUser.CreateSubKey(LinkKey);
        key.SetValue("", "URL:Game Hub Pragas");
        key.SetValue("URL Protocol", "");
        using var command = key.CreateSubKey(@"shell\open\command");
        command.SetValue("", $"\"{ProgramFile}\" \"%1\"");
    }

    /// <summary>Copia o programa, liga o início automático e abre a cópia instalada.</summary>
    public static void Install()
    {
        var updating = File.Exists(ProgramFile);
        Directory.CreateDirectory(ProgramFolder);
        try
        {
            Replace(Environment.ProcessPath!, ProgramFile, TimeSpan.FromSeconds(20));
        }
        catch when (updating)
        {
            Launch(); // A versão antiga continua inteira: volta a coletar.
            throw;
        }
        // Ao atualizar, respeita quem desligou o início automático.
        if (!updating) StartsWithWindows = true;
        using (var key = Registry.CurrentUser.CreateSubKey(AppsKey))
        {
            key.SetValue("DisplayName", Title);
            key.SetValue("DisplayIcon", ProgramFile);
            key.SetValue("DisplayVersion", Version);
            key.SetValue("Publisher", "Game Hub Pragas");
            key.SetValue("UninstallString", $"\"{ProgramFile}\" --desinstalar");
            key.SetValue("NoModify", 1);
            key.SetValue("NoRepair", 1);
        }
        Launch();
    }

    private static void Launch() =>
        Process.Start(new ProcessStartInfo(ProgramFile) { UseShellExecute = true })?.Dispose();

    /// <summary>
    /// O Windows só libera o arquivo instantes depois de o coletor antigo fechar; por isso insiste.
    /// Copia para o lado e só então troca: uma queda de energia não deixa o programa pela metade.
    /// </summary>
    public static void Replace(string source, string target, TimeSpan limit)
    {
        var clock = Stopwatch.StartNew();
        var ready = target + ".novo";
        File.Copy(source, ready, overwrite: true);
        while (true)
        {
            try
            {
                File.Move(ready, target, overwrite: true);
                return;
            }
            catch (Exception error) when (error is IOException or UnauthorizedAccessException && clock.Elapsed >= limit)
            {
                File.Delete(ready);
                throw;
            }
            catch (Exception error) when (error is IOException or UnauthorizedAccessException && clock.Elapsed < limit)
            {
                Thread.Sleep(200);
            }
        }
    }

    public static void Uninstall()
    {
        var answer = MessageBox.Show(
            "Remover o coletor deste computador?\n\nO histórico que já está no site continua lá. "
            + "O histórico guardado neste computador será mantido em:\n" + DataFolder,
            Title, MessageBoxButtons.OKCancel, MessageBoxIcon.Question);
        if (answer != DialogResult.OK) return;
        SingleInstance.CloseOther();
        StartsWithWindows = false;
        Registry.CurrentUser.DeleteSubKey(AppsKey, throwOnMissingSubKey: false);
        Registry.CurrentUser.DeleteSubKeyTree(LinkKey, throwOnMissingSubKey: false);
        MessageBox.Show(
            "O coletor não vai mais iniciar com o Windows. Para terminar, apague a pasta que vai abrir.", Title);
        Process.Start(new ProcessStartInfo(ProgramFolder) { UseShellExecute = true })?.Dispose();
    }
}
