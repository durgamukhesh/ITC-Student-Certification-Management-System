import React, { useState } from "react";
import { NavLink, Navigate, useNavigate } from "react-router-dom";
import Navbar from "./Navbar";
import FlashBanner from "./FlashBanner";
import { useAuth } from "../context/AuthContext";

const SIDEBAR_MENUS = {
  admin: [
    { section: "Platform" },
    { to: "/admin", icon: "bi-speedometer2", label: "Dashboard", end: true },
    { to: "/admin/requests", icon: "bi-hourglass-split", label: "Pending Requests" },
    { to: "/admin/approved", icon: "bi-building-check", label: "Approved Colleges" },
    { to: "/admin/rejected", icon: "bi-building-x", label: "Rejected Apps" },
    { to: "/admin/colleges", icon: "bi-buildings", label: "All Colleges" },
    { section: "Audit & Account" },
    { to: "/admin/history", icon: "bi-clock-history", label: "Application History" },
    { to: "/admin/verifications", icon: "bi-patch-check", label: "Verifications" },
    { to: "/admin/profile", icon: "bi-person-gear", label: "Profile" },
  ],
  college: [
    { section: "Institution" },
    { to: "/college", icon: "bi-speedometer2", label: "Dashboard", end: true },
    { to: "/college/students", icon: "bi-people", label: "Students" },
    { to: "/college/students/add", icon: "bi-person-plus", label: "Add Student" },
    { section: "Certificates" },
    { to: "/college/certificates", icon: "bi-award", label: "Certificates" },
    { to: "/college/certificates/upload", icon: "bi-cloud-upload", label: "Issue Certificate" },
    { section: "Account" },
    { to: "/college/profile", icon: "bi-building-gear", label: "Profile" },
  ],
  student: [
    { section: "Student Portal" },
    { to: "/student", icon: "bi-award", label: "My Certificates", end: true },
    { to: "/student/profile", icon: "bi-person-gear", label: "Profile & Password" },
  ],
};

export function ProtectedRoute({ role, children }) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="container py-5 text-center text-muted">
        <div className="spinner-border text-primary" role="status" />
      </div>
    );
  }
  if (!user || user.role !== role) {
    return <Navigate to={`/${role}/login`} replace />;
  }
  return children;
}

export default function SidebarLayout({ role, children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { logout } = useAuth();
  const navigate = useNavigate();
  const items = SIDEBAR_MENUS[role] || [];

  async function handleLogout(e) {
    e.preventDefault();
    await logout();
    navigate("/");
  }

  return (
    <>
      <Navbar
        showSidebarToggle
        onToggleSidebar={() => setSidebarOpen((prev) => !prev)}
      />
      <div className="dash">
        <aside className={`sidebar ${sidebarOpen ? "open" : ""}`} id="sidebar">
          {items.map((item, idx) =>
            item.section ? (
              <div key={idx} className="side-title">
                {item.section}
              </div>
            ) : (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setSidebarOpen(false)}
              >
                <i className={`bi ${item.icon}`} />
                <span>{item.label}</span>
              </NavLink>
            )
          )}
          <div className="side-title">Session</div>
          <a href="#logout" onClick={handleLogout}>
            <i className="bi bi-box-arrow-right" />
            <span>Logout</span>
          </a>
        </aside>

        <main className="dash-main">
          <FlashBanner />
          {children}
        </main>
      </div>
    </>
  );
}
