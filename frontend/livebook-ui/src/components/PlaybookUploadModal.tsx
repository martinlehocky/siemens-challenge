"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

type UploadState = "idle" | "uploading" | "success" | "error";
type UploadMode = "create" | "update";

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

interface PlaybookSummary {
  id: string;
  name: string;
  law_type?: string;
  party_name?: string;
  clause_count: number;
}

interface DiffField {
  field: string;
  from: string;
  to: string;
}

interface DiffItem {
  clause_id: string;
  name: string;
  changed_fields?: DiffField[];
}

interface DraftDiff {
  added?: DiffItem[];
  updated?: DiffItem[];
  removed?: DiffItem[];
  unchanged?: DiffItem[];
}

interface UploadResponse {
  kind: "created" | "draft";
  draft_id?: string;
  target_playbook_id?: string;
  diff?: DraftDiff;
}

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

function diffCount(diff?: DraftDiff) {
  if (!diff) return 0;
  return (
    (diff.added?.length ?? 0) +
    (diff.updated?.length ?? 0) +
    (diff.removed?.length ?? 0)
  );
}

function DiffBucket({
  title,
  icon,
  tone,
  items = [],
}: {
  title: string;
  icon: string;
  tone: string;
  items?: DiffItem[];
}) {
  return (
    <section className="rounded-lg border border-slate-200 bg-white p-4">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h4 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
          <i className={`${icon} ${tone}`} />
          {title}
        </h4>
        <span className="rounded-full bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-600">
          {items.length}
        </span>
      </div>
      {items.length === 0 ? (
        <p className="text-sm text-slate-500">None</p>
      ) : (
        <div className="space-y-3">
          {items.map((item) => (
            <div key={item.clause_id} className="rounded-lg bg-slate-50 p-3">
              <p className="font-mono text-xs text-slate-500">{item.clause_id}</p>
              <p className="mt-1 text-sm font-semibold text-slate-900">{item.name}</p>
              {item.changed_fields && item.changed_fields.length > 0 && (
                <div className="mt-2 space-y-1">
                  {item.changed_fields.slice(0, 4).map((field) => (
                    <p key={field.field} className="text-xs text-slate-600">
                      <span className="font-semibold">{field.field}:</span>{" "}
                      {field.from} {"->"} {field.to}
                    </p>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

export default function PlaybookUploadModal({
  uploaderRole = "lawyer",
  onUploadComplete,
  onClose,
}: PlaybookUploadModalProps) {
  const [uploadMode, setUploadMode] = useState<UploadMode>("create");
  const [uploadState, setUploadState] = useState<UploadState>("idle");
  const [dragActive, setDragActive] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [playbookName, setPlaybookName] = useState("");
  const [oppositePartyName, setOppositePartyName] = useState(OPPOSITE_PARTY_NAMES[0]);
  const [lawType, setLawType] = useState(SIEMENS_LAW_TYPES[0]);
  const [playbooks, setPlaybooks] = useState<PlaybookSummary[]>([]);
  const [targetPlaybookId, setTargetPlaybookId] = useState("");
  const [draft, setDraft] = useState<UploadResponse | null>(null);
  const [isConfirming, setIsConfirming] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const selectedPlaybook = useMemo(
    () => playbooks.find((playbook) => playbook.id === targetPlaybookId),
    [playbooks, targetPlaybookId]
  );

  useEffect(() => {
    let cancelled = false;
    async function loadPlaybooks() {
      try {
        const response = await fetch("/api/backend/playbooks");
        if (!response.ok) throw new Error(await response.text());
        const list = (await response.json()) as PlaybookSummary[];
        if (cancelled) return;
        setPlaybooks(list);
        setTargetPlaybookId((current) => current || list[0]?.id || "");
      } catch {
        if (!cancelled) setPlaybooks([]);
      }
    }
    void loadPlaybooks();
    return () => {
      cancelled = true;
    };
  }, []);

  const setFiles = useCallback(
    (fileList: FileList | File[]) => {
      const files = Array.from(fileList);
      const unsupported = files.find((file) => !isSupportedFile(file));
      if (unsupported) {
        setErrorMessage(`${unsupported.name} is not supported. Use PDF, DOCX, or XLSX.`);
        setUploadState("error");
        return;
      }
      setSelectedFiles(files);
      setDraft(null);
      setUploadState("idle");
      setErrorMessage("");
      if (!playbookName.trim() && files.length > 0) {
        setPlaybookName(defaultNameFromFile(files[0]));
      }
    },
    [playbookName]
  );

  const uploadFiles = async () => {
    if (selectedFiles.length === 0) {
      setErrorMessage("Choose at least one playbook source file.");
      setUploadState("error");
      return;
    }
    if (uploadMode === "update" && !targetPlaybookId) {
      setErrorMessage("Choose an existing playbook to update.");
      setUploadState("error");
      return;
    }

    setUploadState("uploading");
    setErrorMessage("");
    setDraft(null);

    const formData = new FormData();
    selectedFiles.forEach((file) => formData.append("file", file));
    formData.append("upload_mode", uploadMode);
    if (uploadMode === "update") {
      formData.append("target_playbook_id", targetPlaybookId);
    }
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
      if (!response.ok) {
        throw new Error(responseText || `Upload failed (${response.status})`);
      }
      const payload = JSON.parse(responseText) as UploadResponse;
      if (payload.kind === "draft") {
        setDraft(payload);
        setUploadState("idle");
        return;
      }
      setUploadState("success");
      window.setTimeout(() => {
        onUploadComplete();
      }, 900);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Network error. Is the backend running?"
      );
      setUploadState("error");
    }
  };

  const confirmDraft = async () => {
    if (!draft?.draft_id) return;
    setIsConfirming(true);
    setErrorMessage("");
    try {
      const response = await fetch(
        `/api/backend/playbook/uploads/${encodeURIComponent(draft.draft_id)}/confirm`,
        { method: "POST" }
      );
      if (!response.ok) throw new Error(await response.text());
      setUploadState("success");
      window.setTimeout(() => {
        onUploadComplete();
      }, 900);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : String(err));
      setUploadState("error");
    } finally {
      setIsConfirming(false);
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

  const handleRetry = () => {
    setUploadState("idle");
    setErrorMessage("");
  };

  const title = draft
    ? "Review Playbook Update"
    : uploadMode === "create"
      ? "Create a Playbook"
      : "Update a Playbook";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 px-4 backdrop-blur-sm">
      <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        {uploadState === "success" ? (
          <div className="p-10 text-center">
            <div className="mb-4 inline-flex h-16 w-16 items-center justify-center rounded-full bg-green-50">
              <i className="ri-check-line text-3xl text-green-600" />
            </div>
            <h3 className="mb-2 text-xl font-semibold text-slate-900">
              {uploadMode === "update" ? "Playbook Updated" : "Playbook Created"}
            </h3>
            <p className="text-slate-500">Getting rules ready...</p>
          </div>
        ) : (
          <>
            <div className="shrink-0 border-b border-slate-200 px-8 py-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h3 className="text-lg font-semibold text-slate-900">{title}</h3>
                  <p className="mt-1 text-sm text-slate-500">
                    Upload PDF, DOCX, or XLSX source files as{" "}
                    {uploaderRole === "lawyer" ? "Legal Counsel" : "Business User"}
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
            </div>

            <div className="min-h-0 overflow-y-auto px-8 py-5">
              {!draft && (
                <>
                  <div className="mb-4 grid grid-cols-2 gap-2 rounded-lg border border-slate-200 bg-slate-50 p-1">
                    {(["create", "update"] as const).map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => {
                          setUploadMode(mode);
                          setDraft(null);
                          setErrorMessage("");
                          setUploadState("idle");
                        }}
                        className={`rounded-md px-3 py-2 text-sm font-semibold transition-colors ${
                          uploadMode === mode
                            ? "bg-white text-siemens-dark shadow-sm"
                            : "text-slate-500 hover:text-slate-900"
                        }`}
                      >
                        {mode === "create" ? "New playbook" : "Update existing"}
                      </button>
                    ))}
                  </div>

                  {uploadMode === "update" ? (
                    <label className="mb-4 block text-xs font-semibold text-slate-500">
                      Existing playbook
                      <select
                        value={targetPlaybookId}
                        onChange={(event) => setTargetPlaybookId(event.target.value)}
                        className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-normal text-slate-900 outline-none focus:border-siemens"
                      >
                        {playbooks.map((playbook) => (
                          <option key={playbook.id} value={playbook.id}>
                            {playbook.name} ({playbook.clause_count} clauses)
                          </option>
                        ))}
                      </select>
                    </label>
                  ) : (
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
                  )}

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
                      onChange={(event) => {
                        if (event.target.files && event.target.files.length > 0) {
                          setFiles(event.target.files);
                        }
                      }}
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
                </>
              )}

              {draft && (
                <div className="space-y-4">
                  <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
                    Review update for{" "}
                    <span className="font-semibold">
                      {selectedPlaybook?.name ?? draft.target_playbook_id}
                    </span>
                    . Confirm applies {diffCount(draft.diff)} changes and creates next major
                    version.
                  </div>
                  <div className="grid gap-3 md:grid-cols-2">
                    <DiffBucket
                      title="Added"
                      icon="ri-add-circle-line"
                      tone="text-emerald-600"
                      items={draft.diff?.added}
                    />
                    <DiffBucket
                      title="Updated"
                      icon="ri-edit-2-line"
                      tone="text-siemens"
                      items={draft.diff?.updated}
                    />
                    <DiffBucket
                      title="Removed"
                      icon="ri-delete-bin-line"
                      tone="text-red-600"
                      items={draft.diff?.removed}
                    />
                    <DiffBucket
                      title="Unchanged"
                      icon="ri-checkbox-circle-line"
                      tone="text-slate-500"
                      items={draft.diff?.unchanged}
                    />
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
            </div>

            <div className="shrink-0 border-t border-slate-200 px-8 py-4">
              <div className="flex justify-end gap-2">
                {draft && (
                  <button
                    type="button"
                    onClick={() => setDraft(null)}
                    className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600"
                  >
                    Back
                  </button>
                )}
                <button
                  type="button"
                  onClick={draft ? () => void confirmDraft() : () => void uploadFiles()}
                  disabled={uploadState === "uploading" || isConfirming}
                  className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
                >
                  {draft
                    ? isConfirming
                      ? "Applying..."
                      : "Confirm update"
                    : uploadMode === "update"
                      ? "Review update"
                      : "Create playbook"}
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
