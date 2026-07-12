using System.ComponentModel.DataAnnotations;

namespace Snag.Api.Models;

public class Project
{
    public int Id { get; set; }

    [Required, MaxLength(10)]
    public string Key { get; set; } = string.Empty;

    [Required, MaxLength(120)]
    public string Name { get; set; } = string.Empty;

    [MaxLength(2000)]
    public string? Description { get; set; }

    public ProjectStatus Status { get; set; } = ProjectStatus.Active;

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public ICollection<Issue> Issues { get; set; } = new List<Issue>();
    public ICollection<TestCase> TestCases { get; set; } = new List<TestCase>();
    public ICollection<Document> Documents { get; set; } = new List<Document>();
}
