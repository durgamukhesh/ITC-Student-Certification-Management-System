import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";
import FlashBanner from "../components/FlashBanner";
import { apiRequest } from "../api/client";
import { useAuth } from "../context/AuthContext";

const CONFIG = {
  admin: {
    title: "Admin Portal",
    subtitle: "Platform administration",
    identLabel: "Login ID",
    icon: "bi-shield-lock",
    endpoint: "/api/auth/admin/login",
    redirectTo: "/admin",
  },
  college: {
    title: "College Administrator",
    subtitle: "Manage students and certificates",
    identLabel: "Administrator username",
    icon: "bi-building",
    endpoint: "/api/auth/college/login",
    redirectTo: "/college",
  },
  student: {
    title: "Student Portal",
    subtitle: "View and download your certificates",
    identLabel: "Registered email",
    icon: "bi-mortarboard",
    endpoint: "/api/auth/student/login",
    redirectTo: "/student",
  },
};

export default function LoginPage({ role }) {
  const cfg = CONFIG[role];
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const { setUser, clearFlash } = useAuth();
  const navigate = useNavigate();

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    clearFlash();
    setBusy(true);
    try {
      const data = await apiRequest(cfg.endpoint, {
        method: "POST",
        body: JSON.stringify({ identifier, password }),
      });
      setUser(data.user);
      navigate(cfg.redirectTo);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Navbar />
      <div className="container auth-wrap">
        <div className="glass-card auth-card">
          <div className="text-center mb-4">
            <div
              className="mx-auto mb-2 d-grid place-items-center"
              style={{
                width: "56px",
                height: "56px",
                borderRadius: "16px",
                background: "linear-gradient(135deg, #1e6fff, #0b3d91)",
                color: "#fff",
                fontSize: "1.6rem",
                display: "grid",
                placeItems: "center",
              }}
            >
              <i className={`bi ${cfg.icon}`} />
            </div>
            <h3 className="fw-bold section-title mb-1">{cfg.title}</h3>
            <p className="text-muted small mb-0">{cfg.subtitle}</p>
          </div>

          <FlashBanner localError={error} onClearLocal={() => setError("")} />

          <form onSubmit={handleSubmit}>
            <div className="mb-3">
              <label className="form-label">{cfg.identLabel}</label>
              <input
                className="form-control"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                required
                autoFocus
              />
            </div>

            <div className="mb-3">
              <label className="form-label">Password</label>
              <div className="input-group">
                <input
                  className="form-control"
                  type={showPw ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  className="btn btn-outline-secondary"
                  onClick={() => setShowPw((v) => !v)}
                  aria-label="Toggle password visibility"
                >
                  <i className={`bi ${showPw ? "bi-eye-slash" : "bi-eye"}`} />
                </button>
              </div>
            </div>

            <button className="btn btn-itc w-100 py-2" type="submit" disabled={busy}>
              {busy ? "Signing in..." : "Sign in"}
            </button>
          </form>

          {role === "college" && (
            <div className="text-center mt-3 small">
              New institution? <Link to="/college/register">Apply for registration</Link>
            </div>
          )}
          {role === "student" && (
            <div className="text-center mt-3 small text-muted">
              Student accounts are created by your college administrator.
            </div>
          )}
        </div>
      </div>
    </>
  );
}
