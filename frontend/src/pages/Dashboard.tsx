import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { useApp } from "../context/AppContext";
import { api } from "../lib/api";
import type {
  Dashboard as DashboardData,
  IssueListItem,
  Priority,
} from "../lib/types";
import { Avatar, Spinner } from "../components/ui";
import { priorityBadge } from "../lib/badges";
import { relativeTime } from "../lib/format";

function StatCard({
  label,
  value,
  accent,
  to,
}: {
  label: string;
  value: number;
  accent?: string;
  to: string;
}) {
  return (
    <Link
      to={to}
      className="block rounded-xl border border-gray-200 bg-white p-4 transition-colors hover:border-indigo-300 hover:bg-indigo-50/40"
    >
      <div className={`text-3xl font-semibold ${accent ?? "text-gray-900"}`}>
        {value}
      </div>
      <div className="mt-1 text-sm text-gray-500">{label}</div>
    </Link>
  );
}

function activitySentence(a: DashboardData["recentActivity"][number]): string {
  if (a.field === "Status") {
    return `${a.actorName} moved ${a.issueDisplayId} from ${a.oldValue} to ${a.newValue}`;
  }
  if (a.field === "Assignee") {
    return `${a.actorName} set assignee of ${a.issueDisplayId} to ${a.newValue}`;
  }
  return `${a.actorName} changed ${a.field} on ${a.issueDisplayId}`;
}

export function Dashboard() {
  const { currentProject, currentUser, users } = useApp();

  const assigneeLink = (label: string) => {
    if (label === "Unassigned") return "/issues?assigneeId=unassigned";
    const u = users.find((x) => x.name === label);
    return u ? `/issues?assigneeId=${u.id}` : "/issues";
  };
  const projectId = currentProject!.id;

  const { data, isLoading } = useQuery({
    queryKey: ["dashboard", projectId],
    queryFn: async () =>
      (await api.get<DashboardData>(`/dashboard?projectId=${projectId}`)).data,
  });

  // Issues assigned to the current header user, for the "My issues" card.
  const { data: myIssues } = useQuery({
    queryKey: ["issues", "mine", projectId, currentUser?.id],
    enabled: !!currentUser,
    queryFn: async () =>
      (
        await api.get<IssueListItem[]>(
          `/issues?projectId=${projectId}&assigneeId=${currentUser!.id}`
        )
      ).data,
  });
  const openStatuses = ["New", "Assigned", "Reopened"];
  const myTotal = myIssues?.length ?? 0;
  const myOpen = (myIssues ?? []).filter((i) =>
    openStatuses.includes(i.status)
  ).length;

  if (isLoading || !data) return <Spinner label="Loading dashboard…" />;

  const maxAssignee = Math.max(1, ...data.byAssignee.map((a) => a.count));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-gray-900">Dashboard</h1>
        <p className="text-sm text-gray-500">
          {currentProject!.name} · overview
        </p>
      </div>

      {currentUser && (
        <Link
          to={`/issues?assigneeId=${currentUser.id}`}
          className="flex items-center justify-between rounded-xl border border-indigo-200 bg-indigo-50 p-4 transition-colors hover:bg-indigo-100"
        >
          <div className="flex items-center gap-3">
            <Avatar user={currentUser} size={40} />
            <div>
              <div className="text-sm font-semibold text-gray-900">
                My issues
              </div>
              <div className="text-xs text-gray-600">
                {myTotal === 0
                  ? `Nothing assigned to ${currentUser.name}`
                  : `${myOpen} open · ${myTotal} total assigned to ${currentUser.name}`}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-3xl font-semibold text-indigo-700">
              {myTotal}
            </span>
            <span className="text-indigo-400">→</span>
          </div>
        </Link>
      )}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Open issues" value={data.openIssues} accent="text-indigo-600" to="/issues?status=Open" />
        <StatCard label="In progress" value={data.inProgress} accent="text-blue-600" to="/issues?status=InProgress" />
        <StatCard
          label="Resolved · awaiting retest"
          value={data.resolvedAwaitingRetest}
          accent="text-green-600"
          to="/issues?status=Resolved"
        />
        <StatCard label="Closed this month" value={data.closedThisMonth} to="/issues?status=Closed" />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-gray-200 bg-white p-4">
          <h2 className="mb-3 text-sm font-semibold text-gray-900">
            By priority
          </h2>
          <div className="flex flex-wrap gap-2">
            {data.byPriority.map((p) => (
              <Link
                key={p.label}
                to={`/issues?priority=${p.label}`}
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset transition-opacity hover:opacity-80 ${
                  priorityBadge[p.label as Priority]
                }`}
              >
                {p.label}
                <span className="font-bold">{p.count}</span>
              </Link>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-4">
          <h2 className="mb-3 text-sm font-semibold text-gray-900">
            By assignee
          </h2>
          {data.byAssignee.length === 0 ? (
            <p className="text-sm text-gray-400">No issues yet.</p>
          ) : (
            <div className="space-y-1">
              {data.byAssignee.map((a) => (
                <Link
                  key={a.label}
                  to={assigneeLink(a.label)}
                  className="flex items-center gap-2 rounded-md px-1 py-1 hover:bg-gray-50"
                >
                  <span className="w-28 truncate text-xs text-gray-600">
                    {a.label}
                  </span>
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-gray-100">
                    <div
                      className="h-full rounded-full bg-indigo-500"
                      style={{ width: `${(a.count / maxAssignee) * 100}%` }}
                    />
                  </div>
                  <span className="w-6 text-right text-xs font-medium text-gray-700">
                    {a.count}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="rounded-xl border border-gray-200 bg-white p-4">
        <h2 className="mb-3 text-sm font-semibold text-gray-900">
          Recent activity
        </h2>
        {data.recentActivity.length === 0 ? (
          <p className="text-sm text-gray-400">No activity yet.</p>
        ) : (
          <ul className="divide-y divide-gray-100">
            {data.recentActivity.map((a, i) => (
              <li
                key={i}
                className="flex items-center justify-between py-2 text-sm"
              >
                <span className="text-gray-700">
                  {activitySentence(a).split(a.issueDisplayId).map((part, idx, arr) => (
                    <span key={idx}>
                      {part}
                      {idx < arr.length - 1 && (
                        <Link
                          to={`/issues/${a.issueId}`}
                          className="font-medium text-indigo-600 hover:underline"
                        >
                          {a.issueDisplayId}
                        </Link>
                      )}
                    </span>
                  ))}
                </span>
                <span className="whitespace-nowrap text-xs text-gray-400">
                  {relativeTime(a.changedAt)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
