import { useEffect, useRef, useState } from "react";
import { useApp } from "../context/AppContext";
import { APP_NAME } from "../config";
import { Avatar } from "./ui";
import { CreateProjectModal } from "./CreateProjectModal";

function useOutsideClose(onClose: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    function handler(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose();
    }
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [onClose]);
  return ref;
}

export function Header() {
  const {
    projects,
    currentProject,
    setCurrentProjectId,
    users,
    currentUser,
    setCurrentUserId,
  } = useApp();

  const [projectOpen, setProjectOpen] = useState(false);
  const [userOpen, setUserOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);

  const projectRef = useOutsideClose(() => setProjectOpen(false));
  const userRef = useOutsideClose(() => setUserOpen(false));

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-gray-200 bg-white px-4">
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-600 text-sm font-bold text-white">
            {APP_NAME[0]}
          </span>
          <span className="text-lg font-semibold tracking-tight text-gray-900">
            {APP_NAME}
          </span>
        </div>

        {/* Project switcher */}
        <div className="relative" ref={projectRef}>
          <button
            onClick={() => setProjectOpen((o) => !o)}
            className="flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            {currentProject ? (
              <>
                <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-xs font-semibold text-indigo-700">
                  {currentProject.key}
                </span>
                <span>{currentProject.name}</span>
              </>
            ) : (
              <span className="text-gray-400">Select project</span>
            )}
            <span className="text-gray-400">▾</span>
          </button>
          {projectOpen && (
            <div className="absolute left-0 mt-1 w-64 overflow-hidden rounded-lg border border-gray-200 bg-white shadow-lg">
              <ul className="max-h-72 overflow-y-auto py-1">
                {projects.map((p) => (
                  <li key={p.id}>
                    <button
                      onClick={() => {
                        setCurrentProjectId(p.id);
                        setProjectOpen(false);
                      }}
                      className={`flex w-full items-center gap-2 px-3 py-2 text-left text-sm hover:bg-gray-50 ${
                        p.id === currentProject?.id ? "bg-indigo-50" : ""
                      }`}
                    >
                      <span className="rounded bg-gray-100 px-1.5 py-0.5 text-xs font-semibold text-gray-600">
                        {p.key}
                      </span>
                      <span className="text-gray-800">{p.name}</span>
                    </button>
                  </li>
                ))}
              </ul>
              <div className="border-t border-gray-100">
                <button
                  onClick={() => {
                    setProjectOpen(false);
                    setCreateOpen(true);
                  }}
                  className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm font-medium text-indigo-600 hover:bg-indigo-50"
                >
                  + Create project
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Current user picker */}
      <div className="relative" ref={userRef}>
        <button
          onClick={() => setUserOpen((o) => !o)}
          className="flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-gray-50"
        >
          <Avatar user={currentUser} />
          <span className="text-sm font-medium text-gray-700">
            {currentUser?.name ?? "Select user"}
          </span>
          <span className="text-gray-400">▾</span>
        </button>
        {userOpen && (
          <div className="absolute right-0 mt-1 w-56 overflow-hidden rounded-lg border border-gray-200 bg-white shadow-lg">
            <div className="border-b border-gray-100 px-3 py-2 text-xs font-medium uppercase tracking-wide text-gray-400">
              Acting as
            </div>
            <ul className="max-h-72 overflow-y-auto py-1">
              {users.map((u) => (
                <li key={u.id}>
                  <button
                    onClick={() => {
                      setCurrentUserId(u.id);
                      setUserOpen(false);
                    }}
                    className={`flex w-full items-center gap-2 px-3 py-2 text-left text-sm hover:bg-gray-50 ${
                      u.id === currentUser?.id ? "bg-indigo-50" : ""
                    }`}
                  >
                    <Avatar user={u} size={24} />
                    <span className="text-gray-800">{u.name}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <CreateProjectModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={(p) => setCurrentProjectId(p.id)}
      />
    </header>
  );
}
