export const CSS = `
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
  html { scroll-behavior: smooth; }
  body { -webkit-font-smoothing: antialiased; }
  ::selection { background: rgba(255,92,71,0.15); }

  :root {
    --coral:       #FF5C47;
    --coral-light: rgba(255,92,71,0.07);
    --coral-mid:   rgba(255,92,71,0.16);
    --ink:         #0F0E0D;
    --ink-2:       #1C1B19;
    --ink-3:       #2A2926;
    --warm-white:  #FAF9F7;
    --stone:       #F4F2EF;
    --stone-2:     #EAE7E3;
    --muted:       #6B6760;  /* 5.3:1 on warm white (was #8C8882, 3.35:1) */
    --muted-2:     #77736C;  /* 4.5:1 (was #B8B4AF, 1.96:1) */
    --coral-strong:#D63E28;  /* buttons: white text 4.59:1 */
    --coral-text:  #C2361F;  /* small coral text: 5.2:1 */
    --line:        rgba(0,0,0,0.07);
    --green:       #22C55E;
  }

  .fade-up {
    opacity: 0; transform: translateY(22px);
    transition: opacity 0.8s cubic-bezier(0.16,1,0.3,1), transform 0.8s cubic-bezier(0.16,1,0.3,1);
  }
  .fade-up.in { opacity: 1; transform: none; }

  /* Round 3: gentle life. Slow, small, and off for anyone who asks for less motion. */
  .show-mob { display: none; }
  .lift { transition: transform 0.5s cubic-bezier(0.16,1,0.3,1), box-shadow 0.5s cubic-bezier(0.16,1,0.3,1); }
  .lift:hover { transform: translateY(-4px); box-shadow: 0 18px 44px rgba(15,14,13,0.12); }
  .text-link { font-family: 'Satoshi',sans-serif; font-size: 15px; font-weight: 700; color: var(--ink); text-decoration: none; border-bottom: 2px solid var(--coral); padding-bottom: 2px; transition: color 0.2s; }
  .text-link:hover { color: var(--coral-text); }
  .door { display: flex; flex-direction: column; gap: 10px; text-decoration: none; color: inherit; border-radius: 18px; padding: 28px 26px; min-height: 220px; }
  .door .go { margin-top: auto; font-size: 13px; font-weight: 700; display: inline-flex; gap: 6px; align-items: center; }
  .door .go span { transition: transform 0.35s cubic-bezier(0.16,1,0.3,1); }
  .door:hover .go span { transform: translateX(4px); }
  .calc-band-glow { animation: glowDrift 18s ease-in-out infinite alternate; }
  @keyframes glowDrift { from { transform: translate(0,0) scale(1); } to { transform: translate(-40px,30px) scale(1.08); } }
  :focus-visible { outline: 3px solid rgba(214,62,40,0.45); outline-offset: 2px; border-radius: 6px; }
  @media (prefers-reduced-motion: reduce) {
    *, *::before, *::after { animation-duration: 0.001ms !important; animation-iteration-count: 1 !important; transition-duration: 0.001ms !important; scroll-behavior: auto !important; }
    .fade-up { opacity: 1 !important; transform: none !important; }
    .ticker-inner { animation: none !important; }
    .lift:hover { transform: none; }
  }

  @keyframes ticker     { to { transform: translateX(-50%); } }
  @keyframes pulse      { 50% { box-shadow: 0 0 0 6px rgba(34,197,94,0); } }
  @keyframes coralPulse { 50% { box-shadow: 0 0 0 6px rgba(255,92,71,0); } }
  @keyframes slideIn    { from { opacity:0; transform:translateX(14px); } to { opacity:1; transform:none; } }
  @keyframes barGrow    { from { transform: scaleY(0); } to { transform: scaleY(1); } }
  @keyframes slideUp    { from { opacity:0; transform:translateY(10px); } to { opacity:1; transform:none; } }

  .ticker-inner { display:flex; width:max-content; animation: ticker 42s linear infinite; }

  .cta-primary {
    background: var(--coral-strong); color: #fff;
    padding: 15px 30px; border-radius: 10px;
    font-family: 'Satoshi', sans-serif;
    font-size: 15px; font-weight: 700;
    text-decoration: none; display: inline-block;
    letter-spacing: -0.01em; cursor: pointer; border: none;
    box-shadow: 0 1px 2px rgba(214,62,40,0.2), 0 8px 24px rgba(214,62,40,0.3);
    transition: transform 0.18s, box-shadow 0.18s;
  }
  .cta-primary:hover {
    transform: translateY(-2px);
    box-shadow: 0 1px 2px rgba(214,62,40,0.2), 0 18px 40px rgba(214,62,40,0.38);
  }

  .nav-link {
    font-family: 'Satoshi', sans-serif; font-size: 14px; font-weight: 500;
    color: var(--ink); text-decoration: none; opacity: 0.45; transition: opacity 0.15s;
  }
  .nav-link:hover { opacity: 1; }
  .nav-on-dark .nav-link { color: #fff; opacity: 0.78; }
  .nav-on-dark .nav-link:hover { opacity: 1; }

  /* System horizontal scroll */
  .system-scroll {
    display: flex; gap: 16px; overflow-x: auto; scroll-snap-type: x mandatory;
    -webkit-overflow-scrolling: touch; padding-bottom: 8px;
    scrollbar-width: none;
  }
  .system-scroll::-webkit-scrollbar { display: none; }
  .system-scroll-card {
    scroll-snap-align: start; flex-shrink: 0;
    width: calc(50% - 8px);
  }

  /* Prose for blog posts */
  .prose { font-family: 'Satoshi', sans-serif; color: var(--ink); font-size: 17px; line-height: 1.75; }
  .prose p { margin-bottom: 22px; color: var(--ink-3); }
  .prose h2 {
    font-size: clamp(22px,2.6vw,28px); font-weight: 900; color: var(--ink);
    letter-spacing: -0.03em; margin: 48px 0 18px;
  }
  .prose h2 span.dot { color: var(--coral); }
  .prose h3 {
    font-size: 19px; font-weight: 900; color: var(--ink);
    letter-spacing: -0.02em; margin: 32px 0 12px;
  }
  .prose ul { margin: 0 0 24px 0; padding-left: 0; list-style: none; }
  .prose ul li {
    position: relative; padding-left: 26px; margin-bottom: 10px; color: var(--ink-3);
  }
  .prose ul li::before {
    content: ""; position: absolute; left: 6px; top: 12px;
    width: 6px; height: 6px; border-radius: 50%; background: var(--coral);
  }
  .prose strong { color: var(--ink); font-weight: 800; }
  .prose a { color: var(--coral-text); text-decoration: none; border-bottom: 1px solid rgba(214,62,40,0.35); font-weight: 600; }
  .prose a:hover { border-bottom-color: var(--coral); }
  .prose blockquote {
    margin: 32px 0; padding: 20px 26px;
    border-left: 3px solid var(--coral); background: var(--stone);
    border-radius: 0 12px 12px 0;
    font-family: 'Instrument Serif', serif; font-style: italic;
    font-size: 19px; color: var(--ink); line-height: 1.55;
  }

  /* Home hero: exactly one screen below the fixed header (nav is 67px, 58px on phones). */
  :root { --header-h: 67px; }
  .hero-screen {
    margin-top: var(--header-h);
    min-height: calc(100vh - var(--header-h));
    min-height: calc(100svh - var(--header-h));
    display: flex; flex-direction: column;
  }
  .hero-screen > .hero { flex: 1; display: flex; flex-direction: column; justify-content: center; padding: clamp(24px, 6svh, 72px) 28px; }
  .hero-visual-mob { display: none; }
  /* Short screens: tighter spacing inside the hero so the ticker still lands on the first screen. */
  @media (max-height: 760px) {
    .hero-screen > .hero { padding-top: 12px; padding-bottom: 12px; }
    .hero-h1    { margin-bottom: 16px !important; }
    .hero-lede  { margin-bottom: 24px !important; }
    .hero-features { margin-top: 20px !important; }
  }
  @media (max-height: 760px) and (max-width: 820px) {
    .hero-badges { margin-bottom: 12px !important; gap: 6px !important; }
    .hero-h1    { font-size: 32px !important; margin-bottom: 12px !important; }
    .hero-lede  { font-size: 15px !important; line-height: 1.5 !important; margin-bottom: 18px !important; }
    .hero-cta .cta-primary { padding-top: 13px; padding-bottom: 13px; }
    .hero-cta p { margin-top: 10px !important; }
    .hero-features { margin-top: 14px !important; gap: 8px 18px !important; }
  }

  @media (max-width: 820px) {
    .hero-grid  { grid-template-columns: 1fr !important; gap: 40px !important; }
    .stats-grid { grid-template-columns: 1fr !important; }
    .reason-grid { grid-template-columns: 1fr !important; }
    .hide-mob   { display: none !important; }
    .show-mob   { display: inline-flex !important; }
    .hero-h1    { font-size: clamp(32px,9vw,50px) !important; }
    :root { --header-h: 58px; }
    .hero-visual { display: none; }
    .hero-visual-mob { display: block; }
    .compare-table { font-size: 12px !important; }
    .compare-table th, .compare-table td { padding: 12px 14px !important; }
    .system-scroll-card { width: 85vw !important; }
    .blog-grid { grid-template-columns: 1fr !important; }
    .case-stats { grid-template-columns: 1fr 1fr !important; }
  }
`;
