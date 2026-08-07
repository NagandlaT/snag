using System.ComponentModel.DataAnnotations;

namespace Snag.Api.Models;

public class Issue
{
    public int Id { get; set; }

    // Auto-generated, e.g. HAL-0001. Unique per project.
    [Required, MaxLength(30)]
    public string DisplayId { get; set; } = string.Empty;

    public int ProjectId { get; set; }
    public Project? Project { get; set; }

    [Required, MaxLength(200)]
    public string Title { get; set; } = string.Empty;

    public string? Description { get; set; }

    public IssueType Type { get; set; } = IssueType.Bug;
    public Priority Priority { get; set; } = Priority.Medium;
    public Severity Severity { get; set; } = Severity.Major;
    public IssueStatus Status { get; set; } = IssueStatus.New;

    public int ReporterId { get; set; }
    public User? Reporter { get; set; }

    public int? AssigneeId { get; set; }
    public User? Assignee { get; set; }

    // Feature / area this issue belongs to (optional).
    public int? ComponentId { get; set; }
    public Component? Component { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? ResolvedAt { get; set; }

    public ICollection<IssueComment> Comments { get; set; } = new List<IssueComment>();
    public ICollection<IssueHistory> History { get; set; } = new List<IssueHistory>();
}
