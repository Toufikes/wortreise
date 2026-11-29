# Worti Feed — chapter-isolated scroll practice

## What it does
A new standalone training area within Wortreise, visually inspired by a social feed:
- Chapter picker with 12 stories/cards (Kapitel 1–12).
- Every post belongs to **exactly one** Kapitel; changing Kapitel rebuilds
  the feed from the chosen chapter only. All multiple-choice distractors
  also originate in that same Kapitel.
- Virtual educational personas are fictional and clearly disclosed. There
  is **no** real social network, public posting, user-to-user messaging,
  remote AI generation, or public engagement counter.
- Five activities: grammar cloze, German → Darija meaning, Darija →
  German response, noun article, and sentence reordering.
- Immediate correction, explanation from the existing content where
  available, pronunciation, retry, like, bookmarks, filters and continuous
  scroll. The full exercise bank for each chapter appears before it repeats.
- Incremental rendering, six cards at a time, with IntersectionObserver
  plus a manual show-more button.

## Source of exercises
Each chapter's questions are generated in the browser from the existing
`COURSE`, `DAYS`, and `chapterCards(ch)` data. All questions and
alternatives stay inside that same chapter; no new external source.

## Data and XP
`st.lab.wortiFeed`:
- `answers[postId]`: selected answer, correctness, timestamp.
- `awarded[postId]`: prevents repeated XP awards (+5 once per unique
  exercise).
- `likes[postId]`, `saved[postId]`: local reactions/bookmarks.
- `lastChapter`: most recently opened chapter.

Saved through the original Wortreise `save()` mechanism. Signed-in users
use the **existing Supabase Wortreise progress JSONB**; guests use
existing local storage. No database schema changes or new tables.

## Integration
- `dist/feed.js`: data generation and screen state, isolated in an IIFE.
- `dist/feed.css`: scoped `wrf-` styles, original dark/lime identity.
- `dist/course.js`: a new hub entry on the home page plus a shortcut
  on every chapter screen.
- `dist/index.html`: loads CSS and feed script before course initialization.
- `wrangler.jsonc`: unchanged. GitHub `wortreise-v2` auto-deploys to
  Cloudflare Worker `wortreise`; no Netlify required.

## QA performed
- All 12 chapters produce a chapter-specific pool; size 242–327 unique
  posts per chapter at the time of implementation.
- Answer always appears among options; all choice lists are unique.
- Order cards reconstruct the stored German sentence.
- Simulated UI routing: home → picker, chapter → feed, feed → home.
- Simulated actions: like, save, incorrect answer, retry, correct answer,
  order exercise, no double XP rewards, persist calls.
- Keep current `conversation.js` and other chapter tests unchanged.

## Limitations
- Existing chapter material is not proof of exact completeness versus the
  publisher's full book. This feature reuses only what is already present.
- No real users' social posts. Repetition begins after completing the
  exercise pool for the selected chapter.
- Plain browser speech synthesis depends on the device's German voice.

## V2 — Spaced practice and adaptive learning (29 Nov 2026)

- Added original chapter-derived writing-from-memory, German speech-synthesis
  listening and grammar-error-spotting posts. All prompts, corrections and
  distractors remain scoped to the selected chapter.
- The Smart Feed reinserts mistakes after six subsequently rendered posts; after
  repeated failures it postpones the next attempt by 10 minutes. Successful
  attempts schedule a delayed review, with intervals of approximately 1, 2,
  4, 8 and 14 days (capped). A new session restores pending reviews.
- Every post has one of three difficulty levels calculated from the number
  of distinct correct exercises in its own chapter: level 1 until 7,
  level 2 from 7, level 3 from 22. Harder levels reduce choices and ask
  users to type answers with fewer/no hints. Delayed reviews require active
  written recall wherever the chapter data allows it.
- Three distinct metrics per chapter: **viewed** requires >=800 ms visible
  with >=50% of post in viewport (answering also counts as viewed);
  **answered** counts unique posts attempted; **remembered** counts only
  correct, unaided, free-recall reviews at least 24 hours after a prior
  attempt. A short same-session correct answer never counts as long-term
  recall. This is a behavioral proxy, not a validated memory assessment.
- New progress fields in existing `st.lab.wortiFeed`: `seen`, `history`,
  `reviews`. Existing answers, likes, bookmarks, gold-completed markers
  and XP are migrated/preserved. No Supabase schema change.
- Listening uses the browser's German speech synthesis; voice quality and
  availability vary by device. Typed answers use conservative exact-match
  checking after whitespace/punctuation normalization, so valid alternative
  phrasing may require manual review.
- Reviewed with all 12 chapters, old and new post types, simulated correct
  and incorrect answers, review injection, step-up difficulty, and retained
  after-day recall. Browser/device acceptance testing is still recommended.
