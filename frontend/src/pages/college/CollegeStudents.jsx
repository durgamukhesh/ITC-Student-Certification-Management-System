import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import SidebarLayout from "../../components/SidebarLayout";
import FlashBanner from "../../components/FlashBanner";
import { apiRequest } from "../../api/client";

export default function CollegeStudents() {
  const [rows, setRows] = useState([]);
  const [courses, setCourses] = useState([]);
  const [years, setYears] = useState([]);
  const [q, setQ] = useState("");
  const [course, setCourse] = useState("");
  const [year, setYear] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function load(overrides = {}) {
    const params = new URLSearchParams();
    const sQ = overrides.q ?? q;
    const sCourse = overrides.course ?? course;
    const sYear = overrides.year ?? year;
    if (sQ) params.set("q", sQ);
    if (sCourse) params.set("course", sCourse);
    if (sYear) params.set("year", sYear);

    const data = await apiRequest(`/api/college/students?${params.toString()}`);
    setRows(data.rows || []);
    setCourses(data.courses || []);
    setYears(data.years || []);
  }

  useEffect(() => {
    load().catch((err) => setError(err.message));
  }, []);

  async function handleDelete(student) {
    if (
      !window.confirm(
        `Delete ${student.full_name} and ALL their certificates? This cannot be undone.`
      )
    ) {
      return;
    }
    try {
      const data = await apiRequest(`/api/college/students/${student.id}`, {
        method: "DELETE",
      });
      setSuccess(data.message);
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <SidebarLayout role="college">
      <div className="d-flex justify-content-between align-items-center mb-3 flex-wrap gap-2">
        <h3 className="section-title mb-0">Students</h3>
        <Link className="btn btn-itc" to="/college/students/add">
          <i className="bi bi-person-plus me-1" /> Add student
        </Link>
      </div>

      <FlashBanner
        localError={error}
        localSuccess={success}
        onClearLocal={() => {
          setError("");
          setSuccess("");
        }}
      />

      <form
        className="glass-card p-3 mb-3 row g-2 align-items-end"
        onSubmit={(e) => {
          e.preventDefault();
          load();
        }}
      >
        <div className="col-md-4">
          <label className="form-label small mb-0">Search</label>
          <input
            className="form-control"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Name, enrollment no., email"
          />
        </div>
        <div className="col-md-3">
          <label className="form-label small mb-0">Course</label>
          <select
            className="form-select"
            value={course}
            onChange={(e) => setCourse(e.target.value)}
          >
            <option value="">All courses</option>
            {courses.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
        <div className="col-md-3">
          <label className="form-label small mb-0">Graduation Year</label>
          <select
            className="form-select"
            value={year}
            onChange={(e) => setYear(e.target.value)}
          >
            <option value="">All years</option>
            {years.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </div>
        <div className="col-md-2 d-flex gap-2">
          <button className="btn btn-itc flex-fill" type="submit">
            Filter
          </button>
          <button
            type="button"
            className="btn btn-outline-secondary"
            onClick={() => {
              setQ("");
              setCourse("");
              setYear("");
              load({ q: "", course: "", year: "" });
            }}
          >
            <i className="bi bi-x-lg" />
          </button>
        </div>
      </form>

      <div className="glass-card table-card">
        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0">
            <thead>
              <tr>
                <th>Enrollment No.</th>
                <th>Name</th>
                <th>Email</th>
                <th>Course</th>
                <th>Grad Year</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {rows.length ? (
                rows.map((s) => (
                  <tr key={s.id}>
                    <td>
                      <code>{s.enrollment_no}</code>
                    </td>
                    <td className="fw-semibold">{s.full_name}</td>
                    <td>{s.email}</td>
                    <td>{s.course}</td>
                    <td>{s.graduation_year || "—"}</td>
                    <td className="text-end text-nowrap">
                      <Link
                        className="btn btn-sm btn-itc-outline me-1"
                        to={`/college/students/${s.id}`}
                      >
                        View
                      </Link>
                      <Link
                        className="btn btn-sm btn-outline-secondary me-1"
                        to={`/college/students/${s.id}/edit`}
                      >
                        Edit
                      </Link>
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-danger"
                        onClick={() => handleDelete(s)}
                      >
                        <i className="bi bi-trash" />
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="6" className="text-center text-muted py-4">
                    No students found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </SidebarLayout>
  );
}
