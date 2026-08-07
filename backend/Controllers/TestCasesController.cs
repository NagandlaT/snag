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
public class TestCasesController : ControllerBase
{
    private readonly SnagDbContext _db;
    private readonly DisplayIdService _ids;

    public TestCasesController(SnagDbContext db, DisplayIdService ids)
    {
        _db = db;
        _ids = ids;
    }

    // GET /api/testcases?projectId=&lastRunStatus=&componentId=&search=
    [HttpGet]
    public async Task<ActionResult<IEnumerable<TestCaseDto>>> List(
        [FromQuery] int? projectId,
        [FromQuery] RunStatus? lastRunStatus,
        [FromQuery] int? componentId,
        [FromQuery] string? search)
    {
        var q = _db.TestCases
            .Include(t => t.CreatedBy)
            .Include(t => t.LastRunBy)
            .Include(t => t.LinkedIssue)
            .Include(t => t.Component)
            .AsQueryable();

        if (projectId is not null) q = q.Where(t => t.ProjectId == projectId);
        if (lastRunStatus is not null) q = q.Where(t => t.LastRunStatus == lastRunStatus);
        if (componentId is not null) q = q.Where(t => t.ComponentId == componentId);
        if (!string.IsNullOrWhiteSpace(search))
        {
            var s = search.Trim();
            q = q.Where(t => t.Title.Contains(s) || t.DisplayId.Contains(s));
        }

        var items = await q.OrderByDescending(t => t.CreatedAt)
            .Select(t => t.ToDto())
            .ToListAsync();
        return Ok(items);
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<TestCaseDetailDto>> Get(int id)
    {
        var tc = await LoadFull(id);
        if (tc is null) throw new AppException("Test case not found.", 404);
        return Ok(tc.ToDetail());
    }

    [HttpPost]
    public async Task<ActionResult<TestCaseDto>> Create(CreateTestCaseDto dto)
    {
        var project = await _db.Projects.FindAsync(dto.ProjectId)
            ?? throw new AppException("Project not found.", 404);
        await EnsureUser(dto.CreatedById, "Creator");
        await EnsureComponent(dto.ComponentId, project.Id);

        var tc = new TestCase
        {
            ProjectId = project.Id,
            DisplayId = await _ids.NextTestCaseIdAsync(project.Id, project.Key),
            Title = dto.Title.Trim(),
            Preconditions = dto.Preconditions,
            Steps = dto.Steps,
            ExpectedResult = dto.ExpectedResult,
            ComponentId = dto.ComponentId,
            LastRunStatus = RunStatus.NotRun,
            CreatedById = dto.CreatedById,
            CreatedAt = DateTime.UtcNow
        };
        _db.TestCases.Add(tc);
        await _db.SaveChangesAsync();

        var full = await LoadFull(tc.Id);
        return CreatedAtAction(nameof(Get), new { id = tc.Id }, full!.ToDto());
    }

    [HttpPut("{id:int}")]
    public async Task<ActionResult<TestCaseDto>> Update(int id, UpdateTestCaseDto dto)
    {
        var tc = await _db.TestCases.FindAsync(id);
        if (tc is null) throw new AppException("Test case not found.", 404);
        await EnsureComponent(dto.ComponentId, tc.ProjectId);

        tc.Title = dto.Title.Trim();
        tc.Preconditions = dto.Preconditions;
        tc.Steps = dto.Steps;
        tc.ExpectedResult = dto.ExpectedResult;
        tc.ComponentId = dto.ComponentId;
        await _db.SaveChangesAsync();

        var full = await LoadFull(id);
        return Ok(full!.ToDto());
    }

    // PATCH /api/testcases/{id}/run
    [HttpPatch("{id:int}/run")]
    public async Task<ActionResult<TestCaseDetailDto>> RecordRun(int id, RecordRunDto dto)
    {
        var tc = await _db.TestCases.FindAsync(id);
        if (tc is null) throw new AppException("Test case not found.", 404);
        if (dto.Status == RunStatus.NotRun)
            throw new AppException("Recorded run status must be Pass, Fail, or Blocked.", 400);
        await EnsureUser(dto.UserId, "User");

        var now = DateTime.UtcNow;

        // Append to the run history...
        _db.TestRuns.Add(new TestRun
        {
            TestCaseId = tc.Id,
            Status = dto.Status,
            Note = string.IsNullOrWhiteSpace(dto.Note) ? null : dto.Note.Trim(),
            Environment = string.IsNullOrWhiteSpace(dto.Environment) ? null : dto.Environment.Trim(),
            Build = string.IsNullOrWhiteSpace(dto.Build) ? null : dto.Build.Trim(),
            RunById = dto.UserId,
            RunAt = now
        });

        // ...and update the denormalised "latest run" snapshot.
        tc.LastRunStatus = dto.Status;
        tc.LastRunAt = now;
        tc.LastRunById = dto.UserId;
        // Recording any run means the retest has happened.
        tc.NeedsRetest = false;
        await _db.SaveChangesAsync();

        var full = await LoadFull(id);
        return Ok(full!.ToDetail());
    }

    // POST /api/testcases/{id}/create-issue
    [HttpPost("{id:int}/create-issue")]
    public async Task<ActionResult<IssueDetailDto>> CreateLinkedIssue(int id, CreateIssueFromTestDto dto)
    {
        var tc = await _db.TestCases.Include(t => t.Project).FirstOrDefaultAsync(t => t.Id == id);
        if (tc is null) throw new AppException("Test case not found.", 404);
        await EnsureUser(dto.ReporterId, "Reporter");

        var descriptionParts = new List<string>
        {
            $"Auto-created from failed test case {tc.DisplayId}.",
            ""
        };
        if (!string.IsNullOrWhiteSpace(tc.Preconditions))
            descriptionParts.Add($"Preconditions:\n{tc.Preconditions}\n");
        descriptionParts.Add($"Steps:\n{tc.Steps}\n");
        descriptionParts.Add($"Expected result:\n{tc.ExpectedResult}");

        var now = DateTime.UtcNow;
        var issue = new Issue
        {
            ProjectId = tc.ProjectId,
            DisplayId = await _ids.NextIssueIdAsync(tc.ProjectId, tc.Project!.Key),
            Title = $"Test failed: {tc.Title}",
            Description = string.Join("\n", descriptionParts),
            Type = IssueType.Bug,
            Priority = dto.Priority,
            Severity = dto.Severity,
            Status = IssueStatus.New,
            ReporterId = dto.ReporterId,
            CreatedAt = now,
            UpdatedAt = now
        };
        _db.Issues.Add(issue);
        await _db.SaveChangesAsync();

        // Link the test case to the new issue.
        tc.LinkedIssueId = issue.Id;
        await _db.SaveChangesAsync();

        var detail = await _db.Issues
            .Include(i => i.Reporter)
            .Include(i => i.Assignee)
            .Include(i => i.Comments).ThenInclude(c => c.User)
            .Include(i => i.History).ThenInclude(h => h.User)
            .FirstAsync(i => i.Id == issue.Id);

        return CreatedAtAction(nameof(IssuesController.Get), "Issues", new { id = issue.Id }, detail.ToDetail());
    }

    private Task<TestCase?> LoadFull(int id) =>
        _db.TestCases
            .Include(t => t.CreatedBy)
            .Include(t => t.LastRunBy)
            .Include(t => t.LinkedIssue)
            .Include(t => t.Component)
            .Include(t => t.Runs).ThenInclude(r => r.RunBy)
            .FirstOrDefaultAsync(t => t.Id == id);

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
