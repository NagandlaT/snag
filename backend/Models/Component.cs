using System.ComponentModel.DataAnnotations;

namespace Snag.Api.Models;

/// <summary>
/// A feature / area / page within a project (e.g. "Login", "Checkout").
/// Issues can be tagged with one component so they can be filtered by feature.
/// </summary>
public class Component
{
    public int Id { get; set; }

    public int ProjectId { get; set; }
    public Project? Project { get; set; }

    [Required, MaxLength(100)]
    public string Name { get; set; } = string.Empty;
}
