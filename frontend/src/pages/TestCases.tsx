import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { useApp } from "../context/AppContext";
import { api, apiErrorMessage } from "../lib/api";
import type { RunStatus, TestCase } from "../lib/types";
import { runBadge, runLabel } from "../lib/badges";
import { Badge, EmptyState, Field, Modal, Spinner, inputClass } from "../components/ui";
import { formatDateTime } from "../lib/format";
import { csvDateStamp, downloadCsv } from "../lib/csv";
import { FeatureSelect } from "../components/FeatureSelect";

function NewTestCaseModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { currentProject, currentUser } = useApp();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [title, setTitle] = useState("");
  const [preconditions, setPreconditions] = useState("");
  const [steps, setSteps] = useState("");
  const [expected, setExpected] = useState("");
  const [componentId, setComponentId] = useState("");
  const [error, setError] = useState<string>();

  const reset = () => {
    setTitle("");
    setPreconditions("");
    setSteps("");
    setExpected("");
    setComponentId("");
    setError(undefined);
  };

  const mutation = useMutation({
    mutationFn: async () =>
      (
        await api.post<TestCase>("/testcases", {
          projectId: currentProject!.id,
          title: title.trim(),
          preconditions: preconditions.trim() || null,
          steps: steps.trim() || null,
          expectedResult: expected.trim() || null,
          componentId: componentId ? Number(componentId) : null,
          createdById: currentUser!.id,
        })
      ).data,
    onSuccess: (tc) => {
      toast.success(`Created ${tc.displayId}`);
      qc.invalidateQueries({ queryKey: ["testcases"] });
      reset();
      onClose();
      navigate(`/test-cases/${tc.id}`);
    },
    onError: (err) => toast.error(apiErrorMessage(err)),
  });

  const submit = () => {
    if (!title.trim()) {
      setError("Title is required.");
      return;
    }
    setError(undefined);
    mutation.mutate();
  };

  return (
    <Modal open={open} title="New test case" onClose={onClose} wide>
      <div className="space-y-4">
        <Field label="Title" required error={error}>
          <input
            className={inputClass}
            value={title}
            maxLength={200}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="What does this test verify?"
          />
        </Field>
        <Field label="Preconditions">
          <textarea
            className={inputClass}
            rows={2}
            value={preconditions}
            onChange={(e) => setPreconditions(e.target.value)}
          />
        </Field>
        <Field label="Steps">
          <textarea
            className={inputClass}
            rows={4}
            value={steps}
            onChange={(e) => setSteps(e.target.value)}
            placeholder={"1. …\n2. …"}
          />
        </Field>
        <Field label="Expected result">
          <textarea
            className={inputClass}
            rows={2}
            value={expected}
            onChange={(e) => setExpected(e.target.value)}
          />
        </Field>
        <Field label="Feature / area">
          <FeatureSelect
            projectId={currentProject!.id}
            value={componentId}
            onChange={setComponentId}
            className={inputClass}
            allowCreate
          />
        </Field>
        <div className="flex justify-end gap-2 pt-1">
          <button
            onClick={onClose}
            className="rounded-lg px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-100"
          >
            Cancel
          </button>
          <button
            onClick={submit}
            disabled={mutation.isPending}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            {mutation.isPending ? "Creating…" : "Create test case"}
          </button>
        </div>
      </div>
    </Modal>
  );
}

export function TestCases() {
  const { currentProject } = useApp();
  const projectId = currentProject!.id;
  const navigate = useNavigate();

  const [runStatus, setRunStatus] = useState("");
  const [componentId, setComponentId] = useState("");
  const [search, setSearch] = useState("");
  const [createOpen, setCreateOpen] = useState(false);

  const query = useMemo(() => {
    const p = new URLSearchParams({ projectId: String(projectId) });
    if (runStatus) p.set("lastRunStatus", runStatus);
    if (componentId) p.set("componentId", componentId);
    if (search.trim()) p.set("search", search.trim());
    return p.toString();
  }, [projectId, runStatus, componentId, search]);

  const { data, isLoading } = useQuery({
    queryKey: ["testcases", query],
    queryFn: async () => (await api.get<TestCase[]>(`/testcases?${query}`)).data,
  });

  const exportCsv = () => {
    const headers = [
      "ID", "Title", "Feature", "Last run", "Run by", "Run at",
      "Linked issue", "Needs retest", "Created by", "Created",
    ];
    const csvRows = (data ?? []).map((t) => [
      t.displayId, t.title, t.component?.name ?? "", runLabel[t.lastRunStatus],
      t.lastRunBy?.name ?? "", t.lastRunAt ? formatDateTime(t.lastRunAt) : "",
      t.linkedIssue?.displayId ?? "", t.needsRetest ? "Yes" : "No",
      t.createdBy.name, formatDateTime(t.createdAt),
    ]);
    downloadCsv(
      `${currentProject!.key}-testcases-${csvDateStamp()}.csv`,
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
          <h1 className="text-xl font-semibold text-gray-900">Test cases</h1>
          <p className="text-sm text-gray-500">{currentProject!.name}</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={exportCsv}
            disabled={!data || data.length === 0}
            className="rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
            title="Download the current list as a CSV (opens in Excel)"
          >
            Export
          </button>
          <button
            onClick={() => setCreateOpen(true)}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
          >
            + New test case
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
        <select
          className={selectClass}
          value={runStatus}
          onChange={(e) => setRunStatus(e.target.value)}
        >
          <option value="">All run statuses</option>
          {(["NotRun", "Pass", "Fail", "Blocked"] as RunStatus[]).map((s) => (
            <option key={s} value={s}>
              {runLabel[s]}
            </option>
          ))}
        </select>
        <FeatureSelect
          projectId={projectId}
          value={componentId}
          onChange={setComponentId}
          className={selectClass}
          allOptionLabel="All features"
        />
      </div>

      {isLoading ? (
        <Spinner label="Loading test cases…" />
      ) : !data || data.length === 0 ? (
        <EmptyState
          title="No test cases yet"
          message="Add test cases to track manual test runs and link failures to bugs."
          actionLabel="+ New test case"
          onAction={() => setCreateOpen(true)}
          icon="✅"
        />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200 text-left text-xs uppercase tracking-wide text-gray-500">
                <th className="px-4 py-2.5 font-medium">ID</th>
                <th className="px-4 py-2.5 font-medium">Title</th>
                <th className="px-4 py-2.5 font-medium">Feature</th>
                <th className="px-4 py-2.5 font-medium">Last run</th>
                <th className="px-4 py-2.5 font-medium">Run by / at</th>
                <th className="px-4 py-2.5 font-medium">Linked issue</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {data.map((t) => (
                <tr
                  key={t.id}
                  onClick={() => navigate(`/test-cases/${t.id}`)}
                  className="cursor-pointer hover:bg-gray-50"
                >
                  <td className="whitespace-nowrap px-4 py-3 font-mono text-xs font-medium text-indigo-600">
                    {t.displayId}
                  </td>
                  <td className="max-w-xs px-4 py-3">
                    <span className="line-clamp-1 text-gray-900">{t.title}</span>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3">
                    {t.component ? (
                      <span className="rounded bg-gray-100 px-1.5 py-0.5 text-xs text-gray-600">
                        {t.component.name}
                      </span>
                    ) : (
                      <span className="text-xs text-gray-300">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <span className="flex items-center gap-1.5">
                      <Badge className={runBadge[t.lastRunStatus]}>
                        {runLabel[t.lastRunStatus]}
                      </Badge>
                      {t.needsRetest && (
                        <Badge className="bg-amber-100 text-amber-800 ring-amber-200">
                          Needs retest
                        </Badge>
                      )}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-xs text-gray-500">
                    {t.lastRunBy ? (
                      <>
                        {t.lastRunBy.name}
                        <span className="text-gray-400">
                          {" "}
                          · {formatDateTime(t.lastRunAt)}
                        </span>
                      </>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className="px-4 py-3">
                    {t.linkedIssue ? (
                      <Link
                        to={`/issues/${t.linkedIssue.id}`}
                        onClick={(e) => e.stopPropagation()}
                        className="font-mono text-xs font-medium text-indigo-600 hover:underline"
                      >
                        {t.linkedIssue.displayId}
                      </Link>
                    ) : (
                      <span className="text-xs text-gray-400">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <NewTestCaseModal open={createOpen} onClose={() => setCreateOpen(false)} />
    </div>
  );
}
