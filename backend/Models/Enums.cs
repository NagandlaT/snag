namespace Snag.Api.Models;

public enum ProjectStatus { Active, Archived }

public enum IssueType { Bug, Task, Improvement }

public enum Priority { Low, Medium, High, Critical }

public enum Severity { Minor, Major, Critical, Blocker }

public enum IssueStatus { New, Assigned, InProgress, Resolved, Invalid, Closed, Reopened }

public enum RunStatus { NotRun, Pass, Fail, Blocked }

public enum DocumentCategory
{
    Functional,
    Design,
    TestCases,
    BugReport,
    TechnicalDesign,
    SolutionDesign,
    Other
}
