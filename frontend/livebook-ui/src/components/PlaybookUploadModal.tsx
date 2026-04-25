"use client";

import { useState, useRef } from "react";

type UploadState = "idle" | "uploading" | "success" | "error";

interface PlaybookUploadModalProps {
  onUploadComplete: () => void;
}

export default function PlaybookUploadModal({
  onUploadComplete,
}: PlaybookUploadModalProps) {
  const [uploadState, setUploadState] = useState<UploadState>("idle");
  const [dragActive, setDragActive] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [debugInfo, setDebugInfo] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  const uploadFile = async (file: File) => {
    console.log("[FRONTEND] Selected file:", {
      name: file.name,
      size: file.size,
      type: file.type,
    });

    if (file.type !== "application/pdf" && !file.name.endsWith(".pdf")) {
      setErrorMessage("Please upload a PDF file.");
      setUploadState("error");
      return;
    }

    setUploadState("uploading");
    setErrorMessage("");
    setDebugInfo("");

    const formData = new FormData();
    formData.append("file", file);

    console.log("[FRONTEND] Starting fetch to /api/playbook");
    const startTime = performance.now();

    try {
      const response = await fetch("/api/playbook", {
        method: "POST",
        body: formData,
      });

      const duration = Math.round(performance.now() - startTime);
      console.log("[FRONTEND] Response received:", {
        status: response.status,
        statusText: response.statusText,
        duration: `${duration}ms`,
        headers: Object.fromEntries(response.headers.entries()),
      });

      const responseText = await response.text();
      console.log("[FRONTEND] Response body:", responseText.substring(0, 500));

      if (response.status === 201) {
        setUploadState("success");
        setTimeout(() => {
          onUploadComplete();
        }, 1200);
      } else {
        setErrorMessage(responseText || `Upload failed (${response.status})`);
        setDebugInfo(
          `Status: ${response.status} ${response.statusText}\nDuration: ${duration}ms\nBody: ${responseText.substring(0, 300)}`
        );
        setUploadState("error");
      }
    } catch (err) {
      const duration = Math.round(performance.now() - startTime);
      console.error("[FRONTEND] Fetch error:", err);
      const msg = err instanceof Error ? err.message : String(err);
      setErrorMessage(msg);
      setDebugInfo(`Network Error after ${duration}ms\n${msg}`);
      setUploadState("error");
    }
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    const files = e.dataTransfer.files;
    if (files && files[0]) {
      uploadFile(files[0]);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files[0]) {
      uploadFile(files[0]);
    }
  };

  const handleRetry = () => {
    setUploadState("idle");
    setErrorMessage("");
    setDebugInfo("");
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm">
      <div className="w-full max-w-lg mx-4">
        {/* Upload Card */}
        <div className="bg-white rounded-2xl shadow-2xl overflow-hidden">
          {uploadState === "success" ? (
            <div className="p-10 text-center">
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-green-50 mb-4">
                <i className="ri-check-line text-3xl text-green-600"></i>
              </div>
              <h3 className="text-xl font-semibold text-slate-900 mb-2">
                Playbook Uploaded
              </h3>
              <p className="text-slate-500">
                Getting things ready for you...
              </p>
            </div>
          ) : (
            <div className="p-8">
              <div className="text-center mb-6">
                <h3 className="text-lg font-semibold text-slate-900 mb-1">
                  Upload Your Playbook
                </h3>
                <p className="text-sm text-slate-500">
                  Drag and drop your PDF playbook to get started
                </p>
              </div>

              {/* Drop Zone */}
              <div
                onDragEnter={handleDrag}
                onDragLeave={handleDrag}
                onDragOver={handleDrag}
                onDrop={handleDrop}
                onClick={() => inputRef.current?.click()}
                className={`
                  relative cursor-pointer rounded-xl border-2 border-dashed 
                  p-10 text-center transition-all duration-200
                  ${
                    dragActive
                      ? "border-siemens bg-siemens-pale/50"
                      : "border-slate-300 bg-slate-50 hover:border-siemens hover:bg-siemens-pale/30"
                  }
                  ${uploadState === "uploading" ? "opacity-60 pointer-events-none" : ""}
                `}
              >
                <input
                  ref={inputRef}
                  type="file"
                  accept="application/pdf,.pdf"
                  onChange={handleChange}
                  className="hidden"
                />

                {uploadState === "uploading" ? (
                  <div className="flex flex-col items-center">
                    <div className="w-10 h-10 border-3 border-siemens/20 border-t-siemens rounded-full animate-spin mb-3"></div>
                    <p className="text-sm font-medium text-slate-700">
                      Uploading and processing...
                    </p>
                    <p className="text-xs text-slate-400 mt-1">
                      This may take a few moments
                    </p>
                  </div>
                ) : (
                  <>
                    <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-siemens-pale mb-3">
                      <i className="ri-upload-cloud-2-line text-2xl text-siemens"></i>
                    </div>
                    <p className="text-sm font-medium text-slate-700 mb-1">
                      Click or drag PDF here
                    </p>
                    <p className="text-xs text-slate-400">
                      Only PDF files are supported
                    </p>
                  </>
                )}
              </div>

              {/* Error Message */}
              {uploadState === "error" && (
                <div className="mt-4 space-y-3">
                  <div className="p-3 rounded-lg bg-red-50 border border-red-200">
                    <div className="flex items-start gap-2">
                      <i className="ri-error-warning-line text-red-600 mt-0.5"></i>
                      <div className="flex-1">
                        <p className="text-sm font-medium text-red-800">
                          Upload failed
                        </p>
                        <p className="text-xs text-red-600 mt-0.5">
                          {errorMessage}
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={handleRetry}
                      className="mt-2 text-xs font-medium text-red-700 hover:text-red-800 underline"
                    >
                      Try again
                    </button>
                  </div>

                  {/* Debug Info Panel */}
                  {debugInfo && (
                    <div className="p-3 rounded-lg bg-slate-900 border border-slate-700">
                      <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-1">
                        Debug Info
                      </p>
                      <pre className="text-xs text-green-400 font-mono whitespace-pre-wrap overflow-auto max-h-40">
                        {debugInfo}
                      </pre>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
