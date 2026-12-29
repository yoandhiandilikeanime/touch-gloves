# Project: Touch Gloves (Local MMA/Striking/Wrestling Network)

## Goal
A mobile-first web app (PWA) where fighters in Montreal and the South Shore find open mats, sparring partners, verified coaches, and seminars.

## Tech Stack
- Next.js (App Router) + TypeScript + Tailwind CSS
- Lucide React for icons
- Leaflet + OpenStreetMap (free, no API keys required) for the interactive map
- Phase 1: Use realistic local mock data in `src/data/mockData.ts`
- Phase 2 (later): Supabase for Auth and PostgreSQL database

## Rules for Codex
- The owner only knows basic Python. Keep explanations simple, explain terminal commands before running them, and avoid over-engineering.
- Build one small slice at a time. Never rewrite unrelated files.
- Mobile-first UI: design for a phone screen first (with a fixed bottom nav bar), centered cleanly on desktop.
- Aesthetic: Clean dark mode (deep charcoal/black background, crisp white text, one bold accent color like crimson red `#EF4444`).
- After making changes, verify the app compiles cleanly (`npm run build` or `npm run dev` check).

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
