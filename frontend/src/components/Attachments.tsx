import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { api, apiErrorMessage } from "../lib/api";
import { API_BASE_URL } from "../config";
import { useApp } from "../context/AppContext";
import type { DocumentItem } from "../lib/types";

const ACCEPT =
  ".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.md,.png,.jpg,.jpeg,.zip";

/**
 * Compact list of files attached to a test case OR an issue, rendered as a small
 * sidebar card: a numbered list of links (click to open the file). Each file is
 * stored as a project Document linked to that record, so it also appears in the
 * Documents tab. Pass exactly one of testCaseId / issueId. `readOnly` hides the
 * add/remove controls (used to surface a linked test's screenshots on an issue).
 */
export function Attachments({
  projectId,
  testCaseId,
  issueId,
  readOnly = false,
  title = "Attachments",
}: {
  projectId: number;
  testCaseId?: number;
  issueId?: number;
  readOnly?: boolean;
  title?: string;
}) {
  const { currentUser } = useApp();
  const qc = useQueryClient();
  const [dragging, setDragging] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  const scopeKey = testCaseId ? `testcase-${testCaseId}` : `issue-${issueId}`;
  const scopeQuery = testCaseId
    ? `testCaseId=${testCaseId}`
    : `issueId=${issueId}`;
  const category = testCaseId ? "TestCases" : "BugReport";

  const { data, isLoading } = useQuery({
    queryKey: ["documents", scopeKey],
    queryFn: async () =>
      (
        await api.get<DocumentItem[]>(
          `/documents?projectId=${projectId}&${scopeQuery}`
        )
      ).data,
  });

  const invalidate = () => qc.invalidateQueries({ queryKey: ["documents"] });

  const uploadMutation = useMutation({
    mutationFn: async (file: File) => {
      const form = new FormData();
      form.append("projectId", String(projectId));
      form.append("category", category);
      form.append("uploadedById", String(currentUser!.id));
      if (testCaseId) form.append("testCaseId", String(testCaseId));
      if (issueId) form.append("issueId", String(issueId));
      form.append("file", file);
      return (
        await api.post<DocumentItem>("/documents", form, {
          headers: { "Content-Type": "multipart/form-data" },
        })
      ).data;
    },
    onSuccess: (doc) => {
      toast.success(`Attached ${doc.fileName}`);
      invalidate();
    },
    onError: (err) => toast.error(apiErrorMessage(err)),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => api.delete(`/documents/${id}`),
    onSuccess: () => {
      toast.success("Attachment removed");
      invalidate();
    },
    onError: (err) => toast.error(apiErrorMessage(err)),
  });

  const handleFiles = (files: FileList | File[] | null) => {
    if (!files) return;
    Array.from(files).forEach((f) => uploadMutation.mutate(f));
  };

  // Paste-from-clipboard: grab an image and upload it while this card is on
  // screen (great for testers pasting a screenshot).
  useEffect(() => {
    if (readOnly) return;
    const onPaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of items) {
        if (item.type.startsWith("image/")) {
          const blob = item.getAsFile();
          if (blob) {
            const ext = item.type.split("/")[1] || "png";
            uploadMutation.mutate(
              new File([blob], `screenshot-${Date.now()}.${ext}`, {
                type: item.type,
              })
            );
          }
        }
      }
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUser, projectId, testCaseId, issueId, readOnly]);

  const fileUrl = (id: number) => `${API_BASE_URL}/documents/${id}/download`;

  return (
    <div
      onDragOver={readOnly ? undefined : (e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={readOnly ? undefined : () => setDragging(false)}
      onDrop={readOnly ? undefined : (e) => {
        e.preventDefault();
        setDragging(false);
        handleFiles(e.dataTransfer.files);
      }}
      className={`rounded-xl border bg-white p-4 transition-colors ${
        dragging ? "border-indigo-400 bg-indigo-50" : "border-gray-200"
      }`}
    >
      <div className="mb-2 flex items-center justify-between">
        <h3 className="text-xs font-medium uppercase tracking-wide text-gray-400">
          {title} ({data?.length ?? 0})
        </h3>
        {!readOnly && (
          <button
            onClick={() => fileInput.current?.click()}
            className="rounded px-1.5 py-0.5 text-xs font-medium text-indigo-600 hover:bg-indigo-50"
            title="Add a file — you can also drag or paste (Ctrl+V)"
          >
            {uploadMutation.isPending ? "Uploading…" : "+ Add"}
          </button>
        )}
      </div>

      {isLoading ? (
        <p className="text-sm text-gray-400">Loading…</p>
      ) : !data || data.length === 0 ? (
        <p className="text-sm text-gray-400">
          {readOnly ? "None." : "No files yet — drag, paste, or “+ Add”."}
        </p>
      ) : (
        <ol className="space-y-1 text-sm">
          {data.map((d, idx) => (
            <li key={d.id} className="group flex items-center gap-1.5">
              <span className="w-4 flex-shrink-0 text-right text-xs text-gray-400">
                {idx + 1}.
              </span>
              <a
                href={fileUrl(d.id)}
                target="_blank"
                rel="noreferrer"
                title={d.fileName}
                className="min-w-0 flex-1 truncate text-indigo-600 hover:underline"
              >
                {d.caption ?? d.fileName}
              </a>
              {!readOnly && (
                <button
                  onClick={() => {
                    if (window.confirm(`Remove "${d.caption ?? d.fileName}"?`))
                      deleteMutation.mutate(d.id);
                  }}
                  className="flex-shrink-0 text-xs text-gray-300 opacity-0 transition-opacity hover:text-red-600 group-hover:opacity-100"
                  title="Remove"
                >
                  ✕
                </button>
              )}
            </li>
          ))}
        </ol>
      )}

      <input
        ref={fileInput}
        type="file"
        accept={ACCEPT}
        multiple
        className="hidden"
        onChange={(e) => {
          handleFiles(e.target.files);
          e.target.value = "";
        }}
      />
    </div>
  );
}
