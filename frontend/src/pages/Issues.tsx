import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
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
import { relativeTime } from "../lib/format";
import { NewIssueModal } from "../components/NewIssueModal";

export function Issues() {
  const { currentProject, users } = useApp();
  const projectId = currentProject!.id;
  const navigate = useNavigate();

  const [status, setStatus] = useState("");
  const [assigneeId, setAssigneeId] = useState("");
  const [priority, setPriority] = useState("");
  const [type, setType] = useState("");
  const [search, setSearch] = useState("");
  const [createOpen, setCreateOpen] = useState(false);

  const query = useMemo(() => {
    const p = new URLSearchParams({ projectId: String(projectId) });
    if (status) p.set("status", status);
    if (assigneeId) p.set("assigneeId", assigneeId);
    if (priority) p.set("priority", priority);
    if (type) p.set("type", type);
    if (search.trim()) p.set("search", search.trim());
    return p.toString();
  }, [projectId, status, assigneeId, priority, type, search]);

  const { data, isLoading } = useQuery({
    queryKey: ["issues", query],
    queryFn: async () => (await api.get<IssueListItem[]>(`/issues?${query}`)).data,
  });

  const hasFilters = Boolean(
    status || assigneeId || priority || type || search.trim()
  );

  const selectClass =
    "rounded-lg border border-gray-300 bg-white px-2.5 py-1.5 text-sm text-gray-700 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500";

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-gray-900">Issues</h1>
          <p className="text-sm text-gray-500">{currentProject!.name}</p>
        </div>
        <button
          onClick={() => setCreateOpen(true)}
          className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
        >
          + New issue
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search title or id…"
          className="min-w-52 flex-1 rounded-lg border border-gray-300 px-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
        />
        <select className={selectClass} value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All statuses</option>
          {issueStatuses.map((s) => (
            <option key={s} value={s}>
              {statusLabel[s]}
            </option>
          ))}
        </select>
        <select className={selectClass} value={assigneeId} onChange={(e) => setAssigneeId(e.target.value)}>
          <option value="">All assignees</option>
          {users.map((u) => (
            <option key={u.id} value={u.id}>
              {u.name}
            </option>
          ))}
        </select>
        <select className={selectClass} value={priority} onChange={(e) => setPriority(e.target.value)}>
          <option value="">All priorities</option>
          {(["Low", "Medium", "High", "Critical"] as Priority[]).map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
        <select className={selectClass} value={type} onChange={(e) => setType(e.target.value)}>
          <option value="">All types</option>
          {(["Bug", "Task", "Improvement"] as IssueType[]).map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
      </div>

      {isLoading ? (
        <Spinner label="Loading issues…" />
      ) : !data || data.length === 0 ? (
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
                <th className="px-4 py-2.5 font-medium">Type</th>
                <th className="px-4 py-2.5 font-medium">Priority</th>
                <th className="px-4 py-2.5 font-medium">Severity</th>
                <th className="px-4 py-2.5 font-medium">Status</th>
                <th className="px-4 py-2.5 font-medium">Assignee</th>
                <th className="px-4 py-2.5 font-medium">Updated</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {data.map((i) => (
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
