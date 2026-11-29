# Worti Feed · Simple Social Practice (V6)

## The experience
Worti Feed is a fictional educational post feed inside **Wortreise**, inspired by a
social timeline, NOT an external social network. The user selects **Kapitel 1–12**
and sees only exercises built from the chosen chapter's existing `COURSE`,
`DAYS` and `chapterCards` sources. Each fictional author publishes a
distinct activity; there is **no mastery rank, medal or level progression**.

| Educational persona | Post format |
| --- | --- |
| Worti (@worti.grammatik) | Choose the correct grammar cloze |
| Mila (@mila.wortschatz) | Choose the Darija meaning of German text |
| Yanis (@yanis.deutsch) | Choose the German translation of Darija |
| Nora (@nora.artikel) | Choose der / die / das |
| Leo (@leo.satzbau) | Reorder German sentence chips |
| Sara (@sara.schreiben) | Write the German phrase from memory |
| Lena (@lena.hoeren) | Listen via German speech synthesis and transcribe |
| Emil (@emil.fehler) | Identify the incorrect German example and see correction |

All 12 chapter pools are kept separate; distractors use the same chapter. A post
accepts one submitted answer and gives immediate feedback. Cards do **not**
unlock a new stage. No in-card Retry or Next-Level control exists.

## Visual system
- Restore the original Wortreise dark / lime cards and fictional author avatars.
- Answered posts receive only a slim, elegant gold border and a small
  `✓ مجاوب عليه` label, not an achievement medal or colored rank.
- Responsive mobile-first layout, endless feed, up to 6 new cards per batch,
  with a manual more-posts button if automatic observation is unavailable.
- Likes, bookmarks, corrections, German pronunciation and view tracking remain.

## Learning and persistence
- Previous user answers, likes, saved posts, XP, old historical rank records
  and spaced-repetition history are **retained** in the existing
  `st.lab.wortiFeed` progress snapshot; historical ranks are never displayed
  or used to determine the exercise format.
- +5 XP for the first correctly answered post only. Already-awarded rewards
  are not paid again. No new Supabase project, table, schema or account.
- Incorrect answers can return after six other feed positions as a **review of
  the same kind of exercise**, not a new level. Correct answers become eligible
  for optional next-day spaced revision; this does not display any rank.
- The counters distinguish a genuine view (>=800 ms at >=50% visibility),
  an answered post, and delayed successful free recall (for written/listening
  posts revisited at least 24 hours later). These are progress indicators,
  not claims of scientifically validated long-term mastery.

## QA
- All 12 chapters scanned for chapter-pure content, 432–593 post cards each.
- All eight author/exercise kinds present in Kapitel 2.
- Tested correct/incorrect answers, save(), XP deduplication, no rank labels,
  disabled resubmission, audio no-answer-leak, typing, word order UI,
  error recognition and wrong-answer review after six intervening positions.
- Verify actual German speech synthesis and responsive rendering on a real
  iPhone after release.

## Deployment
`Toufikes/wortreise` is the only project; Cloudflare builds the
`wortreise-v2` branch using Wrangler. Neither Netlify nor another Supabase
project is needed for the feed.
