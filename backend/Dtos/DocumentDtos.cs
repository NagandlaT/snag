using Snag.Api.Models;

namespace Snag.Api.Dtos;

public record DocumentDto(
    int Id, int ProjectId, DocumentCategory Category,
    string FileName, long FileSizeBytes, string? ContentType,
    UserDto UploadedBy, DateTime UploadedAt);
