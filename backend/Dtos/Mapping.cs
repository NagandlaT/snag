using Snag.Api.Models;
using Snag.Api.Services;

namespace Snag.Api.Dtos;

/// <summary>Entity -> DTO projections used across controllers.</summary>
public static class Mapping
{
    public static UserDto ToDto(this User u) =>
        new(u.Id, u.Name, u.Email, u.AvatarColor);

    public static UserDto? ToDtoOrNull(this User? u) => u is null ? null : u.ToDto();

    public static ProjectDto ToDto(this Project p) =>
        new(p.Id, p.Key, p.Name, p.Description, p.Status, p.CreatedAt);

    public static ComponentDto? ToDtoOrNull(this Component? c) =>
        c is null ? null : new ComponentDto(c.Id, c.Name);

    public static IssueListItemDto ToListItem(this Issue i) =>
        new(i.Id, i.DisplayId, i.ProjectId, i.Title, i.Type, i.Priority, i.Severity,
            i.Status, i.Assignee.ToDtoOrNull(), i.Reporter!.ToDto(),
            i.Component.ToDtoOrNull(),
            i.CreatedAt, i.UpdatedAt, i.ResolvedAt);

    public static IssueDetailDto ToDetail(this Issue i, IEnumerable<TestCase>? linkedTestCases = null) =>
        new(i.Id, i.DisplayId, i.ProjectId, i.Title, i.Description,
            i.Type, i.Priority, i.Severity, i.Status,
            i.Reporter!.ToDto(), i.Assignee.ToDtoOrNull(), i.Component.ToDtoOrNull(),
            i.CreatedAt, i.UpdatedAt, i.ResolvedAt,
            IssueWorkflow.NextStates(i.Status).ToList(),
            i.Comments.OrderBy(c => c.CreatedAt)
                .Select(c => new IssueCommentDto(c.Id, c.User!.ToDto(), c.Body, c.CreatedAt)).ToList(),
            i.History.OrderByDescending(h => h.ChangedAt)
                .Select(h => new IssueHistoryDto(h.Id, h.User!.ToDto(), h.Field, h.OldValue, h.NewValue, h.ChangedAt)).ToList(),
            (linkedTestCases ?? Enumerable.Empty<TestCase>())
                .Select(t => new LinkedTestCaseDto(t.Id, t.DisplayId)).ToList());

    private static LinkedIssueDto? LinkedIssueDto(this TestCase t) =>
        t.LinkedIssue is null
            ? null
            : new LinkedIssueDto(t.LinkedIssue.Id, t.LinkedIssue.DisplayId, t.LinkedIssue.Status);

    public static TestCaseDto ToDto(this TestCase t) =>
        new(t.Id, t.DisplayId, t.ProjectId, t.Title, t.Preconditions, t.Steps, t.ExpectedResult,
            t.LastRunStatus, t.LastRunAt, t.LastRunBy.ToDtoOrNull(),
            t.LinkedIssueDto(), t.NeedsRetest, t.Component.ToDtoOrNull(),
            t.CreatedBy!.ToDto(), t.CreatedAt);

    public static TestRunDto ToDto(this TestRun r) =>
        new(r.Id, r.Status, r.Note, r.Environment, r.Build, r.RunBy!.ToDto(), r.RunAt);

    public static TestCaseDetailDto ToDetail(this TestCase t) =>
        new(t.Id, t.DisplayId, t.ProjectId, t.Title, t.Preconditions, t.Steps, t.ExpectedResult,
            t.LastRunStatus, t.LastRunAt, t.LastRunBy.ToDtoOrNull(),
            t.LinkedIssueDto(), t.NeedsRetest, t.Component.ToDtoOrNull(),
            t.CreatedBy!.ToDto(), t.CreatedAt,
            t.Runs.OrderByDescending(r => r.RunAt).Select(r => r.ToDto()).ToList());

    private static readonly string[] ImageExtensions = { ".png", ".jpg", ".jpeg", ".gif", ".webp" };

    public static bool LooksLikeImage(this Document d) =>
        (d.ContentType?.StartsWith("image/", StringComparison.OrdinalIgnoreCase) ?? false)
        || ImageExtensions.Contains(Path.GetExtension(d.FileName).ToLowerInvariant());

    public static DocumentDto ToDto(this Document d) =>
        new(d.Id, d.ProjectId, d.Category, d.FileName, d.FileSizeBytes, d.ContentType,
            d.Caption,
            d.TestCaseId, d.TestCase?.DisplayId,
            d.IssueId, d.Issue?.DisplayId,
            d.LooksLikeImage(), d.UploadedBy!.ToDto(), d.UploadedAt);
}
