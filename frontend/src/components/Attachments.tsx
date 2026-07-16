import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { api, apiErrorMessage } from "../lib/api";
import { API_BASE_URL } from "../config";
import { useApp } from "../context/AppContext";
import type { DocumentItem } from "../lib/types";
import { formatBytes } from "../lib/format";
import { inputClass } from "./ui";

const ACCEPT =
  ".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.md,.png,.jpg,.jpeg,.zip";

function fileIcon(name: string): string {
  const ext = name.split(".").pop()?.toLowerCase();
  if (["pdf"].includes(ext ?? "")) return "📕";
  if (["doc", "docx"].includes(ext ?? "")) return "📘";
  if (["xls", "xlsx"].includes(ext ?? "")) return "📗";
  if (["ppt", "pptx"].includes(ext ?? "")) return "📙";
  if (["zip"].includes(ext ?? "")) return "🗜️";
  return "📄";
}

/**
 * Upload + gallery of files attached to a test case. Each file is stored as a
 * project Document (category TestCases) linked to this test case, so it also
 * appears in the Documents tab.
 */
export function Attachments({
  projectId,
  testCaseId,
}: {
  projectId: number;
  testCaseId: number;
}) {
  const { currentUser } = useApp();
  const qc = useQueryClient();
  const [caption, setCaption] = useState("");
  const [dragging, setDragging] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["documents", "testcase", testCaseId],
    queryFn: async () =>
      (
        await api.get<DocumentItem[]>(
          `/documents?projectId=${projectId}&testCaseId=${testCaseId}`
        )
      ).data,
  });

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ["documents"] });
  };

  const uploadMutation = useMutation({
    mutationFn: async ({ file, cap }: { file: File; cap: string }) => {
      const form = new FormData();
      form.append("projectId", String(projectId));
      form.append("category", "TestCases");
      form.append("uploadedById", String(currentUser!.id));
      form.append("testCaseId", String(testCaseId));
      if (cap.trim()) form.append("caption", cap.trim());
      form.append("file", file);
      return (
        await api.post<DocumentItem>("/documents", form, {
          headers: { "Content-Type": "multipart/form-data" },
        })
      ).data;
    },
    onSuccess: (doc) => {
      toast.success(`Attached ${doc.fileName}`);
      setCaption("");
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
    const cap = caption;
    Array.from(files).forEach((f) => uploadMutation.mutate({ file: f, cap }));
  };

  // Paste-from-clipboard: grab an image and upload it while this component is
  // on screen (great for testers pasting a screenshot).
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of items) {
        if (item.type.startsWith("image/")) {
          const blob = item.getAsFile();
          if (blob) {
            const ext = item.type.split("/")[1] || "png";
            const file = new File([blob], `screenshot-${Date.now()}.${ext}`, {
              type: item.type,
            });
            uploadMutation.mutate({ file, cap: caption });
          }
        }
      }
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [caption, currentUser, projectId, testCaseId]);

  const imgUrl = (id: number) => `${API_BASE_URL}/documents/${id}/download`;

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5">
      <h2 className="mb-3 text-sm font-semibold text-gray-900">
        Attachments &amp; screenshots ({data?.length ?? 0})
      </h2>

      <div className="space-y-2">
        <input
          className={inputClass}
          placeholder="Caption (optional) — applies to the next file you add"
          value={caption}
          maxLength={200}
          onChange={(e) => setCaption(e.target.value)}
        />
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            handleFiles(e.dataTransfer.files);
          }}
          className={`rounded-lg border-2 border-dashed p-4 text-center text-sm transition-colors ${
            dragging
              ? "border-indigo-400 bg-indigo-50"
              : "border-gray-300 bg-gray-50"
          }`}
        >
          <p className="text-gray-600">
            Drag &amp; drop, paste a screenshot (Ctrl+V), or{" "}
            <button
              onClick={() => fileInput.current?.click()}
              className="font-medium text-indigo-600 hover:underline"
            >
              browse
            </button>
          </p>
          {uploadMutation.isPending && (
            <p className="mt-1 text-xs text-gray-400">Uploading…</p>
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
      </div>

      {isLoading ? (
        <p className="mt-4 text-sm text-gray-400">Loading attachments…</p>
      ) : !data || data.length === 0 ? (
        <p className="mt-4 text-sm text-gray-400">No attachments yet.</p>
      ) : (
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {data.map((d) => (
            <div
              key={d.id}
              className="group relative overflow-hidden rounded-lg border border-gray-200"
            >
              <a
                href={imgUrl(d.id)}
                target="_blank"
                rel="noreferrer"
                title={d.caption ?? d.fileName}
                className="block"
              >
                {d.isImage ? (
                  <img
                    src={imgUrl(d.id)}
                    alt={d.caption ?? d.fileName}
                    className="h-28 w-full bg-gray-50 object-contain"
                  />
                ) : (
                  <div className="flex h-28 w-full items-center justify-center bg-gray-50 text-4xl">
                    {fileIcon(d.fileName)}
                  </div>
                )}
              </a>
              <button
                onClick={() => {
                  if (window.confirm(`Remove "${d.caption ?? d.fileName}"?`))
                    deleteMutation.mutate(d.id);
                }}
                className="absolute right-1 top-1 rounded-md bg-white/90 px-1.5 py-0.5 text-xs text-red-600 opacity-0 shadow-sm transition-opacity group-hover:opacity-100"
                title="Remove"
              >
                ✕
              </button>
              <div className="px-2 py-1.5">
                <p className="truncate text-xs font-medium text-gray-700">
                  {d.caption ?? d.fileName}
                </p>
                <p className="truncate text-[11px] text-gray-400">
                  {formatBytes(d.fileSizeBytes)} · {d.uploadedBy.name}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
