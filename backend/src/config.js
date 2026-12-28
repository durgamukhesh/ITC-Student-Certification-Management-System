const path = require("path");
const dotenv = require("dotenv");

dotenv.config({ path: path.join(__dirname, "..", ".env") });

function asBool(val, fallback = false) {
  if (val === undefined || val === null || val === "") return fallback;
  return ["1", "true", "yes", "on"].includes(String(val).trim().toLowerCase());
}

const ROOT_DIR = path.resolve(__dirname, "..");

module.exports = {
  port: Number(process.env.PORT || 5000),
  nodeEnv: process.env.NODE_ENV || "development",
  sessionSecret: process.env.SESSION_SECRET || "dev-only-insecure-key-change-me",
  sessionCookieSecure: asBool(process.env.SESSION_COOKIE_SECURE, false),
  frontendUrl: (process.env.FRONTEND_URL || "http://localhost:5173").replace(/\/+$/, ""),
  baseUrl: (process.env.BASE_URL || "http://localhost:5173").replace(/\/+$/, ""),

  dbClient: (process.env.DB_CLIENT || "sqlite").toLowerCase(),
  sqlitePath: path.resolve(ROOT_DIR, process.env.SQLITE_PATH || "./itc_dev.db"),
  mysql: {
    host: process.env.MYSQL_HOST || "localhost",
    port: Number(process.env.MYSQL_PORT || 3306),
    user: process.env.MYSQL_USER || "itc_user",
    password: process.env.MYSQL_PASSWORD || "itc_password",
    database: process.env.MYSQL_DATABASE || "itc_db",
  },

  uploadDir: path.join(ROOT_DIR, "uploads"),
  maxUploadBytes: 8 * 1024 * 1024, // 8 MB
  allowedExtensions: new Set(["pdf", "png", "jpg", "jpeg"]),

  adminSeed: {
    loginId: process.env.ADMIN_LOGIN_ID || "Amigos",
    password: process.env.ADMIN_PASSWORD || "187796",
    fullName: process.env.ADMIN_NAME || "ITC Platform Administrator",
    email: process.env.ADMIN_EMAIL || "admin@itc.local",
  },

  mail: {
    enabled: asBool(process.env.MAIL_ENABLED, false),
    host: process.env.MAIL_HOST || "",
    port: Number(process.env.MAIL_PORT || 587),
    secure: asBool(process.env.MAIL_SECURE, false),
    user: process.env.MAIL_USER || "",
    pass: process.env.MAIL_PASS || "",
    from: process.env.MAIL_FROM || "no-reply@itc.local",
  },

  maxFailedLogins: 5,
  lockoutMinutes: 10,
};
