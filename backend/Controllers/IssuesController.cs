using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Snag.Api.Data;
using Snag.Api.Dtos;
using Snag.Api.Middleware;
using Snag.Api.Models;
using Snag.Api.Services;

namespace Snag.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class IssuesController : ControllerBase
{
    private readonly SnagDbContext _db;
    private readonly DisplayIdService _ids;

    public IssuesController(SnagDbContext db, DisplayIdService ids)
    {
        _db = db;
        _ids = ids;
    }

    // GET /api/issues?projectId=&status=&assigneeId=&type=&priority=&search=
    [HttpGet]
    public async Task<ActionResult<IEnumerable<IssueListItemDto>>> List(
        [FromQuery] int? projectId,
        [FromQuery] IssueStatus? status,
        [FromQuery] int? assigneeId,
        [FromQuery] IssueType? type,
        [FromQuery] Priority? priority,
        [FromQuery] int? componentId,
        [FromQuery] string? search)
    {
        var q = _db.Issues
            .Include(i => i.Reporter)
            .Include(i => i.Assignee)
            .Include(i => i.Component)
            .AsQueryable();

        if (projectId is not null) q = q.Where(i => i.ProjectId == projectId);
        if (status is not null) q = q.Where(i => i.Status == status);
        if (assigneeId is not null) q = q.Where(i => i.AssigneeId == assigneeId);
        if (type is not null) q = q.Where(i => i.Type == type);
        if (priority is not null) q = q.Where(i => i.Priority == priority);
        if (componentId is not null) q = q.Where(i => i.ComponentId == componentId);
        if (!string.IsNullOrWhiteSpace(search))
        {
            var s = search.Trim();
            q = q.Where(i => i.Title.Contains(s) || i.DisplayId.Contains(s));
        }

        var items = await q.OrderByDescending(i => i.UpdatedAt)
            .Select(i => i.ToListItem())
            .ToListAsync();
        return Ok(items);
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<IssueDetailDto>> Get(int id)
    {
        var issue = await LoadDetail(id);
        if (issue is null) throw new AppException("Issue not found.", 404);
        var linkedTestCases = await _db.TestCases
            .Where(t => t.LinkedIssueId == id)
            .ToListAsync();
        return Ok(issue.ToDetail(linkedTestCases));
    }

    [HttpPost]
    public async Task<ActionResult<IssueDetailDto>> Create(CreateIssueDto dto)
    {
        var project = await _db.Projects.FindAsync(dto.ProjectId)
            ?? throw new AppException("Project not found.", 404);
        await EnsureUser(dto.ReporterId, "Reporter");
        if (dto.AssigneeId is not null) await EnsureUser(dto.AssigneeId.Value, "Assignee");
        await EnsureComponent(dto.ComponentId, project.Id);

        var now = DateTime.UtcNow;
        var issue = new Issue
        {
            ProjectId = project.Id,
            DisplayId = await _ids.NextIssueIdAsync(project.Id, project.Key),
            Title = dto.Title.Trim(),
            Description = dto.Description,
            Type = dto.Type,
            Priority = dto.Priority,
            Severity = dto.Severity,
            ReporterId = dto.ReporterId,
            AssigneeId = dto.AssigneeId,
            ComponentId = dto.ComponentId,
            // Setting an assignee at creation moves New -> Assigned.
            Status = dto.AssigneeId is not null ? IssueStatus.Assigned : IssueStatus.New,
            CreatedAt = now,
            UpdatedAt = now
        };
        _db.Issues.Add(issue);
        await _db.SaveChangesAsync();

        var detail = await LoadDetail(issue.Id);
        return CreatedAtAction(nameof(Get), new { id = issue.Id }, detail!.ToDetail());
    }

    [HttpPut("{id:int}")]
    public async Task<ActionResult<IssueDetailDto>> Update(int id, UpdateIssueDto dto)
    {
        var issue = await _db.Issues.FindAsync(id);
        if (issue is null) throw new AppException("Issue not found.", 404);
        await EnsureUser(dto.ActorId, "Actor");
        await EnsureComponent(dto.ComponentId, issue.ProjectId);

        issue.Title = dto.Title.Trim();
        issue.Description = dto.Description;
        issue.Type = dto.Type;
        issue.Priority = dto.Priority;
        issue.Severity = dto.Severity;
        issue.ComponentId = dto.ComponentId;
        issue.UpdatedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync();

        var detail = await LoadDetail(id);
        return Ok(detail!.ToDetail());
    }

    // PATCH /api/issues/{id}/status
    [HttpPatch("{id:int}/status")]
    public async Task<ActionResult<IssueDetailDto>> ChangeStatus(int id, ChangeStatusDto dto)
    {
        var issue = await _db.Issues.FindAsync(id);
        if (issue is null) throw new AppException("Issue not found.", 404);
        await EnsureUser(dto.ActorId, "Actor");

        var old = issue.Status;
        var error = IssueWorkflow.ApplyStatus(issue, dto.Status);
        if (error is not null) throw new AppException(error, 400);

        if (old != issue.Status)
        {
            _db.IssueHistories.Add(new IssueHistory
            {
                IssueId = issue.Id,
                UserId = dto.ActorId,
                Field = "Status",
                OldValue = old.ToString(),
                NewValue = issue.Status.ToString(),
                ChangedAt = DateTime.UtcNow
            });
            issue.UpdatedAt = DateTime.UtcNow;

            // QA loop: when a bug is Resolved, any test case linked to it needs
            // a re-run to confirm the fix.
            if (issue.Status == IssueStatus.Resolved)
            {
                var linked = await _db.TestCases
                    .Where(t => t.LinkedIssueId == issue.Id)
                    .ToListAsync();
                foreach (var tc in linked)
                    tc.NeedsRetest = true;
            }

            await _db.SaveChangesAsync();
        }

        var detail = await LoadDetail(id);
        return Ok(detail!.ToDetail());
    }

    // PATCH /api/issues/{id}/assignee
    [HttpPatch("{id:int}/assignee")]
    public async Task<ActionResult<IssueDetailDto>> ChangeAssignee(int id, ChangeAssigneeDto dto)
    {
        var issue = await _db.Issues.FindAsync(id);
        if (issue is null) throw new AppException("Issue not found.", 404);
        await EnsureUser(dto.ActorId, "Actor");

        User? newAssignee = null;
        if (dto.AssigneeId is not null)
            newAssignee = await EnsureUser(dto.AssigneeId.Value, "Assignee");

        if (issue.AssigneeId == dto.AssigneeId)
        {
            var same = await LoadDetail(id);
            return Ok(same!.ToDetail());
        }

        var oldId = issue.AssigneeId;
        var oldName = oldId is null ? "Unassigned"
            : (await _db.Users.FindAsync(oldId.Value))?.Name ?? "Unknown";

        issue.AssigneeId = dto.AssigneeId;
        // Assigning an unassigned New issue moves it to Assigned.
        if (dto.AssigneeId is not null && issue.Status == IssueStatus.New)
        {
            IssueWorkflow.ApplyStatus(issue, IssueStatus.Assigned);
            _db.IssueHistories.Add(new IssueHistory
            {
                IssueId = issue.Id,
                UserId = dto.ActorId,
                Field = "Status",
                OldValue = IssueStatus.New.ToString(),
                NewValue = IssueStatus.Assigned.ToString(),
                ChangedAt = DateTime.UtcNow
            });
        }

        _db.IssueHistories.Add(new IssueHistory
        {
            IssueId = issue.Id,
            UserId = dto.ActorId,
            Field = "Assignee",
            OldValue = oldName,
            NewValue = newAssignee?.Name ?? "Unassigned",
            ChangedAt = DateTime.UtcNow
        });
        issue.UpdatedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync();

        var detail = await LoadDetail(id);
        return Ok(detail!.ToDetail());
    }

    // POST /api/issues/{id}/comments
    [HttpPost("{id:int}/comments")]
    public async Task<ActionResult<IssueDetailDto>> AddComment(int id, CreateCommentDto dto)
    {
        var issue = await _db.Issues.FindAsync(id);
        if (issue is null) throw new AppException("Issue not found.", 404);
        await EnsureUser(dto.UserId, "User");

        _db.IssueComments.Add(new IssueComment
        {
            IssueId = id,
            UserId = dto.UserId,
            Body = dto.Body.Trim(),
            CreatedAt = DateTime.UtcNow
        });
        issue.UpdatedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync();

        var detail = await LoadDetail(id);
        return Ok(detail!.ToDetail());
    }

    private Task<Issue?> LoadDetail(int id) =>
        _db.Issues
            .Include(i => i.Reporter)
            .Include(i => i.Assignee)
            .Include(i => i.Component)
            .Include(i => i.Comments).ThenInclude(c => c.User)
            .Include(i => i.History).ThenInclude(h => h.User)
            .FirstOrDefaultAsync(i => i.Id == id);

    private async Task<User> EnsureUser(int userId, string label)
    {
        var user = await _db.Users.FindAsync(userId);
        if (user is null) throw new AppException($"{label} user not found.", 400);
        return user;
    }

    private async Task EnsureComponent(int? componentId, int projectId)
    {
        if (componentId is null) return;
        var component = await _db.Components.FindAsync(componentId.Value);
        if (component is null || component.ProjectId != projectId)
            throw new AppException("Feature not found for this project.", 400);
    }
}
