import toast from "react-hot-toast";
import { apiErrorMessage } from "../lib/api";
import { useComponents, useCreateComponent } from "../hooks/useComponents";

const ADD = "__add__";

/**
 * Dropdown of a project's features/components. In forms (allowCreate) it offers
 * a "+ New feature…" option that prompts for a name and creates it on the fly.
 */
export function FeatureSelect({
  projectId,
  value,
  onChange,
  className,
  allOptionLabel = "No feature",
  allowCreate = false,
}: {
  projectId: number;
  value: string; // "" = none / all
  onChange: (value: string) => void;
  className?: string;
  allOptionLabel?: string;
  allowCreate?: boolean;
}) {
  const { data: components } = useComponents(projectId);
  const create = useCreateComponent(projectId);

  const handleChange = async (v: string) => {
    if (v === ADD) {
      const name = window.prompt("New feature / area name:");
      if (name && name.trim()) {
        try {
          const c = await create.mutateAsync(name.trim());
          onChange(String(c.id));
        } catch (e) {
          toast.error(apiErrorMessage(e));
        }
      }
      return;
    }
    onChange(v);
  };

  return (
    <select
      className={className}
      value={value}
      onChange={(e) => handleChange(e.target.value)}
    >
      <option value="">{allOptionLabel}</option>
      {(components ?? []).map((c) => (
        <option key={c.id} value={c.id}>
          {c.name}
        </option>
      ))}
      {allowCreate && <option value={ADD}>+ New feature…</option>}
    </select>
  );
}
