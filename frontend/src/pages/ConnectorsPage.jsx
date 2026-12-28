import React, { useEffect, useMemo, useState } from "react";
import Navbar from "../components/Navbar";
import { apiRequest } from "../api/client";

const statePoints = {
  "jammu and kashmir": [245, 85], "ladakh": [285, 70], "himachal pradesh": [305, 115],
  "punjab": [255, 135], "chandigarh": [278, 142], "uttarakhand": [340, 145],
  "haryana": [280, 165], "delhi": [302, 178], "rajasthan": [225, 220],
  "uttar pradesh": [365, 210], "sikkim": [510, 205], "arunachal pradesh": [600, 190],
  "assam": [555, 235], "nagaland": [610, 245], "manipur": [600, 275],
  "meghalaya": [545, 260], "tripura": [560, 295], "mizoram": [580, 315],
  "bihar": [430, 250], "jharkhand": [430, 295], "west bengal": [485, 290],
  "madhya pradesh": [330, 300], "gujarat": [205, 330], "chhattisgarh": [390, 345],
  "maharashtra": [290, 395], "odisha": [455, 365], "goa": [270, 465],
  "telangana": [365, 430], "andhra pradesh": [405, 495], "karnataka": [300, 515],
  "kerala": [315, 620], "tamil nadu": [375, 610]
};

const fallbackPoint = (index) => [250 + (index % 5) * 55, 250 + Math.floor(index / 5) * 45];

export default function ConnectorsPage() {
  const [colleges, setColleges] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    apiRequest("/api/public/colleges/map")
      .then((data) => { if (active) setColleges(data.colleges || []); })
      .catch(() => { if (active) setError("The college network is temporarily unavailable. Please try again later."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const plotted = useMemo(() => colleges.map((college, index) => {
    const state = String(college.state || "").trim().toLowerCase();
    const point = statePoints[state] || fallbackPoint(index);
    return { ...college, x: point[0] + (index % 3 - 1) * 8, y: point[1] + (index % 4 - 1.5) * 7 };
  }), [colleges]);

  return (
    <>
      <Navbar />
      <main className="container py-5 connectors-page">
        <header className="text-center mb-4">
          <span className="badge-brand">ITC COLLEGE NETWORK</span>
          <h1 className="section-title mt-3">Connecting colleges across India</h1>
          <p className="text-muted mx-auto" style={{ maxWidth: 720 }}>
            Every approved college becomes part of the ITC network. Yellow dashed connections
            show participating college locations linked to the national network hub.
          </p>
        </header>
        <section className="glass-card p-2 p-md-4">
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 px-2 pt-2">
            <div><h2 className="h5 fw-bold mb-1">India college connection map</h2><p className="small text-muted mb-0">Only approved and registered colleges are displayed.</p></div>
            <div className="connector-count"><strong>{loading ? "…" : colleges.length}</strong><span> connected colleges</span></div>
          </div>
          {error && <div className="alert alert-warning mt-3">{error}</div>}
          <div className="india-map-wrap">
            <svg className="india-map" viewBox="0 0 760 700" role="img" aria-label={`Map showing ${colleges.length} approved colleges connected to the ITC network`}>
              <defs>
                <linearGradient id="indiaFill" x1="0" x2="1" y1="0" y2="1"><stop offset="0%" stopColor="#e1f5e9"/><stop offset="100%" stopColor="#b6e4c8"/></linearGradient>
                <filter id="mapShadow"><feDropShadow dx="0" dy="5" stdDeviation="7" floodColor="#145c3c" floodOpacity=".13"/></filter>
              </defs>
              <path className="india-shape" filter="url(#mapShadow)" d="M220 38 L270 54 L304 88 L340 105 L372 128 L410 137 L437 165 L477 176 L510 198 L548 192 L573 213 L610 210 L633 237 L617 260 L589 265 L580 290 L556 302 L548 337 L525 350 L514 383 L487 398 L476 430 L451 446 L440 482 L421 512 L405 548 L389 586 L367 628 L347 660 L327 631 L312 590 L296 552 L276 520 L251 487 L230 455 L208 432 L191 400 L173 372 L157 340 L139 310 L147 277 L166 252 L172 218 L187 184 L195 150 L203 113 Z"/>
              <path className="india-coast-detail" d="M220 38 L270 54 L304 88 L340 105 L372 128 L410 137 L437 165 L477 176 L510 198 L548 192 L573 213 L610 210 L633 237 L617 260 L589 265 L580 290 L556 302 L548 337 L525 350 L514 383 L487 398 L476 430 L451 446 L440 482 L421 512 L405 548 L389 586 L367 628 L347 660 L327 631 L312 590 L296 552 L276 520 L251 487 L230 455 L208 432 L191 400 L173 372 L157 340 L139 310 L147 277 L166 252 L172 218 L187 184 L195 150 L203 113 Z"/>
              <circle className="network-hub" cx="380" cy="345" r="13"/>
              <text className="map-hub-label" x="398" y="340">ITC NETWORK</text>
              {plotted.map((college, index) => (
                <g key={college.id}>
                  <path className="connection-line" d={`M380 345 Q ${(380 + college.x) / 2 + (index % 2 ? 18 : -18)} ${(345 + college.y) / 2 - 20} ${college.x} ${college.y}`} />
                  <circle className="college-dot" cx={college.x} cy={college.y} r="6">
                    <title>{college.name} — {college.district}, {college.state}</title>
                  </circle>
                </g>
              ))}
              {!colleges.length && !loading && <text className="map-empty" x="380" y="385" textAnchor="middle">No approved colleges registered yet</text>}
            </svg>
          </div>
          <div className="map-legend"><span><i className="legend-hub" /> ITC network hub</span><span><i className="legend-college" /> Approved college</span><span><i className="legend-line" /> Network connection</span></div>
        </section>
        <section className="mt-4">
          <div className="d-flex justify-content-between align-items-center mb-3"><h2 className="h5 section-title mb-0">Participating colleges</h2><span className="small text-muted">{colleges.length} listed</span></div>
          {loading ? <p className="text-muted">Loading approved colleges…</p> : colleges.length ? (
            <div className="row g-3">{colleges.map((college) => <div className="col-md-6 col-lg-4" key={college.id}><article className="glass-card p-3 h-100"><div className="d-flex gap-2 align-items-start"><i className="bi bi-mortarboard-fill text-success fs-4" /><div><h3 className="h6 fw-bold mb-1">{college.name}</h3><p className="small text-muted mb-0">{[college.district, college.state].filter(Boolean).join(", ")}</p></div></div></article></div>)}</div>
          ) : <div className="glass-card p-4 text-center text-muted">Approved colleges will appear here after their registration is accepted.</div>}
        </section>
      </main>
      <footer className="itc-footer text-center">© {new Date().getFullYear()} ITC · Connecting verified institutions</footer>
    </>
  );
}
