namespace Snag.Api.Dtos;

public record CountItem(string Label, int Count);

public record ActivityItem(
    int IssueId, string IssueDisplayId, string ActorName,
    string Field, string? OldValue, string? NewValue, DateTime ChangedAt);

public record DashboardDto(
    int OpenIssues,
    int InProgress,
    int ResolvedAwaitingRetest,
    int ClosedThisMonth,
    IReadOnlyList<CountItem> ByPriority,
    IReadOnlyList<CountItem> ByAssignee,
    IReadOnlyList<ActivityItem> RecentActivity);
