const express = require("express");
const fs = require("fs");
const bcrypt = require("bcryptjs");
const db = require("../db/sql");
const { requireRole, passwordProblems } = require("../middleware/security");
const { uploadPath } = require("../services/files");
const { sendEmail } = require("../services/mailer");

const router = express.Router();

async function getStats() {
  const count = async (sql, params = []) => {
    const row = await db.queryOne(sql, params);
    return Number(row?.cnt || 0);
  };

  return {
    colleges: await count("SELECT COUNT(*) AS cnt FROM colleges"),
    approved: await count("SELECT COUNT(*) AS cnt FROM colleges WHERE status = 'APPROVED'"),
    pending: await count("SELECT COUNT(*) AS cnt FROM colleges WHERE status = 'PENDING'"),
    rejected: await count("SELECT COUNT(*) AS cnt FROM colleges WHERE status = 'REJECTED'"),
    students: await count("SELECT COUNT(*) AS cnt FROM students"),
    certificates: await count("SELECT COUNT(*) AS cnt FROM certificates"),
    revoked: await count("SELECT COUNT(*) AS cnt FROM certificates WHERE status = 'REVOKED'"),
    verifications: await count("SELECT COUNT(*) AS cnt FROM verification_logs"),
    v_authentic: await count("SELECT COUNT(*) AS cnt FROM verification_logs WHERE result = 'AUTHENTIC'"),
    v_tampered: await count("SELECT COUNT(*) AS cnt FROM verification_logs WHERE result = 'TAMPERED'"),
    v_revoked: await count("SELECT COUNT(*) AS cnt FROM verification_logs WHERE result = 'REVOKED'"),
    v_notfound: await count("SELECT COUNT(*) AS cnt FROM verification_logs WHERE result = 'NOT_FOUND'"),
  };
}

router.get("/api/v1/stats", async (req, res, next) => {
  try {
    if (req.authRole !== "admin" || !req.authUser) {
      return res.status(401).json({ error: "Administrator authentication required." });
    }
    return res.json(await getStats());
  } catch (err) {
    return next(err);
  }
});

router.use("/api/admin", requireRole("admin"));

router.get("/api/admin/dashboard", async (req, res, next) => {
  try {
    const s = await getStats();
    const pending = await db.query(
      "SELECT id, name, code, created_at FROM colleges WHERE status = 'PENDING' ORDER BY created_at DESC LIMIT 5"
    );
    const recent = await db.query(
      "SELECT id, certificate_id_queried, result, method, ip_address, created_at FROM verification_logs ORDER BY created_at DESC LIMIT 8"
    );
    return res.json({ stats: s, pending, recent });
  } catch (err) {
    return next(err);
  }
});

router.get("/api/admin/colleges", async (req, res, next) => {
  try {
    const clauses = [];
    const params = [];

    const status = String(req.query.status || "").toUpperCase();
    if (["PENDING", "APPROVED", "REJECTED"].includes(status)) {
      clauses.push("status = ?");
      params.push(status);
    }

    const q = String(req.query.q || "").trim();
    if (q) {
      const like = `%${q}%`;
      clauses.push("(LOWER(name) LIKE LOWER(?) OR LOWER(code) LIKE LOWER(?) OR LOWER(university) LIKE LOWER(?) OR LOWER(email) LIKE LOWER(?))");
      params.push(like, like, like, like);
    }

    for (const field of ["state", "district"]) {
      const val = String(req.query[field] || "").trim();
      if (val) {
        clauses.push(`LOWER(${field}) LIKE LOWER(?)`);
        params.push(`%${val}%`);
      }
    }

    const whereSql = clauses.length ? `WHERE ${clauses.join(" AND ")}` : "";
    const rows = await db.query(
      `SELECT id, name, code, university, state, district, email, status, created_at
       FROM colleges ${whereSql} ORDER BY created_at DESC`,
      params
    );
    return res.json({ rows });
  } catch (err) {
    return next(err);
  }
});

router.get("/api/admin/colleges/:id", async (req, res, next) => {
  try {
    const cid = Number(req.params.id);
    const college = await db.queryOne(
      `SELECT id, name, code, university, address, state, district, email, phone,
              principal_name, recognition_details, admin_username, status,
              review_remarks, reviewed_at, reviewed_by, created_at
       FROM colleges WHERE id = ?`,
      [cid]
    );
    if (!college) return res.status(404).json({ error: "College not found." });

    const documents = await db.query(
      "SELECT id, doc_type, original_name, sha256, uploaded_at FROM college_documents WHERE college_id = ? ORDER BY id ASC",
      [cid]
    );
    const history = await db.query(
      "SELECT id, action, remarks, actor, created_at FROM application_history WHERE college_id = ? ORDER BY created_at DESC, id DESC",
      [cid]
    );
    const sCount = await db.queryOne("SELECT COUNT(*) AS cnt FROM students WHERE college_id = ?", [cid]);
    const cCount = await db.queryOne("SELECT COUNT(*) AS cnt FROM certificates WHERE college_id = ?", [cid]);

    return res.json({
      college,
      documents,
      history,
      n_students: Number(sCount?.cnt || 0),
      n_certs: Number(cCount?.cnt || 0),
    });
  } catch (err) {
    return next(err);
  }
});

router.get("/api/admin/documents/:id", async (req, res, next) => {
  try {
    const did = Number(req.params.id);
    const doc = await db.queryOne("SELECT * FROM college_documents WHERE id = ?", [did]);
    if (!doc) return res.status(404).json({ error: "Document not found." });

    const fullPath = uploadPath("college_docs", doc.stored_name);
    if (!fs.existsSync(fullPath)) {
      return res.status(404).json({ error: "Stored document file missing." });
    }
    if (req.query.dl === "1") {
      return res.download(fullPath, doc.original_name);
    }
    return res.sendFile(fullPath);
  } catch (err) {
    return next(err);
  }
});

async function reviewCollege(req, res, decision) {
  const cid = Number(req.params.id);
  const college = await db.queryOne("SELECT * FROM colleges WHERE id = ?", [cid]);
  if (!college) return res.status(404).json({ error: "College not found." });

  const remarks = String(req.body.remarks || "").trim();
  if (decision === "REJECTED" && !remarks) {
    return res.status(400).json({ error: "Please give a reason when rejecting an application." });
  }
  if (college.status === decision) {
    return res.json({ message: `Application is already ${decision.toLowerCase()}.`, status: college.status });
  }

  const now = db.utcNowSql();
  await db.execute(
    "UPDATE colleges SET status = ?, review_remarks = ?, reviewed_at = ?, reviewed_by = ? WHERE id = ?",
    [decision, remarks || null, now, req.authUser.id, cid]
  );
  await db.execute(
    "INSERT INTO application_history (college_id, action, remarks, actor, created_at) VALUES (?, ?, ?, ?, ?)",
    [cid, decision, remarks || null, req.authUser.login_id, now]
  );

  const verb = decision === "APPROVED" ? "approved" : "rejected";
  await sendEmail(
    college.email,
    `ITC application ${verb}`,
    `Dear ${college.principal_name},\n\nYour institution's application (${college.name}) has been ${verb}.` +
      (remarks ? `\n\nRemarks: ${remarks}` : "") +
      "\n\n- ITC Platform Administration"
  );

  return res.json({ message: `${college.name} has been ${verb}.`, status: decision });
}

router.post("/api/admin/colleges/:id/approve", async (req, res, next) => {
  try {
    return await reviewCollege(req, res, "APPROVED");
  } catch (err) {
    return next(err);
  }
});

router.post("/api/admin/colleges/:id/reject", async (req, res, next) => {
  try {
    return await reviewCollege(req, res, "REJECTED");
  } catch (err) {
    return next(err);
  }
});

router.get("/api/admin/history", async (req, res, next) => {
  try {
    const action = String(req.query.action || "").toUpperCase();
    const params = [];
    let where = "";
    if (["SUBMITTED", "APPROVED", "REJECTED"].includes(action)) {
      where = "WHERE h.action = ?";
      params.push(action);
    }
    const rows = await db.query(
      `SELECT h.*, c.name AS college_name
       FROM application_history h
       JOIN colleges c ON c.id = h.college_id
       ${where}
       ORDER BY h.created_at DESC, h.id DESC
       LIMIT 500`,
      params
    );
    return res.json({ rows });
  } catch (err) {
    return next(err);
  }
});

router.get("/api/admin/verifications", async (req, res, next) => {
  try {
    const result = String(req.query.result || "").toUpperCase();
    const params = [];
    let where = "";
    if (["AUTHENTIC", "TAMPERED", "REVOKED", "NOT_FOUND"].includes(result)) {
      where = "WHERE result = ?";
      params.push(result);
    }
    const rows = await db.query(
      `SELECT * FROM verification_logs ${where} ORDER BY created_at DESC, id DESC LIMIT 300`,
      params
    );
    return res.json({ rows, stats: await getStats() });
  } catch (err) {
    return next(err);
  }
});

router.post("/api/admin/profile/password", async (req, res, next) => {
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
    const newHash = await bcrypt.hash(new_password, 10);
    await db.execute("UPDATE platform_admins SET password_hash = ? WHERE id = ?", [
      newHash,
      req.authUser.id,
    ]);
    return res.json({ message: "Password updated." });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
