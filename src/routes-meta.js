/**
 * Single source of truth for per-route SEO metadata.
 *
 * Used in two places:
 *  - PageShell.jsx looks routes up by `path` so client-side navigation
 *    keeps document.title / <meta name="description"> / <link rel="canonical">
 *    in sync.
 *  - scripts/postbuild.mjs imports the same object after `vite build` and
 *    writes a static dist/<route>/index.html for every entry, so social
 *    previews and crawlers see the right tags before any JS runs.
 *
 * To add a new route: register it here, point a <PageShell path="/..."> at
 * it, and the next build will pre-render the head for it automatically.
 */
export const SITE_URL = "https://getmarra.com";

export const ROUTES = {
  "/": {
    title: "marra. Quiet referrals for Shopify stores",
    description: "Give £5, get £5. marra adds a referral programme to your Shopify store, in your store's name. $14.99 a month, 30-day free trial.",
    canonical: `${SITE_URL}/`,
  },
  "/calculator": {
    title: "Will referrals pay for your store? The honest calculator | marra.",
    description: "Free referral calculator for Shopify stores. Profit per referred order, break-even, what would need to be true, and wording ready to use. No email, nothing leaves your browser.",
    canonical: `${SITE_URL}/calculator`,
  },
  "/guide": {
    title: "Do referrals suit my store? A plain-English guide | marra.",
    description: "When a referral programme pays, when it doesn't, how to pick a first offer and what to measure after 60 days. For any Shopify store, with any app.",
    canonical: `${SITE_URL}/guide`,
  },
  "/agencies": {
    title: "For agencies: you sell the cake, we supply the recipe | marra.",
    description: "marra for Shopify agencies: free on development stores, $14.99 per client, no commission or markup, and the Klaviyo recipe kit free.",
    canonical: `${SITE_URL}/agencies`,
  },
};

/** Convenience: paths that the postbuild script should pre-render. Skips '/' because dist/index.html already exists. */
export const PRERENDER_PATHS = Object.keys(ROUTES).filter(p => p !== "/");
