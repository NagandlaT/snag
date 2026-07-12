using System.ComponentModel.DataAnnotations;

namespace Snag.Api.Models;

/// <summary>
/// One execution of a test case. The parent TestCase keeps a denormalised copy
/// of the latest run (LastRunStatus/At/By) for fast list rendering; this table
/// is the full history.
/// </summary>
public class TestRun
{
    public int Id { get; set; }

    public int TestCaseId { get; set; }
    public TestCase? TestCase { get; set; }

    public RunStatus Status { get; set; } // Pass / Fail / Blocked

    [MaxLength(5000)]
    public string? Note { get; set; }

    [MaxLength(100)]
    public string? Environment { get; set; } // e.g. Staging, Production

    [MaxLength(100)]
    public string? Build { get; set; } // e.g. v2.3.1

    public int RunById { get; set; }
    public User? RunBy { get; set; }

    public DateTime RunAt { get; set; } = DateTime.UtcNow;
}
