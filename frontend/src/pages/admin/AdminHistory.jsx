import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import SidebarLayout from "../../components/SidebarLayout";
import StatusPill from "../../components/StatusPill";
import { apiRequest, formatDateTime } from "../../api/client";

export default function AdminHistory() {
  const [rows, setRows] = useState([]);
  const [action, setAction] = useState("");
  const [quickFilter, setQuickFilter] = useState("");

  async function load(selectedAction = action) {
    const qs = selectedAction ? `?action=${encodeURIComponent(selectedAction)}` : "";
    const data = await apiRequest(`/api/admin/history${qs}`);
    setRows(data.rows || []);
  }

  useEffect(() => {
    load("");
  }, []);

  const filtered = rows.filter((h) => {
    if (!quickFilter.trim()) return true;
    const text = `${h.college_name} ${h.action} ${h.actor} ${h.remarks || ""}`.toLowerCase();
    return text.includes(quickFilter.toLowerCase());
  });

  return (
    <SidebarLayout role="admin">
      <h3 className="section-title mb-3">Application history</h3>

      <form
        className="glass-card p-3 mb-3 d-flex gap-2 flex-wrap"
        onSubmit={(e) => {
          e.preventDefault();
          load(action);
        }}
      >
        <select
          className="form-select w-auto"
          value={action}
          onChange={(e) => setAction(e.target.value)}
        >
          <option value="">All actions</option>
          <option value="SUBMITTED">Submitted</option>
          <option value="APPROVED">Approved</option>
          <option value="REJECTED">Rejected</option>
        </select>
        <input
          className="form-control w-auto flex-grow-1"
          value={quickFilter}
          onChange={(e) => setQuickFilter(e.target.value)}
          placeholder="Quick search this list…"
        />
        <button className="btn btn-itc" type="submit">
          Apply
        </button>
      </form>

      <div className="glass-card table-card">
        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0">
            <thead>
              <tr>
                <th>When (UTC)</th>
                <th>College</th>
                <th>Action</th>
                <th>By</th>
                <th>Remarks</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length ? (
                filtered.map((h) => (
                  <tr key={h.id}>
                    <td>{formatDateTime(h.created_at)}</td>
                    <td>
                      <Link to={`/admin/colleges/${h.college_id}`}>{h.college_name}</Link>
                    </td>
                    <td>
                      <StatusPill status={h.action} />
                    </td>
                    <td>{h.actor}</td>
                    <td>{h.remarks || "—"}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="5" className="text-center text-muted py-4">
                    No history yet.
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
