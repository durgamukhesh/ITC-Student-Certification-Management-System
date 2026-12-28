import React, { useEffect, useState } from "react";
import SidebarLayout from "../../components/SidebarLayout";
import FlashBanner from "../../components/FlashBanner";
import { apiRequest } from "../../api/client";
import { useAuth } from "../../context/AuthContext";

export default function StudentProfile() {
  const { refreshUser } = useAuth();
  const [student, setStudent] = useState(null);
  const [form, setForm] = useState({
    current_password: "",
    new_password: "",
    confirm_password: "",
  });
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    apiRequest("/api/student/profile")
      .then((d) => setStudent(d.student))
      .catch((err) => setError(err.message));
  }, []);

  async function handlePassword(e) {
    e.preventDefault();
    setError("");
    setSuccess("");
    try {
      const data = await apiRequest("/api/student/profile/password", {
        method: "POST",
        body: JSON.stringify(form),
      });
      setSuccess(data.message);
      setForm({ current_password: "", new_password: "", confirm_password: "" });
      await refreshUser();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <SidebarLayout role="student">
      <h3 className="section-title mb-3">Student profile</h3>
      <FlashBanner
        localError={error}
        localSuccess={success}
        onClearLocal={() => {
          setError("");
          setSuccess("");
        }}
      />

      <div className="row g-3">
        <div className="col-lg-6">
          {student && (
            <div className="glass-card p-4">
              <h5 className="fw-bold">Details</h5>
              <dl className="kv row mb-0">
                <div className="col-sm-6">
                  <dt>Full name</dt>
                  <dd>{student.full_name}</dd>
                </div>
                <div className="col-sm-6">
                  <dt>Enrollment No.</dt>
                  <dd>
                    <code>{student.enrollment_no}</code>
                  </dd>
                </div>
                <div className="col-sm-6">
                  <dt>Email</dt>
                  <dd>{student.email}</dd>
                </div>
                <div className="col-sm-6">
                  <dt>Institution</dt>
                  <dd>{student.college_name}</dd>
                </div>
                <div className="col-sm-6">
                  <dt>Course</dt>
                  <dd>{student.course}</dd>
                </div>
                <div className="col-sm-6">
                  <dt>Department</dt>
                  <dd>{student.department || "—"}</dd>
                </div>
              </dl>
            </div>
          )}
        </div>

        <div className="col-lg-6">
          <div className="glass-card p-4">
            <h5 className="fw-bold">Change password</h5>
            <form onSubmit={handlePassword} autoComplete="off">
              <div className="mb-2">
                <label className="form-label">Current password</label>
                <input
                  className="form-control"
                  type="password"
                  value={form.current_password}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, current_password: e.target.value }))
                  }
                  required
                />
              </div>
              <div className="mb-2">
                <label className="form-label">New password</label>
                <input
                  className="form-control"
                  type="password"
                  value={form.new_password}
                  onChange={(e) => setForm((p) => ({ ...p, new_password: e.target.value }))}
                  required
                />
              </div>
              <div className="mb-3">
                <label className="form-label">Confirm new password</label>
                <input
                  className="form-control"
                  type="password"
                  value={form.confirm_password}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, confirm_password: e.target.value }))
                  }
                  required
                />
              </div>
              <button className="btn btn-itc" type="submit">
                Update password
              </button>
            </form>
          </div>
        </div>
      </div>
    </SidebarLayout>
  );
}
