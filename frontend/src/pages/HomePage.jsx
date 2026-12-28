import React from "react";
import { Link } from "react-router-dom";
import FlashBanner from "../components/FlashBanner";

const portals = [
  { to: "/admin/login", label: "Admin Portal", aria: "Open Admin Portal" },
  { to: "/college/login", label: "College Administrator", aria: "Open College Administrator login" },
  { to: "/student/login", label: "Student Login", aria: "Open Student Login" },
  { to: "/verify", label: "Verify Certificate", aria: "Verify a certificate" },
];

export default function HomePage() {
  return (
    <>
      <main className="home-visual">
        <img
          className="home-visual-image"
          src="/home-hero.webp"
          alt="ITC student certificate verification platform: college campus, verified certificate and education books"
        />
        <nav className="home-image-links" aria-label="Home page navigation">
          <Link className="home-hotspot home-about" to="/about" aria-label="About ITC" />
          <Link className="home-hotspot home-connectors" to="/connectors" aria-label="View connected colleges across India" />
          <div className="home-portals">
            {portals.map((portal) => (
              <Link key={portal.to} to={portal.to} aria-label={portal.aria} title={portal.label} />
            ))}
          </div>
        </nav>
        <div className="home-accessible-links">
          <span>Choose a portal</span>
          {portals.map((portal) => <Link key={portal.to} to={portal.to}>{portal.label}</Link>)}
          <Link to="/about">About ITC</Link>
          <Link to="/connectors">Connected colleges</Link>
          <Link to="/college/register">Register your college</Link>
        </div>
        <div className="home-flash"><FlashBanner /></div>
      </main>
    </>
  );
}
