import React, { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import SidebarLayout from "../../components/SidebarLayout";
import StatusPill from "../../components/StatusPill";
import FlashBanner from "../../components/FlashBanner";
import { apiRequest, formatDateLong } from "../../api/client";
import { useAuth } from "../../context/AuthContext";

export default function CollegeCertificateView() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { showFlash } = useAuth();
  const [cert, setCert] = useState(null);
  const [reason, setReason] = useState("");
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function load() {
    const data = await apiRequest(`/api/college/certificates/${id}`);
    setCert(data.cert);
  }

  useEffect(() => {
    load().catch((err) => setError(err.message));
  }, [id]);

  async function handleRevokeToggle(e) {
    e.preventDefault();
    const promptMsg =
      cert.status === "REVOKED"
        ? "Reinstate this certificate?"
        : "Revoke this certificate? Verifiers will see it as revoked.";
    if (!window.confirm(promptMsg)) return;
    setError("");
    setSuccess("");
    try {
      const data = await apiRequest(`/api/college/certificates/${id}/revoke`, {
        method: "POST",
        body: JSON.stringify({ reason }),
      });
      setSuccess(data.message);
      setReason("");
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDelete() {
    if (!window.confirm(`Permanently delete certificate ${cert.certificate_id}?`)) return;
    try {
      const data = await apiRequest(`/api/college/certificates/${id}`, { method: "DELETE" });
      showFlash(data.message, "warning");
      navigate("/college/certificates");
    } catch (err) {
      setError(err.message);
    }
  }

  if (!cert) {
    return (
      <SidebarLayout role="college">
        <FlashBanner localError={error} />
        <div className="text-muted">Loading certificate...</div>
      </SidebarLayout>
    );
  }

  return (
    <SidebarLayout role="college">
      <FlashBanner
        localError={error}
        localSuccess={success}
        onClearLocal={() => {
          setError("");
          setSuccess("");
        }}
      />

      <div className="d-flex justify-content-between flex-wrap gap-2 mb-3">
        <h3 className="section-title mb-0">
          {cert.title}{" "}
          <span className="fs-6 align-middle ms-1">
            <StatusPill status={cert.status} />
          </span>
        </h3>
        <div className="d-flex gap-2 flex-wrap">
          <a className="btn btn-itc btn-sm" href={`/api/college/certificates/${cert.id}/pdf`}>
            <i className="bi bi-file-earmark-pdf me-1" /> PDF
          </a>
          {cert.file_stored_name && (
            <a
              className="btn btn-itc-outline btn-sm"
              href={`/api/college/certificates/${cert.id}/file`}
            >
              <i className="bi bi-paperclip me-1" /> Uploaded file
            </a>
          )}
          <Link
            className="btn btn-outline-secondary btn-sm"
            to={`/college/certificates/${cert.id}/edit`}
          >
            <i className="bi bi-pencil me-1" /> Edit
          </Link>
          <button type="button" className="btn btn-outline-danger btn-sm" onClick={handleDelete}>
            <i className="bi bi-trash me-1" /> Delete
          </button>
        </div>
      </div>

      <div className="row g-3">
        <div className="col-lg-8">
          <div className="glass-card p-4">
            <dl className="kv row mb-0">
              <div className="col-sm-6">
                <dt>Certificate ID</dt>
                <dd>
                  <code>{cert.certificate_id}</code>
                  <button
                    type="button"
                    className="btn btn-sm btn-link p-0 ms-2"
                    onClick={() => {
                      navigator.clipboard.writeText(cert.certificate_id);
                      setCopied(true);
                      setTimeout(() => setCopied(false), 1400);
                    }}
                  >
                    <i className={`bi ${copied ? "bi-check2" : "bi-clipboard"}`} />
                  </button>
                </dd>
              </div>
              <div className="col-sm-6">
                <dt>Type</dt>
                <dd>{cert.cert_type}</dd>
              </div>
              <div className="col-sm-6">
                <dt>Student</dt>
                <dd>
                  <Link to={`/college/students/${cert.student_id}`}>{cert.student_name}</Link> (
                  {cert.enrollment_no})
                </dd>
              </div>
              <div className="col-sm-6">
                <dt>Course</dt>
                <dd>{cert.course}</dd>
              </div>
              <div className="col-sm-6">
                <dt>Result / grade</dt>
                <dd>{cert.grade || "—"}</dd>
              </div>
              <div className="col-sm-6">
                <dt>Issue date</dt>
                <dd>{formatDateLong(cert.issue_date)}</dd>
              </div>
              {cert.remarks && (
                <div className="col-12">
                  <dt>Remarks</dt>
                  <dd>{cert.remarks}</dd>
                </div>
              )}
              {cert.file_original_name && (
                <div className="col-12">
                  <dt>File SHA-256</dt>
                  <dd className="hash">{cert.file_sha256}</dd>
                </div>
              )}
              <div className="col-12">
                <dt>Integrity hash (SHA-256)</dt>
                <dd className="hash mb-0">{cert.integrity_hash}</dd>
              </div>
            </dl>
          </div>

          <div className="glass-card p-4 mt-3">
            <h5 className="fw-bold">
              {cert.status === "REVOKED" ? "Reinstate certificate" : "Revoke certificate"}
            </h5>
            {cert.status === "REVOKED" && (
              <p className="small text-muted">Reason: {cert.revoked_reason}</p>
            )}
            <form onSubmit={handleRevokeToggle} className="d-flex gap-2 flex-wrap">
              {cert.status !== "REVOKED" && (
                <input
                  className="form-control w-auto flex-grow-1"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Reason for revocation"
                  required
                />
              )}
              <button
                type="submit"
                className={`btn ${cert.status === "REVOKED" ? "btn-success" : "btn-danger"}`}
              >
                {cert.status === "REVOKED" ? "Reinstate" : "Revoke"}
              </button>
            </form>
          </div>
        </div>

        <div className="col-lg-4">
          <div className="glass-card p-4 text-center">
            <img
              src={`/api/qr/${encodeURIComponent(cert.certificate_id)}.png`}
              width="190"
              height="190"
              alt="QR code"
            />
            <div className="small text-muted my-2">Scan to verify publicly</div>
            <Link
              className="btn btn-itc-outline btn-sm"
              target="_blank"
              to={`/verify/${cert.certificate_id}?m=ID`}
            >
              Open verification page
            </Link>
          </div>
        </div>
      </div>
    </SidebarLayout>
  );
}
