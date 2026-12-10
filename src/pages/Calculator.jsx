import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import PageShell from "../components/PageShell";
import { DEFAULTS, calculate, needToBeTrue } from "../lib/calc";
import { summarise, sampleCSV } from "../lib/orders";

/* The honest calculator (round 3). Everything runs in the browser: no
   requests, no storage, no email. The plan lives in the URL #hash only. */

const SYM = { GBP: "£", USD: "$", EUR: "€" };
const LABEL = { worth: "Worth trying", marginal: "Marginal", loses: "Loses money" };
const PRESETS = {
  marginal: { ...DEFAULTS },
  loses: { ...DEFAULTS, discount: 10, reward: 10 },
  worth: { ...DEFAULTS, aov: 70, productCost: 20, referredPerMonth: 15 },
};
const CHOICES = [
  ["£3 off, £3 reward", "fixed", 3, 3], ["£5 off, £5 reward", "fixed", 5, 5], ["£5 off, £10 reward", "fixed", 5, 10], ["£10 off, £10 reward", "fixed", 10, 10],
  ["10% off, £5 reward", "percent", 10, 5], ["15% off, £5 reward", "percent", 15, 5], ["20% off, £10 reward", "percent", 20, 10],
];

const reduced = () => typeof window !== "undefined" && window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* Numbers that settle into place (off with reduced motion). */
function useCountUp(target, ms = 450) {
  const [v, setV] = useState(target);
  const from = useRef(target);
  useEffect(() => {
    if (reduced() || !Number.isFinite(target)) { setV(target); from.current = target; return; }
    const start = performance.now(), a = from.current, b = target;
    let raf;
    const step = (t) => {
      const k = Math.min(1, (t - start) / ms), e = 1 - Math.pow(1 - k, 3);
      setV(a + (b - a) * e);
      if (k < 1) raf = requestAnimationFrame(step); else from.current = b;
    };
    raf = requestAnimationFrame(step);
    return () => { cancelAnimationFrame(raf); from.current = b; };
  }, [target, ms]);
  return v;
}

function readHash() {
  try {
    const h = window.location.hash.slice(1);
    if (!h) return null;
    const o = Object.fromEntries(new URLSearchParams(h));
    if (o.pricesIncludeVat !== undefined) o.pricesIncludeVat = o.pricesIncludeVat !== "false";
    if (o.firstOrders !== undefined) o.firstOrders = o.firstOrders !== "false";
    return o;
  } catch { return null; }
}

function copyText(text, setMsg) {
  const done = () => setMsg("Copied");
  const fallback = () => {
    const ta = document.createElement("textarea"); ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
    document.body.appendChild(ta); ta.select();
    try { document.execCommand("copy"); done(); } catch { setMsg("Select and copy"); }
    ta.remove();
  };
  if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(done, fallback); else fallback();
}

function CopyButton({ text }) {
  const [msg, setMsg] = useState("Copy");
  useEffect(() => { if (msg === "Copy") return; const t = setTimeout(() => setMsg("Copy"), 1400); return () => clearTimeout(t); }, [msg]);
  return <button type="button" className={`c-copy${msg !== "Copy" ? " ok" : ""}`} onClick={() => copyText(text, setMsg)}>{msg}</button>;
}

function Seg({ value, options, onChange, label }) {
  return (
    <div className="c-seg" role="group" aria-label={label}>
      {options.map(([v, l]) => <button key={String(v)} type="button" aria-pressed={String(value) === String(v)} onClick={() => onChange(v)}>{l}</button>)}
    </div>
  );
}

export default function Calculator() {
  const [s, setS] = useState(() => ({ ...DEFAULTS, storeName: "", firstOrders: true, ...(typeof window !== "undefined" ? readHash() || {} : {}) }));
  const [fromFile, setFromFile] = useState({});
  const [imp, setImp] = useState(null);
  const [drag, setDrag] = useState(false);
  const [cmp, setCmp] = useState([3, 4]);
  const [linkMsg, setLinkMsg] = useState("Copy link to this plan");
  const fileRef = useRef(null);

  const sym = SYM[s.currency] || "£";
  const fmt = (n) => (n < 0 ? "−" : "") + sym + Math.abs(n).toFixed(2);
  const set = (k) => (v) => setS((o) => ({ ...o, [k]: typeof v === "string" ? v.replace(",", ".") : v }));

  const r = useMemo(() => calculate(s), [s]);
  const need = useMemo(() => needToBeTrue(s), [s]);

  // The plan lives in the link (#hash), never sent to a server.
  useEffect(() => {
    const keys = ["currency", "aov", "productCost", "postage", "returnsPct", "feePct", "feeFixed", "pricesIncludeVat", "vatPct", "discountType", "discount", "reward", "redemptionPct", "monthlyCosts", "referredPerMonth", "newSharePct", "storeName", "firstOrders"];
    const q = new URLSearchParams(keys.map((k) => [k, String(s[k] ?? "")]));
    window.history.replaceState(null, "", "#" + q.toString());
  }, [s]);

  const gain = useCountUp(r.gainPerReferred);
  const monthly = useCountUp(r.monthly);
  const N = Number(s.referredPerMonth) || 0, g = Number(s.newSharePct) || 0;
  const be = r.breakEven;
  const scale = Math.max(10, N, be || 0) * 1.25;

  const loadSummary = (res) => {
    setImp(res);
    if (!res.ok) return;
    const f = {}; Object.keys(res.fill).forEach((k) => (f[k] = true)); setFromFile(f);
    setS((o) => ({ ...o, ...res.fill, ...(res.currency && SYM[res.currency] ? { currency: res.currency } : {}), ...(res.fill.vatPct ? { pricesIncludeVat: true } : {}) }));
  };
  const readFile = (file) => {
    if (!file) return;
    if (file.size > 60 * 1024 * 1024) return setImp({ ok: false, error: "That file is over 60 MB. Export a shorter date range." });
    const fr = new FileReader();
    fr.onload = () => loadSummary(summarise(String(fr.result)));
    fr.onerror = () => setImp({ ok: false, error: "The file could not be read." });
    fr.readAsText(file);
  };
  useEffect(() => {
    const stop = (e) => e.preventDefault();
    window.addEventListener("dragover", stop); window.addEventListener("drop", stop);
    return () => { window.removeEventListener("dragover", stop); window.removeEventListener("drop", stop); };
  }, []);

  const offerText = s.discountType === "percent" ? `${Number(s.discount)}%` : `${sym}${Number(s.discount)}`;
  const rewardText = `${sym}${Number(s.reward)}`;
  const store = (s.storeName || "").trim() || "our shop";
  const firstBit = s.firstOrders ? " their first order" : " their order";
  const copies = [
    { k: "WhatsApp or text message", t: `Here's ${offerText} off at ${store}${s.firstOrders ? ", for your first order" : ""}: [your link]` },
    { k: "Thank-you page heading", t: `Share the love: give ${offerText}, get ${rewardText}` },
    { k: "Thank-you page text", t: `Send your link to a friend. They get ${offerText} off${firstBit}, and you get ${rewardText} when their order ships.` },
    { k: "Email subject lines", t: `${offerText} off for a friend, ${rewardText} for you\nKnow someone who'd love ${store}?\nYour link to share ${store}` },
    { k: "Packing slip or insert card", t: `Love it? Give a friend ${offerText} off${firstBit}, and get ${rewardText} when they order. Get your link: [your referral page]` },
    { k: "Store banner (for a friend who arrives)", t: `Your friend sent you ${offerText} off${s.firstOrders ? ", for first orders" : ""}. It's applied at checkout.` },
  ];

  const offerOf = (i) => { const c = CHOICES[i]; return { label: c[0].replace(/£/g, sym), discountType: c[1], discount: c[2], reward: c[3] }; };
  const cards = [{ you: true, o: {} }, { o: offerOf(cmp[0]) }, { o: offerOf(cmp[1]) }].map((c) => {
    const x = { ...s, ...c.o }, rr = calculate(x), nn = needToBeTrue(x);
    const label = (x.discountType === "percent" ? `${Number(x.discount)}% off` : `${sym}${Number(x.discount)} off`) + `, ${sym}${Number(x.reward)} reward`;
    return { ...c, label, rr, nn };
  });

  const field = (k, label, opt = {}) => (
    <div className={opt.wide ? "wide" : ""}>
      <label className="c-label" htmlFor={`c-${k}`}>{label}{fromFile[k] && <span className="c-ff">from your file</span>}</label>
      <div className={`c-affix ${opt.pct ? "post" : "pre"}`}>
        {!opt.pct && <span>{sym}</span>}
        <input id={`c-${k}`} type="text" inputMode="decimal" value={s[k]} onChange={(e) => set(k)(e.target.value)} disabled={opt.disabled} />
        {opt.pct && <span>%</span>}
      </div>
      {opt.hint && <span className="c-hint">{opt.hint}</span>}
    </div>
  );
  const pct = (n) => Math.round(n * 100) + "%";

  const printPlan = () => { document.body.classList.add("printing-plan"); window.print(); setTimeout(() => document.body.classList.remove("printing-plan"), 500); };
  const copyLink = () => copyText(window.location.href, (m) => { setLinkMsg(m === "Copied" ? "Link copied" : m); setTimeout(() => setLinkMsg("Copy link to this plan"), 1600); });

  const today = new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });

  return (
    <PageShell path="/calculator">
      <style>{CALC_CSS}</style>

      <header className="c-hero">
        <div className="c-glow calc-band-glow" aria-hidden="true" />
        <div className="c-hero-in">
          <span className="c-kicker">● Free · no email · nothing leaves your browser</span>
          <h1 className="c-title">Will referrals pay<br />for <span className="c-accent">your store?</span></h1>
          <p className="c-lead">Your numbers in, a straight answer out. Including when the answer is no.</p>
          <div className={`c-imp${drag ? " drag" : ""}`}
            onDragEnter={(e) => { e.preventDefault(); setDrag(true); }} onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
            onDragLeave={() => setDrag(false)} onDrop={(e) => { e.preventDefault(); setDrag(false); readFile(e.dataTransfer.files[0]); }}>
            <div className="c-imp-ico" aria-hidden="true">↥</div>
            <div className="c-imp-text"><b>Drop your Shopify orders export</b><span>We'll fill in your average order, VAT and returns. Read on this page only, never uploaded.</span></div>
            <div className="c-imp-btns">
              <button type="button" className="c-ghost" onClick={() => fileRef.current && fileRef.current.click()}>Choose file</button>
              <input ref={fileRef} type="file" accept=".csv,text/csv" hidden onChange={(e) => readFile(e.target.files[0])} />
              <button type="button" className="c-ghost" onClick={() => loadSummary(summarise(sampleCSV()))}>Try a sample</button>
            </div>
          </div>
          {imp && (
            <div className={`c-imp-out${imp.ok ? "" : " bad"}`} role="status">
              {!imp.ok ? imp.error : (<>
                <div><b>Read {imp.orders} orders</b>{imp.from && imp.to ? ` from ${imp.from.toLocaleDateString("en-GB", { day: "numeric", month: "short" })} to ${imp.to.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}` : ""}{imp.skipped ? ` (left out ${imp.skipped} cancelled, voided or unpaid)` : ""}. Nothing was uploaded.</div>
                <div><b>Filled in:</b> average order {sym}{imp.fill.aov.toFixed(2)} (goods, before shipping) · returns {imp.fill.returnsPct}%{imp.fill.vatPct ? ` · VAT ${imp.fill.vatPct}%` : " · no tax found, check VAT"}.</div>
                <div><b>Also in your file, not used in the maths:</b> {imp.info.discountShare}% of orders used a discount code · {imp.info.repeatOrderShare}% came from customers who ordered more than once in this period · customers paid {sym}{imp.info.shippingCharged.toFixed(2)} shipping on average.</div>
                <div><b>Your file can't tell us:</b> product cost, your postage cost, payment fees, or how many referred orders would be genuinely new. Those stay your call.</div>
                <div><button type="button" className="c-ghost" onClick={() => { setImp(null); setFromFile({}); }}>Forget the file</button></div>
              </>)}
            </div>
          )}
          <div className="c-presets"><span>Or start from an example:</span>
            {[["marginal", "Marginal"], ["loses", "Loses money"], ["worth", "Worth trying"]].map(([k, l]) => (
              <button key={k} type="button" onClick={() => { setS((o) => ({ ...o, ...PRESETS[k] })); setFromFile({}); }}>{l}</button>
            ))}
          </div>
        </div>
      </header>

      <div className="c-body">
        <aside className="c-res" aria-live="polite">
          <div className="c-panel">
            <div className="c-top"><span className="c-cap">Your result</span><span className={`c-pill ${r.verdict.level}`}>{LABEL[r.verdict.level]}</span></div>
            <p className="c-verdict">{r.verdict.title}</p>
            <p className="c-vtext">{r.verdict.text}</p>
            <div className="c-figs">
              <div><b className={`c-big${r.gainPerReferred < 0 ? " neg" : ""}`}>{fmt(gain)}</b><span>per referred order, if {g}% are genuinely new</span></div>
              <div><b className={`c-mid${r.monthly < 0 ? " neg" : ""}`}>{fmt(monthly)}</b><span>extra profit a month at {N} referred orders</span></div>
            </div>
            <div className="c-meter-h"><span>Break-even</span><b>{be === null ? "Not reachable at this guess" : `${be} referred orders a month`}</b></div>
            <div className="c-meter" role="img" aria-label={`You expect ${N}; break-even is ${be === null ? "not reachable" : be}`}>
              <i style={{ width: `${Math.min(100, (100 * N) / scale)}%` }} />
              {be !== null && <em style={{ left: `calc(${Math.min(100, (100 * be) / scale)}% - 1px)` }} />}
            </div>
            <div className="c-meter-f"><span>{be === null ? "No volume pays" : `You need ${be}`}</span><span>You expect {N}</span></div>
            <div className="c-sens">
              {r.sensitivity.map((x) => (
                <div key={x.newShare} className={`${x.gain < 0 ? "neg" : "pos"}${Math.round(x.newShare * 100) === g ? " on" : ""}`}><b>{fmt(x.gain)}</b>{Math.round(x.newShare * 100)}% new</div>
              ))}
            </div>
            <div className="c-need">
              <h4>What would need to be true</h4>
              {need.bestCasePerOrder <= 0 ? (
                <p><b>This offer can't pay at any volume.</b> Even if every referred order were a brand-new customer, each would lose {fmt(need.bestCasePerOrder)}.</p>
              ) : (<>
                <p>{need.possible ? <>At <b>{N}</b> referred orders a month, at least <b>{pct(need.shareAtVolume)}</b> must be genuinely new sales to cover the costs.</> : N > 0 ? <>At <b>{N}</b> a month it can't cover its costs even if every one is new. You'd need at least <b>{need.volumeIfAllNew}</b>, all new.</> : "Add how many referred orders you expect a month."}</p>
                <p>{need.volumeAtGuess ? <>At your guess of {g}% new, you'd need <b>{need.volumeAtGuess}</b> referred orders a month.</> : <>At your guess of {g}% new, no number of referred orders makes it pay.</>}</p>
                <p>Best case, if every referred order is new: {fmt(need.bestCasePerOrder)} per order.</p>
              </>)}
            </div>
            <div className="c-rows">
              <div><span>Profit on a normal order</span><b>{fmt(r.contributionNormal)}</b></div>
              <div><span>Profit on a referred order</span><b>{fmt(r.contributionReferred)}</b></div>
              <div><span>Expected reward cost per order</span><b>{fmt(r.rewardCost)}</b></div>
            </div>
            {r.warnings.length > 0 && <ul className="c-warn">{r.warnings.map((w) => <li key={w}>{w}</li>)}</ul>}
            <p className="c-attrib">The programme would be credited with about {fmt(r.attributedRevenue)} of sales a month. That's attributed revenue, not extra profit: some would have happened anyway.</p>
            <div className="c-actions">
              <button type="button" className="cta-primary c-sm" onClick={printPlan}>Print my plan</button>
              <button type="button" className="c-ghost" onClick={copyLink}>{linkMsg}</button>
            </div>
          </div>
        </aside>

        <form className="c-form" onSubmit={(e) => e.preventDefault()} noValidate>
          <section className="c-step">
            <div className="c-step-h"><span className="c-num">1</span><div><h2>Your orders</h2><p>What a normal order looks like today.</p></div></div>
            <div className="c-fields">
              <div className="wide"><span className="c-label">Currency</span><Seg label="Currency" value={s.currency} onChange={set("currency")} options={[["GBP", "£ GBP"], ["USD", "$ USD"], ["EUR", "€ EUR"]]} /></div>
              {field("aov", "Average order", { hint: "What a customer pays, incl. VAT." })}
              {field("productCost", "Product cost", { hint: "What the goods in it cost you." })}
              {field("postage", "Postage and packing", { hint: "Your cost, less what they pay." })}
              {field("returnsPct", "Returns", { pct: true })}
              {field("feePct", "Payment fee", { pct: true })}
              {field("feeFixed", "Plus per order", { hint: "Check your payment provider's rates." })}
              <div className="wide"><span className="c-label">Prices include VAT?{fromFile.vatPct && <span className="c-ff">from your file</span>}</span>
                <div className="c-inline"><Seg label="Prices include VAT" value={s.pricesIncludeVat} onChange={set("pricesIncludeVat")} options={[[true, "Yes"], [false, "No"]]} />
                  <div className="c-affix post" style={{ width: 110 }}><input aria-label="VAT rate" type="text" inputMode="decimal" value={s.vatPct} onChange={(e) => set("vatPct")(e.target.value)} disabled={!s.pricesIncludeVat} /><span>%</span></div></div></div>
            </div>
          </section>
          <section className="c-step">
            <div className="c-step-h"><span className="c-num">2</span><div><h2>Your offer</h2><p>What the friend gets, and what the sharer gets.</p></div></div>
            <div className="c-fields">
              <div className="wide"><span className="c-label">Friend's discount</span>
                <div className="c-inline"><Seg label="Discount type" value={s.discountType} onChange={set("discountType")} options={[["fixed", "Amount off"], ["percent", "% off"]]} />
                  <div className={`c-affix ${s.discountType === "percent" ? "post" : "pre"}`} style={{ width: 140 }}>{s.discountType !== "percent" && <span>{sym}</span>}<input aria-label="Discount" type="text" inputMode="decimal" value={s.discount} onChange={(e) => set("discount")(e.target.value)} />{s.discountType === "percent" && <span>%</span>}</div></div></div>
              {field("reward", "Sharer's reward", { hint: "Store credit or a code." })}
              {field("redemptionPct", "Rewards actually spent", { pct: true, hint: "100% is the cautious choice." })}
              {field("monthlyCosts", "Monthly costs", { wide: true, hint: "Your referral app plus any extra email costs. marra is $14.99 a month (about £11.80)." })}
            </div>
          </section>
          <section className="c-step">
            <div className="c-step-h"><span className="c-num">3</span><div><h2>Your best guesses</h2><p>Nobody knows these in advance. That's why we show a range.</p></div></div>
            <div className="c-fields">
              <div className="wide"><label className="c-label" htmlFor="c-n">Referred orders a month</label>
                <div className="c-range"><input id="c-n" type="range" min="0" max="100" step="1" value={s.referredPerMonth} style={{ "--p": `${s.referredPerMonth}%` }} onChange={(e) => set("referredPerMonth")(e.target.value)} /><span>{s.referredPerMonth}</span></div>
                <span className="c-hint">Start low. You can check the real number after 60 days.</span></div>
              <div className="wide"><label className="c-label" htmlFor="c-ns">Share that are genuinely new sales</label>
                <div className="c-range"><input id="c-ns" type="range" min="0" max="100" step="5" value={s.newSharePct} style={{ "--p": `${s.newSharePct}%` }} onChange={(e) => set("newSharePct")(e.target.value)} /><span>{s.newSharePct}%</span></div>
                <p className="c-why">Some friends would have bought from you anyway. For them, the discount and the reward are a cost with no extra sale. It's the number that matters most, and the hardest to know.</p></div>
            </div>
          </section>
        </form>
      </div>

      <section className="c-wrap">
        <div className="c-sec-h"><div><span className="c-eyebrow">Side by side</span><h2>Your offer against two others<span className="dot">.</span></h2><p>Same store, same guesses. Only the offer changes.</p></div>
          <div className="c-selects">
            {[0, 1].map((k) => (
              <label key={k}>{k ? "and" : "Compare with"} <select value={cmp[k]} onChange={(e) => setCmp((c) => (k ? [c[0], +e.target.value] : [+e.target.value, c[1]]))}>{CHOICES.map((c, i) => <option key={i} value={i}>{c[0].replace(/£/g, sym)}</option>)}</select></label>
            ))}
          </div></div>
        <div className="c-cards">
          {cards.map((c, i) => (
            <div key={i} className={`c-card lift${c.you ? " you" : ""}`}>
              <span className="lbl">{c.you ? "Your offer" : "Alternative"}</span><h3>{c.label}</h3>
              <span className={`c-tag ${c.rr.verdict.level}`}>{LABEL[c.rr.verdict.level]}</span>
              <div className={`gg${c.rr.gainPerReferred < 0 ? " neg" : ""}`}>{fmt(c.rr.gainPerReferred)}</div><p className="gs">per referred order at {g}% new</p>
              <div className="rr"><span>If 25% / 75% are new</span><b>{fmt(c.rr.sensitivity[0].gain)} / {fmt(c.rr.sensitivity[2].gain)}</b></div>
              <div className="rr"><span>Break-even a month</span><b>{c.rr.breakEven === null ? "Never" : c.rr.breakEven}</b></div>
              <div className="rr"><span>Must be genuinely new</span><b>{c.nn.bestCasePerOrder <= 0 ? "Can't pay" : c.nn.possible ? pct(c.nn.shareAtVolume) : "Over 100%"}</b></div>
            </div>
          ))}
        </div>
      </section>

      <section className="c-wrap">
        <div className="c-sec-h"><div><span className="c-eyebrow">Your wording, ready to use</span><h2>Copy it, paste it, done<span className="dot">.</span></h2><p>Filled in with your offer. Works with any referral app: swap in your own link.</p></div>
          <div className="c-bank-opts">
            <label className="c-label" htmlFor="c-store">Your store's name (optional)</label>
            <input id="c-store" type="text" placeholder="e.g. Hartley Tea" value={s.storeName} onChange={(e) => set("storeName")(e.target.value)} maxLength={40} />
            <label className="c-check"><input type="checkbox" checked={s.firstOrders} onChange={(e) => set("firstOrders")(e.target.checked)} /> For a friend's first order only</label>
          </div></div>
        <div className="c-bank">
          <div className="c-bank-list">
            {copies.map((c) => (
              <div key={c.k} className="c-bank-item"><div><span>{c.k}</span><p>{c.t.split("\n").map((l, i) => <span key={i} className="line">{l}</span>)}</p></div><CopyButton text={c.t} /></div>
            ))}
          </div>
          <div className="c-previews" aria-label="Previews of your wording">
            <div className="c-phone">
              <div className="c-phone-top"><b>A friend</b><span>today</span></div>
              <div className="c-bubble">{copies[0].t.replace("[your link]", "")}<u>{(s.storeName || "yourstore").toLowerCase().replace(/[^a-z0-9]+/g, "") || "yourstore"}.com/r/sam</u><i>12:04 ✓✓</i></div>
            </div>
            <div className="c-banner-prev"><span className="cap">Banner a friend sees on your store</span><div className="c-banner"><b>Your friend sent you {offerText} off{s.firstOrders ? ", for first orders." : "."}</b> It's applied at checkout.</div></div>
          </div>
        </div>
      </section>

      <section className="c-wrap c-how">
        <span className="c-eyebrow">How we work it out</span>
        <p>Profit per order is the price without VAT, minus product cost, postage, payment fees and returns. A referred order is the same at the discounted price, and may cost a reward. Orders that would have happened anyway only cost you money, so they count as a loss. Revenue the programme would be credited with is shown separately, because not all of it is new. An estimate, not a forecast. VAT treatment of store credit varies: check with your accountant.</p>
        <p style={{ marginTop: 14 }}><Link to="/guide" className="text-link">Read the guide: do referrals suit my store? →</Link></p>
      </section>

      <div className="c-bar" aria-hidden="true"><span className={`dot ${r.verdict.level}`} /><span>Your result</span><b>{LABEL[r.verdict.level]} · {fmt(r.gainPerReferred)} per order</b></div>

      <div id="plan-print">
        <div style={{ fontWeight: 900, fontSize: 18 }}>marra<span style={{ color: "#FF5C47" }}>.</span></div>
        <h1>Your referral plan</h1>
        <p>{today}. Worked out in your browser. An estimate, not a forecast.</p>
        <p className="v">{r.verdict.title} {r.verdict.text}</p>
        <h2>Your numbers</h2>
        <table><tbody>
          {[["Average order", `${sym}${Number(s.aov).toFixed(2)}`, "aov"], ["Product cost", `${sym}${Number(s.productCost).toFixed(2)}`], ["Postage and packing", `${sym}${Number(s.postage).toFixed(2)}`], ["Returns", `${s.returnsPct}%`, "returnsPct"], ["Payment fees", `${s.feePct}% + ${sym}${Number(s.feeFixed).toFixed(2)}`], ["VAT", s.pricesIncludeVat ? `${s.vatPct}% included` : "not included", "vatPct"], ["Friend gets", `${offerText} off`], ["Sharer gets", rewardText], ["Rewards spent", `${s.redemptionPct}%`], ["Monthly costs", `${sym}${Number(s.monthlyCosts).toFixed(2)}`], ["Referred orders a month (guess)", s.referredPerMonth], ["Genuinely new (guess)", `${s.newSharePct}%`]].map(([a, b, k]) => (
            <tr key={a}><td>{a}{k && fromFile[k] ? " (from your orders export)" : ""}</td><td>{b}</td></tr>
          ))}
        </tbody></table>
        <h2>What it works out to</h2>
        <table><tbody>
          <tr><td>Gain per referred order at {g}% new</td><td>{fmt(r.gainPerReferred)}</td></tr>
          <tr><td>If 25% / 50% / 75% are new</td><td>{r.sensitivity.map((x) => fmt(x.gain)).join(" / ")}</td></tr>
          <tr><td>Extra profit a month</td><td>{fmt(r.monthly)}</td></tr>
          <tr><td>Break-even</td><td>{be === null ? "Never at this guess" : `${be} referred orders a month`}</td></tr>
          <tr><td>Share that must be genuinely new at {N} a month</td><td>{need.bestCasePerOrder <= 0 ? "Can't pay" : need.possible ? pct(need.shareAtVolume) : "Over 100%"}</td></tr>
          <tr><td>Revenue credited to the programme</td><td>{fmt(r.attributedRevenue)} a month (attributed, not extra profit)</td></tr>
        </tbody></table>
        <h2>Your wording</h2>
        <table><tbody>{copies.map((c) => <tr key={c.k}><td>{c.k}</td><td style={{ whiteSpace: "pre-line" }}>{c.t}</td></tr>)}</tbody></table>
        <h2>After 60 days, check</h2>
        <table><tbody>
          <tr><td>1</td><td>How many referred orders you actually had, against the break-even above.</td></tr>
          <tr><td>2</td><td>How many referred customers had ordered from you before.</td></tr>
          <tr><td>3</td><td>How much of the reward credit was spent.</td></tr>
          <tr><td>4</td><td>If the real numbers are worse than your guesses, make the offer smaller or stop.</td></tr>
        </tbody></table>
        <p style={{ marginTop: 14, color: "#6B6760" }}>getmarra.com/calculator</p>
      </div>
    </PageShell>
  );
}

const CALC_CSS = `
.c-hero{position:relative;overflow:hidden;background:var(--ink);color:#fff;padding:140px 28px 56px}
.c-glow{position:absolute;right:-200px;top:-240px;width:700px;height:700px;border-radius:50%;background:radial-gradient(circle,rgba(255,92,71,.26),rgba(255,92,71,0) 64%);pointer-events:none}
.c-hero-in{position:relative;max-width:1044px;margin:0 auto}
.c-kicker{display:inline-flex;gap:6px;align-items:center;font-size:12px;font-weight:700;color:#FF8A78;background:rgba(255,92,71,.14);border-radius:100px;padding:5px 12px}
.c-title{font-weight:900;font-size:clamp(38px,5.2vw,64px);line-height:1.02;letter-spacing:-.045em;margin:18px 0 12px;color:#fff}
.c-accent{font-family:'Instrument Serif',serif;font-style:italic;font-weight:400;letter-spacing:-.01em;color:var(--coral)}
.c-lead{font-size:18px;line-height:1.6;color:rgba(255,255,255,.72);max-width:520px}
.c-imp{margin-top:30px;display:grid;grid-template-columns:auto 1fr auto;gap:16px;align-items:center;border:1.5px dashed rgba(255,255,255,.24);background:rgba(255,255,255,.05);border-radius:16px;padding:16px 18px;transition:border-color .2s,background .2s}
.c-imp.drag{border-color:var(--coral);background:rgba(255,92,71,.12)}
.c-imp-ico{width:42px;height:42px;border-radius:12px;background:rgba(255,92,71,.16);color:#FF8A78;display:grid;place-items:center;font-size:20px;font-weight:900}
.c-imp-text{display:grid;gap:2px}.c-imp-text b{font-size:15px}.c-imp-text span{font-size:13px;color:rgba(255,255,255,.65)}
.c-imp-btns{display:flex;gap:8px;flex-wrap:wrap}
.c-ghost{font:700 13px 'Satoshi',sans-serif;border-radius:10px;padding:10px 14px;cursor:pointer;background:rgba(255,255,255,.1);color:#fff;border:1px solid rgba(255,255,255,.2);transition:background .2s}
.c-ghost:hover{background:rgba(255,255,255,.18)}
.c-imp-out{margin-top:12px;background:rgba(255,255,255,.07);color:rgba(255,255,255,.82);border-radius:14px;padding:14px 18px;font-size:13.5px;display:grid;gap:6px;line-height:1.5}
.c-imp-out b{color:#fff}.c-imp-out.bad{background:rgba(161,18,31,.38)}
.c-presets{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:16px;font-size:13px;color:rgba(255,255,255,.6)}
.c-presets button{font:700 12.5px 'Satoshi',sans-serif;background:transparent;color:#fff;border:1px solid rgba(255,255,255,.2);border-radius:100px;padding:6px 12px;cursor:pointer}
.c-presets button:hover{border-color:rgba(255,255,255,.5)}

.c-body{display:grid;grid-template-columns:minmax(0,1fr) 420px;gap:28px;align-items:start;max-width:1100px;margin:0 auto;padding:32px 28px 8px}
.c-res{position:sticky;top:80px;grid-column:2;grid-row:1}
.c-form{grid-column:1;grid-row:1;display:grid;gap:14px}
.c-step{background:#fff;border:1px solid rgba(0,0,0,.06);border-radius:20px;padding:24px 24px 10px;box-shadow:0 1px 2px rgba(15,14,13,.04),0 10px 30px rgba(15,14,13,.04)}
.c-step-h{display:flex;gap:14px;align-items:flex-start;margin-bottom:6px}
.c-num{flex:none;width:32px;height:32px;border-radius:50%;background:var(--ink);color:#fff;font-weight:900;font-size:14px;display:grid;place-items:center}
.c-step-h h2{font-size:18px;font-weight:900;letter-spacing:-.02em;color:var(--ink)}
.c-step-h p{font-size:13.5px;color:var(--muted);margin-top:1px}
.c-fields{display:grid;grid-template-columns:1fr 1fr;gap:16px 14px;margin:14px 0}
.c-fields .wide{grid-column:1/-1}
.c-label{display:block;font-size:13px;font-weight:700;color:var(--ink);margin-bottom:6px}
.c-hint{display:block;font-size:12.5px;color:var(--muted);margin-top:4px}
.c-ff{display:inline-block;margin-left:6px;font-size:11px;font-weight:700;background:#EAF6EE;color:#166534;border-radius:100px;padding:1px 7px;vertical-align:middle}
.c-affix{position:relative}
.c-affix span{position:absolute;top:50%;transform:translateY(-50%);color:var(--muted);font-weight:700;pointer-events:none}
.c-affix.pre span{left:14px}.c-affix.pre input{padding-left:30px}.c-affix.post span{right:14px}
.c-step input[type=text],.c-bank-opts input[type=text]{width:100%;height:50px;font:600 16px 'Satoshi',sans-serif;color:var(--ink);background:#FCFBF9;border:1px solid #E4E0DA;border-radius:12px;padding:0 14px;transition:border-color .15s,box-shadow .15s,background .15s}
.c-step input[type=text]:hover{border-color:#D5D0C8}
.c-step input[type=text]:focus,.c-bank-opts input:focus{outline:none;background:#fff;border-color:var(--coral-strong);box-shadow:0 0 0 4px rgba(255,92,71,.16)}
.c-step input:disabled{opacity:.5}
.c-step .c-affix.pre input{padding-left:30px}.c-step .c-affix.post input{padding-right:34px}
.c-inline{display:flex;gap:10px;align-items:center;flex-wrap:wrap}
.c-seg{display:inline-flex;background:#F1EEEA;border-radius:12px;padding:4px;gap:3px;flex-wrap:wrap}
.c-seg button{font:700 13.5px 'Satoshi',sans-serif;border:0;background:transparent;color:#3A3733;padding:10px 14px;border-radius:9px;cursor:pointer}
.c-seg button[aria-pressed=true]{background:#fff;color:var(--ink);box-shadow:0 1px 2px rgba(0,0,0,.1)}
.c-range{display:flex;align-items:center;gap:16px}
.c-range span{min-width:64px;text-align:right;font-weight:900;font-size:22px;letter-spacing:-.02em}
.c-range input{flex:1;-webkit-appearance:none;appearance:none;height:8px;border-radius:8px;background:linear-gradient(90deg,var(--coral-strong) var(--p,50%),#E9E5DF var(--p,50%));outline:none}
.c-range input::-webkit-slider-thumb{-webkit-appearance:none;width:28px;height:28px;border-radius:50%;background:#fff;border:2px solid var(--coral-strong);box-shadow:0 2px 8px rgba(15,14,13,.18);cursor:pointer}
.c-range input::-moz-range-thumb{width:26px;height:26px;border-radius:50%;background:#fff;border:2px solid var(--coral-strong)}
.c-range input:focus-visible::-webkit-slider-thumb{box-shadow:0 0 0 5px rgba(214,62,40,.3)}
.c-why{font-size:13px;color:#3A3733;background:#F6F3EF;border-radius:12px;padding:10px 12px;margin-top:8px;line-height:1.55}

.c-panel{background:linear-gradient(180deg,#151413,#0F0E0D);color:#fff;border-radius:24px;padding:26px;box-shadow:0 30px 70px rgba(15,14,13,.28)}
.c-top{display:flex;justify-content:space-between;align-items:center}
.c-cap{font-size:11.5px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:rgba(255,255,255,.6)}
.c-pill{font-size:12px;font-weight:800;border-radius:100px;padding:5px 11px}
.c-pill.worth{background:#1E5C38;color:#C9F2D6}.c-pill.marginal{background:#5C4310;color:#FBE3AE}.c-pill.loses{background:#6B1720;color:#FFD3D6}
.c-verdict{font-size:22px;font-weight:900;letter-spacing:-.02em;margin-top:14px}
.c-vtext{font-size:14px;line-height:1.55;color:rgba(255,255,255,.72);margin-top:4px}
.c-figs{display:grid;grid-template-columns:1.25fr 1fr;gap:14px;margin-top:20px;padding-top:18px;border-top:1px solid rgba(255,255,255,.08)}
.c-figs b{display:block;font-weight:900;letter-spacing:-.05em;line-height:.95;font-variant-numeric:tabular-nums}
.c-big{font-size:54px}.c-mid{font-size:30px;margin-top:14px}
.c-figs .neg{color:#FF8A8F}
.c-figs span{display:block;font-size:12.5px;color:rgba(255,255,255,.62);margin-top:8px;line-height:1.4}
.c-meter-h{display:flex;justify-content:space-between;gap:10px;font-size:13px;color:rgba(255,255,255,.72);margin-top:22px}
.c-meter-h b{color:#fff;text-align:right}
.c-meter{position:relative;height:10px;border-radius:10px;background:rgba(255,255,255,.1);margin-top:8px}
.c-meter i{position:absolute;left:0;top:0;bottom:0;border-radius:10px;background:linear-gradient(90deg,#FF5C47,#FF8A78);transition:width .6s cubic-bezier(.16,1,.3,1)}
.c-meter em{position:absolute;top:-5px;width:3px;height:20px;border-radius:2px;background:#fff;box-shadow:0 0 0 3px rgba(15,14,13,.6);transition:left .6s cubic-bezier(.16,1,.3,1)}
.c-meter-f{display:flex;justify-content:space-between;font-size:12px;color:rgba(255,255,255,.55);margin-top:7px}
.c-sens{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:18px}
.c-sens div{border-radius:14px;padding:11px 8px;text-align:center;font-size:11.5px;color:rgba(255,255,255,.65);background:rgba(255,255,255,.06);border:1px solid transparent;transition:background .3s,border-color .3s}
.c-sens b{display:block;font-size:17px;font-weight:900;color:#fff;letter-spacing:-.02em}
.c-sens .neg b{color:#FF8A8F}.c-sens .pos b{color:#8FE3AE}
.c-sens .on{border-color:rgba(255,255,255,.5);background:rgba(255,255,255,.1)}
.c-need{margin-top:16px;padding:14px 16px;border-radius:16px;background:rgba(255,92,71,.1)}
.c-need h4{font-size:11.5px;letter-spacing:.12em;text-transform:uppercase;color:#FF8A78}
.c-need p{font-size:13.5px;line-height:1.55;color:rgba(255,255,255,.85);margin-top:6px}.c-need b{color:#fff}
.c-rows{margin-top:16px;border-top:1px solid rgba(255,255,255,.08)}
.c-rows div{display:flex;justify-content:space-between;gap:12px;font-size:13px;color:rgba(255,255,255,.65);padding:9px 0;border-bottom:1px solid rgba(255,255,255,.06)}
.c-rows b{color:#fff;font-weight:800;white-space:nowrap}
.c-warn{list-style:none;display:grid;gap:6px;margin-top:12px}
.c-warn li{font-size:12.5px;background:rgba(161,18,31,.38);color:#FFD3D6;border-radius:10px;padding:8px 10px}
.c-attrib{font-size:12px;color:rgba(255,255,255,.55);margin-top:14px;line-height:1.5}
.c-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:16px}
.c-sm{padding:10px 16px !important;font-size:13px !important}

.c-wrap{max-width:1100px;margin:0 auto;padding:44px 28px 8px}
.c-sec-h{display:flex;justify-content:space-between;align-items:flex-end;gap:18px;flex-wrap:wrap}
.c-eyebrow{font-size:12px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:var(--coral-text)}
.c-sec-h h2{font-size:clamp(24px,3vw,32px);font-weight:900;letter-spacing:-.03em;margin-top:6px;color:var(--ink)}
.c-sec-h p{font-size:14px;color:var(--muted);margin-top:2px}
.c-selects{display:flex;gap:10px;flex-wrap:wrap;font-size:13px;color:var(--muted)}
.c-selects select{font:700 13px 'Satoshi',sans-serif;border:1px solid #E4E0DA;border-radius:10px;padding:8px 10px;background:#fff;color:var(--ink);margin-left:4px}
.c-cards{display:grid;grid-template-columns:repeat(3,1fr);gap:14px;margin-top:18px}
.c-card{background:#fff;border:1px solid rgba(0,0,0,.06);border-radius:20px;padding:22px;box-shadow:0 10px 30px rgba(15,14,13,.04)}
.c-card.you{background:var(--ink);color:#fff;border-color:var(--ink)}
.c-card .lbl{font-size:12px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--muted)}
.c-card.you .lbl{color:#FF8A78}
.c-card h3{font-size:19px;font-weight:900;letter-spacing:-.02em;margin:4px 0 10px}
.c-tag{display:inline-block;font-size:12px;font-weight:700;border-radius:100px;padding:3px 9px;margin-bottom:10px}
.c-tag.worth{background:#EAF6EE;color:#166534}.c-tag.marginal{background:#FBF1DD;color:#7A4B00}.c-tag.loses{background:#FBE7E5;color:#A1121F}
.c-card .gg{font-size:38px;font-weight:900;letter-spacing:-.05em;line-height:1}
.c-card .gg.neg{color:#A1121F}.c-card.you .gg.neg{color:#FF8A8F}
.c-card .gs{font-size:12.5px;color:var(--muted);margin:6px 0 12px}.c-card.you .gs{color:rgba(255,255,255,.65)}
.c-card .rr{display:flex;justify-content:space-between;gap:10px;font-size:13px;padding:7px 0;border-top:1px solid rgba(0,0,0,.06);color:#3A3733}
.c-card.you .rr{border-color:rgba(255,255,255,.08);color:rgba(255,255,255,.7)}
.c-card .rr b{color:var(--ink)}.c-card.you .rr b{color:#fff}

.c-bank-opts{display:grid;gap:6px;min-width:280px}
.c-check{display:flex;gap:8px;align-items:center;font-size:13.5px;color:#3A3733;font-weight:600;margin-top:4px}
.c-bank{display:grid;grid-template-columns:minmax(0,1fr) 340px;gap:18px;margin-top:18px;align-items:start}
.c-bank-list{display:grid;gap:10px}
.c-bank-item{display:flex;justify-content:space-between;gap:14px;align-items:flex-start;background:#fff;border:1px solid rgba(0,0,0,.06);border-radius:16px;padding:16px 18px}
.c-bank-item > div > span{font-size:12px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--muted)}
.c-bank-item p{margin-top:4px;line-height:1.5}
.c-bank-item p .line{display:block;font-size:15px;font-weight:500;color:var(--ink)}
.c-copy{flex:none;font:700 12.5px 'Satoshi',sans-serif;border:1px solid #E4E0DA;background:#fff;color:var(--ink);border-radius:10px;padding:8px 12px;cursor:pointer;transition:background .2s}
.c-copy:hover{background:#F6F3EF}.c-copy.ok{background:#EAF6EE;color:#166534;border-color:#BFE3CB}
.c-previews{display:grid;gap:14px;position:sticky;top:80px}
.c-phone{background:#E9E2D6;border-radius:24px;padding:14px 14px 18px;border:8px solid var(--ink)}
.c-phone-top{display:flex;justify-content:space-between;font-size:12px;color:#3A3733;padding:0 4px 10px}
.c-bubble{background:#DCF8C6;border-radius:12px 12px 12px 3px;padding:10px 12px 18px;font:500 14px/1.45 -apple-system,'Segoe UI',Roboto,sans-serif;color:#111;position:relative;max-width:92%;box-shadow:0 1px 1px rgba(0,0,0,.12)}
.c-bubble u{color:#1D63B8;text-decoration:underline;word-break:break-all}
.c-bubble i{position:absolute;right:10px;bottom:4px;font-style:normal;font-size:11px;color:#5E7C6A}
.c-banner-prev .cap{display:block;font-size:12px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--muted);margin-bottom:6px}
.c-banner{background:var(--ink);color:#fff;border-radius:12px;padding:12px 14px;font-size:13.5px;line-height:1.45}
.c-how p{font-size:14.5px;line-height:1.7;color:#3A3733;max-width:760px;margin-top:6px}
.c-how{padding-bottom:72px}
.c-bar{display:none}
#plan-print{display:none}

@media (max-width:900px){
  .c-hero{padding:110px 20px 32px}
  .c-imp{grid-template-columns:auto 1fr}.c-imp-btns{grid-column:1/-1}
  .c-body{grid-template-columns:1fr;padding:18px 14px 0;gap:14px}
  .c-res{position:static;grid-column:1;grid-row:1}
  .c-form{grid-row:2}
  .c-fields{grid-template-columns:1fr}
  .c-step{padding:20px 18px 6px;border-radius:18px}
  .c-panel{border-radius:20px;padding:22px}
  .c-big{font-size:46px}
  .c-cards,.c-bank{grid-template-columns:1fr}
  .c-previews{position:static}
  .c-wrap{padding-left:14px;padding-right:14px}
  .c-bar{display:flex;position:sticky;bottom:10px;margin:0 14px 14px;justify-content:space-between;align-items:center;gap:8px;background:var(--ink);color:#fff;border-radius:16px;padding:12px 16px;font-size:13px;box-shadow:0 12px 30px rgba(0,0,0,.25);z-index:50}
  .c-bar b{font-weight:900}
  .c-bar .dot{width:9px;height:9px;border-radius:50%}
  .c-bar .dot.worth{background:#22C55E}.c-bar .dot.marginal{background:#E0A43A}.c-bar .dot.loses{background:#FF5C47}
}
@media print{
  body.printing-plan nav, body.printing-plan footer, body.printing-plan main > *:not(#plan-print){display:none !important}
  body.printing-plan #plan-print{display:block;font-family:'Satoshi',sans-serif;color:#0F0E0D;font-size:12px}
  #plan-print h1{font-family:'Instrument Serif',serif;font-weight:400;font-size:30px;margin:6px 0 4px}
  #plan-print h2{font-size:12px;letter-spacing:.1em;text-transform:uppercase;color:#C2361F;margin:16px 0 6px}
  #plan-print table{width:100%;border-collapse:collapse}
  #plan-print td{border-top:1px solid #ddd;padding:4px 6px;vertical-align:top}
  #plan-print .v{font-size:15px;font-weight:900;margin:8px 0}
  @page{margin:16mm}
}
`;
