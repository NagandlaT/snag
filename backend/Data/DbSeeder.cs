using Microsoft.EntityFrameworkCore;
using Snag.Api.Models;

namespace Snag.Api.Data;

public static class DbSeeder
{
    public static async Task SeedAsync(SnagDbContext db)
    {
        if (await db.Projects.AnyAsync())
            return; // already seeded

        // ---- Users ----
        var users = new List<User>
        {
            new() { Name = "Ava Thompson",   Email = "ava@example.com",   AvatarColor = "#4f46e5" },
            new() { Name = "Ben Carter",     Email = "ben@example.com",   AvatarColor = "#0891b2" },
            new() { Name = "Priya Nair",     Email = "priya@example.com", AvatarColor = "#db2777" },
            new() { Name = "Diego Morales",  Email = "diego@example.com", AvatarColor = "#16a34a" },
            new() { Name = "Sofia Rossi",    Email = "sofia@example.com", AvatarColor = "#ea580c" },
        };
        db.Users.AddRange(users);
        await db.SaveChangesAsync();

        User U(int i) => users[i];

        // ---- Projects ----
        var hal = new Project { Key = "HAL", Name = "Halal Portal", Description = "Customer-facing halal certification portal.", Status = ProjectStatus.Active };
        var idh = new Project { Key = "IDH", Name = "iDataHub", Description = "Internal data integration hub.", Status = ProjectStatus.Active };
        db.Projects.AddRange(hal, idh);
        await db.SaveChangesAsync();

        var now = DateTime.UtcNow;
        var seq = new Dictionary<int, int>(); // projectId -> counter

        Issue NewIssue(Project p, string title, string desc, IssueType type, Priority pr,
            Severity sv, IssueStatus st, int reporter, int? assignee, int ageDays)
        {
            seq.TryGetValue(p.Id, out var n);
            n++; seq[p.Id] = n;
            var created = now.AddDays(-ageDays);
            return new Issue
            {
                ProjectId = p.Id,
                DisplayId = $"{p.Key}-{n:D4}",
                Title = title,
                Description = desc,
                Type = type,
                Priority = pr,
                Severity = sv,
                Status = st,
                ReporterId = U(reporter).Id,
                AssigneeId = assignee is null ? null : U(assignee.Value).Id,
                CreatedAt = created,
                UpdatedAt = created.AddHours(6),
                ResolvedAt = st is IssueStatus.Resolved or IssueStatus.Closed ? created.AddDays(1) : null
            };
        }

        var issues = new List<Issue>
        {
            // Halal Portal — cover every status
            NewIssue(hal, "Login page throws 500 on Safari", "Users on Safari 17 get a 500 when submitting the login form.", IssueType.Bug, Priority.High, Severity.Major, IssueStatus.New, 0, null, 2),
            NewIssue(hal, "Certificate PDF export is misaligned", "Exported certificate PDFs have the header overlapping the logo.", IssueType.Bug, Priority.Medium, Severity.Minor, IssueStatus.Assigned, 1, 3, 5),
            NewIssue(hal, "Add bulk approval for certificates", "Reviewers want to approve multiple pending certificates at once.", IssueType.Improvement, Priority.Medium, Severity.Minor, IssueStatus.InProgress, 2, 0, 7),
            NewIssue(hal, "Search returns archived records", "Global search should exclude archived certificates by default.", IssueType.Bug, Priority.High, Severity.Major, IssueStatus.Resolved, 3, 1, 9),
            NewIssue(hal, "Duplicate email notifications", "Applicants sometimes receive two approval emails.", IssueType.Bug, Priority.Critical, Severity.Critical, IssueStatus.Closed, 0, 4, 20),
            NewIssue(hal, "Dark mode toggle not persisting", "Reported but could not reproduce; likely a stale cache.", IssueType.Bug, Priority.Low, Severity.Minor, IssueStatus.Invalid, 4, null, 12),
            NewIssue(hal, "Session expires too quickly", "Was marked resolved but retest failed — still expires at 5 min.", IssueType.Bug, Priority.High, Severity.Major, IssueStatus.Reopened, 1, 2, 6),

            // iDataHub
            NewIssue(idh, "ETL job fails on empty CSV", "Nightly ETL crashes when a source CSV has headers only.", IssueType.Bug, Priority.Critical, Severity.Blocker, IssueStatus.Assigned, 3, 4, 4),
            NewIssue(idh, "Add retry policy to connector", "Transient network errors should retry up to 3 times.", IssueType.Task, Priority.Medium, Severity.Minor, IssueStatus.InProgress, 4, 3, 8),
            NewIssue(idh, "Schema drift not detected", "Column type changes in the source are silently ignored.", IssueType.Bug, Priority.High, Severity.Major, IssueStatus.Resolved, 2, 0, 11),
        };
        db.Issues.AddRange(issues);
        await db.SaveChangesAsync();

        // ---- Some history so the activity feed and audit trail are populated ----
        Issue Find(string displayId) => issues.First(i => i.DisplayId == displayId);

        var histories = new List<IssueHistory>
        {
            new() { IssueId = Find("HAL-0002").Id, UserId = U(0).Id, Field = "Assignee", OldValue = "Unassigned", NewValue = U(3).Name, ChangedAt = now.AddDays(-5).AddHours(2) },
            new() { IssueId = Find("HAL-0002").Id, UserId = U(0).Id, Field = "Status", OldValue = "New", NewValue = "Assigned", ChangedAt = now.AddDays(-5).AddHours(2) },
            new() { IssueId = Find("HAL-0003").Id, UserId = U(2).Id, Field = "Status", OldValue = "Assigned", NewValue = "InProgress", ChangedAt = now.AddDays(-6) },
            new() { IssueId = Find("HAL-0004").Id, UserId = U(1).Id, Field = "Status", OldValue = "InProgress", NewValue = "Resolved", ChangedAt = now.AddDays(-8) },
            new() { IssueId = Find("HAL-0005").Id, UserId = U(4).Id, Field = "Status", OldValue = "Resolved", NewValue = "Closed", ChangedAt = now.AddDays(-19) },
            new() { IssueId = Find("HAL-0007").Id, UserId = U(2).Id, Field = "Status", OldValue = "Resolved", NewValue = "Reopened", ChangedAt = now.AddDays(-5) },
            new() { IssueId = Find("IDH-0001").Id, UserId = U(3).Id, Field = "Status", OldValue = "New", NewValue = "Assigned", ChangedAt = now.AddDays(-4) },
            new() { IssueId = Find("IDH-0003").Id, UserId = U(0).Id, Field = "Status", OldValue = "InProgress", NewValue = "Resolved", ChangedAt = now.AddDays(-10) },
        };
        db.IssueHistories.AddRange(histories);

        // ---- Comments ----
        db.IssueComments.AddRange(
            new IssueComment { IssueId = Find("HAL-0001").Id, UserId = U(1).Id, Body = "Reproduced on Safari 17.2. Looks like a cookie SameSite issue.", CreatedAt = now.AddDays(-1) },
            new IssueComment { IssueId = Find("HAL-0007").Id, UserId = U(2).Id, Body = "Retest failed — reopening. Timeout still fires at 5 minutes.", CreatedAt = now.AddDays(-5) }
        );
        await db.SaveChangesAsync();

        // ---- Features / components + tag some issues ----
        var halComponents = new[] { "Login", "Certificates", "Search", "Notifications" }
            .Select(n => new Component { ProjectId = hal.Id, Name = n }).ToList();
        var idhComponents = new[] { "ETL", "Connectors", "Schema" }
            .Select(n => new Component { ProjectId = idh.Id, Name = n }).ToList();
        db.Components.AddRange(halComponents);
        db.Components.AddRange(idhComponents);
        await db.SaveChangesAsync();

        Component HalC(string name) => halComponents.First(c => c.Name == name);
        Component IdhC(string name) => idhComponents.First(c => c.Name == name);

        Find("HAL-0001").ComponentId = HalC("Login").Id;
        Find("HAL-0007").ComponentId = HalC("Login").Id;
        Find("HAL-0002").ComponentId = HalC("Certificates").Id;
        Find("HAL-0003").ComponentId = HalC("Certificates").Id;
        Find("HAL-0004").ComponentId = HalC("Search").Id;
        Find("HAL-0005").ComponentId = HalC("Notifications").Id;
        Find("IDH-0001").ComponentId = IdhC("ETL").Id;
        Find("IDH-0002").ComponentId = IdhC("Connectors").Id;
        Find("IDH-0003").ComponentId = IdhC("Schema").Id;
        await db.SaveChangesAsync();

        // ---- Test cases ----
        var tcSeq = new Dictionary<int, int>();
        TestCase NewTc(Project p, string title, string pre, string steps, string expected,
            RunStatus run, int createdBy, int? runBy, int? linkedIssueId)
        {
            tcSeq.TryGetValue(p.Id, out var n);
            n++; tcSeq[p.Id] = n;
            return new TestCase
            {
                ProjectId = p.Id,
                DisplayId = $"{p.Key}-TC-{n}",
                Title = title,
                Preconditions = pre,
                Steps = steps,
                ExpectedResult = expected,
                LastRunStatus = run,
                LastRunAt = run == RunStatus.NotRun ? null : now.AddDays(-2),
                LastRunById = run == RunStatus.NotRun ? null : U(runBy ?? createdBy).Id,
                LinkedIssueId = linkedIssueId,
                CreatedById = U(createdBy).Id,
                CreatedAt = now.AddDays(-15)
            };
        }

        var reopened = Find("HAL-0007");
        var testCases = new List<TestCase>
        {
            NewTc(hal, "User can log in with valid credentials", "Account exists and is active.", "1. Go to /login\n2. Enter email + password\n3. Submit", "User lands on the dashboard.", RunStatus.Pass, 1, 1, null),
            NewTc(hal, "Login rejects invalid password", "Account exists.", "1. Go to /login\n2. Enter wrong password\n3. Submit", "Error message shown; user stays on login.", RunStatus.Pass, 1, 3, null),
            NewTc(hal, "Session stays active for 30 minutes", "User logged in.", "1. Log in\n2. Idle for 20 minutes\n3. Perform an action", "Action succeeds; session still valid.", RunStatus.Fail, 2, 2, reopened.Id),
            NewTc(hal, "Certificate PDF export layout", "At least one approved certificate exists.", "1. Open a certificate\n2. Click Export PDF", "PDF matches the on-screen layout.", RunStatus.Blocked, 3, 4, null),
            NewTc(hal, "Bulk approval selects multiple", "Several pending certificates exist.", "1. Open review queue\n2. Select 3 items\n3. Click Approve", "All three move to Approved.", RunStatus.NotRun, 0, null, null),

            NewTc(idh, "ETL handles empty CSV gracefully", "Source folder reachable.", "1. Place a headers-only CSV\n2. Trigger ETL", "Job completes with 0 rows, no crash.", RunStatus.Fail, 3, 4, null),
            NewTc(idh, "Connector retries transient errors", "Connector configured.", "1. Simulate a network blip\n2. Run connector", "Connector retries and succeeds.", RunStatus.NotRun, 4, null, null),
            NewTc(idh, "Schema drift raises an alert", "Baseline schema captured.", "1. Change a source column type\n2. Run sync", "An alert is raised and sync halts.", RunStatus.Pass, 2, 0, null),
            NewTc(idh, "Full sync completes under 10 min", "Representative dataset loaded.", "1. Trigger full sync\n2. Time it", "Completes in under 10 minutes.", RunStatus.Blocked, 0, 3, null),
            NewTc(idh, "Incremental sync only pulls deltas", "Prior full sync done.", "1. Add 5 new rows to source\n2. Run incremental sync", "Only the 5 new rows are ingested.", RunStatus.Pass, 4, 4, null),
        };
        db.TestCases.AddRange(testCases);
        await db.SaveChangesAsync();

        // Tag some test cases with features/areas.
        TestCase Tc(string displayId) => testCases.First(t => t.DisplayId == displayId);
        Tc("HAL-TC-1").ComponentId = HalC("Login").Id;
        Tc("HAL-TC-2").ComponentId = HalC("Login").Id;
        Tc("HAL-TC-3").ComponentId = HalC("Login").Id;
        Tc("HAL-TC-4").ComponentId = HalC("Certificates").Id;
        Tc("IDH-TC-1").ComponentId = IdhC("ETL").Id;
        Tc("IDH-TC-3").ComponentId = IdhC("Schema").Id;
        await db.SaveChangesAsync();

        // Seed one run-history record for each test case that has actually been
        // run, so the history table isn't empty on a fresh clone.
        var runs = testCases
            .Where(t => t.LastRunStatus != RunStatus.NotRun && t.LastRunById is not null)
            .Select(t => new TestRun
            {
                TestCaseId = t.Id,
                Status = t.LastRunStatus,
                RunById = t.LastRunById!.Value,
                RunAt = t.LastRunAt ?? now.AddDays(-2),
                Environment = "Staging",
                Build = "v1.4.0",
                Note = t.LastRunStatus == RunStatus.Fail
                    ? "Did not meet the expected result."
                    : null
            })
            .ToList();
        db.TestRuns.AddRange(runs);
        await db.SaveChangesAsync();
    }
}
