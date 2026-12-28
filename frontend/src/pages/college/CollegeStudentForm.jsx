import React, { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import SidebarLayout from "../../components/SidebarLayout";
import FlashBanner from "../../components/FlashBanner";
import { apiRequest } from "../../api/client";
import { useAuth } from "../../context/AuthContext";

export default function CollegeStudentForm() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const { showFlash } = useAuth();

  const [form, setForm] = useState({
    enrollment_no: "",
    full_name: "",
    email: "",
    phone: "",
    date_of_birth: "",
    gender: "",
    course: "",
    department: "",
    admission_year: "",
    graduation_year: "",
  });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!isEdit) return;
    apiRequest(`/api/college/students/${id}`)
      .then(({ student }) => {
        setForm({
          enrollment_no: student.enrollment_no || "",
          full_name: student.full_name || "",
          email: student.email || "",
          phone: student.phone || "",
          date_of_birth: student.date_of_birth ? String(student.date_of_birth).slice(0, 10) : "",
          gender: student.gender || "",
          course: student.course || "",
          department: student.department || "",
          admission_year: student.admission_year ?? "",
          graduation_year: student.graduation_year ?? "",
        });
      })
      .catch((err) => setError(err.message));
  }, [id, isEdit]);

  function updateField(k, v) {
    setForm((p) => ({ ...p, [k]: v }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      if (isEdit) {
        const data = await apiRequest(`/api/college/students/${id}`, {
          method: "PUT",
          body: JSON.stringify(form),
        });
        showFlash(data.message, "success");
        navigate(`/college/students/${id}`);
      } else {
        const data = await apiRequest("/api/college/students", {
          method: "POST",
          body: JSON.stringify(form),
        });
        showFlash(data.message, "success");
        navigate("/college/students");
      }
    } catch (err) {
      setError(err.data?.errors ? err.data.errors.join(" ") : err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <SidebarLayout role="college">
      <h3 className="section-title mb-3">{isEdit ? "Edit student" : "Add student"}</h3>
      <FlashBanner localError={error} onClearLocal={() => setError("")} />

      <div className="glass-card p-4">
        <form className="row g-3" onSubmit={handleSubmit} noValidate>
          <div className="col-md-4">
            <label className="form-label">Enrollment number *</label>
            <input
              className="form-control"
              value={form.enrollment_no}
              onChange={(e) => updateField("enrollment_no", e.target.value)}
              required
            />
          </div>
          <div className="col-md-8">
            <label className="form-label">Full name *</label>
            <input
              className="form-control"
              value={form.full_name}
              onChange={(e) => updateField("full_name", e.target.value)}
              required
            />
          </div>
          <div className="col-md-6">
            <label className="form-label">
              Email * <small className="text-muted">(student login)</small>
            </label>
            <input
              className="form-control"
              type="email"
              value={form.email}
              onChange={(e) => updateField("email", e.target.value)}
              required
            />
          </div>
          <div className="col-md-6">
            <label className="form-label">Phone</label>
            <input
              className="form-control"
              value={form.phone}
              onChange={(e) => updateField("phone", e.target.value)}
            />
          </div>
          <div className="col-md-4">
            <label className="form-label">Date of birth</label>
            <input
              className="form-control"
              type="date"
              value={form.date_of_birth}
              onChange={(e) => updateField("date_of_birth", e.target.value)}
            />
          </div>
          <div className="col-md-4">
            <label className="form-label">Gender</label>
            <select
              className="form-select"
              value={form.gender}
              onChange={(e) => updateField("gender", e.target.value)}
            >
              <option value="">—</option>
              <option value="Male">Male</option>
              <option value="Female">Female</option>
              <option value="Other">Other</option>
            </select>
          </div>
          <div className="col-md-4">
            <label className="form-label">Course *</label>
            <input
              className="form-control"
              placeholder="B.E. Computer Science"
              value={form.course}
              onChange={(e) => updateField("course", e.target.value)}
              required
            />
          </div>
          <div className="col-md-4">
            <label className="form-label">Department</label>
            <input
              className="form-control"
              value={form.department}
              onChange={(e) => updateField("department", e.target.value)}
            />
          </div>
          <div className="col-md-4">
            <label className="form-label">Admission year</label>
            <input
              className="form-control"
              type="number"
              min="1950"
              max="2100"
              value={form.admission_year}
              onChange={(e) => updateField("admission_year", e.target.value)}
            />
          </div>
          <div className="col-md-4">
            <label className="form-label">Graduation year</label>
            <input
              className="form-control"
              type="number"
              min="1950"
              max="2100"
              value={form.graduation_year}
              onChange={(e) => updateField("graduation_year", e.target.value)}
            />
          </div>

          <div className="col-12 d-flex gap-2">
            <button className="btn btn-itc px-4" type="submit" disabled={busy}>
              <i className="bi bi-check2 me-1" />
              {isEdit ? "Save changes" : "Add student"}
            </button>
            <Link className="btn btn-outline-secondary" to="/college/students">
              Cancel
            </Link>
          </div>
          {!isEdit && (
            <div className="col-12 small text-muted">
              A temporary password is generated and shown once after saving (and emailed if email is
              configured).
            </div>
          )}
        </form>
      </div>
    </SidebarLayout>
  );
}
