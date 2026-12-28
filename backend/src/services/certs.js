const crypto = require("crypto");
const fs = require("fs");
const QRCode = require("qrcode");
const PDFDocument = require("pdfkit");
const config = require("../config");
const db = require("../db/sql");
const { uploadPath, sha256Buffer } = require("./files");

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

async function newCertificateId() {
  const year = new Date().getFullYear();
  while (true) {
    let suffix = "";
    const bytes = crypto.randomBytes(8);
    for (let i = 0; i < 8; i++) {
      suffix += ALPHABET[bytes[i] % ALPHABET.length];
    }
    const cid = `ITC-${year}-${suffix}`;
    const exists = await db.queryOne(
      "SELECT id FROM certificates WHERE certificate_id = ?",
      [cid]
    );
    if (!exists) return cid;
  }
}

function normalizeDateStr(val) {
  if (!val) return "";
  if (val instanceof Date) return val.toISOString().slice(0, 10);
  return String(val).slice(0, 10);
}

function computeIntegrityHash(record) {
  const parts = [
    record.certificate_id,
    String(record.college_code),
    String(record.enrollment_no),
    String(record.student_name || "").trim(),
    String(record.title || "").trim(),
    record.cert_type,
    String(record.course || "").trim(),
    String(record.grade || "").trim(),
    normalizeDateStr(record.issue_date),
    record.file_sha256 || "",
  ];
  return crypto.createHash("sha256").update(parts.join("\x1f"), "utf8").digest("hex");
}

function verificationUrl(certificateId) {
  return `${config.baseUrl}/verify/${certificateId}`;
}

async function qrPngBuffer(certificateId) {
  return QRCode.toBuffer(verificationUrl(certificateId), {
    type: "png",
    width: 240,
    margin: 2,
  });
}

async function generatePdfBuffer(certRow) {
  const qrBuffer = await qrPngBuffer(certRow.certificate_id);

  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: "A4",
      layout: "landscape",
      margin: 0,
    });
    const chunks = [];
    doc.on("data", (chunk) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    const w = doc.page.width;
    const h = doc.page.height;
    const blue = "#0b3d91";
    const light = "#e8f0fe";

    // Background & double border
    doc.rect(0, 0, w, h).fill(light);
    doc.rect(25, 25, w - 50, h - 50).fill("#ffffff");
    doc.lineWidth(4).strokeColor(blue).rect(35, 35, w - 70, h - 70).stroke();
    doc.lineWidth(1).strokeColor(blue).rect(45, 45, w - 90, h - 90).stroke();

    // Header
    doc.fillColor(blue).font("Helvetica-Bold").fontSize(14);
    doc.text("ITC  -  INSTITUTE TRANSFER CERTIFICATES", 0, 68, { align: "center", width: w });

    doc.fontSize(26);
    doc.text(String(certRow.college_name || "").toUpperCase().slice(0, 60), 60, 102, {
      align: "center",
      width: w - 120,
    });

    doc.fillColor("#333333").font("Helvetica").fontSize(12);
    doc.text(`Affiliated to ${certRow.university}`, 60, 138, {
      align: "center",
      width: w - 120,
    });

    // Title & Student Details
    doc.fillColor(blue).font("Helvetica-Bold").fontSize(21);
    doc.text(String(certRow.title || "").slice(0, 70), 60, 182, {
      align: "center",
      width: w - 120,
    });

    doc.fillColor("#222222").font("Helvetica").fontSize(14);
    doc.text("This is to certify that", 0, 224, { align: "center", width: w });

    doc.font("Helvetica-Bold").fontSize(24);
    doc.text(certRow.student_name, 60, 250, { align: "center", width: w - 120 });

    doc.font("Helvetica").fontSize(13);
    doc.text(
      `Enrollment No: ${certRow.enrollment_no}   |   Course: ${certRow.course}`,
      60,
      290,
      { align: "center", width: w - 120 }
    );

    let nextY = 314;
    if (certRow.grade) {
      doc.text(`Result / Grade: ${certRow.grade}`, 60, nextY, {
        align: "center",
        width: w - 120,
      });
      nextY += 22;
    }

    const formattedDate = new Date(normalizeDateStr(certRow.issue_date) + "T00:00:00Z")
      .toLocaleDateString("en-GB", { day: "2-digit", month: "long", year: "numeric", timeZone: "UTC" });
    doc.text(`Date of issue: ${formattedDate}`, 60, nextY, {
      align: "center",
      width: w - 120,
    });

    // QR Code
    doc.image(qrBuffer, w - 190, h - 180, { width: 110, height: 110 });
    doc.fillColor("#555555").font("Helvetica").fontSize(8);
    doc.text("Scan to verify", w - 190, h - 66, { width: 110, align: "center" });

    // Footer Metadata & Signatory
    doc.fillColor(blue).font("Helvetica-Bold").fontSize(10);
    doc.text(`Certificate ID: ${certRow.certificate_id}`, 80, h - 140);

    doc.fillColor("#555555").font("Helvetica").fontSize(7.5);
    doc.text(`SHA-256: ${certRow.integrity_hash}`, 80, h - 122);
    doc.text(`Verify at: ${verificationUrl(certRow.certificate_id)}`, 80, h - 110);

    doc.moveTo(80, h - 85).lineTo(260, h - 85).lineWidth(1).strokeColor(blue).stroke();
    doc.text("Principal / Authorised Signatory", 80, h - 78);
    doc.text(certRow.principal_name, 80, h - 66);

    doc.end();
  });
}

async function getFullCertificateBy(whereClause, param) {
  return db.queryOne(
    `SELECT c.*,
            s.enrollment_no, s.full_name AS student_name, s.email AS student_email,
            col.name AS college_name, col.code AS college_code, col.university,
            col.principal_name, col.status AS college_status
     FROM certificates c
     JOIN students s ON s.id = c.student_id
     JOIN colleges col ON col.id = c.college_id
     WHERE ${whereClause}`,
    [param]
  );
}

function verifyCertificateRow(certRow) {
  if (certRow.status === "REVOKED") {
    return {
      result: "REVOKED",
      detail: "This certificate has been revoked by the issuing institution.",
    };
  }
  if (certRow.college_status !== "APPROVED") {
    return {
      result: "TAMPERED",
      detail: "The issuing institution is no longer approved on the platform.",
    };
  }
  const expectedHash = computeIntegrityHash(certRow);
  if (expectedHash !== certRow.integrity_hash) {
    return {
      result: "TAMPERED",
      detail: "Stored certificate data does not match its integrity hash.",
    };
  }
  if (certRow.file_stored_name) {
    const filePath = uploadPath("certificates", certRow.file_stored_name);
    if (!fs.existsSync(filePath)) {
      return {
        result: "TAMPERED",
        detail: "The stored certificate file is missing.",
      };
    }
    const fileBuf = fs.readFileSync(filePath);
    if (sha256Buffer(fileBuf) !== certRow.file_sha256) {
      return {
        result: "TAMPERED",
        detail: "The stored certificate file has been modified.",
      };
    }
  }
  return {
    result: "AUTHENTIC",
    detail: "Certificate was issued by an approved institution and its data is intact.",
  };
}

async function refreshStudentCertHashes(studentId) {
  const rows = await db.query(
    `SELECT c.*,
            s.enrollment_no, s.full_name AS student_name,
            col.code AS college_code
     FROM certificates c
     JOIN students s ON s.id = c.student_id
     JOIN colleges col ON col.id = c.college_id
     WHERE c.student_id = ?`,
    [studentId]
  );
  const now = db.utcNowSql();
  for (const row of rows) {
    const newHash = computeIntegrityHash(row);
    await db.execute(
      "UPDATE certificates SET integrity_hash = ?, updated_at = ? WHERE id = ?",
      [newHash, now, row.id]
    );
  }
}

module.exports = {
  newCertificateId,
  normalizeDateStr,
  computeIntegrityHash,
  verificationUrl,
  qrPngBuffer,
  generatePdfBuffer,
  getFullCertificateBy,
  verifyCertificateRow,
  refreshStudentCertHashes,
};
