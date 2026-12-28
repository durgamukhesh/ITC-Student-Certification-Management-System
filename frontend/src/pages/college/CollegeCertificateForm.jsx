import React, { useEffect, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import SidebarLayout from "../../components/SidebarLayout";
import FlashBanner from "../../components/FlashBanner";
import { apiRequest } from "../../api/client";
import { useAuth } from "../../context/AuthContext";

const CERT_TYPES = [
  "Degree Certificate",
  "Provisional Certificate",
  "Transfer Certificate",
  "Bonafide Certificate",
  "Marksheet",
  "Course Completion",
  "Other",
];

export default function CollegeCertificateForm() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const { showFlash } = useAuth();

  const [students, setStudents] = useState([]);
  const [existingCert, setExistingCert] = useState(null);
  const [form, setForm] = useState({
    student_id: searchParams.get("student_id") || "",
    title: "",
    cert_type: CERT_TYPES[0],
    course: "",
    grade: "",
    issue_date: "",
    remarks: "",
  });
  const [file, setFile] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (isEdit) {
      apiRequest(`/api/college/certificates/${id}`)
        .then(({ cert }) => {
          setExistingCert(cert);
          setForm({
            student_id: String(cert.student_id),
            title: cert.title || "",
            cert_type: cert.cert_type || CERT_TYPES[0],
            course: cert.course || "",
            grade: cert.grade || "",
            issue_date: cert.issue_date ? String(cert.issue_date).slice(0, 10) : "",
            remarks: cert.remarks || "",
          });
        })
        .catch((err) => setError(err.message));
    } else {
      apiRequest("/api/college/students")
        .then((d) => setStudents(d.rows || []))
        .catch((err) => setError(err.message));
    }
  }, [id, isEdit]);

  function updateField(k, v) {
    setForm((p) => ({ ...p, [k]: v }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, v));
      if (file) fd.append("file", file);

      const url = isEdit ? `/api/college/certificates/${id}` : "/api/college/certificates";
      const res = await fetch(url, {
        method: isEdit ? "PUT" : "POST",
        credentials: "include",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.errors ? data.errors.join(" ") : data.error || "Save failed.");
        return;
      }
      showFlash(data.message, "success");
      navigate(`/college/certificates/${isEdit ? id : data.id}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const todayIso = new Date().toISOString().slice(0, 10);

  return (
    <SidebarLayout role="college">
      <h3 className="section-title mb-3">
        {isEdit ? "Edit certificate record" : "Upload / issue certificate"}
      </h3>
      <FlashBanner localError={error} onClearLocal={() => setError("")} />

      <div className="glass-card p-4">
        <form className="row g-3" onSubmit={handleSubmit} noValidate>
          {isEdit && existingCert ? (
            <>
              <div className="col-md-6">
                <label className="form-label">Certificate ID</label>
                <input className="form-control" value={existingCert.certificate_id} disabled />
              </div>
              <div className="col-md-6">
                <label className="form-label">Student</label>
                <input
                  className="form-control"
                  value={`${existingCert.student_name} (${existingCert.enrollment_no})`}
                  disabled
                />
              </div>
            </>
          ) : (
            <div className="col-md-12">
              <label className="form-label">Student *</label>
              <select
                className="form-select"
                value={form.student_id}
                onChange={(e) => updateField("student_id", e.target.value)}
                required
              >
                <option value="">Select student…</option>
                {students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.full_name} — {s.enrollment_no} ({s.course})
                  </option>
                ))}
              </select>
              {!students.length && (
                <div className="form-text text-danger">Add a student first.</div>
              )}
            </div>
          )}

          <div className="col-md-8">
            <label className="form-label">Certificate title *</label>
            <input
              className="form-control"
              placeholder="Bachelor of Engineering – Provisional Degree"
              value={form.title}
              onChange={(e) => updateField("title", e.target.value)}
              required
            />
          </div>
          <div className="col-md-4">
            <label className="form-label">Type *</label>
            <select
              className="form-select"
              value={form.cert_type}
              onChange={(e) => updateField("cert_type", e.target.value)}
              required
            >
              {CERT_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-4">
            <label className="form-label">Course</label>
            <input
              className="form-control"
              placeholder="Defaults to student's course"
              value={form.course}
              onChange={(e) => updateField("course", e.target.value)}
            />
          </div>
          <div className="col-md-4">
            <label className="form-label">Result / grade</label>
            <input
              className="form-control"
              placeholder="First Class with Distinction"
              value={form.grade}
              onChange={(e) => updateField("grade", e.target.value)}
            />
          </div>
          <div className="col-md-4">
            <label className="form-label">Issue date *</label>
            <input
              className="form-control"
              type="date"
              max={todayIso}
              value={form.issue_date}
              onChange={(e) => updateField("issue_date", e.target.value)}
              required
            />
          </div>
          <div className="col-12">
            <label className="form-label">Remarks</label>
            <textarea
              className="form-control"
              rows="2"
              value={form.remarks}
              onChange={(e) => updateField("remarks", e.target.value)}
            />
          </div>
          <div className="col-12">
            <label className="form-label">
              Certificate file{" "}
              <small className="text-muted">
                (optional · PDF/PNG/JPG · its SHA-256 is registered for file verification)
              </small>
            </label>
            <input
              className="form-control"
              type="file"
              accept=".pdf,.png,.jpg,.jpeg"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
            />
            {isEdit && existingCert?.file_original_name && (
              <div className="form-text">
                Current: {existingCert.file_original_name} — upload a new file to replace it.
              </div>
            )}
            <div className="form-text">
              A branded PDF with QR code can always be generated from the record, even without a
              file.
            </div>
          </div>

          <div className="col-12 d-flex gap-2">
            <button className="btn btn-itc px-4" type="submit" disabled={busy}>
              <i className="bi bi-check2 me-1" />
              {isEdit ? "Save changes" : "Issue certificate"}
            </button>
            <Link className="btn btn-outline-secondary" to="/college/certificates">
              Cancel
            </Link>
          </div>
        </form>
      </div>
    </SidebarLayout>
  );
}
