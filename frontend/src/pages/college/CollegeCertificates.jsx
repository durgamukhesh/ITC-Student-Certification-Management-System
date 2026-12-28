import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import SidebarLayout from "../../components/SidebarLayout";
import StatusPill from "../../components/StatusPill";
import { apiRequest, formatDateLong } from "../../api/client";

export default function CollegeCertificates() {
  const [rows, setRows] = useState([]);
  const [types, setTypes] = useState([]);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [type, setType] = useState("");

  async function load(overrides = {}) {
    const params = new URLSearchParams();
    const sQ = overrides.q ?? q;
    const sStatus = overrides.status ?? status;
    const sType = overrides.type ?? type;
    if (sQ) params.set("q", sQ);
    if (sStatus) params.set("status", sStatus);
    if (sType) params.set("type", sType);

    const data = await apiRequest(`/api/college/certificates?${params.toString()}`);
    setRows(data.rows || []);
    setTypes(data.types || []);
  }

  useEffect(() => {
    load();
  }, []);

  return (
    <SidebarLayout role="college">
      <div className="d-flex justify-content-between align-items-center mb-3 flex-wrap gap-2">
        <h3 className="section-title mb-0">Certificates</h3>
        <Link className="btn btn-itc" to="/college/certificates/upload">
          <i className="bi bi-cloud-upload me-1" /> Issue certificate
        </Link>
      </div>

      <form
        className="glass-card p-3 mb-3 row g-2 align-items-end"
        onSubmit={(e) => {
          e.preventDefault();
          load();
        }}
      >
        <div className="col-md-4">
          <label className="form-label small mb-0">Search</label>
          <input
            className="form-control"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Cert ID, title, student, enrollment"
          />
        </div>
        <div className="col-md-3">
          <label className="form-label small mb-0">Type</label>
          <select
            className="form-select"
            value={type}
            onChange={(e) => setType(e.target.value)}
          >
            <option value="">All types</option>
            {types.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>
        <div className="col-md-3">
          <label className="form-label small mb-0">Status</label>
          <select
            className="form-select"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            <option value="">All</option>
            <option value="VALID">Valid</option>
            <option value="REVOKED">Revoked</option>
          </select>
        </div>
        <div className="col-md-2 d-flex gap-2">
          <button className="btn btn-itc flex-fill" type="submit">
            Filter
          </button>
          <button
            type="button"
            className="btn btn-outline-secondary"
            onClick={() => {
              setQ("");
              setType("");
              setStatus("");
              load({ q: "", type: "", status: "" });
            }}
          >
            <i className="bi bi-x-lg" />
          </button>
        </div>
      </form>

      <div className="glass-card table-card">
        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0">
            <thead>
              <tr>
                <th>Certificate ID</th>
                <th>Student</th>
                <th>Title</th>
                <th>Type</th>
                <th>Issue Date</th>
                <th>Status</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {rows.length ? (
                rows.map((c) => (
                  <tr key={c.id}>
                    <td>
                      <code>{c.certificate_id}</code>
                    </td>
                    <td>
                      {c.student_name} <small className="text-muted">({c.enrollment_no})</small>
                    </td>
                    <td>{c.title}</td>
                    <td>{c.cert_type}</td>
                    <td>{formatDateLong(c.issue_date)}</td>
                    <td>
                      <StatusPill status={c.status} />
                    </td>
                    <td className="text-end">
                      <Link
                        className="btn btn-sm btn-itc-outline"
                        to={`/college/certificates/${c.id}`}
                      >
                        Manage
                      </Link>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="7" className="text-center text-muted py-4">
                    No certificates found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </SidebarLayout>
  );
}
