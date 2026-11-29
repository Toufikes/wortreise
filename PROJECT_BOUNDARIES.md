# Wortreise — Project isolation and cleanup audit

This repository belongs ONLY to Wortreise / Spektrum Lab (Spektrum Deutsch A1+).

## Ownership rules
- No finance/Masarifi, GRAMMO, or Portfolio application code or database tables.
- Future applications must have their own GitHub repository, Supabase project, and
  separate Cloudflare Worker / Netlify site if hosting is required.
- Do not deploy another app from the Wortreise repository or reuse its Supabase
  project, public client credentials, tables, or authentication.
- Keep the current Wortreise dark-and-lime interface, learning content, logins,
  progress, and PDF export intact.

## Verified hosting and active branches (29 Nov 2026)
- GitHub: one repository `Toufikes/wortreise`.
- Current Wortreise development is in `wortreise-v2`.
- GitHub default `main` contains older application code.
- Netlify `wortreise-toufik-v2` production deploy is from legacy branch
  `design/portfolio-v2-lime`; do NOT delete this branch until Netlify has
  been deliberately updated or retired after checking the live site.
- Cloudflare has one Worker called `wortreise` deployed with Wrangler;
  account worker build triggers were empty at the time of review.
- The currently required visual stylesheet is `dist/portfolio-theme.css`.
  The filename is historical, but the CSS belongs to Wortreise; do NOT
  delete it while `dist/index.html` references it. This audit changes
  only the stylesheet comments, NOT its CSS properties.
- Netlify and Cloudflare are two existing hosting targets for Wortreise.
  Choose and verify a single preferred deployment target before retiring
  the other. No hosting target has been deleted.

## Supabase scope (29 Nov 2026)
- Project `wortreise`, ref `newlviixdgxlkffpsmua`.
- Preserve `public.wortreise_progress`: it contains one progress row, with
  RLS enabled. Also preserve Wortreise authentication/users and passport
  function.
- Leftover, empty budget tables: `public.budget_profiles`,
  `public.budget_categories`, `public.budget_transactions`.
- Leftover active Edge Function: `masarifi-app`.
- Those budget tables are linked among themselves and to `auth.users`,
  but no detected foreign key from `wortreise_progress` depends on them.
  Remove only with explicit approval and a final pre-deletion dependency check.
- The earlier Masarifi migration names in Supabase's historical migration
  registry are audit metadata; do not rewrite migration history casually.

## Safe cleanup completed
- Reworded only the comment header in the active Wortreise theme stylesheet
  to identify Wortreise as its owner. No CSS selectors or values were changed.
- This file records the project boundary and the remaining approval gates.

## Actions requiring separate confirmation
1. Drop the THREE empty `budget_*` tables after reconfirming row counts,
   constraints, and any runtime dependencies. Preserve `auth.users` and
   `wortreise_progress` unconditionally.
2. Remove the active Supabase Edge Function `masarifi-app`. Check for
   callers first. Note: the current Supabase connector has no
   delete-edge-function action, so the dashboard/CLI may be needed.
3. Delete the obsolete GitHub branch
   `design/portfolio-v2-lime` ONLY after Netlify is switched away from it.
4. If desired, retire the old Netlify deployment ONLY after the Cloudflare
   deployment is verified on real devices and login/PDF workflows work.

No user data, site, or branch was deleted during this audit.
