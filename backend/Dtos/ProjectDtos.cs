using System.ComponentModel.DataAnnotations;
using Snag.Api.Models;

namespace Snag.Api.Dtos;

public record ProjectDto(int Id, string Key, string Name, string? Description,
    ProjectStatus Status, DateTime CreatedAt);

public class CreateProjectDto
{
    [Required, MaxLength(120)]
    public string Name { get; set; } = string.Empty;

    [Required, MaxLength(10), RegularExpression("^[A-Za-z0-9]+$",
        ErrorMessage = "Key must be letters and digits only.")]
    public string Key { get; set; } = string.Empty;

    [MaxLength(2000)]
    public string? Description { get; set; }
}

public class UpdateProjectDto
{
    [Required, MaxLength(120)]
    public string Name { get; set; } = string.Empty;

    [MaxLength(2000)]
    public string? Description { get; set; }

    public ProjectStatus Status { get; set; }
}
