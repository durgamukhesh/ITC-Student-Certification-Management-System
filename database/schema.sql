-- ITC Student Certificate Verification System - MySQL Schema
-- Run in MySQL Workbench or mysql CLI when using DB_CLIENT=mysql.

CREATE DATABASE IF NOT EXISTS itc_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE itc_db;
SET FOREIGN_KEY_CHECKS = 0;

CREATE TABLE IF NOT EXISTS email_logs (
  id INTEGER NOT NULL AUTO_INCREMENT,
  recipient VARCHAR(120) NOT NULL,
  subject VARCHAR(200) NOT NULL,
  body TEXT NOT NULL,
  sent TINYINT(1) DEFAULT 0,
  error TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS platform_admins (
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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS colleges (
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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS application_history (
  id INTEGER NOT NULL AUTO_INCREMENT,
  college_id INTEGER NOT NULL,
  action VARCHAR(30) NOT NULL,
  remarks TEXT,
  actor VARCHAR(80),
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  FOREIGN KEY (college_id) REFERENCES colleges (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS college_documents (
  id INTEGER NOT NULL AUTO_INCREMENT,
  college_id INTEGER NOT NULL,
  doc_type VARCHAR(60) NOT NULL,
  original_name VARCHAR(255) NOT NULL,
  stored_name VARCHAR(255) NOT NULL,
  sha256 VARCHAR(64) NOT NULL,
  uploaded_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  FOREIGN KEY (college_id) REFERENCES colleges (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS students (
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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS certificates (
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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS verification_logs (
  id INTEGER NOT NULL AUTO_INCREMENT,
  certificate_id_queried VARCHAR(60) NOT NULL,
  certificate_pk INTEGER NULL,
  result VARCHAR(20) NOT NULL,
  method VARCHAR(20) DEFAULT 'ID',
  ip_address VARCHAR(64),
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  FOREIGN KEY (certificate_pk) REFERENCES certificates (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

SET FOREIGN_KEY_CHECKS = 1;
