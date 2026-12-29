# Portfolio Landing Templates

A collection of 10 portfolio landing page templates built with various web technologies. Each template is self-contained and can be run independently.

## Templates

| # | Template | Tech Stack | Run Command | Type |
|---|----------|------------|------------|------|
| 1 | [tidefolio](tidefolio) | React + Vite + TypeScript | `npm install && npm run dev` | SPA |
| 2 | [vineet-creative-dev](vineet-creative-dev) | Vanilla HTML/CSS/JS | `node server.js` or open `index.html` | Static 3D |
| 3 | [vineet-digital-craftsman](vineet-digital-craftsman) | Next.js 15 + React 19 + Resend | `npm install && npm run dev` | Next.js |
| 4 | [blue-hour-3d](blue-hour-3d) | Next.js 14 + R3F + Three.js + GSAP | `pnpm install && pnpm dev` | Next.js 3D |
| 5 | [alex-morgan](alex-morgan) | Vanilla HTML/CSS/JS | Open `index.html` in browser | Static |
| 6 | [cosmic-studio](cosmic-studio) | Vanilla HTML/CSS/JS + Three.js + GSAP | Open `index.html` in browser | Static 3D |
| 7 | [nexora](nexora) | React + Vite | `npm install && npm run dev` | SPA |
| 8 | [folio-atelier](folio-atelier) | Next.js 15 + React 19 + TypeScript | `npm install && npm run dev` | Next.js |
| 9 | [vineet-digital-space](vineet-digital-space) | Vanilla JS + WebGL/Three.js | Open `index.html` or `Open Portfolio.bat` | Static 3D |
| 10 | [vineet-digital-craft](vineet-digital-craft) | React + Vite + R3F + Three.js | `npm install && npm run dev` | SPA 3D |

## Descriptions

- **tidefolio** — Mira Sen portfolio with multi-layered papercut ocean diorama, parallax, and interactive modals
- **vineet-creative-dev** — Full-screen interactive 3D developer portfolio with terminal contact form and real-time theme switcher
- **vineet-digital-craftsman** — Editorial dark portfolio with 5-theme palette switcher, Resend contact API, and mailto fallback
- **blue-hour-3d** — Interactive 3D tech showroom with 5 procedural Three.js scenes, slide-over directory drawer, and resume download
- **alex-morgan** — Frontend developer portfolio with animated owl SVG illustration and mailto inquiry form
- **cosmic-studio** — Interactive 3D WebGL 404 experience with working About, Portfolio, Careers, and Contact mission-control panels
- **nexora** — Neumorphic editorial portfolio with live search, project detail modal, availability popover, and 3 interactive Lab experiments
- **folio-atelier** — Portfolio starter with periwinkle and coral theme, Fraunces display type, and interactive case-study modals
- **vineet-digital-space** — 3D WebGL digital showroom with 5 interactive scenes, dark/light themes, sliding dock, and tagline scroll reveal
- **vineet-digital-craft** — Julian Vance homepage cover with rabbit artwork, 3D orbit tilt, and interactive discipline drawer

## Notes

- Each template uses placeholder/sample content. Replace names, links, and project details with your own before publishing.
- Templates with `package.json` require `npm install` or `pnpm install` before running.
- Static templates (no `package.json`) can be opened directly in a browser.
- The `vineet-digital-craftsman` template uses `.env.local` with Resend API keys (see `.env.example`) for direct email delivery, and automatically offers a pre-filled `mailto:` fallback if unconfigured.
