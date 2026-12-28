import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import SidebarLayout from "../../components/SidebarLayout";
import StatusPill from "../../components/StatusPill";
import FlashBanner from "../../components/FlashBanner";
import { apiRequest, formatDateLong } from "../../api/client";

export default function StudentCertificateView() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    apiRequest(`/api/student/certificates/${id}`)
      .then(setData)
      .catch((err) => setError(err.message));
  }, [id]);

  if (!data) {
    return (
      <SidebarLayout role="student">
        <FlashBanner localError={error} />
        <div className="text-muted">Loading certificate...</div>
      </SidebarLayout>
    );
  }

  const { cert, result, detail } = data;
  const verifyLink = `${window.location.origin}/verify/${cert.certificate_id}`;

  return (
    <SidebarLayout role="student">
      <div className="d-flex justify-content-between flex-wrap gap-2 mb-3">
        <h3 className="section-title mb-0">{cert.title}</h3>
        <Link className="btn btn-outline-secondary btn-sm" to="/student">
          <i className="bi bi-arrow-left me-1" /> Back
        </Link>
      </div>

      <div className="row g-3">
        <div className="col-lg-8">
          <div className="glass-card p-4">
            <div className="mb-3">
              <StatusPill status={result} />{" "}
              <span className="small text-muted ms-1">{detail}</span>
            </div>
            <dl className="kv row mb-0">
              <div className="col-sm-6">
                <dt>Certificate ID</dt>
                <dd>
                  <code>{cert.certificate_id}</code>
                </dd>
              </div>
              <div className="col-sm-6">
                <dt>Type</dt>
                <dd>{cert.cert_type}</dd>
              </div>
              <div className="col-sm-6">
                <dt>Institution</dt>
                <dd>{cert.college_name}</dd>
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
              <div className="col-12">
                <dt>SHA-256 integrity hash</dt>
                <dd className="hash mb-0">{cert.integrity_hash}</dd>
              </div>
            </dl>

            <div className="mt-3 d-flex gap-2 flex-wrap">
              {cert.status === "VALID" && (
                <a className="btn btn-itc" href={`/api/student/certificates/${cert.id}/pdf`}>
                  <i className="bi bi-file-earmark-pdf me-1" /> Download PDF
                </a>
              )}
              {cert.file_stored_name && cert.status === "VALID" && (
                <a
                  className="btn btn-itc-outline"
                  href={`/api/student/certificates/${cert.id}/file`}
                >
                  <i className="bi bi-paperclip me-1" /> Original file
                </a>
              )}
              <button
                type="button"
                className="btn btn-outline-secondary"
                onClick={() => {
                  navigator.clipboard.writeText(verifyLink);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1400);
                }}
              >
                <i className={`bi ${copied ? "bi-check2" : "bi-link-45deg"} me-1`} />
                {copied ? "Copied" : "Copy verification link"}
              </button>
            </div>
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
            <div className="small text-muted mt-2">
              Share this QR so employers and universities can verify instantly.
            </div>
          </div>
        </div>
      </div>
    </SidebarLayout>
  );
}
