"use client";

import { useState } from "react";
import { AuthProvider, useAuth } from "./context/AuthContext";
import SignInView from "../components/SignInView";
import Sidebar from "../components/Sidebar";
import ChatbotDashboard from "../components/ChatbotDashboard";
import LawyerDashboard from "../components/LawyerDashboard";
import PastQueries from "../components/PastQueries";
import PlaybookRules from "../components/PlaybookRules";
import PlaybookHistory from "../components/PlaybookHistory";
import PlaybookUploadModal from "../components/PlaybookUploadModal";
import ReviewPage from "./review/page";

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
      case "versionHistory":
        return <PlaybookHistory />;
      case "review":
        return userRole === "lawyer" ? <ReviewPage /> : <ChatbotDashboard />;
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
  const [uploadComplete, setUploadComplete] = useState(false);

  return (
    <>
      {!uploadComplete && (
        <PlaybookUploadModal onUploadComplete={() => setUploadComplete(true)} />
      )}
      <AuthProvider>
        <AppShell />
      </AuthProvider>
    </>
  );
}
