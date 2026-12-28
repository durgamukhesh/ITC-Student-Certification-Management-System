import React from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Navbar({ onToggleSidebar, showSidebarToggle }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  async function handleLogout() {
    await logout();
    navigate("/");
  }

  const displayName =
    user?.role === "college" ? user.name : user?.full_name || "Account";

  const dashboardPath = user ? `/${user.role}` : "/";

  return (
    <nav className="navbar navbar-expand-lg sticky-top itc-nav" style={{ height: "66px" }}>
      <div className="container-fluid px-3 px-lg-4">
        {showSidebarToggle && (
          <button
            type="button"
            className="btn btn-sm btn-itc-outline me-2 dash-toggle"
            aria-label="Toggle menu"
            onClick={onToggleSidebar}
          >
            <i className="bi bi-list fs-5" />
          </button>
        )}

        <Link className="navbar-brand d-flex align-items-center gap-2" to="/">
          <img src="/itc-logo.svg" width="38" height="38" alt="ITC logo" />
          <span>
            ITC
            <span className="brand-sub">Institute Transfer Certificates</span>
          </span>
        </Link>

        <button
          className="navbar-toggler border-0"
          type="button"
          data-bs-toggle="collapse"
          data-bs-target="#itcMainNav"
          aria-label="Menu"
        >
          <i className="bi bi-three-dots-vertical" />
        </button>

        <div className="collapse navbar-collapse" id="itcMainNav">
          <ul className="navbar-nav ms-auto align-items-lg-center gap-lg-1">
            <li className="nav-item">
              <NavLink className="nav-link" to="/" end>
                Home
              </NavLink>
            </li>
            <li className="nav-item">
              <NavLink className="nav-link" to="/verify">
                Verify Certificate
              </NavLink>
            </li>
            <li className="nav-item">
              <NavLink className="nav-link" to="/about">
                About
              </NavLink>
            </li>

            {user ? (
              <li className="nav-item dropdown">
                <a
                  className="nav-link dropdown-toggle"
                  href="#account"
                  role="button"
                  data-bs-toggle="dropdown"
                  onClick={(e) => e.preventDefault()}
                >
                  <i className="bi bi-person-circle me-1" />
                  {displayName}
                </a>
                <ul className="dropdown-menu dropdown-menu-end">
                  <li>
                    <Link className="dropdown-item" to={dashboardPath}>
                      Dashboard
                    </Link>
                  </li>
                  <li>
                    <hr className="dropdown-divider" />
                  </li>
                  <li>
                    <button
                      type="button"
                      className="dropdown-item text-danger"
                      onClick={handleLogout}
                    >
                      <i className="bi bi-box-arrow-right me-1" />
                      Logout
                    </button>
                  </li>
                </ul>
              </li>
            ) : (
              <li className="nav-item dropdown">
                <a
                  className="nav-link dropdown-toggle"
                  href="#signin"
                  role="button"
                  data-bs-toggle="dropdown"
                  onClick={(e) => e.preventDefault()}
                >
                  Sign in
                </a>
                <ul className="dropdown-menu dropdown-menu-end">
                  <li>
                    <Link className="dropdown-item" to="/admin/login">
                      <i className="bi bi-shield-lock me-1" /> Admin Portal
                    </Link>
                  </li>
                  <li>
                    <Link className="dropdown-item" to="/college/login">
                      <i className="bi bi-building me-1" /> College Administrator
                    </Link>
                  </li>
                  <li>
                    <Link className="dropdown-item" to="/student/login">
                      <i className="bi bi-mortarboard me-1" /> Student
                    </Link>
                  </li>
                </ul>
              </li>
            )}
          </ul>
        </div>
      </div>
    </nav>
  );
}
