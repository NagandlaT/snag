namespace Snag.Api.Services;

public class FileStorageService
{
    private readonly string _root;

    public static readonly string[] AllowedExtensions =
    {
        ".pdf", ".doc", ".docx", ".xls", ".xlsx", ".ppt", ".pptx",
        ".txt", ".md", ".png", ".jpg", ".jpeg", ".zip"
    };

    public const long MaxBytes = 25 * 1024 * 1024; // 25 MB

    public FileStorageService(IWebHostEnvironment env, IConfiguration config)
    {
        // uploads/ lives under the backend content root by default.
        var configured = config["Storage:UploadsPath"];
        _root = string.IsNullOrWhiteSpace(configured)
            ? Path.Combine(env.ContentRootPath, "uploads")
            : Path.Combine(env.ContentRootPath, configured);
        Directory.CreateDirectory(_root);
    }

    public static bool IsAllowed(string fileName) =>
        AllowedExtensions.Contains(Path.GetExtension(fileName).ToLowerInvariant());

    /// <summary>Saves the stream under uploads/{projectKey}/ and returns
    /// (storedFileName, relativePath).</summary>
    public async Task<(string storedFileName, string relativePath)> SaveAsync(
        string projectKey, string originalFileName, Stream content)
    {
        var safeKey = string.Concat(projectKey.Where(char.IsLetterOrDigit)).ToUpperInvariant();
        if (string.IsNullOrEmpty(safeKey)) safeKey = "MISC";

        var dir = Path.Combine(_root, safeKey);
        Directory.CreateDirectory(dir);

        var ext = Path.GetExtension(originalFileName).ToLowerInvariant();
        var stored = $"{Guid.NewGuid():N}{ext}";
        var fullPath = Path.Combine(dir, stored);

        await using (var fs = new FileStream(fullPath, FileMode.CreateNew))
        {
            await content.CopyToAsync(fs);
        }

        var relative = Path.Combine(safeKey, stored).Replace('\\', '/');
        return (stored, relative);
    }

    public string AbsolutePath(string relativePath) =>
        Path.Combine(_root, relativePath.Replace('/', Path.DirectorySeparatorChar));

    public void Delete(string relativePath)
    {
        var full = AbsolutePath(relativePath);
        if (File.Exists(full)) File.Delete(full);
    }
}
