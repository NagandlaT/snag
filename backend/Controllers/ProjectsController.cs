using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Snag.Api.Data;
using Snag.Api.Dtos;
using Snag.Api.Middleware;
using Snag.Api.Models;

namespace Snag.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class ProjectsController : ControllerBase
{
    private readonly SnagDbContext _db;
    public ProjectsController(SnagDbContext db) => _db = db;

    // GET /api/projects?includeArchived=false
    [HttpGet]
    public async Task<ActionResult<IEnumerable<ProjectDto>>> List([FromQuery] bool includeArchived = false)
    {
        var q = _db.Projects.AsQueryable();
        if (!includeArchived)
            q = q.Where(p => p.Status == ProjectStatus.Active);

        var items = await q.OrderBy(p => p.Name)
            .Select(p => p.ToDto())
            .ToListAsync();
        return Ok(items);
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<ProjectDto>> Get(int id)
    {
        var p = await _db.Projects.FindAsync(id);
        if (p is null) throw new AppException("Project not found.", 404);
        return Ok(p.ToDto());
    }

    [HttpPost]
    public async Task<ActionResult<ProjectDto>> Create(CreateProjectDto dto)
    {
        var key = dto.Key.Trim().ToUpperInvariant();
        if (await _db.Projects.AnyAsync(p => p.Key == key))
            throw new AppException($"Project key '{key}' is already in use.", 409);

        var project = new Project
        {
            Key = key,
            Name = dto.Name.Trim(),
            Description = dto.Description,
            Status = ProjectStatus.Active,
            CreatedAt = DateTime.UtcNow
        };
        _db.Projects.Add(project);
        await _db.SaveChangesAsync();
        return CreatedAtAction(nameof(Get), new { id = project.Id }, project.ToDto());
    }

    [HttpPut("{id:int}")]
    public async Task<ActionResult<ProjectDto>> Update(int id, UpdateProjectDto dto)
    {
        var p = await _db.Projects.FindAsync(id);
        if (p is null) throw new AppException("Project not found.", 404);

        p.Name = dto.Name.Trim();
        p.Description = dto.Description;
        p.Status = dto.Status;
        await _db.SaveChangesAsync();
        return Ok(p.ToDto());
    }
}
