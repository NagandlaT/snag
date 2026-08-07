import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import { api, apiErrorMessage } from "../lib/api";
import { useApp } from "../context/AppContext";
import type {
  IssueDetail as IssueDetailData,
  IssueStatus,
  Priority,
  Severity,
} from "../lib/types";
import {
  priorityBadge,
  severityBadge,
  statusBadge,
  statusLabel,
} from "../lib/badges";
import { Avatar, Badge, Spinner } from "../components/ui";
import { Attachments } from "../components/Attachments";
import { FeatureSelect } from "../components/FeatureSelect";
import { formatDateTime, relativeTime } from "../lib/format";

export function IssueDetail() {
  const { id } = useParams();
  const issueId = Number(id);
  const { currentUser, users } = useApp();
  const qc = useQueryClient();

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["issue", issueId],
    queryFn: async () =>
      (await api.get<IssueDetailData>(`/issues/${issueId}`)).data,
  });

  const [comment, setComment] = useState("");
  const [showHistory, setShowHistory] = useState(true);

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ["issue", issueId] });
    qc.invalidateQueries({ queryKey: ["issues"] });
    qc.invalidateQueries({ queryKey: ["dashboard"] });
  };

  const statusMutation = useMutation({
    mutationFn: async (status: IssueStatus) =>
      (
        await api.patch(`/issues/${issueId}/status`, {
          status,
          actorId: currentUser!.id,
        })
      ).data,
    onSuccess: () => {
      toast.success("Status updated");
      invalidate();
    },
    onError: (err) => toast.error(apiErrorMessage(err)),
  });

  const assigneeMutation = useMutation({
    mutationFn: async (assigneeId: number | null) =>
      (
        await api.patch(`/issues/${issueId}/assignee`, {
          assigneeId,
          actorId: currentUser!.id,
        })
      ).data,
    onSuccess: () => {
      toast.success("Assignee updated");
      invalidate();
    },
    onError: (err) => toast.error(apiErrorMessage(err)),
  });

  const metaMutation = useMutation({
    mutationFn: async (patch: {
      priority?: Priority;
      severity?: Severity;
      componentId?: number | null;
    }) => {
      const d = data!;
      return (
        await api.put(`/issues/${issueId}`, {
          title: d.title,
          description: d.description,
          type: d.type,
          priority: patch.priority ?? d.priority,
          severity: patch.severity ?? d.severity,
          componentId:
            patch.componentId !== undefined
              ? patch.componentId
              : d.component?.id ?? null,
          actorId: currentUser!.id,
        })
      ).data;
    },
    onSuccess: () => {
      toast.success("Updated");
      invalidate();
    },
    onError: (err) => toast.error(apiErrorMessage(err)),
  });

  const commentMutation = useMutation({
    mutationFn: async () =>
      (
        await api.post(`/issues/${issueId}/comments`, {
          userId: currentUser!.id,
          body: comment.trim(),
        })
      ).data,
    onSuccess: () => {
      setComment("");
      invalidate();
    },
    onError: (err) => toast.error(apiErrorMessage(err)),
  });

  useEffect(() => {
    setComment("");
  }, [issueId]);

  if (isLoading) return <Spinner label="Loading issue…" />;
  if (isError || !data)
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
        {apiErrorMessage(error) || "Issue not found."}{" "}
        <Link to="/issues" className="font-medium underline">
          Back to issues
        </Link>
      </div>
    );

  const selectClass =
    "w-full rounded-lg border border-gray-300 bg-white px-2.5 py-1.5 text-sm text-gray-700 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500";

  // Status options: current + allowed next states.
  const statusOptions = [data.status, ...data.allowedNextStatuses];

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 text-sm">
        <Link to="/issues" className="text-indigo-600 hover:underline">
          Issues
        </Link>
        <span className="text-gray-300">/</span>
        <span className="font-mono text-gray-500">{data.displayId}</span>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Main column */}
        <div className="space-y-4 lg:col-span-2">
          <div className="rounded-xl border border-gray-200 bg-white p-5">
            <div className="mb-2 flex items-center gap-2">
              <span className="font-mono text-xs font-medium text-indigo-600">
                {data.displayId}
              </span>
              <Badge className={statusBadge[data.status]}>
                {statusLabel[data.status]}
              </Badge>
            </div>
            <h1 className="text-lg font-semibold text-gray-900">{data.title}</h1>
            <div className="mt-4">
              <h3 className="mb-1 text-xs font-medium uppercase tracking-wide text-gray-400">
                Description
              </h3>
              {data.description ? (
                <p className="whitespace-pre-wrap text-sm text-gray-700">
                  {data.description}
                </p>
              ) : (
                <p className="text-sm italic text-gray-400">No description.</p>
              )}
            </div>
          </div>

          {/* Comments */}
          <div className="rounded-xl border border-gray-200 bg-white p-5">
            <h2 className="mb-3 text-sm font-semibold text-gray-900">
              Comments ({data.comments.length})
            </h2>
            <div className="space-y-3">
              {data.comments.length === 0 && (
                <p className="text-sm text-gray-400">No comments yet.</p>
              )}
              {data.comments.map((c) => (
                <div key={c.id} className="flex gap-3">
                  <Avatar user={c.user} />
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-gray-900">
                        {c.user.name}
                      </span>
                      <span className="text-xs text-gray-400">
                        {formatDateTime(c.createdAt)}
                      </span>
                    </div>
                    <p className="mt-0.5 whitespace-pre-wrap text-sm text-gray-700">
                      {c.body}
                    </p>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-4 flex gap-2">
              <textarea
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                rows={2}
                maxLength={5000}
                placeholder={`Comment as ${currentUser?.name ?? "…"}`}
                className="flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
              <button
                onClick={() => commentMutation.mutate()}
                disabled={!comment.trim() || commentMutation.isPending}
                className="self-end rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
              >
                Comment
              </button>
            </div>
          </div>

          {/* History */}
          <div className="rounded-xl border border-gray-200 bg-white p-5">
            <button
              onClick={() => setShowHistory((s) => !s)}
              className="flex w-full items-center justify-between text-sm font-semibold text-gray-900"
            >
              <span>History &amp; audit trail ({data.history.length})</span>
              <span className="text-gray-400">{showHistory ? "▾" : "▸"}</span>
            </button>
            {showHistory && (
              <ul className="mt-3 space-y-2">
                {data.history.length === 0 && (
                  <li className="text-sm text-gray-400">No changes recorded.</li>
                )}
                {data.history.map((h) => (
                  <li key={h.id} className="flex items-start gap-2 text-sm">
                    <span className="mt-1 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-gray-300" />
                    <span className="text-gray-700">
                      <span className="font-medium">{h.user.name}</span> changed{" "}
                      <span className="font-medium">{h.field}</span> from{" "}
                      <span className="text-gray-500">{h.oldValue ?? "—"}</span> to{" "}
                      <span className="text-gray-900">{h.newValue ?? "—"}</span>
                      <span className="ml-2 text-xs text-gray-400">
                        {relativeTime(h.changedAt)}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {/* Metadata panel */}
        <div className="space-y-4">
          <div className="space-y-4 rounded-xl border border-gray-200 bg-white p-5">
            <div>
              <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-gray-400">
                Status
              </label>
              <select
                className={selectClass}
                value={data.status}
                onChange={(e) =>
                  statusMutation.mutate(e.target.value as IssueStatus)
                }
                disabled={statusMutation.isPending}
              >
                {statusOptions.map((s) => (
                  <option key={s} value={s}>
                    {statusLabel[s]}
                  </option>
                ))}
              </select>
              {data.allowedNextStatuses.length === 0 && (
                <p className="mt-1 text-xs text-gray-400">
                  This status is terminal.
                </p>
              )}
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-gray-400">
                Assignee
              </label>
              <select
                className={selectClass}
                value={data.assignee?.id ?? ""}
                onChange={(e) =>
                  assigneeMutation.mutate(
                    e.target.value ? Number(e.target.value) : null
                  )
                }
                disabled={assigneeMutation.isPending}
              >
                <option value="">Unassigned</option>
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-gray-400">
                Priority
              </label>
              <select
                className={selectClass}
                value={data.priority}
                onChange={(e) =>
                  metaMutation.mutate({ priority: e.target.value as Priority })
                }
              >
                {(["Low", "Medium", "High", "Critical"] as Priority[]).map((p) => (
                  <option key={p}>{p}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-gray-400">
                Severity
              </label>
              <select
                className={selectClass}
                value={data.severity}
                onChange={(e) =>
                  metaMutation.mutate({ severity: e.target.value as Severity })
                }
              >
                {(["Minor", "Major", "Critical", "Blocker"] as Severity[]).map(
                  (s) => (
                    <option key={s}>{s}</option>
                  )
                )}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-gray-400">
                Feature / area
              </label>
              <FeatureSelect
                projectId={data.projectId}
                value={data.component ? String(data.component.id) : ""}
                onChange={(v) =>
                  metaMutation.mutate({ componentId: v ? Number(v) : null })
                }
                className={selectClass}
                allowCreate
              />
            </div>

            <div className="flex gap-2 pt-1">
              <Badge className={priorityBadge[data.priority]}>
                {data.priority}
              </Badge>
              <Badge className={severityBadge[data.severity]}>
                {data.severity}
              </Badge>
            </div>
          </div>

          <div className="space-y-2 rounded-xl border border-gray-200 bg-white p-5 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-gray-500">Type</span>
              <span className="font-medium text-gray-800">{data.type}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-gray-500">Reporter</span>
              <span className="flex items-center gap-1.5 font-medium text-gray-800">
                <Avatar user={data.reporter} size={22} /> {data.reporter.name}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-gray-500">Created</span>
              <span className="text-gray-700">{formatDateTime(data.createdAt)}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-gray-500">Updated</span>
              <span className="text-gray-700">{formatDateTime(data.updatedAt)}</span>
            </div>
            {data.resolvedAt && (
              <div className="flex items-center justify-between">
                <span className="text-gray-500">Resolved</span>
                <span className="text-gray-700">
                  {formatDateTime(data.resolvedAt)}
                </span>
              </div>
            )}
          </div>

          {/* Attachments (compact, in the sidebar) */}
          <Attachments projectId={data.projectId} issueId={data.id} />

          {/* Read-only: files from any linked test case */}
          {data.linkedTestCases.map((tc) => (
            <Attachments
              key={tc.id}
              projectId={data.projectId}
              testCaseId={tc.id}
              readOnly
              title={`From linked test ${tc.displayId}`}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
