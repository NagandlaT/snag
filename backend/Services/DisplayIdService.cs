using Microsoft.EntityFrameworkCore;
using Snag.Api.Data;

namespace Snag.Api.Services;

/// <summary>
/// Generates per-project sequential display ids (HAL-0001, HAL-TC-1).
/// Sequences are derived from the current max in the DB; callers should run
/// inside a transaction / SaveChanges immediately after to minimise races
/// (SQLite is single-writer so collisions are further guarded by the unique index).
/// </summary>
public class DisplayIdService
{
    private readonly SnagDbContext _db;

    public DisplayIdService(SnagDbContext db) => _db = db;

    public async Task<string> NextIssueIdAsync(int projectId, string projectKey)
    {
        var count = await _db.Issues.CountAsync(i => i.ProjectId == projectId);
        return $"{projectKey}-{(count + 1):D4}";
    }

    public async Task<string> NextTestCaseIdAsync(int projectId, string projectKey)
    {
        var count = await _db.TestCases.CountAsync(t => t.ProjectId == projectId);
        return $"{projectKey}-TC-{count + 1}";
    }
}
