import React from "react";
import { Link } from "react-router-dom";
import Navbar from "../components/Navbar";

export default function AboutPage() {
  return (
    <>
      <Navbar />
      <main className="container py-5" style={{ maxWidth: 1040 }}>
        <section className="about-intro glass-card p-4 p-md-5">
          <span className="badge-brand">ABOUT ITC</span>
          <h1 className="section-title mt-3">Trust every certificate. Connect every institution.</h1>
          <p className="lead">
            ITC is a student credential platform that helps colleges manage student records
            and certificates, while giving employers, institutions and students a simple way
            to check whether a certificate was issued by a registered college.
          </p>
          <p className="mb-0">
            Our goal is to make academic credentials easier to verify, reduce document
            fraud and create a connected network of participating colleges across India.
          </p>
        </section>
        <div className="row g-4 mt-1">
          <div className="col-md-4"><article className="glass-card p-4 h-100"><i className="bi bi-building-check fs-2 text-success" /><h5 className="mt-3 fw-bold">Registered colleges</h5><p className="mb-0 text-muted">College applications are reviewed before an institution can issue credentials through ITC.</p></article></div>
          <div className="col-md-4"><article className="glass-card p-4 h-100"><i className="bi bi-shield-check fs-2 text-success" /><h5 className="mt-3 fw-bold">Certificate integrity</h5><p className="mb-0 text-muted">Certificate records are protected with integrity checks so changes can be identified during verification.</p></article></div>
          <div className="col-md-4"><article className="glass-card p-4 h-100"><i className="bi bi-qr-code-scan fs-2 text-success" /><h5 className="mt-3 fw-bold">Simple verification</h5><p className="mb-0 text-muted">Check a certificate using its unique ID, QR code or the original uploaded file.</p></article></div>
        </div>
        <section className="glass-card p-4 mt-4">
          <h2 className="h4 section-title">How it works</h2>
          <ol className="about-steps mb-4">
            <li>A college submits its registration details and supporting documents.</li>
            <li>The ITC administrator reviews the application and approves eligible colleges.</li>
            <li>Approved colleges manage student records and issue certificates on the platform.</li>
            <li>Anyone can check a certificate's status through the public verification page.</li>
          </ol>
          <div className="d-flex flex-wrap gap-2">
            <Link className="btn btn-itc" to="/verify">Verify a certificate</Link>
            <Link className="btn btn-itc-outline" to="/connectors">Explore college network</Link>
            <Link className="btn btn-itc-outline" to="/college/register">Register a college</Link>
          </div>
        </section>
      </main>
      <footer className="itc-footer text-center">© {new Date().getFullYear()} ITC · Student Credential Platform</footer>
    </>
  );
}
