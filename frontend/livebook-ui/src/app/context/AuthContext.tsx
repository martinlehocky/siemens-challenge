"use client";

import React, { createContext, useContext, useState, useCallback } from "react";

type UserRole = "business" | "lawyer" | null;
type View = "chat" | "history" | "playbook" | "versionHistory" | "review" | "tabularReview";

interface AuthContextType {
  userRole: UserRole;
  currentView: View;
  selectedPlaybookClauseRef: string | null;
  signIn: (role: Exclude<UserRole, null>) => void;
  signOut: () => void;
  setView: (view: View) => void;
  openPlaybookClause: (clauseRef: string) => void;
  clearPlaybookClauseSelection: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [userRole, setUserRole] = useState<UserRole>(null);
  const [currentView, setCurrentView] = useState<View>("chat");
  const [selectedPlaybookClauseRef, setSelectedPlaybookClauseRef] = useState<string | null>(null);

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

  const openPlaybookClause = useCallback((clauseRef: string) => {
    setSelectedPlaybookClauseRef(clauseRef);
    setCurrentView("playbook");
  }, []);

  const clearPlaybookClauseSelection = useCallback(() => {
    setSelectedPlaybookClauseRef(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        userRole,
        currentView,
        selectedPlaybookClauseRef,
        signIn,
        signOut,
        setView,
        openPlaybookClause,
        clearPlaybookClauseSelection,
      }}
    >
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
