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

## V3 — Four meaningful, independent post medals (29 Nov 2026)

Each post has **three standard challenge levels** and one final optional
**Memory Master** challenge unlocked after earning Gold:

| Achievement | Requirement | Added XP (only once per post) |
| --- | --- | ---: |
| Copper / Bronze (نحاسي) | Correct Level 1 attempt | +5 |
| Silver (فضي) | Correct Level 2 attempt | +10 |
| Gold (ذهبي) | Correct Level 3 attempt | +15 |
| Diamond Gold (ماسي ذهبي) | Correct final Level 4 written response, **without hints or options**, after earning Gold | +25 |

The interface renders a four-medal strip on each post and uses matching
copper, silver, gold and iridescent diamond-gold borders and badges.
A wrong answer remains marked as **attempted**, but no medal is awarded;
previously completed items are migrated conservatively. Highest earned rank
persists across sessions and is not lost after an incorrect retry.

Each post's next level depends on that post's own earned medal, not on a
chapter-wide level: Bronze -> Level 2, Silver -> Level 3, Gold -> written
Memory Master. An already Diamond-Gold item can still be retrained.
When Gold is reached, the final challenge converts all kinds into typed recall:
German-to-Darija vocabulary reverses to **Darija -> written German** so the
answer is not visible in the question; sentence ordering removes the word bank;
listening requires writing down what was heard; grammar, articles and error
correction use their relevant typed answers. No suggestion/hint controls exist
in Memory Master. The independently tracked **delayed recall after >=24 h**
remains distinct from this immediate diamond-writing achievement.

Persistence: `st.lab.wortiFeed.mastery[postId]` stores the earned rank, while
`rankRewards[postId]` prevents duplicate XP and preserves previously paid
XP from the old version. No Supabase migration is required.

This feature was tested by simulating the four consecutive correct challenges,
retrying after Diamond Gold, unsuccessful attempts, prior progress migration,
correctness and chapter independence. Physical iPhone visual acceptance should
still be performed.


## V5 — Scroll-only four-mode learning sequence (29 Nov 2026)

**This V5 section supersedes the V3 level/medal and Retry behavior above.**

One underlying post appears with **one answerable exercise**, then it is
locked. There is **no Retry / Next Level button** in the answered post.
Continue scrolling: after exactly **six intervening feed positions**,
the same post reappears with a new challenge, still within the same Kapitel.

| Appearance | Training mode | Medal earned | XP once |
| --- | --- | --- | ---: |
| 1 | Multiple choice: pick the correct answer | 🥈 Silver (فضي) | +5 |
| 2 | Fill the missing word by typing, not tapping choices | 🥇 Gold (ذهبي) | +10 |
| 3 | Write the complete German sentence from its Arabic meaning or grammar cue; no suggestions or spoken answer | 🏆 Platinum (بلاتيني) | +15 |
| 4 | Listen to the German phrase and transcribe it, with no visible German phrase, suggestions, or hints | 💎 Diamond Gold (ماسي ذهبي) | +25 |

Wrong attempts do not increase rank. The same level is scheduled again
at a later scroll position; after repeated failures it may wait 10 minutes.
Only one answer is accepted per rendered card. The progression is per-post
rather than a global chapter-level switch.

The first 6 post positions render on opening, with later positions loaded
in batches. Review scheduling references the actual index of the answered
post: a post at position 0 is eligible to return at 7, then at 14 and 21
as consecutive correct answers are earned. A spacing throttle keeps
different reviews at least 6 positions apart.

Legacy answers/medals and previously awarded XP are preserved. Old
completed posts get a follow-up revisit without needing to press Retry.
The medal colors were realigned to silver, gold, platinum and diamond-gold,
and the UI still distinguishes incorrect attempts (no earned medal).
Stored app state continues under \`st.lab.wortiFeed\`, backed by the same
existing Wortreise progress JSONB. No new Supabase schema or account.

Audio is synthesized by the browser's German TTS. When a German voice is
not available, the user receives the existing audio-unavailable notice.
For chapter grammar examples without an Arabic translation, the third
stage uses a cloze/context cue rather than reproducing the full correct
German answer. Typed answers are conservatively checked by normalized
text, so valid paraphrases might not be accepted.

QA executed on all 12 chapters; a complete four-mode sequence returned
at indices 0, 7, 14, 21. Also tested wrong-answer rescheduling, saved
medals, answer locks and XP. Physical iPhone testing remains a final
visual/audio acceptance task.
