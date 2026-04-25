"use client";

import React, { createContext, useContext, useState, useCallback } from "react";

type UserRole = "business" | "lawyer" | null;
type View = "chat" | "history" | "playbook" | "versionHistory" | "review";

interface AuthContextType {
  userRole: UserRole;
  currentView: View;
  signIn: (role: Exclude<UserRole, null>) => void;
  signOut: () => void;
  setView: (view: View) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [userRole, setUserRole] = useState<UserRole>(null);
  const [currentView, setCurrentView] = useState<View>("chat");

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

  return (
    <AuthContext.Provider value={{ userRole, currentView, signIn, signOut, setView }}>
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
