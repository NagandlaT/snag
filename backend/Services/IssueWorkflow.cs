using Snag.Api.Models;

namespace Snag.Api.Services;

/// <summary>
/// Single source of truth for the issue status workflow.
/// New -> Assigned -> InProgress -> Resolved | Invalid
/// Resolved -> Closed | Reopened ; Reopened behaves like Assigned (-> InProgress).
/// Closed -> Reopened so closed items can be revisited.
/// </summary>
public static class IssueWorkflow
{
    private static readonly Dictionary<IssueStatus, IssueStatus[]> Allowed = new()
    {
        [IssueStatus.New] = new[] { IssueStatus.Assigned, IssueStatus.Invalid },
        [IssueStatus.Assigned] = new[] { IssueStatus.InProgress, IssueStatus.Invalid },
        [IssueStatus.InProgress] = new[] { IssueStatus.Resolved, IssueStatus.Invalid },
        [IssueStatus.Resolved] = new[] { IssueStatus.Closed, IssueStatus.Reopened },
        [IssueStatus.Reopened] = new[] { IssueStatus.InProgress, IssueStatus.Invalid },
        [IssueStatus.Invalid] = new[] { IssueStatus.Reopened },
        [IssueStatus.Closed] = new[] { IssueStatus.Reopened },
    };

    public static IReadOnlyList<IssueStatus> NextStates(IssueStatus current) =>
        Allowed.TryGetValue(current, out var next) ? next : Array.Empty<IssueStatus>();

    public static bool CanTransition(IssueStatus from, IssueStatus to) =>
        from == to || NextStates(from).Contains(to);

    /// <summary>
    /// Applies a status change to the issue, enforcing valid transitions and
    /// stamping timestamps. Returns an error message if the transition is invalid,
    /// otherwise null. Does NOT persist or write history — the caller does that.
    /// </summary>
    public static string? ApplyStatus(Issue issue, IssueStatus target)
    {
        if (issue.Status == target)
            return null;

        if (!CanTransition(issue.Status, target))
        {
            var options = string.Join(", ", NextStates(issue.Status));
            return $"Invalid transition from {issue.Status} to {target}. " +
                   (string.IsNullOrEmpty(options)
                       ? "This status is terminal."
                       : $"Allowed next states: {options}.");
        }

        issue.Status = target;
        if (target == IssueStatus.Resolved)
            issue.ResolvedAt = DateTime.UtcNow;
        else if (target == IssueStatus.Reopened)
            issue.ResolvedAt = null;

        return null;
    }
}
