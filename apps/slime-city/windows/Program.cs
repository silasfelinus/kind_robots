using System.Diagnostics;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

namespace SlimeCity;

// Windows shell for the bundled Slime City client. The web files ship inside
// the package and are served at https://localhost (the same WebView origin the
// Android app uses, so the server's CORS allowlist covers both), with a
// single-page fallback to index.html. Anything outside that origin opens in
// the player's browser; the game never navigates the WebView to remote pages.
internal static class Program
{
    [STAThread]
    private static void Main(string[] args)
    {
        ApplicationConfiguration.Initialize();
        Application.Run(new GameWindow(GameWindow.LaunchFor(args)));
    }
}

internal sealed class GameWindow : Form
{
    private const string Origin = "https://localhost";
    private const string Launch = Origin + "/play/slime-city?app=slime-city";
    private readonly string launch;
    private readonly WebView2 view = new() { Dock = DockStyle.Fill };
    private readonly string webRoot = Path.Combine(AppContext.BaseDirectory, "web");
    private FormWindowState restoreState = FormWindowState.Normal;
    private bool fullScreen;

    public static string LaunchFor(string[] args)
    {
        var link = args.FirstOrDefault(a => a.StartsWith("slimecity://", StringComparison.OrdinalIgnoreCase));
        if (link is null || !Uri.TryCreate(link, UriKind.Absolute, out var uri)) return Launch;
        var path = "/" + (uri.Host + uri.AbsolutePath).Trim('/');
        if (path != "/play/slime-city" && path != "/play/slime-city-pvp") return Launch;
        var duel = System.Web.HttpUtility.ParseQueryString(uri.Query)["duel"];
        var query = duel is not null && System.Text.RegularExpressions.Regex.IsMatch(duel, "^[A-Za-z0-9-]{1,64}$")
            ? "?duel=" + duel + "&app=slime-city"
            : "?app=slime-city";
        return Origin + path + query;
    }

    public GameWindow(string launch)
    {
        this.launch = launch;
        Text = "Slime City";
        BackColor = Color.FromArgb(24, 18, 30);
        MinimumSize = new Size(480, 640);
        Size = new Size(1280, 820);
        StartPosition = FormStartPosition.CenterScreen;
        KeyPreview = true;
        var icon = Path.Combine(AppContext.BaseDirectory, "Assets", "SlimeCity.ico");
        if (File.Exists(icon)) Icon = new Icon(icon);
        view.DefaultBackgroundColor = BackColor;
        Controls.Add(view);
        KeyDown += OnKeyDown;
        Load += async (_, _) => await StartAsync();
    }

    private async Task StartAsync()
    {
        var data = Path.Combine(
            Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
            "SlimeCity",
            "WebView2");
        var environment = await CoreWebView2Environment.CreateAsync(null, data);
        await view.EnsureCoreWebView2Async(environment);
        var core = view.CoreWebView2;
        core.Settings.AreDevToolsEnabled = false;
        core.Settings.AreDefaultContextMenusEnabled = false;
        core.Settings.IsStatusBarEnabled = false;
        core.Settings.IsZoomControlEnabled = false;
        core.AddWebResourceRequestedFilter(Origin + "/*", CoreWebView2WebResourceContext.All);
        core.WebResourceRequested += ServeBundledFile;
        core.NavigationStarting += KeepGameInside;
        core.NewWindowRequested += OpenOutside;
        core.ContainsFullScreenElementChanged += (_, _) =>
            SetFullScreen(core.ContainsFullScreenElement);
        core.Navigate(launch);
    }

    private void ServeBundledFile(object? sender, CoreWebView2WebResourceRequestedEventArgs e)
    {
        var uri = new Uri(e.Request.Uri);
        var relative = Uri.UnescapeDataString(uri.AbsolutePath).TrimStart('/');
        var path = Path.GetFullPath(Path.Combine(webRoot, relative));
        var inside = path.StartsWith(webRoot + Path.DirectorySeparatorChar, StringComparison.OrdinalIgnoreCase);
        if (!inside || !File.Exists(path)) path = Path.Combine(webRoot, "index.html");
        var stream = File.OpenRead(path);
        var headers = "Content-Type: " + ContentType(path) + "\r\nCache-Control: no-cache";
        e.Response = view.CoreWebView2.Environment.CreateWebResourceResponse(stream, 200, "OK", headers);
    }

    private static string ContentType(string path) => Path.GetExtension(path).ToLowerInvariant() switch
    {
        ".html" => "text/html; charset=utf-8",
        ".js" or ".mjs" => "text/javascript; charset=utf-8",
        ".css" => "text/css; charset=utf-8",
        ".json" => "application/json",
        ".webmanifest" => "application/manifest+json",
        ".png" => "image/png",
        ".webp" => "image/webp",
        ".jpg" or ".jpeg" => "image/jpeg",
        ".svg" => "image/svg+xml",
        ".ico" => "image/x-icon",
        ".woff2" => "font/woff2",
        ".mp3" => "audio/mpeg",
        ".wav" => "audio/wav",
        _ => "application/octet-stream",
    };

    private static bool IsGame(string url) =>
        url.StartsWith(Origin + "/", StringComparison.OrdinalIgnoreCase) || url == Origin;

    private void KeepGameInside(object? sender, CoreWebView2NavigationStartingEventArgs e)
    {
        if (IsGame(e.Uri)) return;
        e.Cancel = true;
        OpenInBrowser(e.Uri);
    }

    private void OpenOutside(object? sender, CoreWebView2NewWindowRequestedEventArgs e)
    {
        e.Handled = true;
        if (!IsGame(e.Uri)) OpenInBrowser(e.Uri);
    }

    private static void OpenInBrowser(string url)
    {
        if (!Uri.TryCreate(url, UriKind.Absolute, out var uri)) return;
        if (uri.Scheme != Uri.UriSchemeHttps && uri.Scheme != "mailto") return;
        Process.Start(new ProcessStartInfo(uri.AbsoluteUri) { UseShellExecute = true });
    }

    private void OnKeyDown(object? sender, KeyEventArgs e)
    {
        if (e.KeyCode == Keys.F11)
        {
            SetFullScreen(!fullScreen);
            e.Handled = true;
        }
        else if (e.KeyCode == Keys.Escape && fullScreen)
        {
            SetFullScreen(false);
        }
    }

    private void SetFullScreen(bool value)
    {
        if (value == fullScreen) return;
        fullScreen = value;
        if (value)
        {
            restoreState = WindowState;
            FormBorderStyle = FormBorderStyle.None;
            WindowState = FormWindowState.Normal;
            WindowState = FormWindowState.Maximized;
        }
        else
        {
            FormBorderStyle = FormBorderStyle.Sizable;
            WindowState = restoreState;
        }
    }
}
