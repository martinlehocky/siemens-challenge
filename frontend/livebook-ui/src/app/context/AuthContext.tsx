"use client";

import React, { createContext, useContext, useState, useCallback } from "react";

type UserRole = "business" | "lawyer" | null;
type View = "chat" | "history" | "playbook" | "versionHistory";

export interface PastQuery {
  id: string;
  date: string;
  question: string;
  aiResponse: string;
  status: "resolved" | "escalated";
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
  addQuery: (query: Omit<PastQuery, "id" | "date">) => void;
  escalations: EscalationTicket[];
  addEscalation: (ticket: Omit<EscalationTicket, "id" | "date">) => void;
  approveEscalation: (id: string) => void;
  rejectEscalation: (id: string) => void;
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
  }, []);

  const approveEscalation = useCallback((id: string) => {
    setEscalations((prev) =>
      prev.map((t) => (t.id === id ? { ...t, status: "approved" as const } : t))
    );
  }, []);

  const rejectEscalation = useCallback((id: string) => {
    setEscalations((prev) =>
      prev.map((t) => (t.id === id ? { ...t, status: "rejected" as const } : t))
    );
  }, []);

  return (
    <AuthContext.Provider value={{ userRole, currentView, signIn, signOut, setView, queries, addQuery, escalations, addEscalation, approveEscalation, rejectEscalation }}>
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
