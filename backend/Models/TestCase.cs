using System.ComponentModel.DataAnnotations;

namespace Snag.Api.Models;

public class TestCase
{
    public int Id { get; set; }

    // Auto-generated, e.g. HAL-TC-1.
    [Required, MaxLength(30)]
    public string DisplayId { get; set; } = string.Empty;

    public int ProjectId { get; set; }
    public Project? Project { get; set; }

    // Feature / area this test case belongs to (optional).
    public int? ComponentId { get; set; }
    public Component? Component { get; set; }

    [Required, MaxLength(200)]
    public string Title { get; set; } = string.Empty;

    public string? Preconditions { get; set; }
    public string? Steps { get; set; }
    public string? ExpectedResult { get; set; }

    public RunStatus LastRunStatus { get; set; } = RunStatus.NotRun;
    public DateTime? LastRunAt { get; set; }

    public int? LastRunById { get; set; }
    public User? LastRunBy { get; set; }

    public int? LinkedIssueId { get; set; }
    public Issue? LinkedIssue { get; set; }

    // Flagged true when a linked issue is Resolved, so testers know to re-run.
    // Cleared whenever a new run is recorded.
    public bool NeedsRetest { get; set; }

    public int CreatedById { get; set; }
    public User? CreatedBy { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public ICollection<TestRun> Runs { get; set; } = new List<TestRun>();
}
