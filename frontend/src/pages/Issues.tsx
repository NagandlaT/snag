import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useApp } from "../context/AppContext";
import { api } from "../lib/api";
import type {
  IssueListItem,
  IssueStatus,
  IssueType,
  Priority,
} from "../lib/types";
import {
  issueStatuses,
  priorityBadge,
  severityBadge,
  statusBadge,
  statusLabel,
} from "../lib/badges";
import { Avatar, Badge, EmptyState, Spinner } from "../components/ui";
import { formatDateTime, relativeTime } from "../lib/format";
import { csvDateStamp, downloadCsv } from "../lib/csv";
import { NewIssueModal } from "../components/NewIssueModal";
import { FeatureSelect } from "../components/FeatureSelect";

export function Issues() {
  const { currentProject, currentUser, users } = useApp();
  const projectId = currentProject!.id;
  const navigate = useNavigate();

  // Filters live in the URL so the dashboard can deep-link into a filtered view.
  const [sp, setSp] = useSearchParams();
  const status = sp.get("status") ?? "";
  const assigneeId = sp.get("assigneeId") ?? "";
  const priority = sp.get("priority") ?? "";
  const type = sp.get("type") ?? "";
  const componentId = sp.get("componentId") ?? "";
  const [search, setSearch] = useState("");
  const [createOpen, setCreateOpen] = useState(false);

  const setParam = (key: string, value: string) => {
    setSp(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (value) next.set(key, value);
        else next.delete(key);
        return next;
      },
      { replace: true }
    );
  };

  // "Open" (active) and "unassigned" span multiple states / a null value, so we
  // fetch the project's issues and narrow them on the client for those two.
  const openFilter = status === "Open";
  const unassignedFilter = assigneeId === "unassigned";

  const query = useMemo(() => {
    const p = new URLSearchParams({ projectId: String(projectId) });
    if (status && !openFilter) p.set("status", status);
    if (assigneeId && !unassignedFilter) p.set("assigneeId", assigneeId);
    if (priority) p.set("priority", priority);
    if (type) p.set("type", type);
    if (componentId) p.set("componentId", componentId);
    if (search.trim()) p.set("search", search.trim());
    return p.toString();
  }, [
    projectId,
    status,
    assigneeId,
    priority,
    type,
    componentId,
    search,
    openFilter,
    unassignedFilter,
  ]);

  const { data, isLoading } = useQuery({
    queryKey: ["issues", query],
    queryFn: async () => (await api.get<IssueListItem[]>(`/issues?${query}`)).data,
  });

  const openStatuses: IssueStatus[] = ["New", "Assigned", "Reopened"];
  const rows = useMemo(() => {
    let list = data ?? [];
    if (openFilter) list = list.filter((i) => openStatuses.includes(i.status));
    if (unassignedFilter) list = list.filter((i) => !i.assignee);
    return list;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, openFilter, unassignedFilter]);

  const hasFilters = Boolean(
    status || assigneeId || priority || type || componentId || search.trim()
  );

  const mine = Boolean(currentUser && assigneeId === String(currentUser.id));

  const exportCsv = () => {
    const headers = [
      "ID", "Title", "Type", "Priority", "Severity", "Status",
      "Feature", "Assignee", "Reporter", "Created", "Updated", "Resolved",
    ];
    const csvRows = rows.map((i) => [
      i.displayId, i.title, i.type, i.priority, i.severity, i.status,
      i.component?.name ?? "", i.assignee?.name ?? "Unassigned", i.reporter.name,
      formatDateTime(i.createdAt), formatDateTime(i.updatedAt),
      i.resolvedAt ? formatDateTime(i.resolvedAt) : "",
    ]);
    downloadCsv(
      `${currentProject!.key}-issues-${csvDateStamp()}.csv`,
      headers,
      csvRows
    );
  };

  const selectClass =
    "rounded-lg border border-gray-300 bg-white px-2.5 py-1.5 text-sm text-gray-700 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500";

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-gray-900">Issues</h1>
          <p className="text-sm text-gray-500">{currentProject!.name}</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() =>
              setParam("assigneeId", mine ? "" : String(currentUser!.id))
            }
            className={`rounded-lg border px-3 py-2 text-sm font-medium ${
              mine
                ? "border-indigo-600 bg-indigo-50 text-indigo-700"
                : "border-gray-300 text-gray-700 hover:bg-gray-50"
            }`}
            title="Show issues assigned to me"
          >
            {mine ? "✓ My issues" : "My issues"}
          </button>
          <button
            onClick={exportCsv}
            disabled={rows.length === 0}
            className="rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
            title="Download the current list as a CSV (opens in Excel)"
          >
            Export
          </button>
          <button
            onClick={() => setCreateOpen(true)}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
          >
            + New issue
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search title or id…"
          className="min-w-52 flex-1 rounded-lg border border-gray-300 px-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
        />
        <select className={selectClass} value={status} onChange={(e) => setParam("status", e.target.value)}>
          <option value="">All statuses</option>
          <option value="Open">Open (active)</option>
          {issueStatuses.map((s) => (
            <option key={s} value={s}>
              {statusLabel[s]}
            </option>
          ))}
        </select>
        <select className={selectClass} value={assigneeId} onChange={(e) => setParam("assigneeId", e.target.value)}>
          <option value="">All assignees</option>
          <option value="unassigned">Unassigned</option>
          {users.map((u) => (
            <option key={u.id} value={u.id}>
              {u.name}
            </option>
          ))}
        </select>
        <select className={selectClass} value={priority} onChange={(e) => setParam("priority", e.target.value)}>
          <option value="">All priorities</option>
          {(["Low", "Medium", "High", "Critical"] as Priority[]).map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
        <select className={selectClass} value={type} onChange={(e) => setParam("type", e.target.value)}>
          <option value="">All types</option>
          {(["Bug", "Task", "Improvement"] as IssueType[]).map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
        <FeatureSelect
          projectId={projectId}
          value={componentId}
          onChange={(v) => setParam("componentId", v)}
          className={selectClass}
          allOptionLabel="All features"
        />
      </div>

      {isLoading ? (
        <Spinner label="Loading issues…" />
      ) : rows.length === 0 ? (
        hasFilters ? (
          <EmptyState
            title="No matching issues"
            message="Try clearing some filters or adjusting your search."
            icon="🔍"
          />
        ) : (
          <EmptyState
            title="No issues yet"
            message="Create the first issue to start tracking bugs and tasks for this project."
            actionLabel="+ New issue"
            onAction={() => setCreateOpen(true)}
            icon="🐞"
          />
        )
      ) : (
        <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200 text-left text-xs uppercase tracking-wide text-gray-500">
                <th className="px-4 py-2.5 font-medium">ID</th>
                <th className="px-4 py-2.5 font-medium">Title</th>
                <th className="px-4 py-2.5 font-medium">Feature</th>
                <th className="px-4 py-2.5 font-medium">Type</th>
                <th className="px-4 py-2.5 font-medium">Priority</th>
                <th className="px-4 py-2.5 font-medium">Severity</th>
                <th className="px-4 py-2.5 font-medium">Status</th>
                <th className="px-4 py-2.5 font-medium">Assignee</th>
                <th className="px-4 py-2.5 font-medium">Updated</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {rows.map((i) => (
                <tr
                  key={i.id}
                  onClick={() => navigate(`/issues/${i.id}`)}
                  className="cursor-pointer hover:bg-gray-50"
                >
                  <td className="whitespace-nowrap px-4 py-3 font-mono text-xs font-medium text-indigo-600">
                    {i.displayId}
                  </td>
                  <td className="max-w-xs px-4 py-3">
                    <span className="line-clamp-1 text-gray-900">{i.title}</span>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3">
                    {i.component ? (
                      <span className="rounded bg-gray-100 px-1.5 py-0.5 text-xs text-gray-600">
                        {i.component.name}
                      </span>
                    ) : (
                      <span className="text-xs text-gray-300">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-gray-600">{i.type}</td>
                  <td className="px-4 py-3">
                    <Badge className={priorityBadge[i.priority]}>{i.priority}</Badge>
                  </td>
                  <td className="px-4 py-3">
                    <Badge className={severityBadge[i.severity]}>{i.severity}</Badge>
                  </td>
                  <td className="px-4 py-3">
                    <Badge className={statusBadge[i.status as IssueStatus]}>
                      {statusLabel[i.status as IssueStatus]}
                    </Badge>
                  </td>
                  <td className="px-4 py-3">
                    <Avatar user={i.assignee} size={26} />
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-xs text-gray-400">
                    {relativeTime(i.updatedAt)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <NewIssueModal open={createOpen} onClose={() => setCreateOpen(false)} />
    </div>
  );
}
