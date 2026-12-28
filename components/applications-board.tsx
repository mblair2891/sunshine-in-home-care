"use client";

import { useEffect, useState } from "react";

type Application = {
  id: string;
  createdAt: string;
  status: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  preferredOffice: string;
  experience: string;
  certifications: string;
  licenses: string;
  availability: string;
  referenceNotes: string;
  coverLetter: string;
  screening: string;
  resumeName: string;
  hasResume: boolean;
  emailSent: boolean;
  emailNote: string;
  notes: string;
};

type Inquiry = {
  id: string;
  createdAt: string;
  kind: string;
  status: string;
  name: string;
  email: string;
  phone: string;
  detail: string;
  emailSent: boolean;
  emailNote: string;
};

const applicationStatuses = [
  ["new", "New"],
  ["reviewed", "Reviewed"],
  ["interviewed", "Interviewed"],
  ["hired", "Hired"],
  ["rejected", "Rejected"],
] as const;

const inquiryTabs = [
  ["consultation", "Consultations"],
  ["referral", "Referrals"],
  ["chat", "Chat handoffs"],
] as const;

const screeningLabels: Record<string, string> = {
  workAuthorized: "Authorized to work",
  transportation: "Reliable transportation",
  backgroundCheck: "Agrees to a background check",
  driversLicense: "Driver license",
  cpr: "CPR or first aid",
  transfers: "Help with moving safely",
};

const detailLabels: Record<string, string> = {
  office: "Preferred office",
  care: "Kind of care",
  who: "Who needs care",
  timing: "Timing",
  message: "Message",
  candidateName: "Person referred",
  candidatePhone: "Their phone",
  note: "Note",
  sessionId: "Chat id",
};

function when(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString();
}

function labelValue(value: string) {
  if (value === "yes") return "Yes";
  if (value === "no") return "No";
  if (value === "in-progress") return "In progress";
  if (value === "discuss") return "Needs a conversation";
  return value || "—";
}

function readObject(raw: string) {
  try {
    const value = JSON.parse(raw) as unknown;
    if (value && typeof value === "object" && !Array.isArray(value)) return value as Record<string, string>;
  } catch {
    return { note: raw };
  }
  return {};
}

export function ApplicationsBoard({ role }: { role: string }) {
  const canReview = role === "ADMIN" || role === "MANAGER";
  const [tab, setTab] = useState<"applications" | "consultation" | "referral" | "chat">("applications");
  const [status, setStatus] = useState("all");
  const [applications, setApplications] = useState<Application[]>([]);
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [notes, setNotes] = useState("");
  const [nextStatus, setNextStatus] = useState("new");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function loadApplications(nextStatus = status) {
    const query = nextStatus === "all" ? "" : `?status=${encodeURIComponent(nextStatus)}`;
    const response = await fetch(`/api/applications${query}`);
    const body = await response.json().catch(() => ({}));
    if (!response.ok) {
      setError(body.error || "Applications could not be loaded.");
      return;
    }
    setApplications(body.applications || []);
  }

  async function loadInquiries(kind: string) {
    const response = await fetch(`/api/inquiries?kind=${encodeURIComponent(kind)}`);
    const body = await response.json().catch(() => ({}));
    if (!response.ok) {
      setError(body.error || "Messages could not be loaded.");
      return;
    }
    setInquiries(body.inquiries || []);
  }

  useEffect(() => {
    setSelectedId("");
    setError("");
    setMessage("");
    if (tab === "applications") {
      loadApplications(status).catch(() => setError("Applications could not be loaded."));
    } else {
      loadInquiries(tab).catch(() => setError("Messages could not be loaded."));
    }
    // status is applied with the filter control, not on every tab change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab]);

  const selectedApplication = applications.find((item) => item.id === selectedId);
  const selectedInquiry = inquiries.find((item) => item.id === selectedId);

  useEffect(() => {
    if (selectedApplication) {
      setNotes(selectedApplication.notes || "");
      setNextStatus(selectedApplication.status);
    } else if (selectedInquiry) {
      setNextStatus(selectedInquiry.status);
    }
  }, [selectedApplication, selectedInquiry]);

  async function saveApplication() {
    if (!selectedApplication) return;
    setError("");
    setMessage("");
    const response = await fetch(`/api/applications/${selectedApplication.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus, notes }),
    });
    const body = await response.json().catch(() => ({}));
    if (!response.ok) {
      setError(body.error || "The application was not updated.");
      return;
    }
    setMessage("Saved.");
    await loadApplications(status);
  }

  async function saveInquiry() {
    if (!selectedInquiry) return;
    setError("");
    setMessage("");
    const response = await fetch(`/api/inquiries/${selectedInquiry.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    const body = await response.json().catch(() => ({}));
    if (!response.ok) {
      setError(body.error || "The message was not updated.");
      return;
    }
    setMessage("Saved.");
    await loadInquiries(tab);
  }

  return (
    <div className="stack">
      <div>
        <h1>Applications and requests</h1>
        <p className="lede">
          {canReview
            ? "Review caregiver applications, consultation requests, referrals, and chats that asked for a person."
            : "You can read applications and requests. A manager marks the status."}
        </p>
      </div>
      {message ? <p className="notice" role="status">{message}</p> : null}
      {error ? <p className="error-banner" role="alert">{error}</p> : null}

      <div className="actions" role="tablist" aria-label="Inbox">
        <button className={tab === "applications" ? "btn" : "btn secondary"} type="button" onClick={() => setTab("applications")}>
          Applications
        </button>
        {inquiryTabs.map(([key, label]) => (
          <button key={key} className={tab === key ? "btn" : "btn secondary"} type="button" onClick={() => setTab(key)}>
            {label}
          </button>
        ))}
      </div>

      {tab === "applications" ? (
        <label className="field">
          <span>Status</span>
          <select
            value={status}
            onChange={(event) => {
              const value = event.target.value;
              setStatus(value);
              setSelectedId("");
              loadApplications(value).catch(() => setError("Applications could not be loaded."));
            }}
          >
            <option value="all">All</option>
            {applicationStatuses.map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </label>
      ) : null}

      <div className="split-admin">
        <div className="panel">
          {tab === "applications" ? (
            applications.length ? (
              applications.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={item.id === selectedId ? "row-button active" : "row-button"}
                  onClick={() => setSelectedId(item.id)}
                >
                  <strong>{item.name}</strong>
                  <span>{item.status} · {when(item.createdAt)}</span>
                </button>
              ))
            ) : (
              <p>No applications in this list.</p>
            )
          ) : inquiries.length ? (
            inquiries.map((item) => (
              <button
                key={item.id}
                type="button"
                className={item.id === selectedId ? "row-button active" : "row-button"}
                onClick={() => setSelectedId(item.id)}
              >
                <strong>{item.name}</strong>
                <span>{item.status} · {when(item.createdAt)}</span>
              </button>
            ))
          ) : (
            <p>No messages in this list.</p>
          )}
        </div>

        <div className="panel detail">
          {tab === "applications" && selectedApplication ? (
            <>
              <h2>{selectedApplication.name}</h2>
              <p>{when(selectedApplication.createdAt)}</p>
              <p>
                <a href={`mailto:${selectedApplication.email}`}>{selectedApplication.email}</a>
                <br />
                <a href={`tel:${selectedApplication.phone.replace(/[^\d+]/g, "")}`}>{selectedApplication.phone}</a>
              </p>
              <p>
                {[selectedApplication.address, selectedApplication.city].filter(Boolean).join(", ")}
                {selectedApplication.preferredOffice ? ` · ${selectedApplication.preferredOffice}` : ""}
              </p>
              <p>{selectedApplication.emailSent ? "Email sent." : selectedApplication.emailNote || "Email was not sent."}</p>
              <h3>Experience</h3>
              <p className="log">{selectedApplication.experience || "Not given."}</p>
              <h3>Certifications and licenses</h3>
              <p className="log">{[selectedApplication.certifications, selectedApplication.licenses].filter(Boolean).join("\n") || "None listed."}</p>
              <h3>Availability</h3>
              <p className="log">{selectedApplication.availability}</p>
              <h3>References</h3>
              <p className="log">{selectedApplication.referenceNotes || "None listed."}</p>
              <h3>Why Sunshine</h3>
              <p className="log">{selectedApplication.coverLetter || "Not given."}</p>
              <h3>Screening</h3>
              {Object.entries(readObject(selectedApplication.screening)).filter(([, value]) => value).map(([key, value]) => (
                <p key={key}>{screeningLabels[key] || key}: {labelValue(String(value))}</p>
              ))}
              {selectedApplication.hasResume ? (
                <p>
                  <a href={`/api/applications/${selectedApplication.id}/resume`}>{selectedApplication.resumeName || "Download resume"}</a>
                </p>
              ) : (
                <p>No resume file.</p>
              )}
              {canReview ? (
                <>
                  <label className="field">
                    <span>Status</span>
                    <select value={nextStatus} onChange={(event) => setNextStatus(event.target.value)}>
                      {applicationStatuses.map(([value, label]) => (
                        <option key={value} value={value}>{label}</option>
                      ))}
                    </select>
                  </label>
                  <label className="field">
                    <span>Office notes</span>
                    <textarea value={notes} onChange={(event) => setNotes(event.target.value)} maxLength={2000} />
                  </label>
                  <button className="btn" type="button" onClick={() => saveApplication().catch(() => setError("The application was not updated."))}>
                    Save
                  </button>
                </>
              ) : (
                <p>Status: {selectedApplication.status}{selectedApplication.notes ? `. ${selectedApplication.notes}` : ""}</p>
              )}
            </>
          ) : tab !== "applications" && selectedInquiry ? (
            <>
              <h2>{selectedInquiry.name}</h2>
              <p>{when(selectedInquiry.createdAt)}</p>
              <p>
                <a href={`mailto:${selectedInquiry.email}`}>{selectedInquiry.email}</a>
                <br />
                <a href={`tel:${selectedInquiry.phone.replace(/[^\d+]/g, "")}`}>{selectedInquiry.phone}</a>
              </p>
              <p>{selectedInquiry.emailSent ? "Email sent." : selectedInquiry.emailNote || "Email was not sent."}</p>
              {Object.entries(readObject(selectedInquiry.detail)).map(([key, value]) => (
                <p key={key}><strong>{detailLabels[key] || key}: </strong>{String(value || "—")}</p>
              ))}
              {canReview ? (
                <>
                  <label className="field">
                    <span>Status</span>
                    <select value={nextStatus} onChange={(event) => setNextStatus(event.target.value)}>
                      <option value="new">New</option>
                      <option value="reviewed">Reviewed</option>
                    </select>
                  </label>
                  <button className="btn" type="button" onClick={() => saveInquiry().catch(() => setError("The message was not updated."))}>
                    Save
                  </button>
                </>
              ) : (
                <p>Status: {selectedInquiry.status}</p>
              )}
            </>
          ) : (
            <p>Choose a name to read the details.</p>
          )}
        </div>
      </div>
    </div>
  );
}
