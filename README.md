# marra landing site

Two static pages, hosted on Netlify:

- `index.html`: the landing page, with the waitlist form (Netlify Forms)
- `public/privacy.html`: the privacy policy, served at `/privacy`

No framework and no JavaScript bundle. Vite is only used to serve the site
locally and copy it to `dist/`.

## Local development

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # writes dist/
npm run preview  # serves dist/
```

The waitlist form posts to Netlify Forms, so it only saves submissions on
Netlify. Locally it shows the error message.

## OG image

`public/og-image.png` (1200x630) is rendered from `og/og-image.html` with
headless Chrome:

```bash
npm run og
```

## Deploy

Netlify builds from `netlify.toml` (`npm run build`, publishes `dist/`).

Fonts: Satoshi (Fontshare) and Instrument Serif italic (Google Fonts). If the
fonts or hosting change, update the "This website" section of the privacy page.
