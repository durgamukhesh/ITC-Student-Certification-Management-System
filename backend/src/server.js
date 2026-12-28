const express = require("express");
const session = require("express-session");
const cors = require("cors");
const multer = require("multer");
const fs = require("fs");

const config = require("./config");
const db = require("./db/sql");
const { loadCurrentUser, addSecurityHeaders } = require("./middleware/security");

const publicRoutes = require("./routes/public");
const authRoutes = require("./routes/auth");
const adminRoutes = require("./routes/admin");
const collegeRoutes = require("./routes/college");
const studentRoutes = require("./routes/student");

const app = express();

fs.mkdirSync(config.uploadDir, { recursive: true });

app.use(addSecurityHeaders);
app.use(
  cors({
    origin: config.frontendUrl,
    credentials: true,
  })
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(
  session({
    secret: config.sessionSecret,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: "lax",
      secure: config.sessionCookieSecure,
      maxAge: 2 * 60 * 60 * 1000, // 2 hours
    },
  })
);

app.use(loadCurrentUser);

app.get("/api/health", (req, res) => {
  res.json({ ok: true, db: db.getMode() });
});

app.use("/", publicRoutes);
app.use("/api/auth", authRoutes);
app.use("/", adminRoutes);
app.use("/api/college", collegeRoutes);
app.use("/api/student", studentRoutes);

// Error handler (including multer upload limits)
app.use((err, req, res, next) => {
  if (err instanceof multer.MulterError && err.code === "LIMIT_FILE_SIZE") {
    return res.status(413).json({ error: "File too large (max 8 MB)." });
  }
  console.error(err);
  return res.status(500).json({ error: "Internal server error." });
});

db.initDb()
  .then(() => {
    app.listen(config.port, () => {
      console.log(`ITC backend running on http://localhost:${config.port} (SQL driver: ${db.getMode()})`);
    });
  })
  .catch((err) => {
    console.error("Failed to initialize SQL database:", err);
    process.exit(1);
  });
