using Microsoft.EntityFrameworkCore;
using Snag.Api.Models;

namespace Snag.Api.Data;

public class SnagDbContext : DbContext
{
    public SnagDbContext(DbContextOptions<SnagDbContext> options) : base(options) { }

    public DbSet<Project> Projects => Set<Project>();
    public DbSet<User> Users => Set<User>();
    public DbSet<Component> Components => Set<Component>();
    public DbSet<Issue> Issues => Set<Issue>();
    public DbSet<IssueComment> IssueComments => Set<IssueComment>();
    public DbSet<IssueHistory> IssueHistories => Set<IssueHistory>();
    public DbSet<TestCase> TestCases => Set<TestCase>();
    public DbSet<TestRun> TestRuns => Set<TestRun>();
    public DbSet<Document> Documents => Set<Document>();

    protected override void OnModelCreating(ModelBuilder b)
    {
        base.OnModelCreating(b);

        // Store all enums as strings so the DB stays readable and provider-portable.
        b.Entity<Project>().Property(p => p.Status).HasConversion<string>().HasMaxLength(20);
        b.Entity<Issue>().Property(i => i.Type).HasConversion<string>().HasMaxLength(20);
        b.Entity<Issue>().Property(i => i.Priority).HasConversion<string>().HasMaxLength(20);
        b.Entity<Issue>().Property(i => i.Severity).HasConversion<string>().HasMaxLength(20);
        b.Entity<Issue>().Property(i => i.Status).HasConversion<string>().HasMaxLength(20);
        b.Entity<TestCase>().Property(t => t.LastRunStatus).HasConversion<string>().HasMaxLength(20);
        b.Entity<TestRun>().Property(r => r.Status).HasConversion<string>().HasMaxLength(20);
        b.Entity<Document>().Property(d => d.Category).HasConversion<string>().HasMaxLength(30);

        // Project.Key is unique; DisplayId is unique per project.
        b.Entity<Project>().HasIndex(p => p.Key).IsUnique();
        b.Entity<Issue>().HasIndex(i => new { i.ProjectId, i.DisplayId }).IsUnique();
        b.Entity<TestCase>().HasIndex(t => new { t.ProjectId, t.DisplayId }).IsUnique();
        b.Entity<User>().HasIndex(u => u.Email).IsUnique();

        // Relationships — restrict cascade deletes to avoid accidental data loss and cycles.
        b.Entity<Issue>()
            .HasOne(i => i.Reporter).WithMany()
            .HasForeignKey(i => i.ReporterId).OnDelete(DeleteBehavior.Restrict);
        b.Entity<Issue>()
            .HasOne(i => i.Assignee).WithMany()
            .HasForeignKey(i => i.AssigneeId).OnDelete(DeleteBehavior.Restrict);
        b.Entity<Issue>()
            .HasOne(i => i.Project).WithMany(p => p.Issues)
            .HasForeignKey(i => i.ProjectId).OnDelete(DeleteBehavior.Cascade);
        b.Entity<Issue>()
            .HasOne(i => i.Component).WithMany()
            .HasForeignKey(i => i.ComponentId).OnDelete(DeleteBehavior.SetNull);

        b.Entity<Component>()
            .HasOne(c => c.Project).WithMany()
            .HasForeignKey(c => c.ProjectId).OnDelete(DeleteBehavior.Cascade);
        b.Entity<Component>().HasIndex(c => new { c.ProjectId, c.Name }).IsUnique();

        b.Entity<IssueComment>()
            .HasOne(c => c.Issue).WithMany(i => i.Comments)
            .HasForeignKey(c => c.IssueId).OnDelete(DeleteBehavior.Cascade);
        b.Entity<IssueComment>()
            .HasOne(c => c.User).WithMany()
            .HasForeignKey(c => c.UserId).OnDelete(DeleteBehavior.Restrict);

        b.Entity<IssueHistory>()
            .HasOne(h => h.Issue).WithMany(i => i.History)
            .HasForeignKey(h => h.IssueId).OnDelete(DeleteBehavior.Cascade);
        b.Entity<IssueHistory>()
            .HasOne(h => h.User).WithMany()
            .HasForeignKey(h => h.UserId).OnDelete(DeleteBehavior.Restrict);

        b.Entity<TestCase>()
            .HasOne(t => t.Project).WithMany(p => p.TestCases)
            .HasForeignKey(t => t.ProjectId).OnDelete(DeleteBehavior.Cascade);
        b.Entity<TestCase>()
            .HasOne(t => t.LinkedIssue).WithMany()
            .HasForeignKey(t => t.LinkedIssueId).OnDelete(DeleteBehavior.SetNull);
        b.Entity<TestCase>()
            .HasOne(t => t.Component).WithMany()
            .HasForeignKey(t => t.ComponentId).OnDelete(DeleteBehavior.SetNull);
        b.Entity<TestCase>()
            .HasOne(t => t.CreatedBy).WithMany()
            .HasForeignKey(t => t.CreatedById).OnDelete(DeleteBehavior.Restrict);
        b.Entity<TestCase>()
            .HasOne(t => t.LastRunBy).WithMany()
            .HasForeignKey(t => t.LastRunById).OnDelete(DeleteBehavior.Restrict);

        b.Entity<TestRun>()
            .HasOne(r => r.TestCase).WithMany(t => t.Runs)
            .HasForeignKey(r => r.TestCaseId).OnDelete(DeleteBehavior.Cascade);
        b.Entity<TestRun>()
            .HasOne(r => r.RunBy).WithMany()
            .HasForeignKey(r => r.RunById).OnDelete(DeleteBehavior.Restrict);

        b.Entity<Document>()
            .HasOne(d => d.Project).WithMany(p => p.Documents)
            .HasForeignKey(d => d.ProjectId).OnDelete(DeleteBehavior.Cascade);
        b.Entity<Document>()
            .HasOne(d => d.UploadedBy).WithMany()
            .HasForeignKey(d => d.UploadedById).OnDelete(DeleteBehavior.Restrict);
        b.Entity<Document>()
            .HasOne(d => d.TestCase).WithMany()
            .HasForeignKey(d => d.TestCaseId).OnDelete(DeleteBehavior.SetNull);
        b.Entity<Document>()
            .HasOne(d => d.Issue).WithMany()
            .HasForeignKey(d => d.IssueId).OnDelete(DeleteBehavior.SetNull);
    }
}
