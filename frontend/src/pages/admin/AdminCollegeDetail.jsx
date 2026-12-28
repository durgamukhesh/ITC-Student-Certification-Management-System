import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import SidebarLayout from "../../components/SidebarLayout";
import StatusPill from "../../components/StatusPill";
import FlashBanner from "../../components/FlashBanner";
import { apiRequest, formatDateTime } from "../../api/client";

export default function AdminCollegeDetail() {
  const { id } = useParams();
  const [detail, setDetail] = useState(null);
  const [remarks, setRemarks] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function load() {
    const data = await apiRequest(`/api/admin/colleges/${id}`);
    setDetail(data);
    setRemarks(data.college.status !== "PENDING" ? data.college.review_remarks || "" : "");
  }

  useEffect(() => {
    load().catch((err) => setError(err.message));
  }, [id]);

  async function handleDecision(action) {
    setError("");
    setSuccess("");
    try {
      const data = await apiRequest(`/api/admin/colleges/${id}/${action}`, {
        method: "POST",
        body: JSON.stringify({ remarks }),
      });
      setSuccess(data.message);
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  if (!detail) {
    return (
      <SidebarLayout role="admin">
        <FlashBanner localError={error} />
        <div className="text-muted">Loading institution details...</div>
      </SidebarLayout>
    );
  }

  const { college: c, documents, history, n_students, n_certs } = detail;

  return (
    <SidebarLayout role="admin">
      <FlashBanner
        localError={error}
        localSuccess={success}
        onClearLocal={() => {
          setError("");
          setSuccess("");
        }}
      />

      <div className="d-flex flex-wrap justify-content-between align-items-center mb-3 gap-2">
        <h3 className="section-title mb-0">
          {c.name}{" "}
          <span className="fs-6 align-middle ms-1">
            <StatusPill status={c.status} />
          </span>
        </h3>
        <Link className="btn btn-outline-secondary btn-sm" to="/admin/colleges">
          <i className="bi bi-arrow-left me-1" /> Back
        </Link>
      </div>

      <div className="row g-3">
        <div className="col-lg-7">
          <div className="glass-card p-4 mb-3">
            <h5 className="fw-bold">Institution details</h5>
            <dl className="kv row mb-0">
              <div className="col-sm-4">
                <dt>College code</dt>
                <dd>{c.code}</dd>
              </div>
              <div className="col-sm-8">
                <dt>University affiliation</dt>
                <dd>{c.university}</dd>
              </div>
              <div className="col-12">
                <dt>Address</dt>
                <dd>{c.address}</dd>
              </div>
              <div className="col-sm-4">
                <dt>State</dt>
                <dd>{c.state}</dd>
              </div>
              <div className="col-sm-4">
                <dt>District</dt>
                <dd>{c.district}</dd>
              </div>
              <div className="col-sm-4">
                <dt>Principal</dt>
                <dd>{c.principal_name}</dd>
              </div>
              <div className="col-sm-6">
                <dt>Official email</dt>
                <dd>{c.email}</dd>
              </div>
              <div className="col-sm-6">
                <dt>Official phone</dt>
                <dd>{c.phone}</dd>
              </div>
              <div className="col-12">
                <dt>Recognition details</dt>
                <dd>{c.recognition_details}</dd>
              </div>
              <div className="col-sm-6">
                <dt>Administrator username</dt>
                <dd>{c.admin_username}</dd>
              </div>
              <div className="col-sm-6">
                <dt>Applied on</dt>
                <dd>{formatDateTime(c.created_at)} UTC</dd>
              </div>
              {c.status !== "PENDING" && (
                <div className="col-12">
                  <dt>Review remarks</dt>
                  <dd>{c.review_remarks || "—"}</dd>
                </div>
              )}
            </dl>
          </div>

          <div className="glass-card p-4">
            <h5 className="fw-bold">Document verification</h5>
            <p className="small text-muted">
              Open each document and confirm it matches the institution's claimed identity and
              recognition.
            </p>
            <div className="table-responsive">
              <table className="table align-middle mb-0">
                <thead>
                  <tr>
                    <th>Type</th>
                    <th>File</th>
                    <th>SHA-256</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {documents.length ? (
                    documents.map((d) => (
                      <tr key={d.id}>
                        <td>{d.doc_type}</td>
                        <td>{d.original_name}</td>
                        <td>
                          <code className="small">{d.sha256.slice(0, 14)}…</code>
                        </td>
                        <td className="text-end text-nowrap">
                          <a
                            className="btn btn-sm btn-itc-outline me-1"
                            target="_blank"
                            rel="noreferrer"
                            href={`/api/admin/documents/${d.id}`}
                          >
                            <i className="bi bi-eye me-1" /> View
                          </a>
                          <a
                            className="btn btn-sm btn-outline-secondary"
                            href={`/api/admin/documents/${d.id}?dl=1`}
                          >
                            <i className="bi bi-download" />
                          </a>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="4" className="text-muted">
                        No documents.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="col-lg-5">
          <div className="glass-card p-4 mb-3">
            <h5 className="fw-bold">Decision</h5>
            <label className="form-label">
              Remarks <small className="text-muted">(required when rejecting)</small>
            </label>
            <textarea
              className="form-control mb-3"
              rows="3"
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="Reason / notes for the college"
            />
            <div className="d-flex gap-2">
              {c.status !== "APPROVED" && (
                <button
                  type="button"
                  className="btn btn-success flex-fill"
                  onClick={() => handleDecision("approve")}
                >
                  <i className="bi bi-check-circle me-1" /> Approve
                </button>
              )}
              {c.status !== "REJECTED" && (
                <button
                  type="button"
                  className="btn btn-danger flex-fill"
                  onClick={() => handleDecision("reject")}
                >
                  <i className="bi bi-x-circle me-1" /> Reject
                </button>
              )}
            </div>
            {c.status === "APPROVED" && (
              <>
                <hr />
                <div className="small text-muted">
                  {n_students} students · {n_certs} certificates issued
                </div>
              </>
            )}
          </div>

          <div className="glass-card p-4">
            <h5 className="fw-bold">Application history</h5>
            <ul className="list-unstyled mb-0">
              {history.map((h) => (
                <li key={h.id} className="mb-2">
                  <StatusPill status={h.action} />
                  <small className="text-muted ms-2">
                    {formatDateTime(h.created_at)} · {h.actor}
                  </small>
                  {h.remarks && <div className="small">{h.remarks}</div>}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </SidebarLayout>
  );
}
