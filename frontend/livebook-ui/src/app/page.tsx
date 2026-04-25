"use client";

import { useEffect, useState } from "react";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { ChatProvider } from "./context/ChatContext";
import SignInView from "../components/SignInView";
import Sidebar from "../components/Sidebar";
import ChatbotDashboard from "../components/ChatbotDashboard";
import LawyerDashboard from "../components/LawyerDashboard";
import PastQueries from "../components/PastQueries";
import PlaybookRules from "../components/PlaybookRules";
import PlaybookHistory from "../components/PlaybookHistory";
import PlaybookUploadModal from "../components/PlaybookUploadModal";

function AppShell({ refreshKey }: { refreshKey: number }) {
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
        return <PlaybookRules refreshKey={refreshKey} />;
      case "versionHistory":
        return <PlaybookHistory />;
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
  const [checkingPlaybookReady, setCheckingPlaybookReady] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function checkPlaybookReady() {
      try {
        const res = await fetch("/api/playbook/history");
        if (!cancelled && res.ok) {
          setUploadComplete(true);
        }
      } catch {
        // If history check fails, keep upload modal flow enabled.
      } finally {
        if (!cancelled) {
          setCheckingPlaybookReady(false);
        }
      }
    }

    checkPlaybookReady();

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <>
      {!checkingPlaybookReady && !uploadComplete && (
        <PlaybookUploadModal
          onUploadComplete={() => {
            setUploadComplete(true);
            setRefreshKey((k) => k + 1);
          }}
        />
      )}
      <AuthProvider>
        <ChatProvider>
          <AppShell refreshKey={refreshKey} />
        </ChatProvider>
      </AuthProvider>
    </>
  );
}
