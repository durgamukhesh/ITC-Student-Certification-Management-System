import React, { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import SidebarLayout from "../../components/SidebarLayout";
import StatusPill from "../../components/StatusPill";
import FlashBanner from "../../components/FlashBanner";
import { apiRequest, formatDateLong } from "../../api/client";
import { useAuth } from "../../context/AuthContext";

export default function CollegeStudentView() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { showFlash } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    apiRequest(`/api/college/students/${id}`)
      .then(setData)
      .catch((err) => setError(err.message));
  }, [id]);

  async function handleResetPw() {
    if (!window.confirm("Generate a new temporary password for this student?")) return;
    try {
      const res = await apiRequest(`/api/college/students/${id}/reset-password`, {
        method: "POST",
      });
      setSuccess(res.message);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDelete() {
    if (!window.confirm(`Permanently delete ${data.student.full_name} and all certificates?`)) {
      return;
    }
    try {
      const res = await apiRequest(`/api/college/students/${id}`, { method: "DELETE" });
      showFlash(res.message, "warning");
      navigate("/college/students");
    } catch (err) {
      setError(err.message);
    }
  }

  if (!data) {
    return (
      <SidebarLayout role="college">
        <FlashBanner localError={error} />
        <div className="text-muted">Loading student...</div>
      </SidebarLayout>
    );
  }

  const { student: s, certificates } = data;

  return (
    <SidebarLayout role="college">
      <FlashBanner
        localError={error}
        localSuccess={success}
        onClearLocal={() => {
          setError("");
          setSuccess("");
        }}
      />

      <div className="d-flex justify-content-between align-items-center mb-3 flex-wrap gap-2">
        <h3 className="section-title mb-0">{s.full_name}</h3>
        <div className="d-flex gap-2 flex-wrap">
          <Link
            className="btn btn-itc btn-sm"
            to={`/college/certificates/upload?student_id=${s.id}`}
          >
            <i className="bi bi-award me-1" /> Issue certificate
          </Link>
          <Link className="btn btn-outline-secondary btn-sm" to={`/college/students/${s.id}/edit`}>
            <i className="bi bi-pencil me-1" /> Edit
          </Link>
          <button type="button" className="btn btn-outline-warning btn-sm" onClick={handleResetPw}>
            <i className="bi bi-key me-1" /> Reset password
          </button>
          <button type="button" className="btn btn-outline-danger btn-sm" onClick={handleDelete}>
            <i className="bi bi-trash me-1" /> Delete
          </button>
        </div>
      </div>

      <div className="glass-card p-4 mb-3">
        <dl className="kv row mb-0">
          <div className="col-sm-4">
            <dt>Enrollment No.</dt>
            <dd>
              <code>{s.enrollment_no}</code>
            </dd>
          </div>
          <div className="col-sm-4">
            <dt>Email</dt>
            <dd>{s.email}</dd>
          </div>
          <div className="col-sm-4">
            <dt>Phone</dt>
            <dd>{s.phone || "—"}</dd>
          </div>
          <div className="col-sm-4">
            <dt>Course</dt>
            <dd>{s.course}</dd>
          </div>
          <div className="col-sm-4">
            <dt>Department</dt>
            <dd>{s.department || "—"}</dd>
          </div>
          <div className="col-sm-4">
            <dt>Years</dt>
            <dd>
              {s.admission_year || "—"} – {s.graduation_year || "—"}
            </dd>
          </div>
        </dl>
      </div>

      <div className="glass-card table-card">
        <h5 className="fw-bold mb-2">Issued certificates</h5>
        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0">
            <thead>
              <tr>
                <th>ID</th>
                <th>Title</th>
                <th>Type</th>
                <th>Issue Date</th>
                <th>Status</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {certificates.length ? (
                certificates.map((c) => (
                  <tr key={c.id}>
                    <td>
                      <code>{c.certificate_id}</code>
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
                        View
                      </Link>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="6" className="text-muted text-center py-3">
                    No certificates issued for this student yet.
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
