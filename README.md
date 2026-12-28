# ITC – Institute Transfer Certificates
### Student Certificate Verification System (HTML, CSS, JS, React, Node.js, SQL)

This is the full-stack **React + Node.js (Express) + SQL** version of the ITC Student Certificate Verification System.

## Tech Stack
- **Frontend:** HTML5, CSS3 (Bootstrap 5 + custom glassmorphism theme), JavaScript, React 18, React Router, Vite
- **Backend:** Node.js, Express, `express-session`, `bcryptjs`, `multer`, `qrcode`, `pdfkit`, `nodemailer`
- **SQL Module (`backend/src/db/sql.js`):** Parameterized SQL queries supporting:
  - **SQLite (`sql.js`)** — zero-setup file database (`itc_dev.db`), works out of the box
  - **MySQL (`mysql2`)** — connects to MySQL using `database/schema.sql`

## Project Structure
```
ITC-Certificate-Verification-React-Node-SQL/
├── database/
│   └── schema.sql               # MySQL DDL for all 8 tables
├── backend/
│   ├── package.json
│   ├── .env.example
│   └── src/
│       ├── config.js            # Environment & security config
│       ├── server.js            # Express app & session setup
│       ├── db/
│       │   ├── sql.js           # SQL module (SQLite / MySQL) & admin seeding
│       │   └── seed.js          # Demo college, students & certificates seeder
│       ├── middleware/
│       │   └── security.js      # Role guards, login lockout, password checks
│       ├── services/
│       │   ├── certs.js         # SHA-256 integrity seal, QR PNG, PDFKit certificate
│       │   ├── files.js         # Magic-byte upload validation & SHA-256 hashing
│       │   └── mailer.js        # Optional SMTP + email_logs SQL audit
│       └── routes/
│           ├── public.js        # Public verification, file check, QR PNG, /api/v1/verify/:id
│           ├── auth.js          # Admin/College/Student logins & college registration
│           ├── admin.js         # Platform admin review, history, logs, stats
│           ├── college.js       # Student CRUD, certificate issue/edit/revoke/PDF
│           └── student.js       # Student certificates, PDF/file download, password
└── frontend/
    ├── index.html
    ├── package.json
    ├── vite.config.js           # Proxies /api/* to http://localhost:5000
    ├── public/itc-logo.svg
    └── src/
        ├── main.jsx
        ├── App.jsx
        ├── api/client.js
        ├── context/AuthContext.jsx
        ├── styles/style.css
        ├── components/          # Navbar, SidebarLayout, StatusPill, FlashBanner
        └── pages/               # Public, Auth, Admin, College, and Student portals
```

## Quick Start

### Prerequisites
Install **Node.js (v18+ LTS)** from https://nodejs.org/

### 1. Start the Backend (Node.js + SQL)
```bash
cd backend
copy .env.example .env
npm install
npm run seed      # Optional: loads demo college, 2 students, and 2 certificates
npm run dev       # Runs on http://localhost:5000
```

> **Using MySQL instead of SQLite:**
> 1. Run `database/schema.sql` in MySQL Workbench or `mysql` CLI.
> 2. In `backend/.env`, set `DB_CLIENT=mysql` and update `MYSQL_HOST`, `MYSQL_USER`, `MYSQL_PASSWORD`, and `MYSQL_DATABASE`.

### 2. Start the Frontend (React + Vite)
Open a second terminal:
```bash
cd frontend
npm install
npm run dev       # Runs on http://localhost:5173
```

Open **http://localhost:5173** in your browser.

## Demo Logins (after `npm run seed`)
| Portal | URL | Credentials |
|---|---|---|
| Platform Admin | `/admin/login` | `Amigos` / `187796` |
| College Admin | `/college/login` | `democollege` / `Demo@12345` |
| Student | `/student/login` | `asha@demo.edu` / `Student@123` |

## Public REST API
- `GET /api/v1/verify/:certificateId` — Returns JSON verification status (`AUTHENTIC`, `TAMPERED`, `REVOKED`, or `NOT_FOUND`) and certificate summary.
- `GET /api/v1/stats` — Requires Platform Admin session; returns platform statistics.


## Public college connection map
The home page now uses the supplied reference artwork with working portal links. The
**Connectors** link opens a live India college network map. The map reads approved
college names, states and districts from `GET /api/public/colleges/map`; pending
and rejected applications are not shown. Yellow dashed lines connect approved
college markers to the ITC network hub. No extra database table or API key is required.
