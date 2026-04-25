"use client";

import {
  BookOpenCheckIcon,
  BriefcaseBusinessIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  HistoryIcon,
  LogOutIcon,
  MessageSquareTextIcon,
  ScaleIcon,
  Table2Icon,
  WorkflowIcon,
  GitBranchIcon,
} from "lucide-react";
import { useState } from "react";

import { useAuth } from "../app/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { StatusBadge } from "@/components/premium";
import { cn } from "@/lib/utils";

const baseNavItems = [
  { icon: MessageSquareTextIcon, label: "Current Chat", view: "chat" as const },
  { icon: HistoryIcon, label: "Past Queries", view: "history" as const },
  { icon: BookOpenCheckIcon, label: "Playbook Rules", view: "playbook" as const },
  { icon: GitBranchIcon, label: "Version History", view: "versionHistory" as const },
  { icon: Table2Icon, label: "Tabular Review", view: "tabularReview" as const },
];

const lawyerNavItems = [
  ...baseNavItems,
  { icon: WorkflowIcon, label: "Review Queue", view: "review" as const },
];

export default function Sidebar() {
  const { signOut, userRole, currentView, setView } = useAuth();
  const [isCollapsed, setIsCollapsed] = useState(false);

  const navItems = userRole === "lawyer" ? lawyerNavItems : baseNavItems;
  const roleLabel = userRole === "business" ? "Business User" : "Legal Counsel";
  const RoleIcon = userRole === "business" ? BriefcaseBusinessIcon : ScaleIcon;
  const toggleLabel = isCollapsed ? "Expand sidebar" : "Collapse sidebar";

  return (
    <aside
      className={cn(
        "legal-hairline flex h-screen shrink-0 flex-col border-r bg-sidebar/92 text-sidebar-foreground backdrop-blur transition-[width] duration-200 ease-out",
        isCollapsed ? "w-20" : "w-72",
        "max-sm:w-20"
      )}
    >
      <div className="border-b px-4 py-4">
        <div className={cn("flex items-center gap-3", isCollapsed ? "justify-center" : "justify-between")}>
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm">
              <BookOpenCheckIcon className="size-5" />
            </div>
            <div className={cn("min-w-0 max-sm:sr-only", isCollapsed && "sr-only")}>
              <h1 className="truncate text-xl font-semibold tracking-tight">Livebook</h1>
              <p className="truncate text-xs text-muted-foreground">Siemens Legal</p>
            </div>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => setIsCollapsed((current) => !current)}
            aria-label={toggleLabel}
            aria-expanded={!isCollapsed}
            title={toggleLabel}
            className={cn("max-sm:hidden", isCollapsed && "hidden")}
          >
            <ChevronLeftIcon />
          </Button>
        </div>
        {isCollapsed ? (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => setIsCollapsed(false)}
            aria-label={toggleLabel}
            aria-expanded={false}
            title={toggleLabel}
            className="mt-3 w-full"
          >
            <ChevronRightIcon />
          </Button>
        ) : null}
      </div>

      <nav className="flex-1 px-3 py-4">
        <div className="flex flex-col gap-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = currentView === item.view;
            const button = (
              <Button
                key={item.view}
                type="button"
                variant={active ? "secondary" : "ghost"}
                onClick={() => setView(item.view)}
                title={isCollapsed ? item.label : undefined}
                className={cn(
                  "h-10 justify-start border-transparent text-muted-foreground hover:text-foreground",
                  active && "bg-sidebar-accent text-sidebar-accent-foreground shadow-none",
                  isCollapsed ? "w-full justify-center px-0" : "w-full px-3",
                  "max-sm:w-full max-sm:justify-center max-sm:px-0"
                )}
              >
                <Icon data-icon="inline-start" />
                <span className={cn("truncate", isCollapsed && "sr-only", "max-sm:sr-only")}>{item.label}</span>
              </Button>
            );

            return isCollapsed ? (
              <Tooltip key={item.view}>
                <TooltipTrigger asChild>{button}</TooltipTrigger>
                <TooltipContent side="right">{item.label}</TooltipContent>
              </Tooltip>
            ) : (
              button
            );
          })}
        </div>
      </nav>

      <div className="px-3 pb-16">
        <Separator className="mb-4" />
        <div className={cn("mb-3 flex items-center gap-3 rounded-lg border bg-card p-3", isCollapsed && "justify-center p-2", "max-sm:justify-center max-sm:p-2")}>
          <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-accent text-accent-foreground">
            <RoleIcon className="size-4" />
          </div>
          <div className={cn("min-w-0 flex-1", isCollapsed && "sr-only", "max-sm:sr-only")}>
            <p className="truncate text-sm font-medium">{roleLabel}</p>
            <p className="truncate text-xs text-muted-foreground">Siemens AG</p>
          </div>
          <StatusBadge tone="accent" className={cn(isCollapsed && "sr-only", "max-sm:sr-only")}>Live</StatusBadge>
        </div>
        <Button
          type="button"
          variant="ghost"
          onClick={signOut}
          title={isCollapsed ? "Sign Out" : undefined}
          className={cn(
            "h-10 justify-start text-muted-foreground hover:text-foreground",
            isCollapsed ? "w-full justify-center px-0" : "w-full px-3",
            "max-sm:w-full max-sm:justify-center max-sm:px-0"
          )}
        >
          <LogOutIcon data-icon="inline-start" />
          <span className={cn("truncate", isCollapsed && "sr-only", "max-sm:sr-only")}>Sign Out</span>
        </Button>
      </div>
    </aside>
  );
}
