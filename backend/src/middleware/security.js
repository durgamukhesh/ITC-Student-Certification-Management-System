const config = require("../config");
const db = require("../db/sql");

function passwordProblems(pw) {
  const problems = [];
  if (!pw || pw.length < 8) {
    problems.push("at least 8 characters");
  }
  if (/^[a-zA-Z]+$/.test(pw || "") || /^[0-9]+$/.test(pw || "")) {
    problems.push("a mix of letters and numbers");
  }
  return problems;
}

function isLocked(user) {
  if (!user || !user.locked_until) return false;
  const lockedDate = new Date(String(user.locked_until).replace(" ", "T") + "Z");
  return lockedDate.getTime() > Date.now();
}

async function registerFailure(tableName, user) {
  const nextFailures = (Number(user.failed_logins) || 0) + 1;
  if (nextFailures >= config.maxFailedLogins) {
    const lockedUntil = new Date(Date.now() + config.lockoutMinutes * 60 * 1000)
      .toISOString()
      .slice(0, 19)
      .replace("T", " ");
    await db.execute(
      `UPDATE ${tableName} SET failed_logins = 0, locked_until = ? WHERE id = ?`,
      [lockedUntil, user.id]
    );
  } else {
    await db.execute(
      `UPDATE ${tableName} SET failed_logins = ? WHERE id = ?`,
      [nextFailures, user.id]
    );
  }
}

async function registerSuccess(tableName, userId) {
  await db.execute(
    `UPDATE ${tableName} SET failed_logins = 0, locked_until = NULL WHERE id = ?`,
    [userId]
  );
}

async function loadCurrentUser(req, res, next) {
  req.authUser = null;
  req.authRole = null;
  const { role, uid } = req.session || {};
  if (!role || !uid) return next();

  const tableMap = {
    admin: "platform_admins",
    college: "colleges",
    student: "students",
  };
  const table = tableMap[role];
  if (!table) return next();

  try {
    const user = await db.queryOne(`SELECT * FROM ${table} WHERE id = ?`, [uid]);
    if (user) {
      req.authRole = role;
      req.authUser = user;
    }
  } catch (err) {
    return next(err);
  }
  return next();
}

function requireRole(role) {
  return (req, res, next) => {
    if (req.authRole !== role || !req.authUser) {
      return res.status(401).json({ error: "Please sign in to continue." });
    }
    if (role === "college" && req.authUser.status !== "APPROVED") {
      req.session.destroy(() => {});
      return res.status(403).json({
        error: "Your institution is not approved for certificate management.",
      });
    }
    return next();
  };
}

function addSecurityHeaders(req, res, next) {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "SAMEORIGIN");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  next();
}

module.exports = {
  passwordProblems,
  isLocked,
  registerFailure,
  registerSuccess,
  loadCurrentUser,
  requireRole,
  addSecurityHeaders,
};
