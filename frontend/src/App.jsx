import React from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { ProtectedRoute } from "./components/SidebarLayout";

import HomePage from "./pages/HomePage";
import AboutPage from "./pages/AboutPage";
import ConnectorsPage from "./pages/ConnectorsPage";
import VerifyFormPage from "./pages/VerifyFormPage";
import VerifyResultPage from "./pages/VerifyResultPage";
import LoginPage from "./pages/LoginPage";
import CollegeRegisterPage from "./pages/CollegeRegisterPage";

import AdminDashboard from "./pages/admin/AdminDashboard";
import AdminColleges from "./pages/admin/AdminColleges";
import AdminCollegeDetail from "./pages/admin/AdminCollegeDetail";
import AdminHistory from "./pages/admin/AdminHistory";
import AdminVerifications from "./pages/admin/AdminVerifications";
import AdminProfile from "./pages/admin/AdminProfile";

import CollegeDashboard from "./pages/college/CollegeDashboard";
import CollegeProfile from "./pages/college/CollegeProfile";
import CollegeStudents from "./pages/college/CollegeStudents";
import CollegeStudentForm from "./pages/college/CollegeStudentForm";
import CollegeStudentView from "./pages/college/CollegeStudentView";
import CollegeCertificates from "./pages/college/CollegeCertificates";
import CollegeCertificateForm from "./pages/college/CollegeCertificateForm";
import CollegeCertificateView from "./pages/college/CollegeCertificateView";

import StudentDashboard from "./pages/student/StudentDashboard";
import StudentCertificateView from "./pages/student/StudentCertificateView";
import StudentProfile from "./pages/student/StudentProfile";

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public */}
          <Route path="/" element={<HomePage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/connectors" element={<ConnectorsPage />} />
          <Route path="/verify" element={<VerifyFormPage />} />
          <Route path="/verify/file-result" element={<VerifyResultPage />} />
          <Route path="/verify/:certificateId" element={<VerifyResultPage />} />

          {/* Auth */}
          <Route path="/admin/login" element={<LoginPage role="admin" />} />
          <Route path="/college/login" element={<LoginPage role="college" />} />
          <Route path="/student/login" element={<LoginPage role="student" />} />
          <Route path="/college/register" element={<CollegeRegisterPage />} />

          {/* Platform Admin */}
          <Route
            path="/admin"
            element={
              <ProtectedRoute role="admin">
                <AdminDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/colleges"
            element={
              <ProtectedRoute role="admin">
                <AdminColleges title="All College Applications" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/requests"
            element={
              <ProtectedRoute role="admin">
                <AdminColleges fixedStatus="PENDING" title="College Registration Requests" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/approved"
            element={
              <ProtectedRoute role="admin">
                <AdminColleges fixedStatus="APPROVED" title="Approved Colleges" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/rejected"
            element={
              <ProtectedRoute role="admin">
                <AdminColleges fixedStatus="REJECTED" title="Rejected Applications" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/colleges/:id"
            element={
              <ProtectedRoute role="admin">
                <AdminCollegeDetail />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/history"
            element={
              <ProtectedRoute role="admin">
                <AdminHistory />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/verifications"
            element={
              <ProtectedRoute role="admin">
                <AdminVerifications />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/profile"
            element={
              <ProtectedRoute role="admin">
                <AdminProfile />
              </ProtectedRoute>
            }
          />

          {/* College Admin */}
          <Route
            path="/college"
            element={
              <ProtectedRoute role="college">
                <CollegeDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/college/profile"
            element={
              <ProtectedRoute role="college">
                <CollegeProfile />
              </ProtectedRoute>
            }
          />
          <Route
            path="/college/students"
            element={
              <ProtectedRoute role="college">
                <CollegeStudents />
              </ProtectedRoute>
            }
          />
          <Route
            path="/college/students/add"
            element={
              <ProtectedRoute role="college">
                <CollegeStudentForm />
              </ProtectedRoute>
            }
          />
          <Route
            path="/college/students/:id"
            element={
              <ProtectedRoute role="college">
                <CollegeStudentView />
              </ProtectedRoute>
            }
          />
          <Route
            path="/college/students/:id/edit"
            element={
              <ProtectedRoute role="college">
                <CollegeStudentForm />
              </ProtectedRoute>
            }
          />
          <Route
            path="/college/certificates"
            element={
              <ProtectedRoute role="college">
                <CollegeCertificates />
              </ProtectedRoute>
            }
          />
          <Route
            path="/college/certificates/upload"
            element={
              <ProtectedRoute role="college">
                <CollegeCertificateForm />
              </ProtectedRoute>
            }
          />
          <Route
            path="/college/certificates/:id"
            element={
              <ProtectedRoute role="college">
                <CollegeCertificateView />
              </ProtectedRoute>
            }
          />
          <Route
            path="/college/certificates/:id/edit"
            element={
              <ProtectedRoute role="college">
                <CollegeCertificateForm />
              </ProtectedRoute>
            }
          />

          {/* Student */}
          <Route
            path="/student"
            element={
              <ProtectedRoute role="student">
                <StudentDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/student/certificates/:id"
            element={
              <ProtectedRoute role="student">
                <StudentCertificateView />
              </ProtectedRoute>
            }
          />
          <Route
            path="/student/profile"
            element={
              <ProtectedRoute role="student">
                <StudentProfile />
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
