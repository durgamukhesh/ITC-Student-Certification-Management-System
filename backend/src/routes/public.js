const express = require("express");
const multer = require("multer");
const config = require("../config");
const db = require("../db/sql");
const certs = require("../services/certs");
const { sha256Buffer } = require("../services/files");

const router = express.Router();

// Public directory of approved colleges for the ITC national connection map.
router.get("/api/public/colleges/map", async (req, res, next) => {
  try {
    const colleges = await db.query(
      `SELECT id, name, state, district
       FROM colleges
       WHERE status = 'APPROVED'
       ORDER BY state ASC, district ASC, name ASC`
    );
    return res.json({ colleges, count: colleges.length });
  } catch (err) {
    return next(err);
  }
});

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: config.maxUploadBytes },
});

async function logVerification(queried, certIdPk, result, method, ip) {
  await db.execute(
    "INSERT INTO verification_logs (certificate_id_queried, certificate_pk, result, method, ip_address, created_at) VALUES (?, ?, ?, ?, ?, ?)",
    [String(queried || "").slice(0, 60), certIdPk || null, result, method, ip || null, db.utcNowSql()]
  );
}

function serializeVerifiedCert(cert) {
  return {
    certificate_id: cert.certificate_id,
    status: cert.status,
    student_name: cert.student_name,
    enrollment_no: cert.enrollment_no,
    title: cert.title,
    cert_type: cert.cert_type,
    course: cert.course,
    grade: cert.grade,
    issue_date: certs.normalizeDateStr(cert.issue_date),
    institution: cert.college_name,
    college_code: cert.college_code,
    university: cert.university,
    revoked_reason: cert.status === "REVOKED" ? cert.revoked_reason : null,
    integrity_hash: cert.integrity_hash,
  };
}

// Public interactive verification by ID or QR
router.get("/api/public/verify/:certificateId", async (req, res, next) => {
  try {
    const cid = String(req.params.certificateId || "").trim().toUpperCase();
    const method = req.query.m === "ID" ? "ID" : "QR";
    const cert = await certs.getFullCertificateBy("c.certificate_id = ?", cid);

    if (!cert) {
      await logVerification(cid, null, "NOT_FOUND", method, req.ip);
      return res.status(404).json({
        certificate_id: cid,
        result: "NOT_FOUND",
        valid: false,
        detail: "No certificate with this ID exists on the ITC platform. It may be fake.",
        cert: null,
      });
    }

    const { result, detail } = certs.verifyCertificateRow(cert);
    await logVerification(cid, cert.id, result, method, req.ip);

    return res.json({
      certificate_id: cert.certificate_id,
      result,
      valid: result === "AUTHENTIC",
      detail,
      cert: serializeVerifiedCert(cert),
    });
  } catch (err) {
    return next(err);
  }
});

// Public verification by uploading certificate file (SHA-256 match)
router.post("/api/public/verify/file", upload.single("file"), async (req, res, next) => {
  try {
    if (!req.file || !req.file.buffer || !req.file.buffer.length) {
      return res.status(400).json({ error: "Choose a file to check." });
    }
    const digest = sha256Buffer(req.file.buffer);
    const cert = await certs.getFullCertificateBy("c.file_sha256 = ?", digest);

    if (!cert) {
      await logVerification("FILE:" + digest.slice(0, 16), null, "NOT_FOUND", "FILE", req.ip);
      return res.status(404).json({
        result: "NOT_FOUND",
        valid: false,
        file_hash: digest,
        detail: "This file does not match any certificate registered on the platform.",
        cert: null,
      });
    }

    const { result, detail } = certs.verifyCertificateRow(cert);
    await logVerification(cert.certificate_id, cert.id, result, "FILE", req.ip);

    return res.json({
      result,
      valid: result === "AUTHENTIC",
      file_hash: digest,
      detail,
      cert: serializeVerifiedCert(cert),
    });
  } catch (err) {
    return next(err);
  }
});

// Public JSON API (/api/v1/verify/:certificateId)
router.get("/api/v1/verify/:certificateId", async (req, res, next) => {
  try {
    const cid = String(req.params.certificateId || "").trim().toUpperCase();
    const cert = await certs.getFullCertificateBy("c.certificate_id = ?", cid);

    if (!cert) {
      await logVerification(cid, null, "NOT_FOUND", "API", req.ip);
      return res.status(404).json({
        certificate_id: cid,
        result: "NOT_FOUND",
        valid: false,
      });
    }

    const { result, detail } = certs.verifyCertificateRow(cert);
    await logVerification(cid, cert.id, result, "API", req.ip);

    return res.json({
      certificate_id: cert.certificate_id,
      result,
      valid: result === "AUTHENTIC",
      detail,
      student_name: cert.student_name,
      enrollment_no: cert.enrollment_no,
      title: cert.title,
      type: cert.cert_type,
      course: cert.course,
      grade: cert.grade,
      issue_date: certs.normalizeDateStr(cert.issue_date),
      institution: cert.college_name,
      college_code: cert.college_code,
      integrity_hash: cert.integrity_hash,
    });
  } catch (err) {
    return next(err);
  }
});

// QR Code image endpoint
router.get("/api/qr/:certificateId.png", async (req, res, next) => {
  try {
    const cid = String(req.params.certificateId || "").trim().toUpperCase();
    const cert = await db.queryOne(
      "SELECT certificate_id FROM certificates WHERE certificate_id = ?",
      [cid]
    );
    if (!cert) {
      return res.status(404).json({ error: "Certificate not found." });
    }
    const png = await certs.qrPngBuffer(cert.certificate_id);
    res.setHeader("Content-Type", "image/png");
    return res.send(png);
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
