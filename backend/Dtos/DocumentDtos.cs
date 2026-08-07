using Snag.Api.Models;

namespace Snag.Api.Dtos;

public record DocumentDto(
    int Id, int ProjectId, DocumentCategory Category,
    string FileName, long FileSizeBytes, string? ContentType,
    string? Caption,
    int? TestCaseId, string? TestCaseDisplayId,
    int? IssueId, string? IssueDisplayId,
    bool IsImage, UserDto UploadedBy, DateTime UploadedAt);
