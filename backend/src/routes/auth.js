const express = require("express");
const bcrypt = require("bcryptjs");
const multer = require("multer");
const config = require("../config");
const db = require("../db/sql");
const {
  isLocked,
  registerFailure,
  registerSuccess,
  passwordProblems,
} = require("../middleware/security");
const { saveUpload, removeUpload, UploadError } = require("../services/files");
const { sendEmail } = require("../services/mailer");

const router = express.Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: config.maxUploadBytes },
});

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const PHONE_RE = /^[0-9+\-\s]{7,15}$/;

function sanitizeUser(role, user) {
  if (!user) return null;
  if (role === "admin") {
    return {
      id: user.id,
      role: "admin",
      login_id: user.login_id,
      full_name: user.full_name,
      email: user.email,
      created_at: user.created_at,
    };
  }
  if (role === "college") {
    return {
      id: user.id,
      role: "college",
      name: user.name,
      code: user.code,
      university: user.university,
      email: user.email,
      admin_username: user.admin_username,
      status: user.status,
    };
  }
  return {
    id: user.id,
    role: "student",
    college_id: user.college_id,
    enrollment_no: user.enrollment_no,
    full_name: user.full_name,
    email: user.email,
    course: user.course,
    must_change_password: Boolean(user.must_change_password),
  };
}

async function handleLogin(req, res, { table, findUser, role, extraCheck }) {
  const ident = String(req.body.identifier || "").trim();
  const password = String(req.body.password || "");
  if (!ident || !password) {
    return res.status(400).json({ error: "Identifier and password are required." });
  }

  const user = await findUser(ident);
  if (user && isLocked(user)) {
    return res.status(429).json({
      error: "Too many failed attempts. Try again in a few minutes.",
    });
  }

  if (user && (await bcrypt.compare(password, user.password_hash))) {
    if (extraCheck) {
      const checkErr = extraCheck(user);
      if (checkErr) {
        return res.status(403).json({ error: checkErr });
      }
    }
    await registerSuccess(table, user.id);
    req.session.role = role;
    req.session.uid = user.id;
    return res.json({ user: sanitizeUser(role, user) });
  }

  if (user) {
    await registerFailure(table, user);
  }
  return res.status(401).json({ error: "Invalid credentials." });
}

router.get("/me", (req, res) => {
  if (!req.authRole || !req.authUser) {
    return res.json({ user: null });
  }
  return res.json({ user: sanitizeUser(req.authRole, req.authUser) });
});

router.post("/admin/login", async (req, res, next) => {
  try {
    return await handleLogin(req, res, {
      table: "platform_admins",
      role: "admin",
      findUser: (ident) =>
        db.queryOne("SELECT * FROM platform_admins WHERE login_id = ?", [ident]),
    });
  } catch (err) {
    return next(err);
  }
});

router.post("/college/login", async (req, res, next) => {
  try {
    return await handleLogin(req, res, {
      table: "colleges",
      role: "college",
      findUser: (ident) =>
        db.queryOne("SELECT * FROM colleges WHERE admin_username = ?", [ident]),
      extraCheck: (c) => {
        if (c.status === "PENDING") {
          return "Your application is still under review by the platform administrator.";
        }
        if (c.status === "REJECTED") {
          return (
            "Your application was rejected. " +
            (c.review_remarks || "") +
            " You may re-apply from the registration page."
          );
        }
        return null;
      },
    });
  } catch (err) {
    return next(err);
  }
});

router.post("/student/login", async (req, res, next) => {
  try {
    return await handleLogin(req, res, {
      table: "students",
      role: "student",
      findUser: (ident) =>
        db.queryOne("SELECT * FROM students WHERE LOWER(email) = LOWER(?)", [ident]),
    });
  } catch (err) {
    return next(err);
  }
});

router.post("/logout", (req, res) => {
  req.session.destroy(() => {
    res.json({ message: "You have been signed out." });
  });
});

router.post(
  "/college/register",
  upload.fields([
    { name: "identity_doc", maxCount: 1 },
    { name: "accreditation_doc", maxCount: 1 },
    { name: "extra_doc", maxCount: 1 },
  ]),
  async (req, res, next) => {
    const savedFiles = [];
    try {
      const f = req.body || {};
      const errors = [];
      const required = [
        "name",
        "code",
        "university",
        "address",
        "state",
        "district",
        "email",
        "phone",
        "principal_name",
        "recognition_details",
        "admin_username",
        "password",
      ];

      for (const k of required) {
        if (!String(f[k] || "").trim()) {
          errors.push(`${k.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())} is required.`);
        }
      }

      const email = String(f.email || "").trim();
      const phone = String(f.phone || "").trim();
      if (email && !EMAIL_RE.test(email)) errors.push("Official email is not valid.");
      if (phone && !PHONE_RE.test(phone)) errors.push("Phone number is not valid.");
      if (f.password !== f.confirm_password) errors.push("Passwords do not match.");

      const probs = passwordProblems(String(f.password || ""));
      if (probs.length) {
        errors.push(`Password needs ${probs.join(" and ")}.`);
      }

      const code = String(f.code || "").trim().toUpperCase();
      const uname = String(f.admin_username || "").trim();

      if (code) {
        const dupCode = await db.queryOne("SELECT id FROM colleges WHERE code = ?", [code]);
        if (dupCode) errors.push("A college with this code is already registered.");
      }
      if (uname) {
        const dupUser = await db.queryOne(
          "SELECT id FROM colleges WHERE admin_username = ?",
          [uname]
        );
        if (dupUser) errors.push("This administrator username is taken.");
      }

      const idFile = req.files?.identity_doc?.[0];
      const accFile = req.files?.accreditation_doc?.[0];
      const extraFile = req.files?.extra_doc?.[0];
      if (!idFile || !accFile) {
        errors.push("Both an identity proof and an accreditation/recognition proof must be uploaded.");
      }

      if (!errors.length) {
        try {
          const toSave = [
            ["Institutional identity proof", idFile],
            ["Accreditation / recognition proof", accFile],
          ];
          if (extraFile) toSave.push(["Additional document", extraFile]);
          for (const [label, fileObj] of toSave) {
            const info = saveUpload(fileObj, "college_docs");
            savedFiles.push({ label, ...info });
          }
        } catch (err) {
          if (err instanceof UploadError) {
            errors.push(err.message);
          } else {
            throw err;
          }
        }
      }

      if (errors.length) {
        for (const sf of savedFiles) removeUpload("college_docs", sf.storedName);
        return res.status(400).json({ errors, error: errors[0] });
      }

      const now = db.utcNowSql();
      const pwHash = await bcrypt.hash(String(f.password), 10);
      const result = await db.execute(
        `INSERT INTO colleges (
          name, code, university, address, state, district, email, phone,
          principal_name, recognition_details, admin_username, status,
          created_at, password_hash
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'PENDING', ?, ?)`,
        [
          String(f.name).trim(),
          code,
          String(f.university).trim(),
          String(f.address).trim(),
          String(f.state).trim(),
          String(f.district).trim(),
          email,
          phone,
          String(f.principal_name).trim(),
          String(f.recognition_details).trim(),
          uname,
          now,
          pwHash,
        ]
      );
      const collegeId = result.insertId;

      for (const sf of savedFiles) {
        await db.execute(
          "INSERT INTO college_documents (college_id, doc_type, original_name, stored_name, sha256, uploaded_at) VALUES (?, ?, ?, ?, ?, ?)",
          [collegeId, sf.label, sf.originalName, sf.storedName, sf.sha256, now]
        );
      }

      await db.execute(
        "INSERT INTO application_history (college_id, action, remarks, actor, created_at) VALUES (?, 'SUBMITTED', 'Application submitted for review.', ?, ?)",
        [collegeId, uname, now]
      );

      await sendEmail(
        email,
        "ITC application received",
        `Dear ${String(f.principal_name).trim()},\n\nWe have received the registration application for ${String(
          f.name
        ).trim()}. The platform administrator will review it shortly.\n\n- ITC`
      );

      return res.status(201).json({
        message: "Application submitted. You can sign in once the platform administrator approves it.",
      });
    } catch (err) {
      for (const sf of savedFiles) removeUpload("college_docs", sf.storedName);
      return next(err);
    }
  }
);

module.exports = router;
