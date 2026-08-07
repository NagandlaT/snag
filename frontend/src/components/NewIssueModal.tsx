import { useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { api, apiErrorMessage } from "../lib/api";
import { useApp } from "../context/AppContext";
import type {
  DocumentItem,
  IssueDetail,
  IssueType,
  Priority,
  Severity,
} from "../lib/types";
import { formatBytes } from "../lib/format";
import { Field, Modal, inputClass } from "./ui";
import { FeatureSelect } from "./FeatureSelect";

const ACCEPT =
  ".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.md,.png,.jpg,.jpeg,.zip";

export function NewIssueModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { currentProject, currentUser, users } = useApp();
  const qc = useQueryClient();
  const navigate = useNavigate();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [type, setType] = useState<IssueType>("Bug");
  const [priority, setPriority] = useState<Priority>("Medium");
  const [severity, setSeverity] = useState<Severity>("Major");
  const [assigneeId, setAssigneeId] = useState("");
  const [componentId, setComponentId] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [error, setError] = useState<string>();
  const fileInput = useRef<HTMLInputElement>(null);

  const reset = () => {
    setTitle("");
    setDescription("");
    setType("Bug");
    setPriority("Medium");
    setSeverity("Major");
    setAssigneeId("");
    setComponentId("");
    setFiles([]);
    setError(undefined);
  };

  const addFiles = (list: FileList | null) => {
    if (!list) return;
    setFiles((prev) => [...prev, ...Array.from(list)]);
  };

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await api.post<IssueDetail>("/issues", {
        projectId: currentProject!.id,
        title: title.trim(),
        description: description.trim() || null,
        type,
        priority,
        severity,
        reporterId: currentUser!.id,
        assigneeId: assigneeId ? Number(assigneeId) : null,
        componentId: componentId ? Number(componentId) : null,
      });
      const issue = res.data;

      // Now that the issue exists, upload any staged attachments to it.
      for (const file of files) {
        const form = new FormData();
        form.append("projectId", String(currentProject!.id));
        form.append("category", "BugReport");
        form.append("uploadedById", String(currentUser!.id));
        form.append("issueId", String(issue.id));
        form.append("file", file);
        await api.post<DocumentItem>("/documents", form, {
          headers: { "Content-Type": "multipart/form-data" },
        });
      }
      return issue;
    },
    onSuccess: (issue) => {
      toast.success(
        `Created ${issue.displayId}` +
          (files.length ? ` with ${files.length} attachment(s)` : "")
      );
      qc.invalidateQueries({ queryKey: ["issues"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
      qc.invalidateQueries({ queryKey: ["documents"] });
      reset();
      onClose();
      navigate(`/issues/${issue.id}`);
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

  const selectClass = inputClass;

  return (
    <Modal open={open} title="New issue" onClose={onClose} wide>
      <div className="space-y-4">
        <Field label="Title" required error={error}>
          <input
            className={inputClass}
            value={title}
            maxLength={200}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Short summary of the problem"
          />
        </Field>
        <Field label="Description">
          <textarea
            className={inputClass}
            value={description}
            rows={4}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Steps to reproduce, expected vs actual…"
          />
        </Field>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <Field label="Type">
            <select className={selectClass} value={type} onChange={(e) => setType(e.target.value as IssueType)}>
              {(["Bug", "Task", "Improvement"] as IssueType[]).map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </Field>
          <Field label="Priority">
            <select className={selectClass} value={priority} onChange={(e) => setPriority(e.target.value as Priority)}>
              {(["Low", "Medium", "High", "Critical"] as Priority[]).map((p) => (
                <option key={p}>{p}</option>
              ))}
            </select>
          </Field>
          <Field label="Severity">
            <select className={selectClass} value={severity} onChange={(e) => setSeverity(e.target.value as Severity)}>
              {(["Minor", "Major", "Critical", "Blocker"] as Severity[]).map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </Field>
          <Field label="Assignee">
            <select className={selectClass} value={assigneeId} onChange={(e) => setAssigneeId(e.target.value)}>
              <option value="">Unassigned</option>
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
            </select>
          </Field>
        </div>

        <Field label="Feature / area">
          <FeatureSelect
            projectId={currentProject!.id}
            value={componentId}
            onChange={setComponentId}
            className={inputClass}
            allowCreate
          />
        </Field>

        <Field label="Attachments">
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              addFiles(e.dataTransfer.files);
            }}
            className="rounded-lg border-2 border-dashed border-gray-300 bg-gray-50 p-3 text-center text-sm text-gray-600"
          >
            Drag &amp; drop or{" "}
            <button
              type="button"
              onClick={() => fileInput.current?.click()}
              className="font-medium text-indigo-600 hover:underline"
            >
              browse
            </button>{" "}
            to add screenshots or files
            <input
              ref={fileInput}
              type="file"
              accept={ACCEPT}
              multiple
              className="hidden"
              onChange={(e) => {
                addFiles(e.target.files);
                e.target.value = "";
              }}
            />
          </div>
          {files.length > 0 && (
            <ul className="mt-2 space-y-1">
              {files.map((f, i) => (
                <li
                  key={i}
                  className="flex items-center justify-between rounded-md bg-gray-50 px-2 py-1 text-xs text-gray-700"
                >
                  <span className="truncate">
                    {f.name}{" "}
                    <span className="text-gray-400">
                      ({formatBytes(f.size)})
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setFiles((prev) => prev.filter((_, idx) => idx !== i))
                    }
                    className="ml-2 text-red-600 hover:underline"
                  >
                    remove
                  </button>
                </li>
              ))}
            </ul>
          )}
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
            {mutation.isPending ? "Creating…" : "Create issue"}
          </button>
        </div>
      </div>
    </Modal>
  );
}
