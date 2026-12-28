const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const config = require("../config");

const MAGIC = {
  pdf: [Buffer.from("%PDF")],
  png: [Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])],
  jpg: [Buffer.from([0xff, 0xd8, 0xff])],
  jpeg: [Buffer.from([0xff, 0xd8, 0xff])],
};

class UploadError extends Error {
  constructor(message) {
    super(message);
    this.name = "UploadError";
  }
}

function sha256Buffer(buf) {
  return crypto.createHash("sha256").update(buf).digest("hex");
}

function safeFilename(name) {
  return path.basename(String(name || "file")).replace(/[^a-zA-Z0-9._-]/g, "_");
}

function saveUpload(fileObj, subfolder) {
  if (!fileObj || !fileObj.originalname || !fileObj.buffer) {
    throw new UploadError("No file selected.");
  }
  const original = safeFilename(fileObj.originalname);
  const parts = original.split(".");
  const ext = parts.length > 1 ? parts.pop().toLowerCase() : "";
  if (!config.allowedExtensions.has(ext)) {
    throw new UploadError(
      `File type .${ext || "?"} not allowed. Allowed: ${Array.from(config.allowedExtensions).sort().join(", ")}.`
    );
  }
  if (!fileObj.buffer.length) {
    throw new UploadError("Uploaded file is empty.");
  }
  const signatures = MAGIC[ext] || [];
  const validMagic = signatures.some((sig) =>
    fileObj.buffer.subarray(0, sig.length).equals(sig)
  );
  if (!validMagic) {
    throw new UploadError("File content does not match its extension.");
  }

  const stored = `${crypto.randomUUID().replace(/-/g, "")}.${ext}`;
  const folder = path.join(config.uploadDir, subfolder);
  fs.mkdirSync(folder, { recursive: true });
  fs.writeFileSync(path.join(folder, stored), fileObj.buffer);

  return {
    originalName: original,
    storedName: stored,
    sha256: sha256Buffer(fileObj.buffer),
  };
}

function uploadPath(subfolder, storedName) {
  return path.join(config.uploadDir, subfolder, path.basename(String(storedName || "")));
}

function removeUpload(subfolder, storedName) {
  if (!storedName) return;
  try {
    fs.unlinkSync(uploadPath(subfolder, storedName));
  } catch {
    // Ignore missing file on cleanup
  }
}

module.exports = {
  UploadError,
  sha256Buffer,
  saveUpload,
  uploadPath,
  removeUpload,
};
