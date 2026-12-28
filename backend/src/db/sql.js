const fs = require("fs");
const path = require("path");
const bcrypt = require("bcryptjs");
const config = require("../config");

let mode = config.dbClient; // "sqlite" or "mysql"
let sqliteDb = null;
let mysqlPool = null;
let initPromise = null;

const SQLITE_SCHEMA = `
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS email_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  recipient TEXT NOT NULL,
  subject TEXT NOT NULL,
  body TEXT NOT NULL,
  sent INTEGER DEFAULT 0,
  error TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS platform_admins (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  login_id TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  created_at TEXT DEFAULT (datetime('now')),
  password_hash TEXT NOT NULL,
  failed_logins INTEGER NOT NULL DEFAULT 0,
  locked_until TEXT NULL
);

CREATE TABLE IF NOT EXISTS colleges (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  code TEXT NOT NULL UNIQUE,
  university TEXT NOT NULL,
  address TEXT NOT NULL,
  state TEXT NOT NULL,
  district TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL,
  principal_name TEXT NOT NULL,
  recognition_details TEXT NOT NULL,
  admin_username TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL DEFAULT 'PENDING',
  review_remarks TEXT,
  reviewed_at TEXT NULL,
  reviewed_by INTEGER NULL REFERENCES platform_admins(id),
  created_at TEXT DEFAULT (datetime('now')),
  password_hash TEXT NOT NULL,
  failed_logins INTEGER NOT NULL DEFAULT 0,
  locked_until TEXT NULL
);
CREATE INDEX IF NOT EXISTS ix_colleges_status ON colleges(status);

CREATE TABLE IF NOT EXISTS application_history (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  college_id INTEGER NOT NULL REFERENCES colleges(id) ON DELETE CASCADE,
  action TEXT NOT NULL,
  remarks TEXT,
  actor TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS college_documents (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  college_id INTEGER NOT NULL REFERENCES colleges(id) ON DELETE CASCADE,
  doc_type TEXT NOT NULL,
  original_name TEXT NOT NULL,
  stored_name TEXT NOT NULL,
  sha256 TEXT NOT NULL,
  uploaded_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS students (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  college_id INTEGER NOT NULL REFERENCES colleges(id) ON DELETE CASCADE,
  enrollment_no TEXT NOT NULL,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  date_of_birth TEXT NULL,
  gender TEXT,
  course TEXT NOT NULL,
  department TEXT,
  admission_year INTEGER NULL,
  graduation_year INTEGER NULL,
  must_change_password INTEGER NOT NULL DEFAULT 1,
  created_at TEXT DEFAULT (datetime('now')),
  password_hash TEXT NOT NULL,
  failed_logins INTEGER NOT NULL DEFAULT 0,
  locked_until TEXT NULL,
  UNIQUE(college_id, enrollment_no)
);
CREATE INDEX IF NOT EXISTS ix_students_college_id ON students(college_id);

CREATE TABLE IF NOT EXISTS certificates (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  certificate_id TEXT NOT NULL UNIQUE,
  college_id INTEGER NOT NULL REFERENCES colleges(id) ON DELETE CASCADE,
  student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  cert_type TEXT NOT NULL,
  course TEXT NOT NULL,
  grade TEXT,
  issue_date TEXT NOT NULL,
  remarks TEXT,
  status TEXT NOT NULL DEFAULT 'VALID',
  revoked_reason TEXT,
  file_original_name TEXT,
  file_stored_name TEXT,
  file_sha256 TEXT,
  integrity_hash TEXT NOT NULL,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS ix_certificates_college_id ON certificates(college_id);
CREATE INDEX IF NOT EXISTS ix_certificates_student_id ON certificates(student_id);

CREATE TABLE IF NOT EXISTS verification_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  certificate_id_queried TEXT NOT NULL,
  certificate_pk INTEGER NULL REFERENCES certificates(id) ON DELETE SET NULL,
  result TEXT NOT NULL,
  method TEXT DEFAULT 'ID',
  ip_address TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);
`;

const MYSQL_TABLES = [
  `CREATE TABLE IF NOT EXISTS email_logs (
    id INTEGER NOT NULL AUTO_INCREMENT,
    recipient VARCHAR(120) NOT NULL,
    subject VARCHAR(200) NOT NULL,
    body TEXT NOT NULL,
    sent TINYINT(1) DEFAULT 0,
    error TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
  `CREATE TABLE IF NOT EXISTS platform_admins (
    id INTEGER NOT NULL AUTO_INCREMENT,
    login_id VARCHAR(60) NOT NULL,
    full_name VARCHAR(120) NOT NULL,
    email VARCHAR(120) NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    password_hash VARCHAR(255) NOT NULL,
    failed_logins INTEGER NOT NULL DEFAULT 0,
    locked_until DATETIME NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uq_platform_admins_login_id (login_id)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
  `CREATE TABLE IF NOT EXISTS colleges (
    id INTEGER NOT NULL AUTO_INCREMENT,
    name VARCHAR(200) NOT NULL,
    code VARCHAR(30) NOT NULL,
    university VARCHAR(200) NOT NULL,
    address TEXT NOT NULL,
    state VARCHAR(80) NOT NULL,
    district VARCHAR(80) NOT NULL,
    email VARCHAR(120) NOT NULL,
    phone VARCHAR(20) NOT NULL,
    principal_name VARCHAR(120) NOT NULL,
    recognition_details TEXT NOT NULL,
    admin_username VARCHAR(60) NOT NULL,
    status VARCHAR(12) NOT NULL DEFAULT 'PENDING',
    review_remarks TEXT,
    reviewed_at DATETIME NULL,
    reviewed_by INTEGER NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    password_hash VARCHAR(255) NOT NULL,
    failed_logins INTEGER NOT NULL DEFAULT 0,
    locked_until DATETIME NULL,
    PRIMARY KEY (id),
    UNIQUE KEY ix_colleges_code (code),
    UNIQUE KEY ix_colleges_admin_username (admin_username),
    KEY ix_colleges_status (status),
    FOREIGN KEY (reviewed_by) REFERENCES platform_admins (id)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
  `CREATE TABLE IF NOT EXISTS application_history (
    id INTEGER NOT NULL AUTO_INCREMENT,
    college_id INTEGER NOT NULL,
    action VARCHAR(30) NOT NULL,
    remarks TEXT,
    actor VARCHAR(80),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    FOREIGN KEY (college_id) REFERENCES colleges (id) ON DELETE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
  `CREATE TABLE IF NOT EXISTS college_documents (
    id INTEGER NOT NULL AUTO_INCREMENT,
    college_id INTEGER NOT NULL,
    doc_type VARCHAR(60) NOT NULL,
    original_name VARCHAR(255) NOT NULL,
    stored_name VARCHAR(255) NOT NULL,
    sha256 VARCHAR(64) NOT NULL,
    uploaded_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    FOREIGN KEY (college_id) REFERENCES colleges (id) ON DELETE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
  `CREATE TABLE IF NOT EXISTS students (
    id INTEGER NOT NULL AUTO_INCREMENT,
    college_id INTEGER NOT NULL,
    enrollment_no VARCHAR(50) NOT NULL,
    full_name VARCHAR(120) NOT NULL,
    email VARCHAR(120) NOT NULL,
    phone VARCHAR(20),
    date_of_birth DATE NULL,
    gender VARCHAR(12),
    course VARCHAR(120) NOT NULL,
    department VARCHAR(120),
    admission_year INTEGER NULL,
    graduation_year INTEGER NULL,
    must_change_password TINYINT(1) NOT NULL DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    password_hash VARCHAR(255) NOT NULL,
    failed_logins INTEGER NOT NULL DEFAULT 0,
    locked_until DATETIME NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uq_college_enrollment (college_id, enrollment_no),
    KEY ix_students_college_id (college_id),
    FOREIGN KEY (college_id) REFERENCES colleges (id) ON DELETE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
  `CREATE TABLE IF NOT EXISTS certificates (
    id INTEGER NOT NULL AUTO_INCREMENT,
    certificate_id VARCHAR(40) NOT NULL,
    college_id INTEGER NOT NULL,
    student_id INTEGER NOT NULL,
    title VARCHAR(200) NOT NULL,
    cert_type VARCHAR(60) NOT NULL,
    course VARCHAR(120) NOT NULL,
    grade VARCHAR(60),
    issue_date DATE NOT NULL,
    remarks TEXT,
    status VARCHAR(10) NOT NULL DEFAULT 'VALID',
    revoked_reason TEXT,
    file_original_name VARCHAR(255),
    file_stored_name VARCHAR(255),
    file_sha256 VARCHAR(64),
    integrity_hash VARCHAR(64) NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY ix_certificates_certificate_id (certificate_id),
    KEY ix_certificates_college_id (college_id),
    KEY ix_certificates_student_id (student_id),
    FOREIGN KEY (college_id) REFERENCES colleges (id) ON DELETE CASCADE,
    FOREIGN KEY (student_id) REFERENCES students (id) ON DELETE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
  `CREATE TABLE IF NOT EXISTS verification_logs (
    id INTEGER NOT NULL AUTO_INCREMENT,
    certificate_id_queried VARCHAR(60) NOT NULL,
    certificate_pk INTEGER NULL,
    result VARCHAR(20) NOT NULL,
    method VARCHAR(20) DEFAULT 'ID',
    ip_address VARCHAR(64),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    FOREIGN KEY (certificate_pk) REFERENCES certificates (id) ON DELETE SET NULL
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
];

function persistSqlite() {
  if (!sqliteDb) return;
  const dir = path.dirname(config.sqlitePath);
  fs.mkdirSync(dir, { recursive: true });
  const data = sqliteDb.export();
  fs.writeFileSync(config.sqlitePath, Buffer.from(data));
}

function sanitizeParams(params) {
  return params.map((p) => (p === undefined ? null : p));
}

async function initDb() {
  if (initPromise) return initPromise;
  initPromise = (async () => {
    if (mode === "mysql") {
      const mysql = require("mysql2/promise");
      mysqlPool = mysql.createPool({
        host: config.mysql.host,
        port: config.mysql.port,
        user: config.mysql.user,
        password: config.mysql.password,
        database: config.mysql.database,
        waitForConnections: true,
        connectionLimit: 10,
        dateStrings: true,
      });
      for (const ddl of MYSQL_TABLES) {
        await mysqlPool.execute(ddl);
      }
    } else {
      const initSqlJs = require("sql.js");
      const SQL = await initSqlJs();
      if (fs.existsSync(config.sqlitePath)) {
        const buf = fs.readFileSync(config.sqlitePath);
        sqliteDb = new SQL.Database(buf);
      } else {
        sqliteDb = new SQL.Database();
      }
      sqliteDb.run(SQLITE_SCHEMA);
      persistSqlite();
    }

  })();
  await initPromise;
  await seedAdmin();
}

async function seedAdmin() {
  const { loginId, password, fullName, email } = config.adminSeed;
  const existing = await queryOne("SELECT id FROM platform_admins WHERE login_id = ?", [loginId]);
  if (!existing) {
    const hash = await bcrypt.hash(password, 10);
    await execute(
      "INSERT INTO platform_admins (login_id, full_name, email, password_hash, created_at) VALUES (?, ?, ?, ?, ?)",
      [loginId, fullName, email, hash, utcNowSql()]
    );
  }
}

function utcNowSql() {
  return new Date().toISOString().slice(0, 19).replace("T", " ");
}

async function query(sql, params = []) {
  await initDb();
  const clean = sanitizeParams(params);
  if (mode === "mysql") {
    const [rows] = await mysqlPool.execute(sql, clean);
    return rows;
  }
  const stmt = sqliteDb.prepare(sql);
  stmt.bind(clean);
  const rows = [];
  while (stmt.step()) {
    rows.push(stmt.getAsObject());
  }
  stmt.free();
  return rows;
}

async function queryOne(sql, params = []) {
  const rows = await query(sql, params);
  return rows[0] || null;
}

async function execute(sql, params = []) {
  await initDb();
  const clean = sanitizeParams(params);
  if (mode === "mysql") {
    const [res] = await mysqlPool.execute(sql, clean);
    return { insertId: res.insertId, affectedRows: res.affectedRows };
  }
  const stmt = sqliteDb.prepare(sql);
  stmt.bind(clean);
  stmt.step();
  stmt.free();
  const idRow = sqliteDb.exec("SELECT last_insert_rowid() AS id");
  const insertId = idRow[0]?.values?.[0]?.[0] || 0;
  const changes = sqliteDb.getRowsModified();
  persistSqlite();
  return { insertId, affectedRows: changes };
}

module.exports = {
  initDb,
  query,
  queryOne,
  execute,
  utcNowSql,
  getMode: () => mode,
};
