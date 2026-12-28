import React, { useEffect, useState } from "react";
import SidebarLayout from "../../components/SidebarLayout";
import StatusPill from "../../components/StatusPill";
import FlashBanner from "../../components/FlashBanner";
import { apiRequest } from "../../api/client";

export default function CollegeProfile() {
  const [college, setCollege] = useState(null);
  const [form, setForm] = useState({
    current_password: "",
    new_password: "",
    confirm_password: "",
  });
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    apiRequest("/api/college/profile")
      .then((d) => setCollege(d.college))
      .catch((err) => setError(err.message));
  }, []);

  async function handlePassword(e) {
    e.preventDefault();
    setError("");
    setSuccess("");
    try {
      const data = await apiRequest("/api/college/profile/password", {
        method: "POST",
        body: JSON.stringify(form),
      });
      setSuccess(data.message);
      setForm({ current_password: "", new_password: "", confirm_password: "" });
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <SidebarLayout role="college">
      <h3 className="section-title mb-3">Institution profile</h3>
      <FlashBanner
        localError={error}
        localSuccess={success}
        onClearLocal={() => {
          setError("");
          setSuccess("");
        }}
      />

      <div className="row g-3">
        <div className="col-lg-7">
          {college && (
            <div className="glass-card p-4">
              <div className="d-flex justify-content-between align-items-center mb-2">
                <h5 className="fw-bold mb-0">{college.name}</h5>
                <StatusPill status={college.status} />
              </div>
              <dl className="kv row mb-0">
                <div className="col-sm-4">
                  <dt>Code</dt>
                  <dd>{college.code}</dd>
                </div>
                <div className="col-sm-8">
                  <dt>University</dt>
                  <dd>{college.university}</dd>
                </div>
                <div className="col-12">
                  <dt>Address</dt>
                  <dd>
                    {college.address}, {college.district}, {college.state}
                  </dd>
                </div>
                <div className="col-sm-6">
                  <dt>Email</dt>
                  <dd>{college.email}</dd>
                </div>
                <div className="col-sm-6">
                  <dt>Phone</dt>
                  <dd>{college.phone}</dd>
                </div>
                <div className="col-sm-6">
                  <dt>Principal</dt>
                  <dd>{college.principal_name}</dd>
                </div>
                <div className="col-sm-6">
                  <dt>Username</dt>
                  <dd>{college.admin_username}</dd>
                </div>
                <div className="col-12">
                  <dt>Recognition details</dt>
                  <dd>{college.recognition_details}</dd>
                </div>
              </dl>
            </div>
          )}
        </div>

        <div className="col-lg-5">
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
