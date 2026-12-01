# Worti Feed · Simple Social Practice (V7)

## The experience
Worti Feed is a fictional educational post feed inside **Wortreise**, inspired by a
social timeline, NOT an external social network. The user selects a separate **Kapitel 1–12** or **Kapitel 13 — Alle Kapitel**
and sees exercises built from the existing chapters' `COURSE`,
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

## Kapitel 13 — Alle Kapitel (V7)

- A 13th story bubble and a full-width card under the 12 Kapitel cards
  opens **Kapitel 13 · المراجعة الشاملة · Alle Kapitel**.
- Kapitel 13 is a **view** that mixes the original 12 source pools; no
  duplicate cards or new `wrf:13:` IDs are created. The existing post
  IDs retain their chapter, type, author, completed state, saved status
  and XP history. A post answered inside Kapitel 13 is therefore also
  marked completed when visiting its original chapter.
- The app mixes 6,073 existing post IDs (at time of release) from all
  12 chapters. A new visit creates a new random seed. The chapter order
  is randomized in successive 12-chapter bags, ensuring that every
  source Kapitel appears in the first 12 posts (before inserting reviews).
  Content within each bag is randomized, too.
- Every card displays `Kapitel N` of its real source (1–12), rather
  than falsely displaying Kapitel 13 as the underlying material.
- The combined view supports all eight post formats, existing filters
  (all, unanswered, saved), aggregate view/answer/review counters,
  German audio, feedback, and the existing spaced review rules. The
  **🔀 خلط جديد** control reshuffles the mixed feed when requested.
- Completed posts remain gold-trimmed, without achievement ranks,
  medals, or level mechanics. All history stays in the same Wortreise
  progress snapshot in Supabase; no migration or new project is needed.

Tested: exact union of 12 source chapter pools, uniqueness of the 6,073
original IDs, distinct chapter coverage in the first 12 positions, mixed
posts showing their source labels, aggregate statistics, +5 XP once,
and answers/reviews shared between Kapitel 13 and the original Kapitel.

## V8 — answered-posts hub & repeat attempts
- A new **↻ MEINE ANTWORTEN** (chapter 14 in the Feed navigation only)
  collects every already-answered post across chapters 1–12 and chapter 13.
  This is a **view of existing original post IDs**, not a new dataset.
- In original / mixed feeds, answered posts are removed from the scrolling
  timeline after a **2.6-second correction display**, and only become
  eligible for reappearance after **30 minutes**. They can be
  encountered when continuing to scroll, or after reopening the feed.
- In **Meine Antworten**, every answered post can be attempted again
  immediately. After each response it is added back to the shuffled queue
  **6–13 positions** after the current cursor, or at the end if the queue
  has fewer remaining items. Scarce pools can naturally reappear sooner.
- Every reattempt increments `st.lab.wortiFeed.history[baseId].attempts`,
  displayed as a small **🔁 N مرات** badge on the original post.
  The original ID carries the latest answer; ephemeral attempt IDs live in
  the browser only, avoiding an indefinitely growing sync payload.
- The legacy `awarded` map remains unchanged: +5 XP **once per post on
  its first correct attempt**, never for a second/third correct answer.
  Likes, saves, answer history, and past XP are preserved.
- Kapitel 13 stays a completely separate random-mix entry; existing
  chapter-specific behavior and styling are preserved.

## V9 — scroll-continuous, two-later-answers disappearance rule

The **immediate timer-based removal** from V8 has been replaced.
After submitting an answer, the result card remains visible in its
current position. It disappears **only when both** conditions hold:

1. The learner has answered **two distinct posts with larger timeline
   indices** (i.e. two different posts further down the feed).
2. The original answered card is **fully above the viewport** after
   scrolling; never remove the card while it is still visible.

The trigger is recalculated after every answer and on each scroll event.
Do not count earlier answers, or a repeated appearance of the same base
post as one of the two. After disappearance, the existing behavior
continues: the post can reappear after 30 minutes in its original
chapter/mixed feed, or be encountered again later in the answered
post review chapter. If the cooldown ends *before* the old card is
dismissed, keep that post out of the return candidate pool until it
really disappears, preventing duplicates.

The removed post is already offscreen. No scroll-to-top is performed
and the page's existing infinite scrolling is preserved. The
2.6-second timeout is removed entirely. No database changes.

## V10 — preserve exact viewport while answering (iPhone / Safari)

Fix for the screenshot where the answered post jumped upward without
the learner scrolling. Root cause: `repaint(id)` previously replaced
the entire `<article>` via `outerHTML`. That destroys the focused
button, and WebKit can change the scroll anchor when the result appears.
Also `answered()` called `checkPendingHides()` synchronously, which
could remove older completed DOM nodes above the viewport and trigger
a second jump.

V10 updates answer controls **in place** without replacing the
`<article>` or option buttons, appends the correction at the bottom
of the same quiz, and keeps focus/navigation steady. The existing
post-position and styling are preserved. When a word-order response
is submitted, its selected sentence stays in the original answer line.
The first response does not grow the header to show a new counter;
counts remain visible on revisit.

Removing completed posts happens **only on a user-originated scroll**
after two different downstream posts were answered. Gesture detection
uses touchmove, wheel and keyboard scroll keys, then scroll event
processing (1.5s gesture window); answer submission explicitly resets
the gesture state. Programmatic scroll events, auto-focus movements,
and viewport resize do not remove a completed post. It will not be
reinserted in the source or review Feed until the old card disappears
normally. This maintains the thirty-minute cooldown.

Verified in programmatic DOM-flow tests: Kapitel 9 answered cards remain
the same elements, zero answer-triggered window.scrollTo, no removal
after synthetic scroll, removal only after a manual gesture and two
later answered posts, the same behavior in the reviewed-posts chapter,
and +5 XP only once per underlying post. Physical iPhone Safari testing
is still recommended as an end-user visual acceptance check.

## V11 (2026-12-01) — smooth iPhone scrolling and complete Darija meaning

**Smooth scrolling**: Previously removing a card that had scrolled above the
viewport changed the document height during a finger swipe. On iOS Safari,
this can cause the scroll anchor to jump abruptly upward. V11 first measures
the completed card's height, keeps the original article in the document with
that exact height, and removes its internal content. It is made invisible and
inert so it is no longer an interactive post or an accessibility focus target.
The offscreen footprint preserves every scroll coordinate while the user
continues scrolling. Any vacated footprint is reset on feed navigation.
Only posts that have **two distinct answered posts below them** and have
actually passed above the viewport during a manual scroll are vacated.

**Always show translation in feedback**: Every correction now shows both the
complete German text and a separate **المعنى بالدارجة** section with the
Darija translation. This includes vocab, reverse translation, articles,
word ordering, typing, dictation, grammar and error recognition. The 120
grammar prompts sometimes had a *German grammar hint* in the course
dataset (e.g. “am ersten”) instead of a full translation. V11 includes
120 human-authored corresponding Darija meanings, also reused for the
120 error-recognition exercises. All 6,073 current posts in 12 chapters
were checked for a nonempty translation at generation time. For example:
`Ich komme am ersten Juni. (1)` → `غادي نجي نهار واحد يونيو.`
No answer is exposed before submission.

No Supabase migration or XP changes. Mobile logic testing has passed,
including preserving 580px geometry of a dismissed card. Native iPhone
Safari visual testing remains advisable.
