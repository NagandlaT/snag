import { useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import { useApp } from "../context/AppContext";
import { api, apiErrorMessage } from "../lib/api";
import { API_BASE_URL } from "../config";
import type { DocumentCategory, DocumentItem } from "../lib/types";
import { categoryLabel, documentCategories } from "../lib/badges";
import { Avatar, Badge, EmptyState, Spinner } from "../components/ui";
import { formatBytes, formatDateTime } from "../lib/format";

const ACCEPT =
  ".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.md,.png,.jpg,.jpeg,.zip";

function fileIcon(name: string): string {
  const ext = name.split(".").pop()?.toLowerCase();
  switch (ext) {
    case "pdf":
      return "📕";
    case "doc":
    case "docx":
      return "📘";
    case "xls":
    case "xlsx":
      return "📗";
    case "ppt":
    case "pptx":
      return "📙";
    case "png":
    case "jpg":
    case "jpeg":
      return "🖼️";
    case "zip":
      return "🗜️";
    case "md":
    case "txt":
      return "📄";
    default:
      return "📎";
  }
}

export function Documents() {
  const { currentProject, currentUser } = useApp();
  const projectId = currentProject!.id;
  const qc = useQueryClient();

  const [filter, setFilter] = useState<DocumentCategory | "">("");
  const [uploadCategory, setUploadCategory] =
    useState<DocumentCategory>("Functional");
  const [dragging, setDragging] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  const listQuery = useMemo(() => {
    const p = new URLSearchParams({ projectId: String(projectId) });
    if (filter) p.set("category", filter);
    return p.toString();
  }, [projectId, filter]);

  const { data, isLoading } = useQuery({
    queryKey: ["documents", listQuery],
    queryFn: async () =>
      (await api.get<DocumentItem[]>(`/documents?${listQuery}`)).data,
  });

  const uploadMutation = useMutation({
    mutationFn: async (file: File) => {
      const form = new FormData();
      form.append("projectId", String(projectId));
      form.append("category", uploadCategory);
      form.append("uploadedById", String(currentUser!.id));
      form.append("file", file);
      return (
        await api.post<DocumentItem>("/documents", form, {
          headers: { "Content-Type": "multipart/form-data" },
        })
      ).data;
    },
    onSuccess: (doc) => {
      toast.success(`Uploaded ${doc.fileName}`);
      qc.invalidateQueries({ queryKey: ["documents"] });
    },
    onError: (err) => toast.error(apiErrorMessage(err)),
  });

  const deleteMutation = useMutation({
    mutationFn: async (docId: number) => api.delete(`/documents/${docId}`),
    onSuccess: () => {
      toast.success("Document deleted");
      qc.invalidateQueries({ queryKey: ["documents"] });
    },
    onError: (err) => toast.error(apiErrorMessage(err)),
  });

  const handleFiles = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    Array.from(files).forEach((f) => uploadMutation.mutate(f));
  };

  const chipClass = (active: boolean) =>
    `rounded-full px-3 py-1 text-xs font-medium ${
      active
        ? "bg-indigo-600 text-white"
        : "bg-white text-gray-600 ring-1 ring-inset ring-gray-200 hover:bg-gray-50"
    }`;

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold text-gray-900">Documents</h1>
        <p className="text-sm text-gray-500">{currentProject!.name}</p>
      </div>

      {/* Upload area */}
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
        className={`rounded-xl border-2 border-dashed p-6 text-center transition-colors ${
          dragging
            ? "border-indigo-400 bg-indigo-50"
            : "border-gray-300 bg-white"
        }`}
      >
        <div className="mb-2 text-2xl">⬆️</div>
        <p className="text-sm text-gray-600">
          Drag &amp; drop files here, or{" "}
          <button
            onClick={() => fileInput.current?.click()}
            className="font-medium text-indigo-600 hover:underline"
          >
            browse
          </button>
        </p>
        <p className="mt-1 text-xs text-gray-400">
          Max 25 MB · pdf, doc(x), xls(x), ppt(x), txt, md, png, jpg, zip
        </p>
        <div className="mt-3 flex items-center justify-center gap-2">
          <span className="text-xs text-gray-500">Upload as</span>
          <select
            value={uploadCategory}
            onChange={(e) =>
              setUploadCategory(e.target.value as DocumentCategory)
            }
            className="rounded-lg border border-gray-300 bg-white px-2.5 py-1.5 text-sm text-gray-700 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          >
            {documentCategories.map((c) => (
              <option key={c} value={c}>
                {categoryLabel[c]}
              </option>
            ))}
          </select>
          {uploadMutation.isPending && (
            <span className="text-xs text-gray-400">Uploading…</span>
          )}
        </div>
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

      {/* Category filter chips */}
      <div className="flex flex-wrap gap-2">
        <button className={chipClass(filter === "")} onClick={() => setFilter("")}>
          All
        </button>
        {documentCategories.map((c) => (
          <button
            key={c}
            className={chipClass(filter === c)}
            onClick={() => setFilter(c)}
          >
            {categoryLabel[c]}
          </button>
        ))}
      </div>

      {isLoading ? (
        <Spinner label="Loading documents…" />
      ) : !data || data.length === 0 ? (
        <EmptyState
          title="No documents yet"
          message="Upload functional specs, designs, test plans, or bug reports for this project."
          icon="📁"
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200 text-left text-xs uppercase tracking-wide text-gray-500">
                <th className="px-4 py-2.5 font-medium">Name</th>
                <th className="px-4 py-2.5 font-medium">Category</th>
                <th className="px-4 py-2.5 font-medium">Linked to</th>
                <th className="px-4 py-2.5 font-medium">Size</th>
                <th className="px-4 py-2.5 font-medium">Uploaded by</th>
                <th className="px-4 py-2.5 font-medium">Date</th>
                <th className="px-4 py-2.5 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {data.map((d) => (
                <tr key={d.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3">
                    <span className="flex items-center gap-2">
                      {d.isImage ? (
                        <a
                          href={`${API_BASE_URL}/documents/${d.id}/download`}
                          target="_blank"
                          rel="noreferrer"
                        >
                          <img
                            src={`${API_BASE_URL}/documents/${d.id}/download`}
                            alt={d.caption ?? d.fileName}
                            className="h-9 w-9 rounded border border-gray-200 object-cover"
                          />
                        </a>
                      ) : (
                        <span>{fileIcon(d.fileName)}</span>
                      )}
                      <span>
                        <span className="block text-gray-900">
                          {d.caption ?? d.fileName}
                        </span>
                        {d.caption && (
                          <span className="block text-xs text-gray-400">
                            {d.fileName}
                          </span>
                        )}
                      </span>
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <Badge className="bg-gray-100 text-gray-600 ring-gray-200">
                      {categoryLabel[d.category]}
                    </Badge>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3">
                    {d.testCaseId && d.testCaseDisplayId ? (
                      <Link
                        to={`/test-cases/${d.testCaseId}`}
                        className="font-mono text-xs font-medium text-indigo-600 hover:underline"
                      >
                        {d.testCaseDisplayId}
                      </Link>
                    ) : d.issueId && d.issueDisplayId ? (
                      <Link
                        to={`/issues/${d.issueId}`}
                        className="font-mono text-xs font-medium text-indigo-600 hover:underline"
                      >
                        {d.issueDisplayId}
                      </Link>
                    ) : (
                      <span className="text-xs text-gray-400">—</span>
                    )}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-gray-600">
                    {formatBytes(d.fileSizeBytes)}
                  </td>
                  <td className="px-4 py-3">
                    <span className="flex items-center gap-1.5 text-gray-700">
                      <Avatar user={d.uploadedBy} size={22} />
                      {d.uploadedBy.name}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-xs text-gray-400">
                    {formatDateTime(d.uploadedAt)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right">
                    <a
                      href={`${API_BASE_URL}/documents/${d.id}/download`}
                      className="mr-3 text-sm font-medium text-indigo-600 hover:underline"
                    >
                      Download
                    </a>
                    <button
                      onClick={() => {
                        if (
                          window.confirm(
                            `Delete "${d.fileName}"? This cannot be undone.`
                          )
                        ) {
                          deleteMutation.mutate(d.id);
                        }
                      }}
                      className="text-sm font-medium text-red-600 hover:underline"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
