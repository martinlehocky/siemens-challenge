"use client";

import { useAuth } from "../app/context/AuthContext";

export default function Sidebar() {
  const { signOut, userRole, currentView, setView } = useAuth();

  const baseNavItems = [
    { icon: "ri-chat-3-line", label: "Current Chat", view: "chat" as const },
    { icon: "ri-history-line", label: "Past Queries", view: "history" as const },
    { icon: "ri-book-open-line", label: "Playbook Rules", view: "playbook" as const },
    { icon: "ri-git-commit-line", label: "Version History", view: "versionHistory" as const },
  ];

  const lawyerNavItems = [
    ...baseNavItems,
    { icon: "ri-checkbox-multiple-line", label: "Review Queue", view: "review" as const },
  ];

  const navItems = userRole === "lawyer" ? lawyerNavItems : baseNavItems;

  const roleLabel = userRole === "business" ? "Business User" : "Legal Counsel";
  const roleIcon = userRole === "business" ? "ri-briefcase-line" : "ri-scales-line";

  return (
    <aside className="w-64 h-screen bg-white border-r border-slate-200 flex flex-col flex-shrink-0">
      {/* Logo */}
      <div className="p-6 border-b border-slate-100">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-siemens-pale flex items-center justify-center">
            <i className="ri-book-open-fill text-xl text-siemens"></i>
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">
              Livebook
            </h1>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-4 space-y-1">
        {navItems.map((item) => (
          <button
            key={item.view}
            onClick={() => setView(item.view)}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors ${
              currentView === item.view
                ? "bg-siemens-pale text-siemens-dark"
                : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
            }`}
          >
            <i className={`${item.icon} text-lg`}></i>
            {item.label}
          </button>
        ))}
      </nav>

      {/* User info + Sign Out */}
      <div className="p-4 border-t border-slate-100">
        <div className="flex items-center gap-3 px-4 py-3 mb-2">
          <div className="w-8 h-8 rounded-full bg-siemens-pale flex items-center justify-center">
            <i className={`${roleIcon} text-siemens text-sm`}></i>
          </div>
          <div className="text-sm">
            <div className="font-medium text-slate-900">{roleLabel}</div>
            <div className="text-slate-500 text-xs">Siemens AG</div>
          </div>
        </div>
        <button
          onClick={signOut}
          className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-colors"
        >
          <i className="ri-logout-box-r-line text-lg"></i>
          Sign Out
        </button>
      </div>
    </aside>
  );
}
