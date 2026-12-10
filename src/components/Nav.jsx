import { useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";

export default function Nav() {
  const [scrolled, setScrolled] = useState(false);
  // Pages that open on a dark band: light text until the bar turns solid.
  const onDark = useLocation().pathname === "/calculator" && !scrolled;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 50);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <nav style={{
      position: "fixed", inset: "0 0 auto 0", zIndex: 200,
      background: scrolled ? "rgba(250,249,247,0.92)" : "transparent",
      backdropFilter: scrolled ? "blur(16px)" : "none",
      WebkitBackdropFilter: scrolled ? "blur(16px)" : "none",
      borderBottom: scrolled ? "1px solid var(--line)" : "1px solid transparent",
      transition: "all 0.3s",
    }}>
      <div style={{ maxWidth: 1100, margin: "0 auto", padding: "15px 28px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <Link to="/" style={{ display: "flex", alignItems: "center", gap: 10, textDecoration: "none" }}>
            <span style={{ fontWeight: 900, fontSize: 20, color: onDark ? "#fff" : "var(--ink)", letterSpacing: "-0.05em", transition: "color 0.3s" }}>marra<span style={{ color: "var(--coral)" }}>.</span></span>
            <span style={{
              display: "inline-flex", alignItems: "center",
              background: "var(--coral-strong)", color: "#fff",
              fontSize: 11, fontWeight: 800, letterSpacing: "0.04em", textTransform: "uppercase",
              padding: "3px 9px", borderRadius: 100,
            }}>Live</span>
          </Link>
          <div className={`hide-mob${onDark ? " nav-on-dark" : ""}`} style={{ display: "flex", gap: 24, marginLeft: 22 }}>
            <Link to="/calculator" className="nav-link">Calculator</Link>
            <Link to="/#features" className="nav-link">Features</Link>
            <Link to="/agencies" className="nav-link">Agencies</Link>
            <Link to="/#pricing" className="nav-link">Pricing</Link>
          </div>
        </div>
        <Link to="/calculator" className="show-mob text-link" style={{ fontSize: 14, color: onDark ? "#fff" : undefined }}>Calculator</Link>
        <a href="https://apps.shopify.com/marra" className="cta-primary hide-mob" style={{ padding: "9px 18px", fontSize: 14 }}>Install on Shopify</a>
      </div>
    </nav>
  );
}
