using System.ComponentModel.DataAnnotations;

namespace Snag.Api.Models;

public class IssueHistory
{
    public int Id { get; set; }

    public int IssueId { get; set; }
    public Issue? Issue { get; set; }

    // Actor who made the change.
    public int UserId { get; set; }
    public User? User { get; set; }

    [Required, MaxLength(50)]
    public string Field { get; set; } = string.Empty; // e.g. "Status", "Assignee"

    [MaxLength(200)]
    public string? OldValue { get; set; }

    [MaxLength(200)]
    public string? NewValue { get; set; }

    public DateTime ChangedAt { get; set; } = DateTime.UtcNow;
}
