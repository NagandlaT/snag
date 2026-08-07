using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.Net.Http.Headers;
using Snag.Api.Data;
using Snag.Api.Dtos;
using Snag.Api.Middleware;
using Snag.Api.Models;
using Snag.Api.Services;

namespace Snag.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class DocumentsController : ControllerBase
{
    private readonly SnagDbContext _db;
    private readonly FileStorageService _storage;

    public DocumentsController(SnagDbContext db, FileStorageService storage)
    {
        _db = db;
        _storage = storage;
    }

    // GET /api/documents?projectId=&category=&testCaseId=&issueId=
    [HttpGet]
    public async Task<ActionResult<IEnumerable<DocumentDto>>> List(
        [FromQuery] int? projectId,
        [FromQuery] DocumentCategory? category,
        [FromQuery] int? testCaseId,
        [FromQuery] int? issueId)
    {
        var q = _db.Documents
            .Include(d => d.UploadedBy)
            .Include(d => d.TestCase)
            .Include(d => d.Issue)
            .AsQueryable();
        if (projectId is not null) q = q.Where(d => d.ProjectId == projectId);
        if (category is not null) q = q.Where(d => d.Category == category);
        if (testCaseId is not null) q = q.Where(d => d.TestCaseId == testCaseId);
        if (issueId is not null) q = q.Where(d => d.IssueId == issueId);

        var items = await q.OrderByDescending(d => d.UploadedAt)
            .Select(d => d.ToDto())
            .ToListAsync();
        return Ok(items);
    }

    // POST /api/documents  (multipart/form-data)
    [HttpPost]
    [RequestSizeLimit(FileStorageService.MaxBytes)]
    public async Task<ActionResult<DocumentDto>> Upload(
        [FromForm] int projectId,
        [FromForm] DocumentCategory category,
        [FromForm] int uploadedById,
        [FromForm] int? testCaseId,
        [FromForm] int? issueId,
        [FromForm] string? caption,
        IFormFile? file)
    {
        if (file is null || file.Length == 0)
            throw new AppException("No file was provided.", 400);
        if (file.Length > FileStorageService.MaxBytes)
            throw new AppException("File exceeds the 25 MB limit.", 400);
        if (!FileStorageService.IsAllowed(file.FileName))
            throw new AppException(
                "File type not allowed. Allowed: " +
                string.Join(", ", FileStorageService.AllowedExtensions), 400);

        var project = await _db.Projects.FindAsync(projectId)
            ?? throw new AppException("Project not found.", 404);
        var user = await _db.Users.FindAsync(uploadedById)
            ?? throw new AppException("Uploader user not found.", 400);

        TestCase? testCase = null;
        if (testCaseId is not null)
        {
            testCase = await _db.TestCases.FindAsync(testCaseId.Value)
                ?? throw new AppException("Test case not found.", 404);
            if (testCase.ProjectId != project.Id)
                throw new AppException("Test case belongs to a different project.", 400);
        }

        Issue? issue = null;
        if (issueId is not null)
        {
            issue = await _db.Issues.FindAsync(issueId.Value)
                ?? throw new AppException("Issue not found.", 404);
            if (issue.ProjectId != project.Id)
                throw new AppException("Issue belongs to a different project.", 400);
        }

        await using var stream = file.OpenReadStream();
        var (stored, relative) = await _storage.SaveAsync(project.Key, file.FileName, stream);

        var doc = new Document
        {
            ProjectId = project.Id,
            Category = category,
            FileName = Path.GetFileName(file.FileName),
            StoredFileName = stored,
            FilePath = relative,
            FileSizeBytes = file.Length,
            ContentType = file.ContentType,
            Caption = string.IsNullOrWhiteSpace(caption) ? null : caption.Trim(),
            TestCaseId = testCase?.Id,
            IssueId = issue?.Id,
            UploadedById = user.Id,
            UploadedAt = DateTime.UtcNow
        };
        _db.Documents.Add(doc);
        await _db.SaveChangesAsync();

        doc.UploadedBy = user;
        doc.TestCase = testCase;
        doc.Issue = issue;
        return CreatedAtAction(nameof(List), new { id = doc.Id }, doc.ToDto());
    }

    // GET /api/documents/{id}/download
    [HttpGet("{id:int}/download")]
    public async Task<IActionResult> Download(int id)
    {
        var doc = await _db.Documents.FindAsync(id);
        if (doc is null) throw new AppException("Document not found.", 404);

        var path = _storage.AbsolutePath(doc.FilePath);
        if (!System.IO.File.Exists(path))
            throw new AppException("The stored file is missing on disk.", 410);

        var contentType = string.IsNullOrWhiteSpace(doc.ContentType)
            ? "application/octet-stream" : doc.ContentType!;
        var stream = new FileStream(path, FileMode.Open, FileAccess.Read);
        return File(stream, contentType, doc.FileName);
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        var doc = await _db.Documents.FindAsync(id);
        if (doc is null) throw new AppException("Document not found.", 404);

        _storage.Delete(doc.FilePath);
        _db.Documents.Remove(doc);
        await _db.SaveChangesAsync();
        return NoContent();
    }
}
