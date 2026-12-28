import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import SidebarLayout from "../../components/SidebarLayout";
import StatusPill from "../../components/StatusPill";
import { apiRequest, formatDateLong } from "../../api/client";
import { useAuth } from "../../context/AuthContext";

export default function CollegeDashboard() {
  const { user } = useAuth();
  const [data, setData] = useState({ ns: 0, nc: 0, nr: 0, recent: [] });

  useEffect(() => {
    apiRequest("/api/college/dashboard").then(setData).catch(() => {});
  }, []);

  return (
    <SidebarLayout role="college">
      <div className="d-flex flex-wrap justify-content-between align-items-center mb-3 gap-2">
        <div>
          <h3 className="section-title mb-0">{user?.name}</h3>
          <p className="text-muted mb-0">
            Code: {user?.code} · {user?.university}
          </p>
        </div>
        <div className="d-flex gap-2">
          <Link className="btn btn-itc-outline btn-sm" to="/college/students/add">
            <i className="bi bi-person-plus me-1" /> Add student
          </Link>
          <Link className="btn btn-itc btn-sm" to="/college/certificates/upload">
            <i className="bi bi-cloud-upload me-1" /> Issue certificate
          </Link>
        </div>
      </div>

      <div className="row g-3 mb-4">
        <div className="col-md-4">
          <Link to="/college/students" className="text-decoration-none">
            <div className="stat-card bg-g1">
              <div className="num">{data.ns}</div>
              <div className="lbl">Students</div>
              <i className="bi bi-people" />
            </div>
          </Link>
        </div>
        <div className="col-md-4">
          <Link to="/college/certificates" className="text-decoration-none">
            <div className="stat-card bg-g2">
              <div className="num">{data.nc}</div>
              <div className="lbl">Certificates issued</div>
              <i className="bi bi-award" />
            </div>
          </Link>
        </div>
        <div className="col-md-4">
          <div className="stat-card bg-g4">
            <div className="num">{data.nr}</div>
            <div className="lbl">Revoked</div>
            <i className="bi bi-slash-circle" />
          </div>
        </div>
      </div>

      <div className="glass-card table-card">
        <div className="d-flex justify-content-between align-items-center mb-2">
          <h5 className="fw-bold mb-0">Recent certificates</h5>
          <Link to="/college/certificates" className="small">
            View all
          </Link>
        </div>
        {data.recent.length ? (
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Student</th>
                  <th>Title</th>
                  <th>Issue Date</th>
                  <th>Status</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {data.recent.map((cert) => (
                  <tr key={cert.id}>
                    <td>
                      <code>{cert.certificate_id}</code>
                    </td>
                    <td>
                      {cert.student_name} ({cert.enrollment_no})
                    </td>
                    <td>{cert.title}</td>
                    <td>{formatDateLong(cert.issue_date)}</td>
                    <td>
                      <StatusPill status={cert.status} />
                    </td>
                    <td className="text-end">
                      <Link
                        className="btn btn-sm btn-itc-outline"
                        to={`/college/certificates/${cert.id}`}
                      >
                        View
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-muted mb-0">No certificates issued yet.</p>
        )}
      </div>
    </SidebarLayout>
  );
}
