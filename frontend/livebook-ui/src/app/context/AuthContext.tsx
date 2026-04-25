"use client";

import React, { createContext, useContext, useState, useCallback } from "react";

type UserRole = "business" | "lawyer" | null;
type View = "chat" | "history" | "playbook" | "versionHistory";

export interface PastQuery {
  id: string;
  date: string;
  question: string;
  aiResponse: string;
  status: "resolved" | "escalated" | "approved" | "rejected";
  escalationId?: string;
}

export interface EscalationTicket {
  id: string;
  date: string;
  question: string;
  aiResponse: string;
  status: "pending" | "approved" | "rejected";
  relatedClauseId?: string;
}

interface AuthContextType {
  userRole: UserRole;
  currentView: View;
  signIn: (role: Exclude<UserRole, null>) => void;
  signOut: () => void;
  setView: (view: View) => void;
  queries: PastQuery[];
  addQuery: (query: Omit<PastQuery, "id" | "date">) => string;
  updateQueryStatus: (queryId: string, status: PastQuery["status"]) => void;
  linkQueryToEscalation: (queryId: string, escalationId: string) => void;
  escalations: EscalationTicket[];
  addEscalation: (ticket: Omit<EscalationTicket, "id" | "date">) => string;
  approveEscalation: (id: string) => void;
  rejectEscalation: (id: string) => void;
  linkEscalationToClause: (id: string, clauseId: string) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [userRole, setUserRole] = useState<UserRole>(null);
  const [currentView, setCurrentView] = useState<View>("chat");
  const [queries, setQueries] = useState<PastQuery[]>([]);
  const [escalations, setEscalations] = useState<EscalationTicket[]>([]);

  const signIn = useCallback((role: Exclude<UserRole, null>) => {
    setUserRole(role);
    setCurrentView("chat");
  }, []);

  const signOut = useCallback(() => {
    setUserRole(null);
    setCurrentView("chat");
  }, []);

  const setView = useCallback((view: View) => {
    setCurrentView(view);
  }, []);

  const addQuery = useCallback((query: Omit<PastQuery, "id" | "date">) => {
    const newQuery: PastQuery = {
      ...query,
      id: `Q-${Date.now()}`,
      date: new Date().toLocaleString([], {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }),
    };
    setQueries((prev) => [newQuery, ...prev]);
    return newQuery.id;
  }, []);

  const updateQueryStatus = useCallback((queryId: string, status: PastQuery["status"]) => {
    setQueries((prev) =>
      prev.map((q) => (q.id === queryId ? { ...q, status } : q))
    );
  }, []);

  const linkQueryToEscalation = useCallback((queryId: string, escalationId: string) => {
    setQueries((prev) =>
      prev.map((q) => (q.id === queryId ? { ...q, escalationId } : q))
    );
  }, []);

  const addEscalation = useCallback((ticket: Omit<EscalationTicket, "id" | "date">) => {
    const newTicket: EscalationTicket = {
      ...ticket,
      id: `LB-${Date.now()}`,
      date: new Date().toLocaleString([], {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }),
    };
    setEscalations((prev) => [newTicket, ...prev]);
    return newTicket.id;
  }, []);

  const linkEscalationToClause = useCallback((id: string, clauseId: string) => {
    setEscalations((prev) =>
      prev.map((t) => (t.id === id ? { ...t, relatedClauseId: clauseId } : t))
    );
  }, []);

  const approveEscalation = useCallback((id: string) => {
    setEscalations((prev) =>
      prev.map((t) => (t.id === id ? { ...t, status: "approved" as const } : t))
    );
    // Also update linked query status
    setQueries((prev) =>
      prev.map((q) => (q.escalationId === id ? { ...q, status: "approved" as const } : q))
    );
  }, []);

  const rejectEscalation = useCallback((id: string) => {
    setEscalations((prev) =>
      prev.map((t) => (t.id === id ? { ...t, status: "rejected" as const } : t))
    );
    // Also update linked query status
    setQueries((prev) =>
      prev.map((q) => (q.escalationId === id ? { ...q, status: "rejected" as const } : q))
    );
  }, []);

  return (
    <AuthContext.Provider value={{ userRole, currentView, signIn, signOut, setView, queries, addQuery, updateQueryStatus, linkQueryToEscalation, escalations, addEscalation, approveEscalation, rejectEscalation, linkEscalationToClause }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
