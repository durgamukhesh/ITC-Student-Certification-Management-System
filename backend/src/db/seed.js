const bcrypt = require("bcryptjs");
const db = require("./sql");
const { newCertificateId, computeIntegrityHash } = require("../services/certs");

async function seedDemo() {
  await db.initDb();

  const existing = await db.queryOne("SELECT id FROM colleges WHERE code = ?", ["DEMO01"]);
  if (existing) {
    console.log("Demo data already present.");
    process.exit(0);
  }

  const admin = await db.queryOne("SELECT id, login_id FROM platform_admins LIMIT 1");
  const now = db.utcNowSql();
  const collegeHash = await bcrypt.hash("Demo@12345", 10);

  const collegeRes = await db.execute(
    `INSERT INTO colleges (
      name, code, university, address, state, district, email, phone,
      principal_name, recognition_details, admin_username, status,
      review_remarks, reviewed_at, reviewed_by, created_at, password_hash
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'APPROVED', 'Demo data', ?, ?, ?, ?)`,
    [
      "Demo Institute of Technology",
      "DEMO01",
      "Demo State University",
      "12 Knowledge Park",
      "Tamil Nadu",
      "Chennai",
      "office@demo.edu",
      "9876500000",
      "Dr. A. Principal",
      "AICTE approval DEMO-2024-001 (demo data)",
      "democollege",
      now,
      admin?.id || null,
      now,
      collegeHash,
    ]
  );
  const collegeId = collegeRes.insertId;

  await db.execute(
    "INSERT INTO application_history (college_id, action, remarks, actor, created_at) VALUES (?, 'SUBMITTED', 'Seeded', 'seed', ?)",
    [collegeId, now]
  );
  await db.execute(
    "INSERT INTO application_history (college_id, action, remarks, actor, created_at) VALUES (?, 'APPROVED', 'Seeded', ?, ?)",
    [collegeId, admin?.login_id || "Amigos", now]
  );

  const studentHash = await bcrypt.hash("Student@123", 10);
  const demoStudents = [
    { enrollment_no: "DEMO2022001", full_name: "Asha Kumar", email: "asha@demo.edu" },
    { enrollment_no: "DEMO2022002", full_name: "Ravi Shankar", email: "ravi@demo.edu" },
  ];

  const certIds = [];
  for (const s of demoStudents) {
    const sRes = await db.execute(
      `INSERT INTO students (
        college_id, enrollment_no, full_name, email, course, department,
        admission_year, graduation_year, must_change_password, created_at, password_hash
      ) VALUES (?, ?, ?, ?, 'B.E. Computer Science', 'CSE', 2022, 2026, 1, ?, ?)`,
      [collegeId, s.enrollment_no, s.full_name, s.email, now, studentHash]
    );
    const studentId = sRes.insertId;

    const cid = await newCertificateId();
    const issueDate = "2026-06-15";
    const integrityHash = computeIntegrityHash({
      certificate_id: cid,
      college_code: "DEMO01",
      enrollment_no: s.enrollment_no,
      student_name: s.full_name,
      title: "Provisional Degree Certificate",
      cert_type: "Degree Certificate",
      course: "B.E. Computer Science",
      grade: "First Class with Distinction",
      issue_date: issueDate,
      file_sha256: "",
    });

    await db.execute(
      `INSERT INTO certificates (
        certificate_id, college_id, student_id, title, cert_type, course,
        grade, issue_date, status, integrity_hash, created_at, updated_at
      ) VALUES (?, ?, ?, 'Provisional Degree Certificate', 'Degree Certificate', 'B.E. Computer Science',
        'First Class with Distinction', ?, 'VALID', ?, ?, ?)`,
      [cid, collegeId, studentId, issueDate, integrityHash, now, now]
    );
    certIds.push(cid);
  }

  console.log("Seeded demo data successfully!");
  console.log("  Platform Admin : Amigos / 187796");
  console.log("  College Admin  : democollege / Demo@12345");
  console.log("  Student        : asha@demo.edu / Student@123");
  console.log("  Certificate IDs:", certIds.join(", "));
  process.exit(0);
}

seedDemo().catch((err) => {
  console.error("Failed to seed demo data:", err);
  process.exit(1);
});
