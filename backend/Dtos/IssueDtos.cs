using System.ComponentModel.DataAnnotations;
using Snag.Api.Models;

namespace Snag.Api.Dtos;

public record IssueListItemDto(
    int Id, string DisplayId, int ProjectId, string Title,
    IssueType Type, Priority Priority, Severity Severity, IssueStatus Status,
    UserDto? Assignee, UserDto Reporter, ComponentDto? Component,
    DateTime CreatedAt, DateTime UpdatedAt, DateTime? ResolvedAt);

public record IssueCommentDto(int Id, UserDto User, string Body, DateTime CreatedAt);

public record IssueHistoryDto(int Id, UserDto User, string Field,
    string? OldValue, string? NewValue, DateTime ChangedAt);

public record LinkedTestCaseDto(int Id, string DisplayId);

public record IssueDetailDto(
    int Id, string DisplayId, int ProjectId, string Title, string? Description,
    IssueType Type, Priority Priority, Severity Severity, IssueStatus Status,
    UserDto Reporter, UserDto? Assignee, ComponentDto? Component,
    DateTime CreatedAt, DateTime UpdatedAt, DateTime? ResolvedAt,
    IReadOnlyList<IssueStatus> AllowedNextStatuses,
    IReadOnlyList<IssueCommentDto> Comments,
    IReadOnlyList<IssueHistoryDto> History,
    IReadOnlyList<LinkedTestCaseDto> LinkedTestCases);

public class CreateIssueDto
{
    [Required]
    public int ProjectId { get; set; }

    [Required, MaxLength(200)]
    public string Title { get; set; } = string.Empty;

    [MaxLength(20000)]
    public string? Description { get; set; }

    public IssueType Type { get; set; } = IssueType.Bug;
    public Priority Priority { get; set; } = Priority.Medium;
    public Severity Severity { get; set; } = Severity.Major;

    [Required]
    public int ReporterId { get; set; }

    public int? AssigneeId { get; set; }

    public int? ComponentId { get; set; }
}

public class UpdateIssueDto
{
    [Required, MaxLength(200)]
    public string Title { get; set; } = string.Empty;

    [MaxLength(20000)]
    public string? Description { get; set; }

    public IssueType Type { get; set; }
    public Priority Priority { get; set; }
    public Severity Severity { get; set; }

    public int? ComponentId { get; set; }

    // Actor performing the update (for any resulting history).
    [Required]
    public int ActorId { get; set; }
}

public class ChangeStatusDto
{
    [Required]
    public IssueStatus Status { get; set; }

    [Required]
    public int ActorId { get; set; }
}

public class ChangeAssigneeDto
{
    public int? AssigneeId { get; set; }

    [Required]
    public int ActorId { get; set; }
}

public class CreateCommentDto
{
    [Required]
    public int UserId { get; set; }

    [Required, MaxLength(5000)]
    public string Body { get; set; } = string.Empty;
}
