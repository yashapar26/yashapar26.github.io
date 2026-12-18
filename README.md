# Yash Apar Portfolio

Personal portfolio website for **Yash Apar** (B.E. Information Technology Engineering Student & Software Developer at Anuradha College of Engineering and Technology, Chikhli).

- **Live Website:** https://yashapar26.github.io
- **GitHub Repository:** https://github.com/yashapar26/yashapar26.github.io
- **GitHub Profile:** https://github.com/yashapar26

---

## Features

- **Hero & Identity:** Typewriter role cycling, availability indicator, quick social/contact links, and resume download.
- **About & Stats:** Animated scroll counters, background narrative, core focus areas, and work approach cards.
- **Interactive Skills & Certifications:** Categorized skills browser and filterable verified credentials gallery.
- **Featured Projects:** Filterable project cards with thumbnails, tech tags, achievement highlights, GitHub/live links, and detail modals.
- **Education & Resume:** Academic timeline (B.E. IT + Government ITI COPA background) and interactive resume download/preview.
- **Contact & Feedback:** Direct email/social links plus Formspree contact integration.
- **Dynamic Theme Engine:** Multiple built-in curated themes and animated canvas/CSS backgrounds (`BackgroundAurora`, cursor lighting, dark/light toggle) hydrated pre-paint via `public/theme-init.js`.
- **Admin Studio (`#admin`):** Content, theme, resume, backup JSON export/import, and **Security Overview** panel (when paired with a backend).

---

## Tech Stack

- **Frontend:** React 18, TypeScript, Vite 5, Tailwind CSS
- **Animations & Icons:** Framer Motion, Lucide React
- **Forms:** `@formspree/react`
- **Optional Dynamic Backend (Full-Stack Mode):** Vercel Serverless Functions (`api/`) + Upstash Redis (`@upstash/redis`)

---

## Local Development

```bash
# Install dependencies cleanly from lockfile
npm ci

# Start local dev server (defaults to http://127.0.0.1:3000)
npm run dev

# Build production bundle into dist/
npm run build

# Preview production bundle locally with simulated /api/* middleware
npm run preview
```

### Optional Local Admin Backend Setup

To test the `#admin` Control Center authentication & persistence locally:

```bash
cp .env.example .env.local
npm run security:setup
```

Paste the generated `ADMIN_EMAIL`, `ADMIN_PASSWORD_HASH`, `ADMIN_SESSION_SECRET`, and optional `ADMIN_TOTP_SECRET` into `.env.local` (never commit `.env.local` to Git).

---

## GitHub Pages Deployment Notes

This repository includes an automated GitHub Actions workflow at `.github/workflows/deploy.yml` configured with `base: '/'` for the root user site **`https://yashapar26.github.io`**.

> **Static Hosting Note:** GitHub Pages serves only static frontend assets (`dist/`). Static portfolio viewing, animations, themes (defaults + visitor `localStorage` polarity), hash navigation, PDF download, and Formspree contact submissions work out of the box on GitHub Pages. Server-side Admin authentication (`/api/auth`), Redis KV persistence (`/api/content`, `/api/theme`), and `/api/security` telemetry require a separate Node/Vercel serverless backend when used in production.

---

## Author

- **Yash Apar** — [yash.apar@aecc.ac.in](mailto:yash.apar@aecc.ac.in)
- LinkedIn: [linkedin.com/in/yashapar](https://www.linkedin.com/in/yashapar/)
- GitHub: [github.com/yashapar26](https://github.com/yashapar26) / [github.com/rajkumar70](https://github.com/rajkumar70)
