"use client";

import { useRef, useState } from "react";

type UploadState = "idle" | "uploading" | "success" | "error";

const OPPOSITE_PARTY_NAMES = ["Globex GmbH", "Acme Corp", "Initech Ltd"];
const SIEMENS_LAW_TYPES = [
  "Smart Infrastructure / Energy",
  "Digital Industries / Automation",
  "Data Privacy & Cybersecurity",
  "Procurement & Supply Chain",
  "Software, IP & Licensing",
  "Export Control & Sanctions",
  "Competition & Antitrust",
  "Mobility & Rail",
  "Healthcare & MedTech",
  "Employment & Works Council",
  "Corporate Governance & M&A",
  "ESG & Sustainability",
  "Real Estate & Facilities",
  "General Commercial",
];

interface PlaybookUploadModalProps {
  uploaderRole?: "business" | "lawyer";
  onUploadComplete: () => void;
  onClose?: () => void;
}

const ACCEPTED_TYPES =
  "application/pdf,.pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,.docx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,.xlsx";

function isSupportedFile(file: File) {
  const lowerName = file.name.toLowerCase();
  return (
    file.type === "application/pdf" ||
    lowerName.endsWith(".pdf") ||
    lowerName.endsWith(".docx") ||
    lowerName.endsWith(".xlsx")
  );
}

function defaultNameFromFile(file?: File) {
  if (!file) return "";
  return file.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ");
}

export default function PlaybookUploadModal({
  uploaderRole = "lawyer",
  onUploadComplete,
  onClose,
}: PlaybookUploadModalProps) {
  const [uploadState, setUploadState] = useState<UploadState>("idle");
  const [dragActive, setDragActive] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [playbookName, setPlaybookName] = useState("");
  const [oppositePartyName, setOppositePartyName] = useState(OPPOSITE_PARTY_NAMES[0]);
  const [lawType, setLawType] = useState(SIEMENS_LAW_TYPES[0]);
  const inputRef = useRef<HTMLInputElement>(null);

  const setFiles = (fileList: FileList | File[]) => {
    const files = Array.from(fileList);
    const unsupported = files.find((file) => !isSupportedFile(file));
    if (unsupported) {
      setErrorMessage(`${unsupported.name} is not supported. Use PDF, DOCX, or XLSX.`);
      setUploadState("error");
      return;
    }
    setSelectedFiles(files);
    setUploadState("idle");
    setErrorMessage("");
    if (!playbookName.trim() && files.length > 0) {
      setPlaybookName(defaultNameFromFile(files[0]));
    }
  };

  const uploadFiles = async () => {
    if (selectedFiles.length === 0) {
      setErrorMessage("Choose at least one playbook source file.");
      setUploadState("error");
      return;
    }

    setUploadState("uploading");
    setErrorMessage("");

    const formData = new FormData();
    selectedFiles.forEach((file) => formData.append("file", file));
    formData.append("playbook_name", playbookName.trim() || defaultNameFromFile(selectedFiles[0]));
    formData.append("playbook_type", "opposite_party");
    formData.append("party_name", oppositePartyName);
    formData.append("law_type", lawType);
    formData.append("uploaded_by_role", uploaderRole);
    formData.append(
      "uploaded_by_name",
      uploaderRole === "lawyer" ? "Legal Counsel" : "Business User"
    );
    formData.append(
      "uploaded_by_email",
      uploaderRole === "lawyer"
        ? "legal.counsel@siemens.com"
        : "business.user@siemens.com"
    );

    try {
      const response = await fetch("/api/playbook", {
        method: "POST",
        body: formData,
      });

      const responseText = await response.text();
      if (response.status === 201) {
        setUploadState("success");
        setTimeout(() => {
          onUploadComplete();
        }, 900);
      } else {
        setErrorMessage(responseText || `Upload failed (${response.status})`);
        setUploadState("error");
      }
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Network error. Is the backend running?"
      );
      setUploadState("error");
    }
  };

  const handleDrag = (event: React.DragEvent) => {
    event.preventDefault();
    event.stopPropagation();
    if (event.type === "dragenter" || event.type === "dragover") {
      setDragActive(true);
    } else if (event.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (event: React.DragEvent) => {
    event.preventDefault();
    event.stopPropagation();
    setDragActive(false);
    if (event.dataTransfer.files.length > 0) {
      setFiles(event.dataTransfer.files);
    }
  };

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files && event.target.files.length > 0) {
      setFiles(event.target.files);
    }
  };

  const handleRetry = () => {
    setUploadState("idle");
    setErrorMessage("");
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 px-4 backdrop-blur-sm">
      <div className="w-full max-w-2xl overflow-hidden rounded-2xl bg-white shadow-2xl">
        {uploadState === "success" ? (
          <div className="p-10 text-center">
            <div className="mb-4 inline-flex h-16 w-16 items-center justify-center rounded-full bg-green-50">
              <i className="ri-check-line text-3xl text-green-600" />
            </div>
            <h3 className="mb-2 text-xl font-semibold text-slate-900">
              Playbook Created
            </h3>
            <p className="text-slate-500">Getting the rules ready...</p>
          </div>
        ) : (
          <div className="p-8">
            <div className="mb-6 flex items-start justify-between gap-4">
              <div>
                <h3 className="text-lg font-semibold text-slate-900">
                  Create a Playbook
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  Upload PDF, DOCX, or XLSX source files as {uploaderRole === "lawyer" ? "Legal Counsel" : "Business User"}
                </p>
              </div>
              {onClose && (
                <button
                  type="button"
                  onClick={onClose}
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50"
                  title="Close"
                >
                  <i className="ri-close-line" />
                </button>
              )}
            </div>

            <div className="mb-4 grid grid-cols-1 gap-3 md:grid-cols-[1fr_220px_220px]">
              <label className="text-xs font-semibold text-slate-500">
                Playbook name
                <input
                  value={playbookName}
                  onChange={(event) => setPlaybookName(event.target.value)}
                  placeholder="Siemens NDA Playbook"
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-normal text-slate-900 outline-none focus:border-siemens"
                />
              </label>
              <label className="text-xs font-semibold text-slate-500">
                Opposite party
                <select
                  value={oppositePartyName}
                  onChange={(event) => setOppositePartyName(event.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-normal text-slate-900 outline-none focus:border-siemens"
                >
                  {OPPOSITE_PARTY_NAMES.map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-xs font-semibold text-slate-500">
                Siemens law domain
                <select
                  value={lawType}
                  onChange={(event) => setLawType(event.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-normal text-slate-900 outline-none focus:border-siemens"
                >
                  {SIEMENS_LAW_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div
              onDragEnter={handleDrag}
              onDragLeave={handleDrag}
              onDragOver={handleDrag}
              onDrop={handleDrop}
              onClick={() => inputRef.current?.click()}
              className={`relative cursor-pointer rounded-xl border-2 border-dashed p-8 text-center transition-all duration-200 ${
                dragActive
                  ? "border-siemens bg-siemens-pale/50"
                  : "border-slate-300 bg-slate-50 hover:border-siemens hover:bg-siemens-pale/30"
              } ${uploadState === "uploading" ? "pointer-events-none opacity-60" : ""}`}
            >
              <input
                ref={inputRef}
                type="file"
                accept={ACCEPTED_TYPES}
                multiple
                onChange={handleChange}
                className="hidden"
              />

              {uploadState === "uploading" ? (
                <div className="flex flex-col items-center">
                  <div className="mb-3 h-10 w-10 animate-spin rounded-full border-3 border-siemens/20 border-t-siemens" />
                  <p className="text-sm font-medium text-slate-700">
                    Uploading and processing...
                  </p>
                  <p className="mt-1 text-xs text-slate-400">
                    This may take a few moments
                  </p>
                </div>
              ) : (
                <>
                  <div className="mb-3 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-siemens-pale">
                    <i className="ri-upload-cloud-2-line text-2xl text-siemens" />
                  </div>
                  <p className="mb-1 text-sm font-medium text-slate-700">
                    Click or drag files here
                  </p>
                  <p className="text-xs text-slate-400">
                    PDF, DOCX, and XLSX files are supported
                  </p>
                </>
              )}
            </div>

            {selectedFiles.length > 0 && (
              <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-3">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Selected files
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {selectedFiles.map((file) => (
                    <span
                      key={`${file.name}-${file.size}`}
                      className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-700"
                    >
                      {file.name}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {uploadState === "error" && (
              <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3">
                <div className="flex items-start gap-2">
                  <i className="ri-error-warning-line mt-0.5 text-red-600" />
                  <div className="flex-1">
                    <p className="text-sm font-medium text-red-800">Upload failed</p>
                    <p className="mt-0.5 text-xs text-red-600">{errorMessage}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleRetry}
                  className="mt-2 text-xs font-medium text-red-700 underline hover:text-red-800"
                >
                  Try again
                </button>
              </div>
            )}

            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={uploadFiles}
                disabled={uploadState === "uploading"}
                className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
              >
                Create playbook
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
