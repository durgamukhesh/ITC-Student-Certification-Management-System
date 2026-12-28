import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import SidebarLayout from "../../components/SidebarLayout";
import StatusPill from "../../components/StatusPill";
import { apiRequest, formatDate } from "../../api/client";
import { useAuth } from "../../context/AuthContext";

export default function AdminDashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);

  useEffect(() => {
    apiRequest("/api/admin/dashboard").then(setData).catch(() => {});
  }, []);

  const s = data?.stats || {
    colleges: 0,
    approved: 0,
    pending: 0,
    rejected: 0,
    students: 0,
    certificates: 0,
    verifications: 0,
    v_authentic: 0,
    v_tampered: 0,
    v_revoked: 0,
    v_notfound: 0,
  };

  const cards = [
    ["bg-g1", "bi-buildings", s.colleges, "Registered colleges", "/admin/colleges"],
    ["bg-g2", "bi-building-check", s.approved, "Approved colleges", "/admin/approved"],
    ["bg-g3", "bi-hourglass-split", s.pending, "Pending applications", "/admin/requests"],
    ["bg-g4", "bi-building-x", s.rejected, "Rejected applications", "/admin/rejected"],
    ["bg-g5", "bi-people", s.students, "Registered students", null],
    ["bg-g6", "bi-award", s.certificates, "Uploaded certificates", null],
  ];

  return (
    <SidebarLayout role="admin">
      <h3 className="section-title mb-1">Dashboard overview</h3>
      <p className="text-muted">Welcome, {user?.full_name}.</p>

      <div className="row g-3 mb-4">
        {cards.map(([cls, icon, n, lbl, to]) => (
          <div key={lbl} className="col-6 col-xl-4">
            {to ? (
              <Link to={to} className="text-decoration-none">
                <div className={`stat-card ${cls}`}>
                  <div className="num">{n}</div>
                  <div className="lbl">{lbl}</div>
                  <i className={`bi ${icon}`} />
                </div>
              </Link>
            ) : (
              <div className={`stat-card ${cls}`}>
                <div className="num">{n}</div>
                <div className="lbl">{lbl}</div>
                <i className={`bi ${icon}`} />
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="row g-3">
        <div className="col-lg-7">
          <div className="glass-card table-card h-100">
            <div className="d-flex justify-content-between align-items-center mb-2">
              <h5 className="fw-bold mb-0">Pending applications</h5>
              <Link to="/admin/requests" className="small">
                View all
              </Link>
            </div>
            {data?.pending?.length ? (
              <div className="table-responsive">
                <table className="table table-hover align-middle mb-0">
                  <thead>
                    <tr>
                      <th>College</th>
                      <th>Code</th>
                      <th>Submitted</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {data.pending.map((c) => (
                      <tr key={c.id}>
                        <td>{c.name}</td>
                        <td>{c.code}</td>
                        <td>{formatDate(c.created_at)}</td>
                        <td className="text-end">
                          <Link className="btn btn-sm btn-itc" to={`/admin/colleges/${c.id}`}>
                            Review
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-muted mb-0">No applications waiting for review.</p>
            )}
          </div>
        </div>

        <div className="col-lg-5">
          <div className="glass-card table-card h-100">
            <h5 className="fw-bold">Certificate verification statistics</h5>
            <ul className="list-unstyled mb-3">
              <li className="d-flex justify-content-between py-1">
                <span>Total checks</span>
                <b>{s.verifications}</b>
              </li>
              <li className="d-flex justify-content-between py-1">
                <span>
                  <StatusPill status="AUTHENTIC" />
                </span>
                <b>{s.v_authentic}</b>
              </li>
              <li className="d-flex justify-content-between py-1">
                <span>
                  <StatusPill status="TAMPERED" />
                </span>
                <b>{s.v_tampered}</b>
              </li>
              <li className="d-flex justify-content-between py-1">
                <span>
                  <StatusPill status="REVOKED" />
                </span>
                <b>{s.v_revoked}</b>
              </li>
              <li className="d-flex justify-content-between py-1">
                <span>
                  <StatusPill status="NOT_FOUND" />
                </span>
                <b>{s.v_notfound}</b>
              </li>
            </ul>
            <Link className="btn btn-itc-outline btn-sm" to="/admin/verifications">
              Full verification log
            </Link>
          </div>
        </div>
      </div>
    </SidebarLayout>
  );
}
