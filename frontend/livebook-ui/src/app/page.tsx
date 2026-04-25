"use client";

import { useEffect, useState } from "react";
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

interface AppShellProps {
  uploadChecked: boolean;
  uploadComplete: boolean;
  onUploadComplete: () => void;
}

function AppShell({ uploadChecked, uploadComplete, onUploadComplete }: AppShellProps) {
  const { userRole, currentView } = useAuth();

  if (userRole === null) {
    return <SignInView />;
  }

  const renderContent = () => {
    switch (currentView) {
      case "chat":
        return <ChatbotDashboard />;
      case "history":
        return <PastQueries />;
      case "playbook":
        return <PlaybookRules readOnly={userRole === "business"} />;
      case "versionHistory":
        return (
          <PlaybookHistory
            canRestore={userRole === "lawyer"}
            audience={userRole === "lawyer" ? "lawyer" : "business"}
          />
        );
      case "review":
        return userRole === "lawyer" ? <ReviewPage /> : <ChatbotDashboard />;
      default:
        return userRole === "business" ? <ChatbotDashboard /> : <LawyerDashboard />;
    }
  };

  return (
    <>
      {uploadChecked && !uploadComplete && (
        <PlaybookUploadModal
          uploaderRole={userRole}
          onUploadComplete={onUploadComplete}
        />
      )}
      <div className="flex h-screen">
        <Sidebar />
        <main className="flex-1 overflow-hidden">
          {renderContent()}
        </main>
      </div>
    </>
  );
}

export default function Home() {
  const [uploadComplete, setUploadComplete] = useState(false);
  const [uploadChecked, setUploadChecked] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function checkExistingPlaybook() {
      try {
        const response = await fetch("/api/backend/playbook");
        if (!response.ok) {
          throw new Error(await response.text());
        }
        const clauses = (await response.json()) as unknown;
        if (!cancelled && Array.isArray(clauses) && clauses.length > 0) {
          setUploadComplete(true);
        }
      } catch {
        // Keep the upload path available when the backend has no readable playbook yet.
      } finally {
        if (!cancelled) {
          setUploadChecked(true);
        }
      }
    }

    void checkExistingPlaybook();

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <AuthProvider>
      <AppShell
        uploadChecked={uploadChecked}
        uploadComplete={uploadComplete}
        onUploadComplete={() => setUploadComplete(true)}
      />
    </AuthProvider>
  );
}
