const crypto = require("crypto");
const fs = require("fs");
const express = require("express");
const bcrypt = require("bcryptjs");
const multer = require("multer");
const config = require("../config");
const db = require("../db/sql");
const { requireRole, passwordProblems } = require("../middleware/security");
const certs = require("../services/certs");
const { saveUpload, removeUpload, uploadPath, UploadError } = require("../services/files");
const { sendEmail } = require("../services/mailer");

const router = express.Router();
router.use(requireRole("college"));

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: config.maxUploadBytes },
});

const CERT_TYPES = [
  "Degree Certificate",
  "Provisional Certificate",
  "Transfer Certificate",
  "Bonafide Certificate",
  "Marksheet",
  "Course Completion",
  "Other",
];
const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

function genTempPassword() {
  return crypto.randomBytes(5).toString("base64url") + "7a";
}

function parseIsoDate(v) {
  const s = String(v || "").trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;
  const d = new Date(s + "T00:00:00Z");
  if (Number.isNaN(d.getTime())) return null;
  return s;
}

async function ownStudent(collegeId, sid) {
  return db.queryOne("SELECT * FROM students WHERE id = ? AND college_id = ?", [
    Number(sid),
    collegeId,
  ]);
}

async function ownCert(collegeId, cid) {
  return db.queryOne(
    `SELECT c.*,
            s.enrollment_no, s.full_name AS student_name, s.email AS student_email,
            col.name AS college_name, col.code AS college_code, col.university,
            col.principal_name, col.status AS college_status
     FROM certificates c
     JOIN students s ON s.id = c.student_id
     JOIN colleges col ON col.id = c.college_id
     WHERE c.id = ? AND c.college_id = ?`,
    [Number(cid), collegeId]
  );
}

router.get("/dashboard", async (req, res, next) => {
  try {
    const cid = req.authUser.id;
    const ns = await db.queryOne("SELECT COUNT(*) AS cnt FROM students WHERE college_id = ?", [cid]);
    const nc = await db.queryOne("SELECT COUNT(*) AS cnt FROM certificates WHERE college_id = ?", [cid]);
    const nr = await db.queryOne(
      "SELECT COUNT(*) AS cnt FROM certificates WHERE college_id = ? AND status = 'REVOKED'",
      [cid]
    );
    const recent = await db.query(
      `SELECT c.id, c.certificate_id, c.title, c.cert_type, c.issue_date, c.status,
              s.full_name AS student_name, s.enrollment_no
       FROM certificates c
       JOIN students s ON s.id = c.student_id
       WHERE c.college_id = ?
       ORDER BY c.created_at DESC, c.id DESC
       LIMIT 6`,
      [cid]
    );
    return res.json({
      ns: Number(ns?.cnt || 0),
      nc: Number(nc?.cnt || 0),
      nr: Number(nr?.cnt || 0),
      recent,
    });
  } catch (err) {
    return next(err);
  }
});

router.get("/profile", (req, res) => {
  const c = req.authUser;
  return res.json({
    college: {
      id: c.id,
      name: c.name,
      code: c.code,
      university: c.university,
      address: c.address,
      state: c.state,
      district: c.district,
      email: c.email,
      phone: c.phone,
      principal_name: c.principal_name,
      recognition_details: c.recognition_details,
      admin_username: c.admin_username,
      status: c.status,
      created_at: c.created_at,
    },
  });
});

router.post("/profile/password", async (req, res, next) => {
  try {
    const { current_password = "", new_password = "", confirm_password = "" } = req.body || {};
    const validCurrent = await bcrypt.compare(current_password, req.authUser.password_hash);
    if (!validCurrent) {
      return res.status(400).json({ error: "Current password is incorrect." });
    }
    if (new_password !== confirm_password) {
      return res.status(400).json({ error: "New passwords do not match." });
    }
    const probs = passwordProblems(new_password);
    if (probs.length) {
      return res.status(400).json({ error: `New password needs ${probs.join(" and ")}.` });
    }
    const hash = await bcrypt.hash(new_password, 10);
    await db.execute("UPDATE colleges SET password_hash = ? WHERE id = ?", [hash, req.authUser.id]);
    return res.json({ message: "Password updated." });
  } catch (err) {
    return next(err);
  }
});

// ---------------- Students ----------------
router.get("/students", async (req, res, next) => {
  try {
    const cid = req.authUser.id;
    const clauses = ["college_id = ?"];
    const params = [cid];

    const q = String(req.query.q || "").trim();
    if (q) {
      const like = `%${q}%`;
      clauses.push("(LOWER(full_name) LIKE LOWER(?) OR LOWER(enrollment_no) LIKE LOWER(?) OR LOWER(email) LIKE LOWER(?))");
      params.push(like, like, like);
    }

    const course = String(req.query.course || "").trim();
    if (course) {
      clauses.push("course = ?");
      params.push(course);
    }

    const year = Number(req.query.year);
    if (year) {
      clauses.push("graduation_year = ?");
      params.push(year);
    }

    const rows = await db.query(
      `SELECT id, enrollment_no, full_name, email, phone, date_of_birth, gender,
              course, department, admission_year, graduation_year, created_at
       FROM students
       WHERE ${clauses.join(" AND ")}
       ORDER BY full_name ASC`,
      params
    );

    const courseRows = await db.query(
      "SELECT DISTINCT course FROM students WHERE college_id = ? ORDER BY course ASC",
      [cid]
    );
    const yearRows = await db.query(
      "SELECT DISTINCT graduation_year FROM students WHERE college_id = ? AND graduation_year IS NOT NULL ORDER BY graduation_year ASC",
      [cid]
    );

    return res.json({
      rows,
      courses: courseRows.map((r) => r.course),
      years: yearRows.map((r) => r.graduation_year),
    });
  } catch (err) {
    return next(err);
  }
});

async function validateStudentInput(collegeId, body, excludeId = null) {
  const errors = [];
  const enrollment_no = String(body.enrollment_no || "").trim();
  const full_name = String(body.full_name || "").trim();
  const email = String(body.email || "").trim().toLowerCase();
  const course = String(body.course || "").trim();

  if (!enrollment_no) errors.push("Enrollment number is required.");
  if (!full_name) errors.push("Full name is required.");
  if (!email) errors.push("Email is required.");
  if (!course) errors.push("Course is required.");
  if (email && !EMAIL_RE.test(email)) errors.push("Email is not valid.");

  if (enrollment_no) {
    const dupEnr = await db.queryOne(
      "SELECT id FROM students WHERE college_id = ? AND enrollment_no = ?",
      [collegeId, enrollment_no]
    );
    if (dupEnr && dupEnr.id !== excludeId) {
      errors.push("A student with this enrollment number already exists.");
    }
  }
  if (email) {
    const dupEmail = await db.queryOne(
      "SELECT id FROM students WHERE LOWER(email) = ?",
      [email]
    );
    if (dupEmail && dupEmail.id !== excludeId) {
      errors.push("This email is already registered to another student.");
    }
  }

  return {
    errors,
    data: {
      enrollment_no,
      full_name,
      email,
      phone: String(body.phone || "").trim() || null,
      date_of_birth: parseIsoDate(body.date_of_birth),
      gender: String(body.gender || "").trim() || null,
      course,
      department: String(body.department || "").trim() || null,
      admission_year: /^\d+$/.test(String(body.admission_year || "")) ? Number(body.admission_year) : null,
      graduation_year: /^\d+$/.test(String(body.graduation_year || "")) ? Number(body.graduation_year) : null,
    },
  };
}

router.post("/students", async (req, res, next) => {
  try {
    const cid = req.authUser.id;
    const { errors, data } = await validateStudentInput(cid, req.body || {});
    if (errors.length) {
      return res.status(400).json({ errors, error: errors[0] });
    }

    const tempPw = genTempPassword();
    const pwHash = await bcrypt.hash(tempPw, 10);
    const now = db.utcNowSql();

    const result = await db.execute(
      `INSERT INTO students (
        college_id, enrollment_no, full_name, email, phone, date_of_birth,
        gender, course, department, admission_year, graduation_year,
        must_change_password, created_at, password_hash
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)`,
      [
        cid,
        data.enrollment_no,
        data.full_name,
        data.email,
        data.phone,
        data.date_of_birth,
        data.gender,
        data.course,
        data.department,
        data.admission_year,
        data.graduation_year,
        now,
        pwHash,
      ]
    );

    await sendEmail(
      data.email,
      "Your ITC student account",
      `Hello ${data.full_name},\n\n${req.authUser.name} created your ITC account.\n` +
        `Login email: ${data.email}\nTemporary password: ${tempPw}\n\n` +
        `Sign in at ${config.baseUrl}/student/login and change your password.`
    );

    return res.status(201).json({
      id: result.insertId,
      temp_password: tempPw,
      message: `Student added. Temporary password (shown once): ${tempPw}`,
    });
  } catch (err) {
    return next(err);
  }
});

router.get("/students/:id", async (req, res, next) => {
  try {
    const student = await ownStudent(req.authUser.id, req.params.id);
    if (!student) return res.status(404).json({ error: "Student not found." });

    const { password_hash, failed_logins, locked_until, ...safeStudent } = student;
    const certificates = await db.query(
      "SELECT * FROM certificates WHERE student_id = ? AND college_id = ? ORDER BY issue_date DESC, id DESC",
      [student.id, req.authUser.id]
    );
    return res.json({ student: safeStudent, certificates });
  } catch (err) {
    return next(err);
  }
});

router.put("/students/:id", async (req, res, next) => {
  try {
    const cid = req.authUser.id;
    const student = await ownStudent(cid, req.params.id);
    if (!student) return res.status(404).json({ error: "Student not found." });

    const { errors, data } = await validateStudentInput(cid, req.body || {}, student.id);
    if (errors.length) {
      return res.status(400).json({ errors, error: errors[0] });
    }

    await db.execute(
      `UPDATE students SET
        enrollment_no = ?, full_name = ?, email = ?, phone = ?, date_of_birth = ?,
        gender = ?, course = ?, department = ?, admission_year = ?, graduation_year = ?
       WHERE id = ? AND college_id = ?`,
      [
        data.enrollment_no,
        data.full_name,
        data.email,
        data.phone,
        data.date_of_birth,
        data.gender,
        data.course,
        data.department,
        data.admission_year,
        data.graduation_year,
        student.id,
        cid,
      ]
    );

    await certs.refreshStudentCertHashes(student.id);
    return res.json({ message: "Student details updated." });
  } catch (err) {
    return next(err);
  }
});

router.delete("/students/:id", async (req, res, next) => {
  try {
    const cid = req.authUser.id;
    const student = await ownStudent(cid, req.params.id);
    if (!student) return res.status(404).json({ error: "Student not found." });

    const studentCerts = await db.query(
      "SELECT file_stored_name FROM certificates WHERE student_id = ? AND college_id = ?",
      [student.id, cid]
    );
    for (const c of studentCerts) {
      removeUpload("certificates", c.file_stored_name);
    }

    await db.execute("DELETE FROM certificates WHERE student_id = ? AND college_id = ?", [
      student.id,
      cid,
    ]);
    await db.execute("DELETE FROM students WHERE id = ? AND college_id = ?", [student.id, cid]);
    return res.json({ message: `${student.full_name} and their certificates were deleted.` });
  } catch (err) {
    return next(err);
  }
});

router.post("/students/:id/reset-password", async (req, res, next) => {
  try {
    const cid = req.authUser.id;
    const student = await ownStudent(cid, req.params.id);
    if (!student) return res.status(404).json({ error: "Student not found." });

    const tempPw = genTempPassword();
    const hash = await bcrypt.hash(tempPw, 10);
    await db.execute(
      "UPDATE students SET password_hash = ?, must_change_password = 1 WHERE id = ? AND college_id = ?",
      [hash, student.id, cid]
    );
    await sendEmail(student.email, "ITC password reset", `Your new temporary ITC password is: ${tempPw}`);
    return res.json({
      temp_password: tempPw,
      message: `Password reset. Temporary password (shown once): ${tempPw}`,
    });
  } catch (err) {
    return next(err);
  }
});

// ---------------- Certificates ----------------
router.get("/certificates", async (req, res, next) => {
  try {
    const cid = req.authUser.id;
    const clauses = ["c.college_id = ?"];
    const params = [cid];

    const q = String(req.query.q || "").trim();
    if (q) {
      const like = `%${q}%`;
      clauses.push("(LOWER(c.certificate_id) LIKE LOWER(?) OR LOWER(c.title) LIKE LOWER(?) OR LOWER(s.full_name) LIKE LOWER(?) OR LOWER(s.enrollment_no) LIKE LOWER(?))");
      params.push(like, like, like, like);
    }

    const status = String(req.query.status || "").toUpperCase();
    if (["VALID", "REVOKED"].includes(status)) {
      clauses.push("c.status = ?");
      params.push(status);
    }

    const certType = String(req.query.type || "").trim();
    if (certType) {
      clauses.push("c.cert_type = ?");
      params.push(certType);
    }

    const rows = await db.query(
      `SELECT c.*, s.full_name AS student_name, s.enrollment_no
       FROM certificates c
       JOIN students s ON s.id = c.student_id
       WHERE ${clauses.join(" AND ")}
       ORDER BY c.created_at DESC, c.id DESC`,
      params
    );
    return res.json({ rows, types: CERT_TYPES });
  } catch (err) {
    return next(err);
  }
});

function validateCertInput(body, student) {
  const errors = [];
  const title = String(body.title || "").trim();
  const cert_type = String(body.cert_type || "").trim();
  const issue_date = parseIsoDate(body.issue_date);
  const todayStr = new Date().toISOString().slice(0, 10);

  if (!title) errors.push("Certificate title is required.");
  if (!CERT_TYPES.includes(cert_type)) errors.push("Choose a valid certificate type.");
  if (!issue_date) {
    errors.push("A valid issue date is required.");
  } else if (issue_date > todayStr) {
    errors.push("Issue date cannot be in the future.");
  }

  return {
    errors,
    data: {
      title,
      cert_type,
      issue_date,
      course: String(body.course || student.course || "").trim(),
      grade: String(body.grade || "").trim() || null,
      remarks: String(body.remarks || "").trim() || null,
    },
  };
}

router.post("/certificates", upload.single("file"), async (req, res, next) => {
  let savedFile = null;
  try {
    const cid = req.authUser.id;
    const studentId = Number(req.body?.student_id);
    const student = await ownStudent(cid, studentId);
    if (!student) {
      return res.status(400).json({ error: "Select a student from your institution." });
    }

    const { errors, data } = validateCertInput(req.body || {}, student);
    if (!errors.length && req.file) {
      try {
        savedFile = saveUpload(req.file, "certificates");
      } catch (err) {
        if (err instanceof UploadError) {
          errors.push(err.message);
        } else {
          throw err;
        }
      }
    }

    if (errors.length) {
      if (savedFile) removeUpload("certificates", savedFile.storedName);
      return res.status(400).json({ errors, error: errors[0] });
    }

    const certificateId = await certs.newCertificateId();
    const integrityHash = certs.computeIntegrityHash({
      certificate_id: certificateId,
      college_code: req.authUser.code,
      enrollment_no: student.enrollment_no,
      student_name: student.full_name,
      title: data.title,
      cert_type: data.cert_type,
      course: data.course,
      grade: data.grade,
      issue_date: data.issue_date,
      file_sha256: savedFile?.sha256 || "",
    });

    const now = db.utcNowSql();
    const result = await db.execute(
      `INSERT INTO certificates (
        certificate_id, college_id, student_id, title, cert_type, course, grade,
        issue_date, remarks, status, file_original_name, file_stored_name, file_sha256,
        integrity_hash, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'VALID', ?, ?, ?, ?, ?, ?)`,
      [
        certificateId,
        cid,
        student.id,
        data.title,
        data.cert_type,
        data.course,
        data.grade,
        data.issue_date,
        data.remarks,
        savedFile?.originalName || null,
        savedFile?.storedName || null,
        savedFile?.sha256 || null,
        integrityHash,
        now,
        now,
      ]
    );

    await sendEmail(
      student.email,
      "New certificate issued",
      `Hello ${student.full_name},\n\nA certificate (${data.title}) was issued to you by ${req.authUser.name}.\n` +
        `Certificate ID: ${certificateId}\nVerify: ${certs.verificationUrl(certificateId)}`
    );

    return res.status(201).json({
      id: result.insertId,
      certificate_id: certificateId,
      message: `Certificate issued: ${certificateId}`,
    });
  } catch (err) {
    if (savedFile) removeUpload("certificates", savedFile.storedName);
    return next(err);
  }
});

router.get("/certificates/:id", async (req, res, next) => {
  try {
    const cert = await ownCert(req.authUser.id, req.params.id);
    if (!cert) return res.status(404).json({ error: "Certificate not found." });
    return res.json({ cert, types: CERT_TYPES });
  } catch (err) {
    return next(err);
  }
});

router.put("/certificates/:id", upload.single("file"), async (req, res, next) => {
  let savedFile = null;
  try {
    const cid = req.authUser.id;
    const cert = await ownCert(cid, req.params.id);
    if (!cert) return res.status(404).json({ error: "Certificate not found." });

    const { errors, data } = validateCertInput(req.body || {}, { course: cert.course });
    const oldStored = cert.file_stored_name;

    if (!errors.length && req.file) {
      try {
        savedFile = saveUpload(req.file, "certificates");
      } catch (err) {
        if (err instanceof UploadError) {
          errors.push(err.message);
        } else {
          throw err;
        }
      }
    }

    if (errors.length) {
      if (savedFile) removeUpload("certificates", savedFile.storedName);
      return res.status(400).json({ errors, error: errors[0] });
    }

    const fileOrig = savedFile ? savedFile.originalName : cert.file_original_name;
    const fileStored = savedFile ? savedFile.storedName : cert.file_stored_name;
    const fileSha = savedFile ? savedFile.sha256 : cert.file_sha256;

    const integrityHash = certs.computeIntegrityHash({
      certificate_id: cert.certificate_id,
      college_code: cert.college_code,
      enrollment_no: cert.enrollment_no,
      student_name: cert.student_name,
      title: data.title,
      cert_type: data.cert_type,
      course: data.course,
      grade: data.grade,
      issue_date: data.issue_date,
      file_sha256: fileSha || "",
    });

    const now = db.utcNowSql();
    await db.execute(
      `UPDATE certificates SET
        title = ?, cert_type = ?, course = ?, grade = ?, issue_date = ?, remarks = ?,
        file_original_name = ?, file_stored_name = ?, file_sha256 = ?,
        integrity_hash = ?, updated_at = ?
       WHERE id = ? AND college_id = ?`,
      [
        data.title,
        data.cert_type,
        data.course,
        data.grade,
        data.issue_date,
        data.remarks,
        fileOrig,
        fileStored,
        fileSha,
        integrityHash,
        now,
        cert.id,
        cid,
      ]
    );

    if (savedFile && oldStored) {
      removeUpload("certificates", oldStored);
    }

    return res.json({
      message: "Certificate record updated and integrity hash re-sealed.",
    });
  } catch (err) {
    if (savedFile) removeUpload("certificates", savedFile.storedName);
    return next(err);
  }
});

router.post("/certificates/:id/revoke", async (req, res, next) => {
  try {
    const cid = req.authUser.id;
    const cert = await ownCert(cid, req.params.id);
    if (!cert) return res.status(404).json({ error: "Certificate not found." });

    const now = db.utcNowSql();
    if (cert.status === "REVOKED") {
      await db.execute(
        "UPDATE certificates SET status = 'VALID', revoked_reason = NULL, updated_at = ? WHERE id = ? AND college_id = ?",
        [now, cert.id, cid]
      );
      return res.json({ status: "VALID", message: "Certificate reinstated." });
    }

    const reason = String(req.body?.reason || "").trim();
    if (!reason) {
      return res.status(400).json({ error: "Give a reason to revoke a certificate." });
    }
    await db.execute(
      "UPDATE certificates SET status = 'REVOKED', revoked_reason = ?, updated_at = ? WHERE id = ? AND college_id = ?",
      [reason, now, cert.id, cid]
    );
    return res.json({ status: "REVOKED", message: "Certificate revoked." });
  } catch (err) {
    return next(err);
  }
});

router.delete("/certificates/:id", async (req, res, next) => {
  try {
    const cid = req.authUser.id;
    const cert = await ownCert(cid, req.params.id);
    if (!cert) return res.status(404).json({ error: "Certificate not found." });

    removeUpload("certificates", cert.file_stored_name);
    await db.execute("DELETE FROM certificates WHERE id = ? AND college_id = ?", [cert.id, cid]);
    return res.json({ message: "Certificate deleted." });
  } catch (err) {
    return next(err);
  }
});

router.get("/certificates/:id/pdf", async (req, res, next) => {
  try {
    const cert = await ownCert(req.authUser.id, req.params.id);
    if (!cert) return res.status(404).json({ error: "Certificate not found." });
    const pdf = await certs.generatePdfBuffer(cert);
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="${cert.certificate_id}.pdf"`);
    return res.send(pdf);
  } catch (err) {
    return next(err);
  }
});

router.get("/certificates/:id/file", async (req, res, next) => {
  try {
    const cert = await ownCert(req.authUser.id, req.params.id);
    if (!cert || !cert.file_stored_name) {
      return res.status(404).json({ error: "Uploaded file not found." });
    }
    const fullPath = uploadPath("certificates", cert.file_stored_name);
    if (!fs.existsSync(fullPath)) {
      return res.status(404).json({ error: "Stored file missing." });
    }
    return res.download(fullPath, cert.file_original_name || "certificate");
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
