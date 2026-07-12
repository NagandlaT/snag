import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "../lib/api";
import type { Project, User } from "../lib/types";

const PROJECT_KEY = "snag.currentProjectId";
const USER_KEY = "snag.currentUserId";

interface AppContextValue {
  projects: Project[];
  users: User[];
  loading: boolean;
  currentProject: Project | null;
  currentProjectId: number | null;
  setCurrentProjectId: (id: number) => void;
  currentUser: User | null;
  currentUserId: number | null;
  setCurrentUserId: (id: number) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

function readStored(key: string): number | null {
  const raw = localStorage.getItem(key);
  if (!raw) return null;
  const n = Number(raw);
  return Number.isFinite(n) ? n : null;
}

export function AppProvider({ children }: { children: ReactNode }) {
  const projectsQuery = useQuery({
    queryKey: ["projects"],
    queryFn: async () => (await api.get<Project[]>("/projects")).data,
  });
  const usersQuery = useQuery({
    queryKey: ["users"],
    queryFn: async () => (await api.get<User[]>("/users")).data,
  });

  const projects = useMemo(() => projectsQuery.data ?? [], [projectsQuery.data]);
  const users = useMemo(() => usersQuery.data ?? [], [usersQuery.data]);

  const [currentProjectId, setProjectId] = useState<number | null>(() =>
    readStored(PROJECT_KEY)
  );
  const [currentUserId, setUserId] = useState<number | null>(() =>
    readStored(USER_KEY)
  );

  // Default selections once data arrives / when a stored id is no longer valid.
  useEffect(() => {
    if (projects.length === 0) return;
    if (!currentProjectId || !projects.some((p) => p.id === currentProjectId)) {
      setProjectId(projects[0].id);
    }
  }, [projects, currentProjectId]);

  useEffect(() => {
    if (users.length === 0) return;
    if (!currentUserId || !users.some((u) => u.id === currentUserId)) {
      setUserId(users[0].id);
    }
  }, [users, currentUserId]);

  const setCurrentProjectId = (id: number) => {
    setProjectId(id);
    localStorage.setItem(PROJECT_KEY, String(id));
  };
  const setCurrentUserId = (id: number) => {
    setUserId(id);
    localStorage.setItem(USER_KEY, String(id));
  };

  const value: AppContextValue = {
    projects,
    users,
    loading: projectsQuery.isLoading || usersQuery.isLoading,
    currentProject: projects.find((p) => p.id === currentProjectId) ?? null,
    currentProjectId,
    setCurrentProjectId,
    currentUser: users.find((u) => u.id === currentUserId) ?? null,
    currentUserId,
    setCurrentUserId,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used within AppProvider");
  return ctx;
}
