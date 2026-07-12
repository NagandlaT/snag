import type {
  DocumentCategory,
  IssueStatus,
  Priority,
  RunStatus,
  Severity,
} from "./types";

// Tailwind class sets for each badge kind. Kept as full class strings so the
// Tailwind JIT can see them.
export const statusBadge: Record<IssueStatus, string> = {
  New: "bg-gray-100 text-gray-700 ring-gray-200",
  Assigned: "bg-indigo-100 text-indigo-700 ring-indigo-200",
  InProgress: "bg-blue-100 text-blue-700 ring-blue-200",
  Resolved: "bg-green-100 text-green-700 ring-green-200",
  Invalid: "bg-orange-100 text-orange-700 ring-orange-200",
  Closed: "bg-gray-200 text-gray-800 ring-gray-300",
  Reopened: "bg-red-100 text-red-700 ring-red-200",
};

export const statusLabel: Record<IssueStatus, string> = {
  New: "New",
  Assigned: "Assigned",
  InProgress: "In Progress",
  Resolved: "Resolved",
  Invalid: "Invalid",
  Closed: "Closed",
  Reopened: "Reopened",
};

export const priorityBadge: Record<Priority, string> = {
  Low: "bg-gray-100 text-gray-700 ring-gray-200",
  Medium: "bg-blue-100 text-blue-700 ring-blue-200",
  High: "bg-amber-100 text-amber-800 ring-amber-200",
  Critical: "bg-red-100 text-red-700 ring-red-200",
};

export const severityBadge: Record<Severity, string> = {
  Minor: "bg-gray-100 text-gray-600 ring-gray-200",
  Major: "bg-amber-100 text-amber-800 ring-amber-200",
  Critical: "bg-orange-100 text-orange-700 ring-orange-200",
  Blocker: "bg-red-100 text-red-700 ring-red-200",
};

export const runBadge: Record<RunStatus, string> = {
  NotRun: "bg-gray-100 text-gray-600 ring-gray-200",
  Pass: "bg-green-100 text-green-700 ring-green-200",
  Fail: "bg-red-100 text-red-700 ring-red-200",
  Blocked: "bg-amber-100 text-amber-800 ring-amber-200",
};

export const runLabel: Record<RunStatus, string> = {
  NotRun: "Not run",
  Pass: "Pass",
  Fail: "Fail",
  Blocked: "Blocked",
};

export const categoryLabel: Record<DocumentCategory, string> = {
  Functional: "Functional",
  Design: "Design",
  TestCases: "Test Cases",
  BugReport: "Bug Report",
  TechnicalDesign: "Technical Design",
  SolutionDesign: "Solution Design",
  Other: "Other",
};

export const documentCategories: DocumentCategory[] = [
  "Functional",
  "Design",
  "TestCases",
  "BugReport",
  "TechnicalDesign",
  "SolutionDesign",
  "Other",
];

export const issueStatuses: IssueStatus[] = [
  "New",
  "Assigned",
  "InProgress",
  "Resolved",
  "Invalid",
  "Closed",
  "Reopened",
];
