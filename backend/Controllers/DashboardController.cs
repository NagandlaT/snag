using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Snag.Api.Data;
using Snag.Api.Dtos;
using Snag.Api.Middleware;
using Snag.Api.Models;

namespace Snag.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class DashboardController : ControllerBase
{
    private readonly SnagDbContext _db;
    public DashboardController(SnagDbContext db) => _db = db;

    // GET /api/dashboard?projectId=
    [HttpGet]
    public async Task<ActionResult<DashboardDto>> Get([FromQuery] int projectId)
    {
        if (!await _db.Projects.AnyAsync(p => p.Id == projectId))
            throw new AppException("Project not found.", 404);

        var issues = _db.Issues.Where(i => i.ProjectId == projectId);

        var openStatuses = new[] { IssueStatus.New, IssueStatus.Assigned, IssueStatus.Reopened };
        var openCount = await issues.CountAsync(i => openStatuses.Contains(i.Status));
        var inProgress = await issues.CountAsync(i => i.Status == IssueStatus.InProgress);
        var resolvedAwaiting = await issues.CountAsync(i => i.Status == IssueStatus.Resolved);

        var now = DateTime.UtcNow;
        var monthStart = new DateTime(now.Year, now.Month, 1, 0, 0, 0, DateTimeKind.Utc);
        var closedThisMonth = await issues.CountAsync(i =>
            i.Status == IssueStatus.Closed && i.UpdatedAt >= monthStart);

        var byPriority = await issues
            .GroupBy(i => i.Priority)
            .Select(g => new { Priority = g.Key, Count = g.Count() })
            .ToListAsync();
        var byPriorityItems = Enum.GetValues<Priority>()
            .Select(p => new CountItem(p.ToString(),
                byPriority.FirstOrDefault(x => x.Priority == p)?.Count ?? 0))
            .ToList();

        var byAssigneeRaw = await issues
            .Include(i => i.Assignee)
            .Where(i => i.AssigneeId != null)
            .GroupBy(i => i.Assignee!.Name)
            .Select(g => new CountItem(g.Key, g.Count()))
            .ToListAsync();
        var unassigned = await issues.CountAsync(i => i.AssigneeId == null);
        var byAssignee = byAssigneeRaw.OrderByDescending(x => x.Count).ToList();
        if (unassigned > 0) byAssignee.Add(new CountItem("Unassigned", unassigned));

        var recent = await _db.IssueHistories
            .Where(h => h.Issue!.ProjectId == projectId)
            .Include(h => h.Issue)
            .Include(h => h.User)
            .OrderByDescending(h => h.ChangedAt)
            .Take(15)
            .Select(h => new ActivityItem(
                h.IssueId, h.Issue!.DisplayId, h.User!.Name,
                h.Field, h.OldValue, h.NewValue, h.ChangedAt))
            .ToListAsync();

        return Ok(new DashboardDto(openCount, inProgress, resolvedAwaiting, closedThisMonth,
            byPriorityItems, byAssignee, recent));
    }
}
