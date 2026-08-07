using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Snag.Api.Data;
using Snag.Api.Dtos;
using Snag.Api.Middleware;
using Snag.Api.Models;

namespace Snag.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class ComponentsController : ControllerBase
{
    private readonly SnagDbContext _db;
    public ComponentsController(SnagDbContext db) => _db = db;

    // GET /api/components?projectId=
    [HttpGet]
    public async Task<ActionResult<IEnumerable<ComponentDto>>> List([FromQuery] int projectId)
    {
        var items = await _db.Components
            .Where(c => c.ProjectId == projectId)
            .OrderBy(c => c.Name)
            .Select(c => new ComponentDto(c.Id, c.Name))
            .ToListAsync();
        return Ok(items);
    }

    [HttpPost]
    public async Task<ActionResult<ComponentDto>> Create(CreateComponentDto dto)
    {
        if (!await _db.Projects.AnyAsync(p => p.Id == dto.ProjectId))
            throw new AppException("Project not found.", 404);

        var name = dto.Name.Trim();
        var existing = await _db.Components
            .FirstOrDefaultAsync(c => c.ProjectId == dto.ProjectId && c.Name == name);
        if (existing is not null)
            return Ok(new ComponentDto(existing.Id, existing.Name)); // idempotent

        var component = new Component { ProjectId = dto.ProjectId, Name = name };
        _db.Components.Add(component);
        await _db.SaveChangesAsync();
        return CreatedAtAction(nameof(List), new { projectId = dto.ProjectId },
            new ComponentDto(component.Id, component.Name));
    }
}
