import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { api, apiErrorMessage } from "../lib/api";
import type { Project } from "../lib/types";
import { Field, Modal, inputClass } from "./ui";

function suggestKey(name: string): string {
  const letters = name.toUpperCase().replace(/[^A-Z0-9]/g, "");
  return letters.slice(0, 4) || "";
}

export function CreateProjectModal({
  open,
  onClose,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  onCreated: (p: Project) => void;
}) {
  const qc = useQueryClient();
  const [name, setName] = useState("");
  const [key, setKey] = useState("");
  const [keyTouched, setKeyTouched] = useState(false);
  const [description, setDescription] = useState("");
  const [errors, setErrors] = useState<{ name?: string; key?: string }>({});

  const reset = () => {
    setName("");
    setKey("");
    setKeyTouched(false);
    setDescription("");
    setErrors({});
  };

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await api.post<Project>("/projects", {
        name: name.trim(),
        key: key.trim().toUpperCase(),
        description: description.trim() || null,
      });
      return res.data;
    },
    onSuccess: (p) => {
      toast.success(`Project ${p.key} created`);
      // Add to the cache immediately so switching to it below isn't overridden
      // by the default-selection effect before the refetch lands.
      qc.setQueryData<Project[]>(["projects"], (old) =>
        old ? [...old, p] : [p]
      );
      qc.invalidateQueries({ queryKey: ["projects"] });
      onCreated(p);
      reset();
      onClose();
    },
    onError: (err) => toast.error(apiErrorMessage(err)),
  });

  const submit = () => {
    const next: typeof errors = {};
    if (!name.trim()) next.name = "Name is required.";
    const k = key.trim().toUpperCase();
    if (!k) next.key = "Key is required.";
    else if (!/^[A-Z0-9]+$/.test(k)) next.key = "Letters and digits only.";
    else if (k.length > 10) next.key = "Max 10 characters.";
    setErrors(next);
    if (Object.keys(next).length === 0) mutation.mutate();
  };

  return (
    <Modal open={open} title="Create project" onClose={onClose}>
      <div className="space-y-4">
        <Field label="Name" required error={errors.name}>
          <input
            className={inputClass}
            value={name}
            maxLength={120}
            onChange={(e) => {
              setName(e.target.value);
              if (!keyTouched) setKey(suggestKey(e.target.value));
            }}
            placeholder="e.g. Customer Portal"
          />
        </Field>
        <Field label="Key" required error={errors.key}>
          <input
            className={`${inputClass} uppercase`}
            value={key}
            maxLength={10}
            onChange={(e) => {
              setKeyTouched(true);
              setKey(e.target.value.toUpperCase());
            }}
            placeholder="WEB"
          />
          <span className="mt-1 block text-xs text-gray-500">
            Short code used in issue ids like {key || "KEY"}-0001.
          </span>
        </Field>
        <Field label="Description">
          <textarea
            className={inputClass}
            value={description}
            rows={3}
            maxLength={2000}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Optional"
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
            {mutation.isPending ? "Creating…" : "Create project"}
          </button>
        </div>
      </div>
    </Modal>
  );
}
