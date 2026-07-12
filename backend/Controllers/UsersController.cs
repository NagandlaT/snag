using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Snag.Api.Data;
using Snag.Api.Dtos;
using Snag.Api.Middleware;
using Snag.Api.Models;

namespace Snag.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class UsersController : ControllerBase
{
    private readonly SnagDbContext _db;
    public UsersController(SnagDbContext db) => _db = db;

    [HttpGet]
    public async Task<ActionResult<IEnumerable<UserDto>>> List()
    {
        var users = await _db.Users.OrderBy(u => u.Name)
            .Select(u => u.ToDto()).ToListAsync();
        return Ok(users);
    }

    [HttpPost]
    public async Task<ActionResult<UserDto>> Create(CreateUserDto dto)
    {
        var email = dto.Email.Trim().ToLowerInvariant();
        if (await _db.Users.AnyAsync(u => u.Email == email))
            throw new AppException($"A user with email '{email}' already exists.", 409);

        var user = new User
        {
            Name = dto.Name.Trim(),
            Email = email,
            AvatarColor = string.IsNullOrWhiteSpace(dto.AvatarColor) ? "#4f46e5" : dto.AvatarColor!
        };
        _db.Users.Add(user);
        await _db.SaveChangesAsync();
        return CreatedAtAction(nameof(List), new { id = user.Id }, user.ToDto());
    }
}
