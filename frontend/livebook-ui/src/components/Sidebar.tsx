"use client";

import { useState } from "react";
import { useAuth } from "../app/context/AuthContext";

export default function Sidebar() {
  const { signOut, userRole, currentView, setView } = useAuth();
  const [isCollapsed, setIsCollapsed] = useState(false);

  const baseNavItems = [
    { icon: "ri-chat-3-line", label: "Current Chat", view: "chat" as const },
    { icon: "ri-history-line", label: "Past Queries", view: "history" as const },
    { icon: "ri-book-open-line", label: "Playbook Rules", view: "playbook" as const },
    { icon: "ri-git-commit-line", label: "Version History", view: "versionHistory" as const },
    { icon: "ri-table-2", label: "Tabular Review", view: "tabularReview" as const },
  ];

  const lawyerNavItems = [
    ...baseNavItems,
    { icon: "ri-checkbox-multiple-line", label: "Review Queue", view: "review" as const },
  ];

  const navItems = userRole === "lawyer" ? lawyerNavItems : baseNavItems;

  const roleLabel = userRole === "business" ? "Business User" : "Legal Counsel";
  const roleIcon = userRole === "business" ? "ri-briefcase-line" : "ri-scales-line";
  const toggleLabel = isCollapsed ? "Expand sidebar" : "Collapse sidebar";

  return (
    <aside
      className={`h-screen bg-white border-r border-slate-200 flex flex-col flex-shrink-0 transition-[width] duration-200 ease-out ${
        isCollapsed ? "w-20" : "w-64"
      }`}
    >
      {/* Logo */}
      <div className="p-4 border-b border-slate-100">
        <div
          className={`flex items-center gap-3 ${
            isCollapsed ? "flex-col justify-center" : "justify-between"
          }`}
        >
          <div className="flex min-w-0 items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-siemens-pale flex items-center justify-center">
              <i className="ri-book-open-fill text-xl text-siemens"></i>
            </div>
            <div className={isCollapsed ? "sr-only" : "min-w-0"}>
              <h1 className="text-xl font-bold text-slate-900 tracking-tight">
                Livebook
              </h1>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setIsCollapsed((current) => !current)}
            aria-label={toggleLabel}
            aria-expanded={!isCollapsed}
            title={toggleLabel}
            className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-50 hover:text-slate-900 transition-colors"
          >
            <i
              className={`${
                isCollapsed ? "ri-sidebar-unfold-line" : "ri-sidebar-fold-line"
              } text-lg`}
            ></i>
          </button>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-4 space-y-1">
        {navItems.map((item) => (
          <button
            key={item.view}
            onClick={() => setView(item.view)}
            title={isCollapsed ? item.label : undefined}
            className={`w-full flex items-center rounded-lg text-sm font-medium transition-colors ${
              isCollapsed ? "justify-center px-0 py-3" : "gap-3 px-4 py-3"
            } ${
              currentView === item.view
                ? "bg-siemens-pale text-siemens-dark"
                : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
            }`}
          >
            <i className={`${item.icon} text-lg`}></i>
            <span className={isCollapsed ? "sr-only" : "truncate"}>
              {item.label}
            </span>
          </button>
        ))}
      </nav>

      {/* User info + Sign Out */}
      <div className="p-4 border-t border-slate-100">
        <div
          className={`flex items-center py-3 mb-2 ${
            isCollapsed ? "justify-center px-0" : "gap-3 px-4"
          }`}
        >
          <div className="w-8 h-8 rounded-full bg-siemens-pale flex items-center justify-center">
            <i className={`${roleIcon} text-siemens text-sm`}></i>
          </div>
          <div className={isCollapsed ? "sr-only" : "min-w-0 text-sm"}>
            <div className="font-medium text-slate-900">{roleLabel}</div>
            <div className="text-slate-500 text-xs">Siemens AG</div>
          </div>
        </div>
        <button
          onClick={signOut}
          title={isCollapsed ? "Sign Out" : undefined}
          className={`w-full flex items-center rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-colors ${
            isCollapsed ? "justify-center px-0 py-3" : "gap-3 px-4 py-3"
          }`}
        >
          <i className="ri-logout-box-r-line text-lg"></i>
          <span className={isCollapsed ? "sr-only" : "truncate"}>Sign Out</span>
        </button>
      </div>
    </aside>
  );
}
