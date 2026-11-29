# Wortreise · Spektrum Lab

An independent German learning app based on the user's **Spektrum Deutsch A1+** study plan. This repository hosts **Wortreise only**; it must never be reused for a portfolio, finance app, GRAMMO, or another project.

## Architecture (Cloudflare-only)
- **Source:** `Toufikes/wortreise`. Both `main` and `wortreise-v2` should contain the same current Wortreise code.
- **Production hosting:** Cloudflare Worker `wortreise`, using static assets in `dist/`.
- **Automatic production builds:** Cloudflare's connected GitHub integration watches `wortreise-v2`; deploy command: `npx wrangler deploy`.
- **Database and authentication:** independent Supabase project `wortreise` (`newlviixdgxlkffpsmua`).
- **Local dev:** files in `dist/` are plain HTML/CSS/JS. `wrangler.jsonc` controls Cloudflare deployment.

## Learning features
- Twelve chapters, with vocabulary/expressions exercises and chapter assessment.
- Dedicated guided conversation studio: 95 book-aligned topics, 380 scripted prompts, suggested responses with hide/show and limited rule-based grammar hints; **no AI inference**.
- **Worti Rank Feed V3:** 12 isolated Kapitel feeds, eight exercise types, spaced review, learning metrics and per-post rank ladder: copper/bronze (+5 XP), silver (+10), gold (+15), diamond-gold (+25 on unaided typed memory challenge). Existing progress and XP are preserved; new rank rewards are once-only. See `WORTI_FEED.md`.
- Existing account, progress, PDF, pronunciation and mobile features remain in source.
- The dark-and-lime Wortreise theme is `dist/wortreise-theme.css` (renamed from the historical filename without CSS changes).

## Deploying to Cloudflare
The hosting config is `wrangler.jsonc`; do **not** create a `netlify.toml` or publish this repository to Netlify.

Cloudflare's Git integration is currently configured to build the `wortreise-v2` branch. Changes pushed to `main` alone are **not** a substitute for the configured production branch.

Manual local deploy (only when authenticated to the correct Cloudflare account):
```bash
npx wrangler deploy
```

No other app should use this Cloudflare Worker, GitHub repository or Supabase project. For another app, create separate resources across all three platforms.

## Migration and safety notes
The GitHub repo is a static source export, not necessarily a complete copy of all publisher-owned media/book materials present in older ChatGPT-hosted versions. Do not replace or delete stored user data when deploying.

The old Netlify project `wortreise-toufik-v2` was confirmed absent from the connected Netlify account on 29 Nov 2026. The legacy GitHub branch `design/portfolio-v2-lime` may still remain as historical source, but is NOT used by Cloudflare. Its deletion, if desired, is a separate housekeeping action.

See `PROJECT_BOUNDARIES.md` for audit information and protected deletion steps.
