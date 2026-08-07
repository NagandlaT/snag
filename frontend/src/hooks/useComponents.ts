import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../lib/api";
import type { Component } from "../lib/types";

// Features / components for a project (used to tag and filter issues).
export function useComponents(projectId: number) {
  return useQuery({
    queryKey: ["components", projectId],
    queryFn: async () =>
      (await api.get<Component[]>(`/components?projectId=${projectId}`)).data,
  });
}

export function useCreateComponent(projectId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (name: string) =>
      (await api.post<Component>("/components", { projectId, name })).data,
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["components", projectId] }),
  });
}
