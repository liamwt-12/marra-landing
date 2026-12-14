import { Link } from "react-router-dom";
import PageShell from "../components/PageShell";

/* Agencies (round 3): same style as the home page. Placeholders in [brackets]. */

const EYE = { fontSize: 12, fontWeight: 700, color: "var(--coral-text)", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 10 };
const H2 = { fontWeight: 900, fontSize: "clamp(26px,3.5vw,38px)", color: "var(--ink)", letterSpacing: "-0.03em", lineHeight: 1.1 };
const SERIF = { fontFamily: "'Instrument Serif',serif", fontStyle: "italic", fontWeight: 400, color: "var(--coral)", letterSpacing: "-0.01em" };
const PH = { background: "#FBF1DD", color: "#7A4B00", borderRadius: 4, padding: "0 5px", fontWeight: 700 };

function Card({ title, children, tone = "white" }) {
  const t = {
    white: { bg: "#fff", border: "1px solid var(--line)", h: "var(--ink)", p: "#3A3733" },
    ink: { bg: "var(--ink)", border: "none", h: "#fff", p: "rgba(255,255,255,0.72)" },
    coral: { bg: "var(--coral)", border: "none", h: "var(--ink)", p: "rgba(15,14,13,0.8)" },
  }[tone];
  return (
    <div className="lift" style={{ background: t.bg, border: t.border, borderRadius: 18, padding: "30px 28px" }}>
      <h3 style={{ fontWeight: 900, fontSize: 20, letterSpacing: "-0.02em", color: t.h, marginBottom: 8 }}>{title}</h3>
      <p style={{ fontSize: 14, lineHeight: 1.6, color: t.p }}>{children}</p>
    </div>
  );
}

export default function Agencies() {
  return (
    <PageShell path="/agencies">
      <section style={{ maxWidth: 1100, margin: "0 auto", padding: "130px 28px 80px" }}>
        <div style={{ maxWidth: 760 }}>
          <span style={{ display: "inline-flex", gap: 6, alignItems: "center", background: "var(--coral-light)", color: "var(--coral-text)", fontSize: 12, fontWeight: 700, padding: "5px 12px", borderRadius: 100 }}>● For agencies and freelancers</span>
          <h1 style={{ fontWeight: 900, fontSize: "clamp(36px,4.2vw,56px)", lineHeight: 1.04, letterSpacing: "-0.04em", color: "var(--ink)", margin: "18px 0 22px" }}>
            You sell the cake<span style={{ color: "var(--coral)" }}>.</span><br /><span style={SERIF}>We supply the recipe.</span>
          </h1>
          <p style={{ fontSize: 17, lineHeight: 1.65, color: "#3A3733", maxWidth: 560, marginBottom: 30 }}>
            marra is a Shopify referral app at <b style={{ color: "var(--ink)" }}>$14.99 a month per store, flat</b>. No commission on your clients' sales, no markup, no agency cut. If you set it up for a client, you charge for your own work, at your own rate.
          </p>
          <a className="cta-primary" href="mailto:hello@getmarra.com?subject=Agency%20kit">Get the agency kit</a>
          <p style={{ marginTop: 18 }}><a className="text-link" href="mailto:hello@getmarra.com">Email us →</a></p>
        </div>
      </section>

      <div style={{ background: "var(--ink)", padding: "18px 28px" }}>
        <div style={{ maxWidth: 1100, margin: "0 auto", display: "flex", gap: 44, flexWrap: "wrap", justifyContent: "center" }}>
          {[["$14.99", "per store, flat"], ["0%", "commission or markup"], ["Free", "on your dev stores"], ["Yours", "whatever you charge"]].map(([b, t]) => (
            <span key={b} style={{ fontSize: 14, color: "rgba(255,255,255,0.78)" }}><b style={{ color: "var(--coral)", fontWeight: 900, fontSize: 18, marginRight: 8 }}>{b}</b>{t}</span>
          ))}
        </div>
      </div>

      <section style={{ maxWidth: 1100, margin: "0 auto", padding: "80px 28px" }}>
        <div style={{ marginBottom: 36, maxWidth: 560 }}><p style={EYE}>What you get, free</p><h2 style={H2}>The whole recipe kit<span style={{ color: "var(--coral)" }}>.</span></h2></div>
        <div className="stats-grid" style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 14 }}>
          <Card title="Nine recipe cards" tone="ink">Triggers, timings, splits, consent rules and a branded template for each Klaviyo flow, written for each client's offer.</Card>
          <Card title="The email section">One block that shows each customer their link, their code, or an invite to sign up.</Card>
          <Card title="A handover guide">For your client: the Go live switch, the settings, and what to check after 60 days.</Card>
          <Card title="Free on dev stores">Build and test before a client pays anything.</Card>
          <Card title="The calculator" tone="coral">Show a client whether referrals will pay before they start, and when they won't. <Link to="/calculator" style={{ color: "var(--ink)", fontWeight: 700 }}>Open it →</Link></Card>
          <Card title="A named contact"><span style={PH}>[PARTNER CONTACT NAME, EMAIL]</span> for setup questions.</Card>
        </div>
      </section>

      <section style={{ background: "var(--stone)", borderTop: "1px solid var(--line)", borderBottom: "1px solid var(--line)", padding: "80px 28px" }}>
        <div className="hero-grid" style={{ maxWidth: 1100, margin: "0 auto", display: "grid", gridTemplateColumns: "1fr 1fr", gap: 56 }}>
          <div><p style={EYE}>Low risk for clients</p><h2 style={H2}>Nothing hidden in the theme<span style={{ color: "var(--coral)" }}>.</span></h2>
            <p style={{ fontSize: 16, lineHeight: 1.7, color: "#3A3733", marginTop: 14 }}>An app embed and a checkout block. No theme code edits, nothing left behind on uninstall, and nothing goes live until the store clicks Go live.</p></div>
          <div><p style={EYE}>Build once</p><h2 style={H2}>Use it for every client<span style={{ color: "var(--coral)" }}>.</span></h2>
            <p style={{ fontSize: 16, lineHeight: 1.7, color: "#3A3733", marginTop: 14 }}>Build the flows in your own Klaviyo from the recipe cards, then use Klaviyo's account-to-account clone for each client you manage. You need access to both accounts.</p></div>
        </div>
      </section>

      <section style={{ maxWidth: 760, margin: "0 auto", padding: "80px 28px" }}>
        <div style={{ marginBottom: 28 }}><p style={EYE}>Questions agencies ask</p><h2 style={H2}>Straight answers<span style={{ color: "var(--coral)" }}>.</span></h2></div>
        <div style={{ display: "grid", gap: 10 }}>
          <Card title="Do you pay commission?">No. Your recommendation should depend on whether marra is right for the client, not on what we pay you.</Card>
          <Card title="Can I mark up the price?">No. Every store pays $14.99 through Shopify. Charge for your own work.</Card>
          <Card title="How long does setup take?"><span style={PH}>[Fill in once measured on real setups]</span></Card>
        </div>
      </section>
    </PageShell>
  );
}
