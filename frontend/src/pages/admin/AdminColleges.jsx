import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import SidebarLayout from "../../components/SidebarLayout";
import StatusPill from "../../components/StatusPill";
import { apiRequest, formatDate } from "../../api/client";

export default function AdminColleges({ fixedStatus = null, title = "All College Applications" }) {
  const [rows, setRows] = useState([]);
  const [q, setQ] = useState("");
  const [stateFilter, setStateFilter] = useState("");
  const [districtFilter, setDistrictFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState(fixedStatus || "");

  async function load(overrides = {}) {
    const params = new URLSearchParams();
    const st = fixedStatus || (overrides.status ?? statusFilter);
    const search = overrides.q ?? q;
    const stateVal = overrides.state ?? stateFilter;
    const distVal = overrides.district ?? districtFilter;

    if (st) params.set("status", st);
    if (search) params.set("q", search);
    if (stateVal) params.set("state", stateVal);
    if (distVal) params.set("district", distVal);

    const data = await apiRequest(`/api/admin/colleges?${params.toString()}`);
    setRows(data.rows || []);
  }

  useEffect(() => {
    setStatusFilter(fixedStatus || "");
    load({ status: fixedStatus || "" });
  }, [fixedStatus]);

  function handleSubmit(e) {
    e.preventDefault();
    load();
  }

  function handleReset() {
    setQ("");
    setStateFilter("");
    setDistrictFilter("");
    if (!fixedStatus) setStatusFilter("");
    load({ q: "", state: "", district: "", status: fixedStatus || "" });
  }

  return (
    <SidebarLayout role="admin">
      <h3 className="section-title mb-3">{title}</h3>

      <form className="glass-card p-3 mb-3 row g-2 align-items-end" onSubmit={handleSubmit}>
        <div className="col-md-4">
          <label className="form-label small mb-0">Search</label>
          <input
            className="form-control"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Name, code, university, email"
          />
        </div>
        <div className="col-md-2">
          <label className="form-label small mb-0">State</label>
          <input
            className="form-control"
            value={stateFilter}
            onChange={(e) => setStateFilter(e.target.value)}
          />
        </div>
        <div className="col-md-2">
          <label className="form-label small mb-0">District</label>
          <input
            className="form-control"
            value={districtFilter}
            onChange={(e) => setDistrictFilter(e.target.value)}
          />
        </div>
        {!fixedStatus && (
          <div className="col-md-2">
            <label className="form-label small mb-0">Status</label>
            <select
              className="form-select"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="">All</option>
              <option value="PENDING">Pending</option>
              <option value="APPROVED">Approved</option>
              <option value="REJECTED">Rejected</option>
            </select>
          </div>
        )}
        <div className="col-md-2 d-flex gap-2">
          <button className="btn btn-itc flex-fill" type="submit">
            <i className="bi bi-search me-1" /> Filter
          </button>
          <button
            type="button"
            className="btn btn-outline-secondary"
            title="Reset"
            onClick={handleReset}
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
                <th>#</th>
                <th>College</th>
                <th>Code</th>
                <th>University</th>
                <th>Location</th>
                <th>Status</th>
                <th>Applied</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {rows.length ? (
                rows.map((c, idx) => (
                  <tr key={c.id}>
                    <td>{idx + 1}</td>
                    <td className="fw-semibold">{c.name}</td>
                    <td>{c.code}</td>
                    <td>{c.university}</td>
                    <td>
                      {c.district}, {c.state}
                    </td>
                    <td>
                      <StatusPill status={c.status} />
                    </td>
                    <td>{formatDate(c.created_at)}</td>
                    <td className="text-end">
                      <Link className="btn btn-sm btn-itc-outline" to={`/admin/colleges/${c.id}`}>
                        Details
                      </Link>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="8" className="text-center text-muted py-4">
                    No colleges found.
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
