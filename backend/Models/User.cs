using System.ComponentModel.DataAnnotations;

namespace Snag.Api.Models;

public class User
{
    public int Id { get; set; }

    [Required, MaxLength(120)]
    public string Name { get; set; } = string.Empty;

    [Required, MaxLength(200), EmailAddress]
    public string Email { get; set; } = string.Empty;

    // Hex color used for the avatar chip, e.g. #4f46e5
    [Required, MaxLength(9)]
    public string AvatarColor { get; set; } = "#4f46e5";
}
