import type { Metadata } from "next";
import "./globals.css";
import AgentationWrapper from "../components/AgentationWrapper";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";

export const metadata: Metadata = {
  title: "Livebook — Intelligent Legal Playbook",
  description: "An intelligent legal playbook engine for Siemens",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col font-sans">
        <TooltipProvider delayDuration={250}>
          {children}
          <Toaster position="top-right" />
        </TooltipProvider>
        <AgentationWrapper />
      </body>
    </html>
  );
}
