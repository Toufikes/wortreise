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
- **Worti Feed V8 — Repeat & Review:** 12 chapter-specific feeds plus Kapitel 13 (Alle Kapitel), a fresh, balanced random mix of all 12 chapter post pools with original post IDs, source-chapter labels, and the same Wortreise dark/lime cards. Eight independent author-specific exercise formats (grammar cloze, vocabulary meaning, reverse translation, articles, word ordering, typed memory, spoken German dictation, wrong-sentence recognition); no rank, medal, or progressive levels. Instant correction, subtle answered-post highlight, +5 XP once, likes, bookmarks and spaced review remain. See `WORTI_FEED.md`.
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

**Worti Feed V9 update:** A completed post remains in the timeline for immediate correction and disappears only after the user answers two distinct later posts **and** scrolls past the completed card. The 30-minute cooldown, answered-posts chapter, attempt counters and progress storage remain unchanged.

**Worti Feed V10 (Safari scroll fix):** Answers no longer replace or remove the active post DOM. The user stays at the same scroll position with inline correction. Only after two newer answers and a genuine manual scroll past it can an old card disappear. Existing XP, likes, bookmarks, reviews, and 30-minute cooldown remain intact.

**Worti Feed V11 (2026-12-01):** Smooth-scroll fix for iPhone Safari: after the two-later-answers condition, an offscreen completed post is vacated while its measured height is preserved to prevent scroll jumping. All 6,073 cards now show the full German expression and Darija translation after correction, including curated full-sentence meanings for all 120 grammar prompts. Existing XP and progress preserved.
