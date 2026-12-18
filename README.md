<div align="center">

# Yash Apar — Portfolio & Control Center

**Full-stack engineering portfolio built with React 18, TypeScript, Vite 5, and Tailwind CSS — paired with an Apple Control Center Admin Studio, 20 animated theme engines, and a hardened serverless API layer.**

[![Live Website](https://img.shields.io/badge/Live_Site-yashapar26.github.io-3B82F6?style=for-the-badge&logo=githubpages&logoColor=white)](https://yashapar26.github.io)
[![Deploy Workflow](https://img.shields.io/github/actions/workflow/status/yashapar26/yashapar26.github.io/deploy.yml?branch=main&label=GitHub%20Pages%20CI&style=for-the-badge&logo=githubactions&logoColor=white)](https://github.com/yashapar26/yashapar26.github.io/actions/workflows/deploy.yml)
[![React 18](https://img.shields.io/badge/React-18-080D1A?style=for-the-badge&logo=react&logoColor=22D3EE)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-080D1A?style=for-the-badge&logo=typescript&logoColor=3B82F6)](https://www.typescriptlang.org)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3-080D1A?style=for-the-badge&logo=tailwindcss&logoColor=22D3EE)](https://tailwindcss.com)
[![License: MIT](https://img.shields.io/badge/License-MIT-8B5CF6?style=for-the-badge)](./package.json)

[Live Portfolio](https://yashapar26.github.io) · [GitHub Repository](https://github.com/yashapar26/yashapar26.github.io) · [LinkedIn](https://www.linkedin.com/in/yashapar/) · [Resume PDF](https://yashapar26.github.io/files/Yash_Apar_Resume.pdf)

</div>

---

## Highlights at a Glance

| Surface | Capabilities |
| :--- | :--- |
| **Public Portfolio** | Hero banner with typewriter role cycling, animated scroll-counter stats, interactive Skills & Certifications filters, project showcase modals, Education timeline (B.E. IT + ITI COPA), Resume PDF preview/download, and Formspree contact form. |
| **Theme & Motion Engine** | **20 built-in presets** (Midnight Aurora, Apple Pure, iOS 26 Liquid Glass Light/Dark, iOS 18 Iridescence, Apple Intelligence Glow, iOS Astronomy, iPhone Desert Titanium, StandBy Night, and more), GPU-composited animations, 60fps canvas particle effects with `visibilitychange` pausing, and synchronous pre-paint hydration via `public/theme-init.js`. |
| **Admin Control Center (`#admin`)** | Floating Apple Glass Dock navigation, Quick Jump command palette (`Ctrl+K`), live section visibility switches, project thumbnail uploads, custom PDF resume upload, JSON export/import, live theme draft/publish workflow, and a real-time **Security Overview** panel. |
| **Security Architecture** | Salted `scrypt` / PBKDF2 password hashing, optional RFC 6238 TOTP 2FA, `HttpOnly` cookies + session-bound `x-csrf-token`, cross-origin Bearer fallback with strict `ALLOWED_ORIGINS`, per-IP sliding rate limits + progressive `429` lockouts, step-up re-authentication, strict `script-src 'self'` CSP, and magic-byte image/PDF upload validation. |

---

## Architecture

```mermaid
flowchart LR
    Visitor["Visitor / Admin Browser"] -->|"Static Bundle (base: /)"| GHPages["GitHub Pages (dist/)"]
    Visitor -->|"Optional Cross-Origin API (HTTPS + CORS + Bearer/CSRF)"| API["Serverless API (api/*.ts / Vite Dev)"]
    API -->|"Auth + TOTP + Rate Limits"| Auth["api/_lib/auth.ts & security.ts"]
    API -->|"Content & Theme Schema Guards"| Schema["contentSchema.ts & themeSchema.ts"]
    API -->|"Production Persistence"| Redis["Upstash Redis KV"]
    API -->|"Local Dev Persistence"| LocalSync["local-sync/ JSON Store"]
```

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 18, TypeScript 5, Vite 5, Tailwind CSS 3, Framer Motion 11, Lucide React, `@formspree/react` |
| **Backend & Storage** | Vercel Serverless Functions (`api/`), `@upstash/redis`, Node `node:crypto` (zero extra security dependencies) |
| **Quality & CI** | ESLint 9, TypeScript strict checks (`tsc --noEmit`), Prettier, GitHub Actions Pages CI (`deploy.yml`) |

---

<details>
<summary><strong>Explore Built-In Theme Presets & Security Controls</strong></summary>

### 20 Dynamic Themes & Backdrops
- **Studio Signatures:** `Midnight Aurora`, `Apple Pure`, `Obsidian Luxury`, `Cyber Blue`, `Cosmic Purple`, `Champagne Minimal`, `Emerald Elite`, `Titanium Pro`, `Soft Pastel`, `Monochrome Studio`, `Oceanic Glass`, `Sunset Creative`
- **iOS & Apple Inspired:** `iOS 26 Liquid Glass (Light)`, `iOS 26 Liquid Glass (Dark)`, `iOS 18 Pro Iridescence`, `Apple Intelligence Glow`, `iOS Astronomy Earth`, `iOS Weather Twilight`, `iPhone Desert Titanium`, `iOS StandBy Night`

### Security Hardening Summary
- **Strict Script CSP:** Synchronous anti-flash styling runs via external `/theme-init.js`, allowing `script-src 'self'` without `'unsafe-inline'`.
- **Upload Validation:** Client magic-byte verification (PNG, JPEG, WebP, GIF, `%PDF-`) paired with server URI checks blocking `javascript:`, `vbscript:`, HTML, and scriptable SVG data URIs.
- **Global Session Revocation:** Rotating `sessionVersion` immediately invalidates every active session token and cookie across browsers.

</details>

---

## Project Structure

```text
yashapar26.github.io/
├── .github/workflows/deploy.yml   # Official GitHub Pages Actions workflow
├── api/                           # Optional serverless backend & security helpers
│   ├── _lib/                      # auth, security, contentSchema, themeSchema, securityPosture
│   ├── auth.ts                    # Login, TOTP MFA, step-up re-auth & revocation
│   ├── content.ts                 # Validated portfolio CRUD + Upstash KV sync
│   ├── security.ts                # Live posture telemetry & session controls
│   └── theme.ts                   # Draft/publish theme persistence
├── public/                        # Static assets, resume PDF, WebP photos, theme-init.js, SEO files
├── scripts/
│   ├── generate-security-env.mjs  # Zero-dep scrypt hash + session/TOTP generator CLI
│   └── generate_resume.py         # Resume generator utility
├── src/
│   ├── components/                # Public sections, BackgroundAurora, ThemeProvider & Admin Studio
│   ├── context/                   # ContentContext state + server sync
│   ├── data/                      # Structured TypeScript portfolio datasets
│   ├── lib/                       # apiBase, adminAuth, theme presets & file signature helpers
│   └── styles/                    # Tailwind base, theme tokens & GPU-composited animations
├── .env.example                   # Safe non-secret environment template
├── index.html                     # Canonical metadata, person schema & preloads
└── vite.config.ts                 # Root Vite config (base: '/') + local API dev/preview parity
```

---

## Local Development & Commands

```bash
# 1. Install dependencies reproducibly from package-lock.json
npm ci

# 2. Start local Vite dev server (defaults to http://127.0.0.1:3000)
npm run dev

# 3. Build optimized production bundle into dist/
npm run build

# 4. Preview production dist/ locally with /api/* middleware + compression
npm run preview
```

| Command | Purpose |
| :--- | :--- |
| `npm run type-check` | Run TypeScript compiler verification (`tsc --noEmit`) |
| `npm run lint` | Run ESLint across `src/` and `api/` |
| `npm run security:setup` | Generate salted `scrypt` password hash, 256-bit `ADMIN_SESSION_SECRET`, and `ADMIN_TOTP_SECRET` |

### Optional Local Admin Backend Configuration

```bash
cp .env.example .env.local
npm run security:setup
```

Copy the generated values into gitignored `.env.local` to enable local `#admin` authentication and **Security Overview** telemetry.

---

## Deployment Modes

> [!NOTE]
> **Static GitHub Pages (`https://yashapar26.github.io`):** Pushing to `main` triggers `.github/workflows/deploy.yml`, building `dist/` with `base: '/'` and publishing automatically. All public sections, animations, themes, Formspree contact submissions, and resume downloads work natively without any backend.

> [!TIP]
> **Global `#admin` Login Across Devices:** To make `https://yashapar26.github.io/#admin` live from any browser:
> 1. Deploy the `api/` backend once to Vercel (free Hobby tier) with Upstash Redis (`UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`), `ADMIN_EMAIL`, `ADMIN_PASSWORD_HASH`, `ADMIN_SESSION_SECRET`, optional `ADMIN_TOTP_SECRET`, and `ALLOWED_ORIGINS=https://yashapar26.github.io`.
> 2. Add `VITE_API_BASE_URL` (your Vercel HTTPS URL) in GitHub **Settings -> Secrets and variables -> Actions -> Variables** and re-run the deployment workflow.

---

## Author

- **Yash Apar** — B.E. Information Technology, ACET Chikhli (Maharashtra, India)
- **Email:** [yash.apar@aecc.ac.in](mailto:yash.apar@aecc.ac.in)
- **GitHub:** [@yashapar26](https://github.com/yashapar26)
- **LinkedIn:** [linkedin.com/in/yashapar](https://www.linkedin.com/in/yashapar/)
