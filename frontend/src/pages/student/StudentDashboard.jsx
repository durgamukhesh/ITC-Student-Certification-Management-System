import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import SidebarLayout from "../../components/SidebarLayout";
import StatusPill from "../../components/StatusPill";
import { apiRequest, formatDateLong } from "../../api/client";

export default function StudentDashboard() {
  const [data, setData] = useState({ student: null, rows: [] });

  useEffect(() => {
    apiRequest("/api/student/dashboard").then(setData).catch(() => {});
  }, []);

  const s = data.student;

  return (
    <SidebarLayout role="student">
      <div className="mb-3">
        <h3 className="section-title mb-0">Welcome, {s?.full_name || "Student"}</h3>
        {s && (
          <p className="text-muted mb-0">
            Enrollment No: <code>{s.enrollment_no}</code> · {s.course}
          </p>
        )}
      </div>

      {s?.must_change_password && (
        <div className="alert alert-warning d-flex justify-content-between align-items-center flex-wrap gap-2">
          <span>
            You are still using a temporary password. Please update your password for security.
          </span>
          <Link className="btn btn-sm btn-warning" to="/student/profile">
            Change password
          </Link>
        </div>
      )}

      <div className="glass-card table-card">
        <h5 className="fw-bold mb-2">My Certificates</h5>
        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0">
            <thead>
              <tr>
                <th>Certificate ID</th>
                <th>Title</th>
                <th>Type</th>
                <th>Institution</th>
                <th>Issue Date</th>
                <th>Status</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {data.rows.length ? (
                data.rows.map((c) => (
                  <tr key={c.id}>
                    <td>
                      <code>{c.certificate_id}</code>
                    </td>
                    <td className="fw-semibold">{c.title}</td>
                    <td>{c.cert_type}</td>
                    <td>{c.college_name}</td>
                    <td>{formatDateLong(c.issue_date)}</td>
                    <td>
                      <StatusPill status={c.status} />
                    </td>
                    <td className="text-end text-nowrap">
                      <Link
                        className="btn btn-sm btn-itc-outline me-1"
                        to={`/student/certificates/${c.id}`}
                      >
                        View
                      </Link>
                      {c.status === "VALID" && (
                        <a
                          className="btn btn-sm btn-itc"
                          href={`/api/student/certificates/${c.id}/pdf`}
                        >
                          <i className="bi bi-file-earmark-pdf" />
                        </a>
                      )}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="7" className="text-center text-muted py-4">
                    No certificates have been issued to you yet.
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
