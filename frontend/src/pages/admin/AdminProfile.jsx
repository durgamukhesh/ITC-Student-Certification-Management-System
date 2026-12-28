import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import SidebarLayout from "../../components/SidebarLayout";
import FlashBanner from "../../components/FlashBanner";
import { apiRequest, formatDate } from "../../api/client";
import { useAuth } from "../../context/AuthContext";

export default function AdminProfile() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    current_password: "",
    new_password: "",
    confirm_password: "",
  });
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function handlePasswordSubmit(e) {
    e.preventDefault();
    setError("");
    setSuccess("");
    try {
      const data = await apiRequest("/api/admin/profile/password", {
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
    <SidebarLayout role="admin">
      <h3 className="section-title mb-3">Admin profile</h3>
      <FlashBanner
        localError={error}
        localSuccess={success}
        onClearLocal={() => {
          setError("");
          setSuccess("");
        }}
      />

      <div className="row g-3">
        <div className="col-lg-5">
          <div className="glass-card p-4">
            <h5 className="fw-bold">Account</h5>
            <dl className="kv mb-0">
              <dt>Name</dt>
              <dd>{user?.full_name}</dd>
              <dt>Login ID</dt>
              <dd>{user?.login_id}</dd>
              <dt>Email</dt>
              <dd>{user?.email}</dd>
              <dt>Created</dt>
              <dd>{formatDate(user?.created_at)}</dd>
            </dl>
            <button
              type="button"
              className="btn btn-outline-danger btn-sm mt-2"
              onClick={async () => {
                await logout();
                navigate("/");
              }}
            >
              <i className="bi bi-box-arrow-right me-1" /> Logout
            </button>
          </div>
        </div>

        <div className="col-lg-5">
          <div className="glass-card p-4">
            <h5 className="fw-bold">Change password</h5>
            <form onSubmit={handlePasswordSubmit} autoComplete="off">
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
