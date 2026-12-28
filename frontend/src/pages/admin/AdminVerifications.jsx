import React, { useEffect, useState } from "react";
import SidebarLayout from "../../components/SidebarLayout";
import StatusPill from "../../components/StatusPill";
import { apiRequest, formatDateTime } from "../../api/client";

export default function AdminVerifications() {
  const [rows, setRows] = useState([]);
  const [stats, setStats] = useState({
    verifications: 0,
    v_authentic: 0,
    v_tampered: 0,
    v_revoked: 0,
    v_notfound: 0,
  });
  const [resultFilter, setResultFilter] = useState("");

  async function load(resFilter = resultFilter) {
    const qs = resFilter ? `?result=${encodeURIComponent(resFilter)}` : "";
    const data = await apiRequest(`/api/admin/verifications${qs}`);
    setRows(data.rows || []);
    if (data.stats) setStats(data.stats);
  }

  useEffect(() => {
    load("");
  }, []);

  const cards = [
    ["bg-g1", stats.verifications, "Total checks"],
    ["bg-g2", stats.v_authentic, "Authentic"],
    ["bg-g3", stats.v_tampered + stats.v_revoked, "Tampered / revoked"],
    ["bg-g4", stats.v_notfound, "Not found (suspected fake)"],
  ];

  return (
    <SidebarLayout role="admin">
      <h3 className="section-title mb-3">Certificate verification statistics</h3>

      <div className="row g-3 mb-3">
        {cards.map(([cls, n, lbl]) => (
          <div key={lbl} className="col-6 col-lg-3">
            <div className={`stat-card ${cls}`}>
              <div className="num">{n}</div>
              <div className="lbl">{lbl}</div>
            </div>
          </div>
        ))}
      </div>

      <form
        className="glass-card p-3 mb-3 d-flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          load(resultFilter);
        }}
      >
        <select
          className="form-select w-auto"
          value={resultFilter}
          onChange={(e) => setResultFilter(e.target.value)}
        >
          <option value="">All results</option>
          <option value="AUTHENTIC">Authentic</option>
          <option value="TAMPERED">Tampered</option>
          <option value="REVOKED">Revoked</option>
          <option value="NOT_FOUND">Not Found</option>
        </select>
        <button className="btn btn-itc" type="submit">
          Filter
        </button>
      </form>

      <div className="glass-card table-card">
        <div className="table-responsive">
          <table className="table table-hover mb-0">
            <thead>
              <tr>
                <th>When (UTC)</th>
                <th>Queried ID</th>
                <th>Result</th>
                <th>Method</th>
                <th>IP</th>
              </tr>
            </thead>
            <tbody>
              {rows.length ? (
                rows.map((v) => (
                  <tr key={v.id}>
                    <td>{formatDateTime(v.created_at)}</td>
                    <td>
                      <code>{v.certificate_id_queried}</code>
                    </td>
                    <td>
                      <StatusPill status={v.result} />
                    </td>
                    <td>{v.method}</td>
                    <td>{v.ip_address}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="5" className="text-center text-muted py-4">
                    No verifications recorded.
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
