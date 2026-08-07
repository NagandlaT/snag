import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import { api, apiErrorMessage } from "../lib/api";
import { useApp } from "../context/AppContext";
import type {
  IssueDetail,
  RunStatus,
  TestCaseDetail as TestCaseDetailData,
} from "../lib/types";
import { runBadge, runLabel, statusBadge, statusLabel } from "../lib/badges";
import { Avatar, Badge, Spinner, inputClass } from "../components/ui";
import { Attachments } from "../components/Attachments";
import { FeatureSelect } from "../components/FeatureSelect";
import { formatDateTime } from "../lib/format";

function Section({ title, body }: { title: string; body?: string | null }) {
  return (
    <div>
      <h3 className="mb-1 text-xs font-medium uppercase tracking-wide text-gray-400">
        {title}
      </h3>
      {body ? (
        <p className="whitespace-pre-wrap text-sm text-gray-700">{body}</p>
      ) : (
        <p className="text-sm italic text-gray-400">—</p>
      )}
    </div>
  );
}

export function TestCaseDetail() {
  const { id } = useParams();
  const tcId = Number(id);
  const { currentUser } = useApp();
  const qc = useQueryClient();
  const navigate = useNavigate();

  const [note, setNote] = useState("");
  const [environment, setEnvironment] = useState("");
  const [build, setBuild] = useState("");

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["testcase", tcId],
    queryFn: async () =>
      (await api.get<TestCaseDetailData>(`/testcases/${tcId}`)).data,
  });

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ["testcase", tcId] });
    qc.invalidateQueries({ queryKey: ["testcases"] });
    qc.invalidateQueries({ queryKey: ["issues"] });
    qc.invalidateQueries({ queryKey: ["dashboard"] });
  };

  const runMutation = useMutation({
    mutationFn: async (status: RunStatus) =>
      (
        await api.patch<TestCaseDetailData>(`/testcases/${tcId}/run`, {
          status,
          userId: currentUser!.id,
          note: note.trim() || null,
          environment: environment.trim() || null,
          build: build.trim() || null,
        })
      ).data,
    onSuccess: (tc) => {
      toast.success(`Recorded ${runLabel[tc.lastRunStatus]}`);
      setNote("");
      invalidate();
    },
    onError: (err) => toast.error(apiErrorMessage(err)),
  });

  const createIssueMutation = useMutation({
    mutationFn: async () =>
      (
        await api.post<IssueDetail>(`/testcases/${tcId}/create-issue`, {
          reporterId: currentUser!.id,
          priority: "High",
          severity: "Major",
        })
      ).data,
    onSuccess: (issue) => {
      toast.success(`Created ${issue.displayId}`);
      invalidate();
      navigate(`/issues/${issue.id}`);
    },
    onError: (err) => toast.error(apiErrorMessage(err)),
  });

  const featureMutation = useMutation({
    mutationFn: async (componentId: number | null) => {
      const d = data!;
      return (
        await api.put<TestCaseDetailData>(`/testcases/${tcId}`, {
          title: d.title,
          preconditions: d.preconditions,
          steps: d.steps,
          expectedResult: d.expectedResult,
          componentId,
        })
      ).data;
    },
    onSuccess: () => {
      toast.success("Feature updated");
      invalidate();
    },
    onError: (err) => toast.error(apiErrorMessage(err)),
  });

  const closeIssueMutation = useMutation({
    mutationFn: async (issueId: number) =>
      (
        await api.patch(`/issues/${issueId}/status`, {
          status: "Closed",
          actorId: currentUser!.id,
        })
      ).data,
    onSuccess: () => {
      toast.success("Linked issue closed — retest passed");
      invalidate();
    },
    onError: (err) => toast.error(apiErrorMessage(err)),
  });

  if (isLoading) return <Spinner label="Loading test case…" />;
  if (isError || !data)
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
        {apiErrorMessage(error) || "Test case not found."}{" "}
        <Link to="/test-cases" className="font-medium underline">
          Back to test cases
        </Link>
      </div>
    );

  const runButtons: { status: RunStatus; label: string; cls: string }[] = [
    { status: "Pass", label: "Pass", cls: "bg-green-600 hover:bg-green-700" },
    { status: "Fail", label: "Fail", cls: "bg-red-600 hover:bg-red-700" },
    { status: "Blocked", label: "Blocked", cls: "bg-amber-500 hover:bg-amber-600" },
  ];

  const linked = data.linkedIssue;
  const canCloseLinked =
    linked && linked.status === "Resolved" && data.lastRunStatus === "Pass";

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 text-sm">
        <Link to="/test-cases" className="text-indigo-600 hover:underline">
          Test cases
        </Link>
        <span className="text-gray-300">/</span>
        <span className="font-mono text-gray-500">{data.displayId}</span>
      </div>

      {/* Needs-retest banner: the QA <-> dev loop */}
      {data.needsRetest && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3">
          <p className="text-sm text-amber-800">
            <span className="font-semibold">Needs retest.</span>{" "}
            {linked ? (
              <>
                Linked issue{" "}
                <Link
                  to={`/issues/${linked.id}`}
                  className="font-medium underline"
                >
                  {linked.displayId}
                </Link>{" "}
                was resolved — re-run this test to confirm the fix.
              </>
            ) : (
              "Re-run this test to confirm the latest changes."
            )}
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <div className="space-y-4 rounded-xl border border-gray-200 bg-white p-5">
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs font-medium text-indigo-600">
                {data.displayId}
              </span>
              <Badge className={runBadge[data.lastRunStatus]}>
                {runLabel[data.lastRunStatus]}
              </Badge>
              {data.needsRetest && (
                <Badge className="bg-amber-100 text-amber-800 ring-amber-200">
                  Needs retest
                </Badge>
              )}
            </div>
            <h1 className="text-lg font-semibold text-gray-900">{data.title}</h1>
            <Section title="Preconditions" body={data.preconditions} />
            <Section title="Steps" body={data.steps} />
            <Section title="Expected result" body={data.expectedResult} />
          </div>

          {/* Run history */}
          <div className="rounded-xl border border-gray-200 bg-white p-5">
            <h2 className="mb-3 text-sm font-semibold text-gray-900">
              Run history ({data.runs.length})
            </h2>
            {data.runs.length === 0 ? (
              <p className="text-sm text-gray-400">
                No runs recorded yet. Record one from the panel on the right.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full text-sm">
                  <thead>
                    <tr className="border-b border-gray-200 text-left text-xs uppercase tracking-wide text-gray-500">
                      <th className="py-2 pr-4 font-medium">Result</th>
                      <th className="py-2 pr-4 font-medium">By</th>
                      <th className="py-2 pr-4 font-medium">When</th>
                      <th className="py-2 pr-4 font-medium">Environment</th>
                      <th className="py-2 pr-4 font-medium">Build</th>
                      <th className="py-2 font-medium">Note</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {data.runs.map((r) => (
                      <tr key={r.id} className="align-top">
                        <td className="py-2 pr-4">
                          <Badge className={runBadge[r.status]}>
                            {runLabel[r.status]}
                          </Badge>
                        </td>
                        <td className="whitespace-nowrap py-2 pr-4 text-gray-700">
                          <span className="flex items-center gap-1.5">
                            <Avatar user={r.runBy} size={20} />
                            {r.runBy.name}
                          </span>
                        </td>
                        <td className="whitespace-nowrap py-2 pr-4 text-xs text-gray-500">
                          {formatDateTime(r.runAt)}
                        </td>
                        <td className="py-2 pr-4 text-gray-600">
                          {r.environment ?? "—"}
                        </td>
                        <td className="py-2 pr-4 text-gray-600">
                          {r.build ?? "—"}
                        </td>
                        <td className="py-2 text-gray-600">{r.note ?? "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        <div className="space-y-4">
          <div className="rounded-xl border border-gray-200 bg-white p-5">
            <h2 className="mb-3 text-sm font-semibold text-gray-900">
              Record run
            </h2>
            <div className="space-y-2">
              <div className="grid grid-cols-2 gap-2">
                <input
                  className={inputClass}
                  placeholder="Environment"
                  value={environment}
                  maxLength={100}
                  onChange={(e) => setEnvironment(e.target.value)}
                />
                <input
                  className={inputClass}
                  placeholder="Build / version"
                  value={build}
                  maxLength={100}
                  onChange={(e) => setBuild(e.target.value)}
                />
              </div>
              <textarea
                className={inputClass}
                placeholder="Note (optional) — what happened?"
                rows={2}
                value={note}
                maxLength={5000}
                onChange={(e) => setNote(e.target.value)}
              />
            </div>
            <div className="mt-3 flex gap-2">
              {runButtons.map((b) => (
                <button
                  key={b.status}
                  onClick={() => runMutation.mutate(b.status)}
                  disabled={runMutation.isPending}
                  className={`flex-1 rounded-lg px-3 py-2 text-sm font-medium text-white disabled:opacity-50 ${b.cls}`}
                >
                  {b.label}
                </button>
              ))}
            </div>

            {/* Fail -> create linked bug */}
            {data.lastRunStatus === "Fail" && !linked && (
              <div className="mt-4 rounded-lg bg-red-50 p-3">
                <p className="mb-2 text-sm text-red-700">
                  This test failed. Create a linked bug pre-filled from it?
                </p>
                <button
                  onClick={() => createIssueMutation.mutate()}
                  disabled={createIssueMutation.isPending}
                  className="w-full rounded-lg bg-red-600 px-3 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
                >
                  {createIssueMutation.isPending
                    ? "Creating…"
                    : "Create linked issue"}
                </button>
              </div>
            )}

            {/* Retest passed -> close the linked issue */}
            {canCloseLinked && (
              <div className="mt-4 rounded-lg bg-green-50 p-3">
                <p className="mb-2 text-sm text-green-700">
                  Retest passed and {linked!.displayId} is resolved. Close it?
                </p>
                <button
                  onClick={() => closeIssueMutation.mutate(linked!.id)}
                  disabled={closeIssueMutation.isPending}
                  className="w-full rounded-lg bg-green-600 px-3 py-2 text-sm font-medium text-white hover:bg-green-700 disabled:opacity-50"
                >
                  {closeIssueMutation.isPending
                    ? "Closing…"
                    : `Close ${linked!.displayId}`}
                </button>
              </div>
            )}
          </div>

          <div className="space-y-2 rounded-xl border border-gray-200 bg-white p-5 text-sm">
            <div>
              <div className="mb-1 text-gray-500">Feature / area</div>
              <FeatureSelect
                projectId={data.projectId}
                value={data.component ? String(data.component.id) : ""}
                onChange={(v) =>
                  featureMutation.mutate(v ? Number(v) : null)
                }
                className={inputClass}
                allowCreate
              />
            </div>
            <div className="flex items-center justify-between">
              <span className="text-gray-500">Last run</span>
              <span className="text-gray-700">
                {data.lastRunAt ? formatDateTime(data.lastRunAt) : "—"}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-gray-500">Run by</span>
              <span className="flex items-center gap-1.5 text-gray-700">
                {data.lastRunBy ? (
                  <>
                    <Avatar user={data.lastRunBy} size={22} />
                    {data.lastRunBy.name}
                  </>
                ) : (
                  "—"
                )}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-gray-500">Created by</span>
              <span className="flex items-center gap-1.5 text-gray-700">
                <Avatar user={data.createdBy} size={22} /> {data.createdBy.name}
              </span>
            </div>
            {linked && (
              <div className="flex items-center justify-between">
                <span className="text-gray-500">Linked issue</span>
                <span className="flex items-center gap-1.5">
                  <Link
                    to={`/issues/${linked.id}`}
                    className="font-mono text-xs font-medium text-indigo-600 hover:underline"
                  >
                    {linked.displayId}
                  </Link>
                  <Badge className={statusBadge[linked.status]}>
                    {statusLabel[linked.status]}
                  </Badge>
                </span>
              </div>
            )}
          </div>

          {/* Attachments (compact, in the sidebar) */}
          <Attachments projectId={data.projectId} testCaseId={data.id} />
        </div>
      </div>
    </div>
  );
}
