using System.ComponentModel.DataAnnotations;

namespace Snag.Api.Dtos;

public record UserDto(int Id, string Name, string Email, string AvatarColor);

public class CreateUserDto
{
    [Required, MaxLength(120)]
    public string Name { get; set; } = string.Empty;

    [Required, MaxLength(200), EmailAddress]
    public string Email { get; set; } = string.Empty;

    [MaxLength(9)]
    public string? AvatarColor { get; set; }
}
