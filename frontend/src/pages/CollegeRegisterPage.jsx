import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";
import FlashBanner from "../components/FlashBanner";
import { useAuth } from "../context/AuthContext";

export default function CollegeRegisterPage() {
  const [form, setForm] = useState({
    name: "",
    code: "",
    university: "",
    address: "",
    state: "",
    district: "",
    email: "",
    phone: "",
    principal_name: "",
    recognition_details: "",
    admin_username: "",
    password: "",
    confirm_password: "",
  });
  const [files, setFiles] = useState({
    identity_doc: null,
    accreditation_doc: null,
    extra_doc: null,
  });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const { showFlash } = useAuth();
  const navigate = useNavigate();

  function updateField(k, v) {
    setForm((prev) => ({ ...prev, [k]: v }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, v));
      if (files.identity_doc) fd.append("identity_doc", files.identity_doc);
      if (files.accreditation_doc) fd.append("accreditation_doc", files.accreditation_doc);
      if (files.extra_doc) fd.append("extra_doc", files.extra_doc);

      const res = await fetch("/api/auth/college/register", {
        method: "POST",
        credentials: "include",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.errors ? data.errors.join(" ") : data.error || "Registration failed.");
        return;
      }
      showFlash(data.message, "success");
      navigate("/college/login");
    } catch (err) {
      setError(err.message || "Failed to submit application.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Navbar />
      <div className="container auth-wrap">
        <div className="glass-card auth-card wide">
          <h3 className="fw-bold section-title mb-1">
            <i className="bi bi-building-add me-2" />
            Institution Registration
          </h3>
          <p className="text-muted">
            Submit your official details and proof documents. The platform administrator will review
            your application.
          </p>

          <FlashBanner localError={error} onClearLocal={() => setError("")} />

          <form onSubmit={handleSubmit} noValidate>
            <h6 className="fw-bold text-primary">Institution details</h6>
            <div className="row g-3 mb-3">
              <div className="col-md-8">
                <label className="form-label">College name *</label>
                <input
                  className="form-control"
                  value={form.name}
                  onChange={(e) => updateField("name", e.target.value)}
                  required
                />
              </div>
              <div className="col-md-4">
                <label className="form-label">College code *</label>
                <input
                  className="form-control"
                  value={form.code}
                  onChange={(e) => updateField("code", e.target.value)}
                  required
                />
              </div>
              <div className="col-md-12">
                <label className="form-label">University affiliation *</label>
                <input
                  className="form-control"
                  value={form.university}
                  onChange={(e) => updateField("university", e.target.value)}
                  required
                />
              </div>
              <div className="col-12">
                <label className="form-label">College address *</label>
                <textarea
                  className="form-control"
                  rows="2"
                  value={form.address}
                  onChange={(e) => updateField("address", e.target.value)}
                  required
                />
              </div>
              <div className="col-md-6">
                <label className="form-label">State *</label>
                <input
                  className="form-control"
                  value={form.state}
                  onChange={(e) => updateField("state", e.target.value)}
                  required
                />
              </div>
              <div className="col-md-6">
                <label className="form-label">District *</label>
                <input
                  className="form-control"
                  value={form.district}
                  onChange={(e) => updateField("district", e.target.value)}
                  required
                />
              </div>
              <div className="col-md-6">
                <label className="form-label">Official email *</label>
                <input
                  className="form-control"
                  type="email"
                  value={form.email}
                  onChange={(e) => updateField("email", e.target.value)}
                  required
                />
              </div>
              <div className="col-md-6">
                <label className="form-label">Official phone *</label>
                <input
                  className="form-control"
                  value={form.phone}
                  onChange={(e) => updateField("phone", e.target.value)}
                  required
                />
              </div>
              <div className="col-md-6">
                <label className="form-label">Principal name *</label>
                <input
                  className="form-control"
                  value={form.principal_name}
                  onChange={(e) => updateField("principal_name", e.target.value)}
                  required
                />
              </div>
              <div className="col-12">
                <label className="form-label">Institution recognition details *</label>
                <textarea
                  className="form-control"
                  rows="2"
                  placeholder="Recognising body, approval/accreditation number, valid-until date"
                  value={form.recognition_details}
                  onChange={(e) => updateField("recognition_details", e.target.value)}
                  required
                />
              </div>
            </div>

            <h6 className="fw-bold text-primary">
              Supporting documents{" "}
              <small className="text-muted fw-normal">(PDF, PNG or JPG, max 8 MB each)</small>
            </h6>
            <div className="row g-3 mb-3">
              <div className="col-md-4">
                <label className="form-label">Institutional identity proof *</label>
                <input
                  className="form-control"
                  type="file"
                  accept=".pdf,.png,.jpg,.jpeg"
                  onChange={(e) =>
                    setFiles((f) => ({ ...f, identity_doc: e.target.files?.[0] || null }))
                  }
                  required
                />
              </div>
              <div className="col-md-4">
                <label className="form-label">Accreditation / recognition proof *</label>
                <input
                  className="form-control"
                  type="file"
                  accept=".pdf,.png,.jpg,.jpeg"
                  onChange={(e) =>
                    setFiles((f) => ({ ...f, accreditation_doc: e.target.files?.[0] || null }))
                  }
                  required
                />
              </div>
              <div className="col-md-4">
                <label className="form-label">Additional document</label>
                <input
                  className="form-control"
                  type="file"
                  accept=".pdf,.png,.jpg,.jpeg"
                  onChange={(e) =>
                    setFiles((f) => ({ ...f, extra_doc: e.target.files?.[0] || null }))
                  }
                />
              </div>
            </div>

            <h6 className="fw-bold text-primary">Administrator account</h6>
            <div className="row g-3 mb-4">
              <div className="col-md-4">
                <label className="form-label">Username *</label>
                <input
                  className="form-control"
                  value={form.admin_username}
                  onChange={(e) => updateField("admin_username", e.target.value)}
                  required
                />
              </div>
              <div className="col-md-4">
                <label className="form-label">Password *</label>
                <input
                  className="form-control"
                  type="password"
                  value={form.password}
                  onChange={(e) => updateField("password", e.target.value)}
                  required
                />
                <div className="form-text">8+ characters, letters and numbers.</div>
              </div>
              <div className="col-md-4">
                <label className="form-label">Confirm password *</label>
                <input
                  className="form-control"
                  type="password"
                  value={form.confirm_password}
                  onChange={(e) => updateField("confirm_password", e.target.value)}
                  required
                />
              </div>
            </div>

            <button className="btn btn-itc px-4 py-2" type="submit" disabled={busy}>
              <i className="bi bi-send me-1" />
              {busy ? "Submitting..." : "Submit application"}
            </button>
            <Link className="btn btn-link" to="/college/login">
              Already registered? Sign in
            </Link>
          </form>
        </div>
      </div>
    </>
  );
}
