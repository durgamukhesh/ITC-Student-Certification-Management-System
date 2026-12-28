import React, { useEffect, useState } from "react";
import { Link, useLocation, useParams, useSearchParams } from "react-router-dom";
import Navbar from "../components/Navbar";
import StatusPill from "../components/StatusPill";
import { formatDateLong } from "../api/client";

const LABELS = {
  AUTHENTIC: ["bi-patch-check-fill", "Certificate is Authentic"],
  TAMPERED: ["bi-exclamation-octagon-fill", "Possible Tampering Detected"],
  REVOKED: ["bi-slash-circle-fill", "Certificate Revoked"],
  NOT_FOUND: ["bi-x-octagon-fill", "Certificate Not Found"],
};

export default function VerifyResultPage() {
  const { certificateId } = useParams();
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const [data, setData] = useState(location.state?.verification || null);
  const [loading, setLoading] = useState(!location.state?.verification);

  useEffect(() => {
    if (!certificateId || location.state?.verification) return;
    let active = true;
    setLoading(true);
    const m = searchParams.get("m") === "ID" ? "ID" : "QR";
    fetch(`/api/public/verify/${encodeURIComponent(certificateId)}?m=${m}`, {
      credentials: "include",
    })
      .then((r) => r.json())
      .then((json) => {
        if (active) setData(json);
      })
      .catch(() => {
        if (active) {
          setData({
            result: "NOT_FOUND",
            detail: "Unable to verify certificate right now.",
            cert: null,
          });
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [certificateId, searchParams, location.state]);

  const result = data?.result || "NOT_FOUND";
  const [icon, title] = LABELS[result] || LABELS.NOT_FOUND;
  const cert = data?.cert;

  return (
    <>
      <Navbar />
      <div className="container py-4" style={{ maxWidth: "860px" }}>
        {loading ? (
          <div className="text-center py-5">
            <div className="spinner-border text-primary" />
          </div>
        ) : (
          <>
            <div className={`verdict ${result} mb-4`}>
              <i className={`bi ${icon}`} />
              <h2 className="fw-bold mt-2">{title}</h2>
              <p className="mb-0 opacity-75">{data?.detail}</p>
            </div>

            {cert ? (
              <div className="glass-card p-4 fade-in">
                <div className="row">
                  <div className="col-md-8">
                    <dl className="kv row mb-0">
                      <div className="col-sm-6">
                        <dt>Certificate ID</dt>
                        <dd>{cert.certificate_id}</dd>
                      </div>
                      <div className="col-sm-6">
                        <dt>Status</dt>
                        <dd>
                          <StatusPill status={cert.status} />
                        </dd>
                      </div>
                      <div className="col-sm-6">
                        <dt>Student name</dt>
                        <dd>{cert.student_name}</dd>
                      </div>
                      <div className="col-sm-6">
                        <dt>Enrollment no.</dt>
                        <dd>{cert.enrollment_no}</dd>
                      </div>
                      <div className="col-sm-6">
                        <dt>Certificate</dt>
                        <dd>
                          {cert.title} ({cert.cert_type})
                        </dd>
                      </div>
                      <div className="col-sm-6">
                        <dt>Course</dt>
                        <dd>{cert.course}</dd>
                      </div>
                      {cert.grade && (
                        <div className="col-sm-6">
                          <dt>Result / grade</dt>
                          <dd>{cert.grade}</dd>
                        </div>
                      )}
                      <div className="col-sm-6">
                        <dt>Issue date</dt>
                        <dd>{formatDateLong(cert.issue_date)}</dd>
                      </div>
                      <div className="col-sm-6">
                        <dt>Issuing institution</dt>
                        <dd>{cert.institution}</dd>
                      </div>
                      <div className="col-sm-6">
                        <dt>University</dt>
                        <dd>{cert.university}</dd>
                      </div>
                      {cert.status === "REVOKED" && cert.revoked_reason && (
                        <div className="col-12">
                          <dt>Revocation reason</dt>
                          <dd>{cert.revoked_reason}</dd>
                        </div>
                      )}
                    </dl>
                  </div>
                  <div className="col-md-4 text-center">
                    <img
                      src={`/api/qr/${encodeURIComponent(cert.certificate_id)}.png`}
                      width="150"
                      height="150"
                      alt={`QR code for ${cert.certificate_id}`}
                    />
                    <div className="small text-muted mt-1">Verification QR</div>
                  </div>
                </div>
                <dt className="small text-muted mt-3">SHA-256 integrity hash</dt>
                <div className="hash">{cert.integrity_hash}</div>
              </div>
            ) : (
              data?.file_hash && (
                <div className="glass-card p-4">
                  <dt className="small text-muted">Uploaded file SHA-256</dt>
                  <div className="hash">{data.file_hash}</div>
                </div>
              )
            )}

            <div className="text-center mt-4">
              <Link className="btn btn-itc-outline" to="/verify">
                Verify another certificate
              </Link>
            </div>
          </>
        )}
      </div>
    </>
  );
}
