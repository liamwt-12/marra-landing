import { Link } from "react-router-dom";
import PageShell from "../components/PageShell";

/* "Do referrals suit my store?" A short, plain-English guide. No statistics or
   benchmarks: everything here is reasoning a store owner can check against their own numbers. */

export default function Guide() {
  return (
    <PageShell path="/guide">
      <section style={{ maxWidth: 760, margin: "0 auto", padding: "130px 28px 40px" }}>
        <span style={{ display: "inline-flex", gap: 6, alignItems: "center", background: "var(--coral-light)", color: "var(--coral-text)", fontSize: 12, fontWeight: 700, padding: "5px 12px", borderRadius: 100 }}>● A 5-minute read, for any store</span>
        <h1 style={{ fontWeight: 900, fontSize: "clamp(34px,4.2vw,52px)", lineHeight: 1.06, letterSpacing: "-0.04em", color: "var(--ink)", margin: "18px 0 18px" }}>
          Do referrals suit<br /><span style={{ fontFamily: "'Instrument Serif',serif", fontStyle: "italic", fontWeight: 400, color: "var(--coral)", letterSpacing: "-0.01em" }}>my store?</span>
        </h1>
        <p style={{ fontSize: 18, lineHeight: 1.65, color: "#3A3733" }}>An honest answer takes three questions. You don't need any app to work through them, ours included.</p>
      </section>

      <article className="prose" style={{ maxWidth: 760, margin: "0 auto", padding: "0 28px 40px" }}>
        <h2>1. Would people tell a friend about what you sell<span className="dot">.</span></h2>
        <p>Referrals spread what people already like talking about. Products that get noticed, used often, or given as gifts tend to come up in conversation. Something bought once, quietly, rarely does.</p>
        <p>A useful check: do customers already mention friends who sent them? If you see "my friend recommended you" in reviews or replies, there's something to build on.</p>

        <h2>2. Can your margin carry a discount and a reward<span className="dot">.</span></h2>
        <p>Every referred order costs twice: the friend's discount and the sharer's reward. If the profit on an order is small, a generous offer can turn each referred sale into a loss, and more of them only means a bigger loss.</p>
        <p>Work out the profit on a normal order first: price without VAT, minus product cost, postage, payment fees and returns. Then take off the discount and the reward. If little is left, start with a smaller offer, or don't run a programme yet.</p>
        <p><Link to="/calculator">The calculator does this with your numbers →</Link></p>

        <h2>3. Would those friends have bought anyway<span className="dot">.</span></h2>
        <p>This is the question most referral advice skips. Some friends who arrive through a link would have found you anyway. For them, the discount and the reward are a cost with no extra sale.</p>
        <p>So a referral programme will be "credited" with more sales than it really creates. Keep two numbers apart: revenue the programme is credited with, and sales that are genuinely new. Only the second pays for the offer.</p>

        <h2>Picking a first offer<span className="dot">.</span></h2>
        <ul>
          <li>Start smaller than feels exciting. You can raise an offer later; lowering one feels mean.</li>
          <li>Keep the friend's discount and the sharer's reward simple and easy to say out loud: "£5 off, and £5 for you".</li>
          <li>Reward when the friend's order ships, not when they click. It keeps refunds and cancelled orders out.</li>
          <li>New customers only, unless you deliberately want to reward reorders.</li>
        </ul>

        <h2>What to measure after 60 days<span className="dot">.</span></h2>
        <ul>
          <li>How many referred orders you actually had, against your break-even.</li>
          <li>How many referred customers had ordered from you before. If it's most of them, your offer is mostly a discount for existing customers.</li>
          <li>How much of the reward was actually spent.</li>
          <li>If the real numbers are worse than your guesses, make the offer smaller or stop. That's a good result too: you found out cheaply.</li>
        </ul>

        <h2>When referrals aren't worth it<span className="dot">.</span></h2>
        <p>Thin margins, one-off purchases, and products people don't talk about. If two of those three describe your store, a referral programme probably isn't where your next pound is best spent, and we'd rather you knew that before installing anything.</p>
      </article>

      <section style={{ maxWidth: 760, margin: "0 auto", padding: "20px 28px 100px" }}>
        <div style={{ background: "var(--ink)", borderRadius: 20, padding: "32px 30px", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 20, flexWrap: "wrap" }}>
          <div><p style={{ fontWeight: 900, fontSize: 22, letterSpacing: "-0.02em", color: "#fff" }}>Try it with your own numbers.</p><p style={{ fontSize: 14, color: "rgba(255,255,255,0.72)", marginTop: 4 }}>Free, no email, nothing leaves your browser.</p></div>
          <Link to="/calculator" className="cta-primary">Open the calculator</Link>
        </div>
      </section>
    </PageShell>
  );
}
