using System.ComponentModel.DataAnnotations;
using Snag.Api.Models;

namespace Snag.Api.Dtos;

public record LinkedIssueDto(int Id, string DisplayId, IssueStatus Status);

public record TestCaseDto(
    int Id, string DisplayId, int ProjectId, string Title,
    string? Preconditions, string? Steps, string? ExpectedResult,
    RunStatus LastRunStatus, DateTime? LastRunAt, UserDto? LastRunBy,
    LinkedIssueDto? LinkedIssue, bool NeedsRetest, ComponentDto? Component,
    UserDto CreatedBy, DateTime CreatedAt);

public record TestRunDto(
    int Id, RunStatus Status, string? Note, string? Environment, string? Build,
    UserDto RunBy, DateTime RunAt);

public record TestCaseDetailDto(
    int Id, string DisplayId, int ProjectId, string Title,
    string? Preconditions, string? Steps, string? ExpectedResult,
    RunStatus LastRunStatus, DateTime? LastRunAt, UserDto? LastRunBy,
    LinkedIssueDto? LinkedIssue, bool NeedsRetest, ComponentDto? Component,
    UserDto CreatedBy, DateTime CreatedAt, IReadOnlyList<TestRunDto> Runs);

public class CreateTestCaseDto
{
    [Required]
    public int ProjectId { get; set; }

    [Required, MaxLength(200)]
    public string Title { get; set; } = string.Empty;

    [MaxLength(20000)]
    public string? Preconditions { get; set; }

    [MaxLength(20000)]
    public string? Steps { get; set; }

    [MaxLength(20000)]
    public string? ExpectedResult { get; set; }

    public int? ComponentId { get; set; }

    [Required]
    public int CreatedById { get; set; }
}

public class UpdateTestCaseDto
{
    [Required, MaxLength(200)]
    public string Title { get; set; } = string.Empty;

    [MaxLength(20000)]
    public string? Preconditions { get; set; }

    [MaxLength(20000)]
    public string? Steps { get; set; }

    [MaxLength(20000)]
    public string? ExpectedResult { get; set; }

    public int? ComponentId { get; set; }
}

public class RecordRunDto
{
    [Required]
    [EnumDataType(typeof(RunStatus))]
    public RunStatus Status { get; set; }

    [Required]
    public int UserId { get; set; }

    [MaxLength(5000)]
    public string? Note { get; set; }

    [MaxLength(100)]
    public string? Environment { get; set; }

    [MaxLength(100)]
    public string? Build { get; set; }
}

public class CreateIssueFromTestDto
{
    [Required]
    public int ReporterId { get; set; }

    public Priority Priority { get; set; } = Priority.High;
    public Severity Severity { get; set; } = Severity.Major;
}
