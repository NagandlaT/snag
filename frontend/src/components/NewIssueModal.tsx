import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { api, apiErrorMessage } from "../lib/api";
import { useApp } from "../context/AppContext";
import type {
  IssueDetail,
  IssueType,
  Priority,
  Severity,
} from "../lib/types";
import { Field, Modal, inputClass } from "./ui";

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
  const [error, setError] = useState<string>();

  const reset = () => {
    setTitle("");
    setDescription("");
    setType("Bug");
    setPriority("Medium");
    setSeverity("Major");
    setAssigneeId("");
    setError(undefined);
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
      });
      return res.data;
    },
    onSuccess: (issue) => {
      toast.success(`Created ${issue.displayId}`);
      qc.invalidateQueries({ queryKey: ["issues"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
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
