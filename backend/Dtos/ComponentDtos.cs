using System.ComponentModel.DataAnnotations;

namespace Snag.Api.Dtos;

public record ComponentDto(int Id, string Name);

public class CreateComponentDto
{
    [Required]
    public int ProjectId { get; set; }

    [Required, MaxLength(100)]
    public string Name { get; set; } = string.Empty;
}
