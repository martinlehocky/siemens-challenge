"use client";

import { AuthProvider, useAuth } from "./context/AuthContext";
import SignInView from "../components/SignInView";
import Sidebar from "../components/Sidebar";
import ChatbotDashboard from "../components/ChatbotDashboard";
import LawyerDashboard from "../components/LawyerDashboard";
import PastQueries from "../components/PastQueries";
import PlaybookRules from "../components/PlaybookRules";

function AppShell() {
  const { userRole, currentView } = useAuth();

  if (userRole === null) {
    return <SignInView />;
  }

  const renderContent = () => {
    switch (currentView) {
      case "chat":
        return userRole === "business" ? <ChatbotDashboard /> : <LawyerDashboard />;
      case "history":
        return <PastQueries />;
      case "playbook":
        return <PlaybookRules />;
      default:
        return userRole === "business" ? <ChatbotDashboard /> : <LawyerDashboard />;
    }
  };

  return (
    <div className="flex h-screen">
      <Sidebar />
      <main className="flex-1 overflow-hidden">
        {renderContent()}
      </main>
    </div>
  );
}

export default function Home() {
  return (
    <AuthProvider>
      <AppShell />
    </AuthProvider>
  );
}
