import { NavLink, Outlet } from "react-router-dom";
import { APP_TAGLINE } from "../config";
import { Header } from "./Header";
import { useApp } from "../context/AppContext";
import { Spinner } from "./ui";

const nav = [
  { to: "/", label: "Dashboard", icon: "▦", end: true },
  { to: "/issues", label: "Issues", icon: "🐞", end: false },
  { to: "/test-cases", label: "Test Cases", icon: "✓", end: false },
  { to: "/documents", label: "Documents", icon: "📄", end: false },
];

export function Layout() {
  const { loading, currentProject } = useApp();

  return (
    <div className="flex h-full flex-col">
      <Header />
      <div className="flex flex-1 overflow-hidden">
        <aside className="hidden w-56 flex-shrink-0 border-r border-gray-200 bg-white sm:block">
          <nav className="flex flex-col gap-1 p-3">
            {nav.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium ${
                    isActive
                      ? "bg-indigo-50 text-indigo-700"
                      : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
                  }`
                }
              >
                <span className="w-4 text-center">{item.icon}</span>
                {item.label}
              </NavLink>
            ))}
          </nav>
          <div className="mt-2 px-4 text-xs text-gray-400">{APP_TAGLINE}</div>
        </aside>

        <main className="flex-1 overflow-y-auto">
          <div className="mx-auto max-w-6xl px-6 py-6">
            {loading ? (
              <Spinner label="Loading workspace…" />
            ) : !currentProject ? (
              <div className="rounded-xl border border-dashed border-gray-300 bg-white p-10 text-center text-gray-500">
                No project selected. Create one from the project menu above.
              </div>
            ) : (
              <Outlet />
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
