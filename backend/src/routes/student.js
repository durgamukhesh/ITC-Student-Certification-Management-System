const fs = require("fs");
const express = require("express");
const bcrypt = require("bcryptjs");
const db = require("../db/sql");
const { requireRole, passwordProblems } = require("../middleware/security");
const certs = require("../services/certs");
const { uploadPath } = require("../services/files");

const router = express.Router();
router.use(requireRole("student"));

async function ownCert(studentId, cid) {
  return db.queryOne(
    `SELECT c.*,
            s.enrollment_no, s.full_name AS student_name, s.email AS student_email,
            col.name AS college_name, col.code AS college_code, col.university,
            col.principal_name, col.status AS college_status
     FROM certificates c
     JOIN students s ON s.id = c.student_id
     JOIN colleges col ON col.id = c.college_id
     WHERE c.id = ? AND c.student_id = ?`,
    [Number(cid), studentId]
  );
}

router.get("/dashboard", async (req, res, next) => {
  try {
    const rows = await db.query(
      `SELECT c.*, col.name AS college_name
       FROM certificates c
       JOIN colleges col ON col.id = c.college_id
       WHERE c.student_id = ?
       ORDER BY c.issue_date DESC, c.id DESC`,
      [req.authUser.id]
    );
    return res.json({
      student: {
        id: req.authUser.id,
        full_name: req.authUser.full_name,
        enrollment_no: req.authUser.enrollment_no,
        course: req.authUser.course,
        must_change_password: Boolean(req.authUser.must_change_password),
      },
      rows,
    });
  } catch (err) {
    return next(err);
  }
});

router.get("/certificates/:id", async (req, res, next) => {
  try {
    const cert = await ownCert(req.authUser.id, req.params.id);
    if (!cert) return res.status(404).json({ error: "Certificate not found." });
    const { result, detail } = certs.verifyCertificateRow(cert);
    return res.json({ cert, result, detail });
  } catch (err) {
    return next(err);
  }
});

router.get("/certificates/:id/pdf", async (req, res, next) => {
  try {
    const cert = await ownCert(req.authUser.id, req.params.id);
    if (!cert) return res.status(404).json({ error: "Certificate not found." });
    if (cert.status === "REVOKED") {
      return res.status(403).json({ error: "Revoked certificates cannot be downloaded." });
    }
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
    if (!cert || !cert.file_stored_name || cert.status === "REVOKED") {
      return res.status(404).json({ error: "File unavailable." });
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

router.get("/profile", async (req, res, next) => {
  try {
    const s = req.authUser;
    const college = await db.queryOne("SELECT name, code, university FROM colleges WHERE id = ?", [
      s.college_id,
    ]);
    return res.json({
      student: {
        id: s.id,
        enrollment_no: s.enrollment_no,
        full_name: s.full_name,
        email: s.email,
        phone: s.phone,
        date_of_birth: s.date_of_birth,
        gender: s.gender,
        course: s.course,
        department: s.department,
        admission_year: s.admission_year,
        graduation_year: s.graduation_year,
        must_change_password: Boolean(s.must_change_password),
        college_name: college?.name || "",
      },
    });
  } catch (err) {
    return next(err);
  }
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
    await db.execute(
      "UPDATE students SET password_hash = ?, must_change_password = 0 WHERE id = ?",
      [hash, req.authUser.id]
    );
    return res.json({ message: "Password updated." });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
