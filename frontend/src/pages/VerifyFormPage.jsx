import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";
import FlashBanner from "../components/FlashBanner";

export default function VerifyFormPage() {
  const [certId, setCertId] = useState("");
  const [file, setFile] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();

  function handleIdSubmit(e) {
    e.preventDefault();
    const cleaned = certId.trim().toUpperCase();
    if (!cleaned) {
      setError("Enter a certificate ID.");
      return;
    }
    navigate(`/verify/${encodeURIComponent(cleaned)}?m=ID`);
  }

  async function handleFileSubmit(e) {
    e.preventDefault();
    if (!file) {
      setError("Choose a file to check.");
      return;
    }
    setError("");
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/public/verify/file", {
        method: "POST",
        credentials: "include",
        body: fd,
      });
      const data = await res.json();
      if (res.status === 400) {
        setError(data.error || "Invalid file.");
        return;
      }
      navigate("/verify/file-result", { state: { verification: data } });
    } catch (err) {
      setError(err.message || "Could not verify file.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Navbar />
      <div className="container py-4" style={{ maxWidth: "900px" }}>
        <FlashBanner localError={error} onClearLocal={() => setError("")} />
        <div className="text-center mb-4">
          <h2 className="section-title">
            <i className="bi bi-patch-check me-2" />
            Verify a Certificate
          </h2>
          <p className="text-muted">
            No account needed. Check authenticity by certificate ID, QR code, or by uploading the
            file.
          </p>
        </div>

        <div className="row g-4">
          <div className="col-md-6">
            <div className="glass-card p-4 h-100 fade-in">
              <h5 className="fw-bold">
                <i className="bi bi-upc-scan text-primary me-2" />
                By certificate ID
              </h5>
              <p className="small text-muted">
                Format: ITC-YYYY-XXXXXXXX. Scanning the certificate's QR code opens this check
                directly.
              </p>
              <form onSubmit={handleIdSubmit}>
                <input
                  className="form-control form-control-lg mb-3 text-uppercase"
                  value={certId}
                  onChange={(e) => setCertId(e.target.value)}
                  placeholder="ITC-2026-ABCD2345"
                  required
                  maxLength={40}
                />
                <button className="btn btn-itc w-100" type="submit">
                  Verify
                </button>
              </form>
            </div>
          </div>

          <div className="col-md-6">
            <div className="glass-card p-4 h-100 fade-in">
              <h5 className="fw-bold">
                <i className="bi bi-file-earmark-check text-primary me-2" />
                By certificate file
              </h5>
              <p className="small text-muted">
                Upload the PDF/image. Its SHA-256 fingerprint is matched with the one the college
                registered.
              </p>
              <form onSubmit={handleFileSubmit}>
                <input
                  className="form-control mb-3"
                  type="file"
                  accept=".pdf,.png,.jpg,.jpeg"
                  onChange={(e) => setFile(e.target.files?.[0] || null)}
                  required
                />
                <button className="btn btn-itc-outline w-100" type="submit" disabled={busy}>
                  {busy ? "Checking..." : "Check file"}
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
      <footer className="itc-footer text-center">
        © {new Date().getFullYear()} ITC – Institute Transfer Certificates
      </footer>
    </>
  );
}
