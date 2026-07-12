using System.ComponentModel.DataAnnotations;

namespace Snag.Api.Models;

public class IssueComment
{
    public int Id { get; set; }

    public int IssueId { get; set; }
    public Issue? Issue { get; set; }

    public int UserId { get; set; }
    public User? User { get; set; }

    [Required, MaxLength(5000)]
    public string Body { get; set; } = string.Empty;

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
