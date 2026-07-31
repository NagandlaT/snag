using System.ComponentModel.DataAnnotations;

namespace Snag.Api.Models;

public class Document
{
    public int Id { get; set; }

    public int ProjectId { get; set; }
    public Project? Project { get; set; }

    public DocumentCategory Category { get; set; } = DocumentCategory.Other;

    [Required, MaxLength(260)]
    public string FileName { get; set; } = string.Empty; // original name

    [Required, MaxLength(300)]
    public string StoredFileName { get; set; } = string.Empty; // unique name on disk

    [Required, MaxLength(500)]
    public string FilePath { get; set; } = string.Empty; // relative path under uploads/

    public long FileSizeBytes { get; set; }

    [MaxLength(200)]
    public string? ContentType { get; set; }

    // Optional short label for the file (screenshots often have gibberish names).
    [MaxLength(200)]
    public string? Caption { get; set; }

    // Optional link to a test case; when set, the file is an attachment shown on
    // that test case as well as in the project's Documents list.
    public int? TestCaseId { get; set; }
    public TestCase? TestCase { get; set; }

    // Optional link to an issue; when set, the file is an attachment shown on
    // that issue as well as in the project's Documents list.
    public int? IssueId { get; set; }
    public Issue? Issue { get; set; }

    public int UploadedById { get; set; }
    public User? UploadedBy { get; set; }

    public DateTime UploadedAt { get; set; } = DateTime.UtcNow;
}
