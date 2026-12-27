# VocPuppy 0.14.0 UI audit

27 December 2026 · Standalone HTML · Phone layouts first

**Keep Milo and the illustrated review panel. Change what comes next.** The most distinctive moment in VocPuppy is seeing a familiar word in a sentence and hearing it aloud. Home gives five tools the same colorful treatment while the learner’s own notebooks sit below the fold. The vocabulary list repeats the pattern at a smaller scale, with more emphasis on tags and controls than on the words.

<a href="home.png"><img src="home.png" alt="Home with five tool tiles below the review panel" width="216"></a>
<a href="words320.png"><img src="words320.png" alt="Vocabulary list at 320 pixels with one complete entry visible" width="201"></a>
<a href="answer.png"><img src="answer.png" alt="Revealed flashcard with a word, example and definition" width="216"></a>

The priority reflects how often a learner encounters the issue and how much it affects a decision. P1 affects a core task, P2 adds friction, P3 is visual polish. These are design recommendations. No app behavior changed.

## P1 · Show the learner’s work earlier on Home

At 360 × 790, the scrollable area ends at **711 px**. Ask Puppy starts at 316 px, My vocabulary at 517 px, Book library at 686 px and the first notebook at **968 px**. The first notebook is also offscreen at 390 × 844 and 1280 × 800. Each tool gets a colored square, icon, bold label, subtitle, arrow, border and shadow. The icon backgrounds look like notebook covers even when they represent commands.

On a fresh profile the first of those tools opens [a disabled Ask Puppy form](ask.png). The setup instruction is plain text below the disabled button. A learner can type a question before finding out they need a provider.

**Proposed reading order**

1. Keep the one-tap review and [first-word action after the sample](complete.png). During the three-card sample, omit the separate ten-card goal. Label the adjacent action “Study options” since it opens Study. Keep goal editing in Settings.
2. Show one useful next step under review. With reading history, show the current title and position with a resume action. Otherwise show a pinned or recent notebook. On a fresh profile, offer “Add your first word”. Avoid duplicating an action already in the review panel.
3. Keep My vocabulary within reach. Use simple rows for the remaining tools, with subtitles only when they add information such as a saved position. Keep colored covers for actual notebooks. Show the full collection in Notebooks.
4. When no provider is ready, offer “Set up Ask Puppy” with a direct route to the existing provider settings. Show the question form once ready. Preserve the disclosure about what gets sent.

**Retest** at 320 and 360 px with a fresh profile, a pinned notebook and an open book. Review and one relevant next step should be visible without scrolling. No setup path should end at a disabled action with only directions elsewhere.

[Home after scrolling](bottom.png) · [Dark theme](dark.png) · [Home layout](../../app/src/main/assets/app.js#L177) · [Tile styling](../../app/src/main/assets/app.css#L51) · [Provider readiness](../../app/src/main/assets/ai-service.js#L121) · [Book summary](../../app/src/main/assets/pdf.js#L85)

## P1 · Make the term and its meaning the easiest things to scan

At 320 × 680 the first result starts **332 px** into a 601 px content area. Only one entire sample entry fits. Each entry puts bright yellow metadata between the term and its definition. A large blue level selector and a column of actions leave little room for longer phrases.

The repeated controls also imply a choice the learner may not have. With two English meanings of “puppy” in different notebooks, changing the first level to Mastered changed both selectors. With both meanings confined to one notebook, changing one left the other alone.

<a href="groupFull.png"><img src="groupFull.png" alt="Two New selectors for puppy across two notebooks" width="216"></a>
<a href="sharedFull.png"><img src="sharedFull.png" alt="Both selectors read Mastered after changing the first one" width="216"></a>

**Change** to a list with thin dividers. Put the term first, the definition directly underneath and the notebook and part of speech in quieter text. Keep pronunciation and favorite easy to reach. Move “+ Meaning” into expanded term details. Keep search visible and fold the mastery explanation into help beside progress.

For a level shared across notebooks, show one selector at the term heading and name the affected notebooks once. Use the existing sharing rule even in filtered views. Preserve independent controls for meanings confined to one notebook, plus per-card favorites, selection and review history.

**Retest** with the three sample terms, a long phrase and both sharing cases. Aim for two complete sample entries above navigation at 320 × 680 without reducing touch targets. Verify that every visible level control accurately describes its scope.

[Narrow list](words320.png) · [List controls](../../app/src/main/assets/app.js#L270) · [Term and sense rows](../../app/src/main/assets/app.js#L330) · [Sharing rule](../../app/src/main/assets/linked.js#L24) · [Tag color](../../app/src/main/assets/app.css#L130)

## P1 · Keep Start and its availability visible together

**Reproduced** by adding a term and example, tapping Save card, then immediately tapping Study above the results. At 360 × 790, “Card saved” occupied y=643–685 and Start occupied y=648–697. The message covered the label for the remainder of its 3.5-second lifetime. The button still accepted taps. This also happened at 320 and 390 px.

The seven mode buttons create a second problem. At 360 px they form a long column. Selecting Patterns for the new card disabled Start. The “0 cards available” explanation was 72 px above the viewport. The remaining hint describes how patterns work without saying why this session cannot start.

<a href="toast.png"><img src="toast.png" alt="Card saved message covering Start" width="216"></a>
<a href="emptyStudy.png"><img src="emptyStudy.png" alt="Patterns selected and Start disabled with the count offscreen" width="216"></a>

**Change** to a compact single-choice list with one selection indicator. Put the selected mode’s explanation next to it. Keep the count in the fixed action area, for example “Start 3 cards”. With no eligible cards, explain the missing content there, for example “No cards in this list have a pattern.” Offer “Use flashcards” when eligible. Position transient messages above the actual footer bounds or show save feedback in the list itself. Retain the status announcement.

**Retest** the fast save-to-study sequence, a zero-result mode and an eligible mode with enlarged text. The action label and the reason for an unavailable session should remain readable throughout.

[360 px](study.png) · [390 px](study390.png) · [Message position](../../app/src/main/assets/app.css#L68) · [Duration](../../app/src/main/assets/app.js#L30) · [Study controls](../../app/src/main/assets/app.js#L644) · [Eligibility and count](../../app/src/main/assets/app.js#L688)

## P2 · Let people capture a phrase before organizing it

In the [first-card editor](typed.png), Save card, Paste text and Open book appear before the first field. Notebook, cover, language and type separate the term from its example. At 360 × 790 the term starts at 231 px and the example at 694 px, before any software keyboard appears. The example alone is a valid answer.

**Change** the order to word or expression, example, then definition or translation. Keep the selected notebook and language visible in a compact editable line. Defer cover and classification choices. Reuse the [reader’s quick capture](capture.png) approach, which keeps the word and sentence together and groups the save actions. Preserve draft saving for a term alone.

**Retest** by entering “to make do” and “We made do with the tools we had.” A learner should be able to move directly from term to example and save, including with a keyboard open. Check translation-only cards and drafts too.

[Editor](../../app/src/main/assets/app.js#L408) · [Answer fields](../../app/src/main/assets/app.js#L385) · [Save rules](../../app/src/main/assets/app.js#L557) · [Reader form](../../app/src/main/assets/pdf.js#L645)

## P2–P3 · Remove repetition where it adds little

| Screen | Evidence and recommendation |
| --- | --- |
| [Activity](activity.png) · P2 | The strongest colors highlight “0 days” and “—” before any practice. Hide the zero-day flame on Home. Lead Activity with the calendar and “No reviews yet” until there is a session. Keep meaningful calendar dots and show accuracy once measurable. [Activity rendering](../../app/src/main/assets/app.js#L855) |
| [Book library](library.png) · P2 | “Add books” and “Choose books” open the same picker. Keep one primary action in the empty state. Name the supported formats and keep the note about books being separate from backups. Restore the header action for a populated shelf. [Library rendering](../../app/src/main/assets/pdf.js#L93) |
| [Grammar](grammar.png) · P3 | Four consecutive Present lessons end with an unexplained blue “10”. Use the [lesson examples](lesson.png) as a model for divided rows. Keep title, structure and matching example. Omit the badge or explicitly label the count “10 examples” in the lesson. [Lesson list](../../app/src/main/assets/grammar.js#L74) |
| [Flashcards](answer.png) · P3 | The example has a clear audio button, while the word and answer have identical detached speaker buttons. Place each speaker beside its text and retain its accessible name. Keep the flashcard surface, which groups a prompt and its reveal. [Question rendering](../../app/src/main/assets/app.js#L754) |

## What the checks covered

I used [Birep’s UI smells](https://gist.github.com/birep/bb865b2799d3f86d55fde62d7911afbb) to question what each decoration communicates, [Supercharge Design’s guide](https://supercharge.design/blog/60-signs-of-ai-slop-in-ui-design) to review hierarchy, repetition and copy, and [Impeccable](https://github.com/pbakaus/impeccable) to cross-check the source. The original puppy, rounded type, blue and yellow review panel and consistent line icons give VocPuppy a recognizable identity. Keep those and reserve the strongest emphasis for the current task.

- **Visual inspection** used the local 0.14.0 HTML in offline Chrome 159 with disposable profiles, sample cards and synthetic entries. Core layouts were measured at 320 × 680, 360 × 790, 390 × 844 and 1280 × 800 CSS pixels. Screenshots are 360 × 790 unless labeled otherwise. No live AI requests, physical Android keyboard or native WebView testing were part of this audit.
- **Automated checks** passed for [accessibility and overflow across 21 views](../../tests/accessibility.cjs) and [palette, text contrast and widths in both themes](../../tests/palette.cjs). The temporary overlap above shows why these checks need a walkthrough.
- **Source scan** with `npx impeccable@4.13.21 detect --json app/src/main/assets` returned five side-accent warnings across four styles. The [example](../../app/src/main/assets/app.css#L134), [practice cue](../../app/src/main/assets/app.css#L222) and [grammar form](../../app/src/main/assets/app.css#L248) already have backgrounds or type emphasis. Try dropping their blue stripes during polish. Keep the [book spine](../../app/src/main/assets/app.css#L350), counted in both CSS and HTML, because it identifies a book. The scanner did not evaluate the dynamic states above.
