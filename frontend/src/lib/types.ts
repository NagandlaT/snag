// Mirrors the backend DTOs / enums.

export type ProjectStatus = "Active" | "Archived";
export type IssueType = "Bug" | "Task" | "Improvement";
export type Priority = "Low" | "Medium" | "High" | "Critical";
export type Severity = "Minor" | "Major" | "Critical" | "Blocker";
export type IssueStatus =
  | "New"
  | "Assigned"
  | "InProgress"
  | "Resolved"
  | "Invalid"
  | "Closed"
  | "Reopened";
export type RunStatus = "NotRun" | "Pass" | "Fail" | "Blocked";
export type DocumentCategory =
  | "Functional"
  | "Design"
  | "TestCases"
  | "BugReport"
  | "TechnicalDesign"
  | "SolutionDesign"
  | "Other";

export interface Project {
  id: number;
  key: string;
  name: string;
  description?: string | null;
  status: ProjectStatus;
  createdAt: string;
}

export interface User {
  id: number;
  name: string;
  email: string;
  avatarColor: string;
}

export interface Component {
  id: number;
  name: string;
}

export interface IssueListItem {
  id: number;
  displayId: string;
  projectId: number;
  title: string;
  type: IssueType;
  priority: Priority;
  severity: Severity;
  status: IssueStatus;
  assignee?: User | null;
  reporter: User;
  component?: Component | null;
  createdAt: string;
  updatedAt: string;
  resolvedAt?: string | null;
}

export interface IssueComment {
  id: number;
  user: User;
  body: string;
  createdAt: string;
}

export interface IssueHistory {
  id: number;
  user: User;
  field: string;
  oldValue?: string | null;
  newValue?: string | null;
  changedAt: string;
}

export interface IssueDetail {
  id: number;
  displayId: string;
  projectId: number;
  title: string;
  description?: string | null;
  type: IssueType;
  priority: Priority;
  severity: Severity;
  status: IssueStatus;
  reporter: User;
  assignee?: User | null;
  component?: Component | null;
  createdAt: string;
  updatedAt: string;
  resolvedAt?: string | null;
  allowedNextStatuses: IssueStatus[];
  comments: IssueComment[];
  history: IssueHistory[];
  linkedTestCases: LinkedTestCase[];
}

export interface LinkedIssue {
  id: number;
  displayId: string;
  status: IssueStatus;
}

export interface LinkedTestCase {
  id: number;
  displayId: string;
}

export interface TestCase {
  id: number;
  displayId: string;
  projectId: number;
  title: string;
  preconditions?: string | null;
  steps?: string | null;
  expectedResult?: string | null;
  lastRunStatus: RunStatus;
  lastRunAt?: string | null;
  lastRunBy?: User | null;
  linkedIssue?: LinkedIssue | null;
  needsRetest: boolean;
  component?: Component | null;
  createdBy: User;
  createdAt: string;
}

export interface TestRun {
  id: number;
  status: RunStatus;
  note?: string | null;
  environment?: string | null;
  build?: string | null;
  runBy: User;
  runAt: string;
}

export interface TestCaseDetail extends TestCase {
  runs: TestRun[];
}

export interface DocumentItem {
  id: number;
  projectId: number;
  category: DocumentCategory;
  fileName: string;
  fileSizeBytes: number;
  contentType?: string | null;
  caption?: string | null;
  testCaseId?: number | null;
  testCaseDisplayId?: string | null;
  issueId?: number | null;
  issueDisplayId?: string | null;
  isImage: boolean;
  uploadedBy: User;
  uploadedAt: string;
}

export interface CountItem {
  label: string;
  count: number;
}

export interface ActivityItem {
  issueId: number;
  issueDisplayId: string;
  actorName: string;
  field: string;
  oldValue?: string | null;
  newValue?: string | null;
  changedAt: string;
}

export interface Dashboard {
  openIssues: number;
  inProgress: number;
  resolvedAwaitingRetest: number;
  closedThisMonth: number;
  byPriority: CountItem[];
  byAssignee: CountItem[];
  recentActivity: ActivityItem[];
}
