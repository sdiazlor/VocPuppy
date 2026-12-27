# VocPuppy 0.15.0 UI verification

27 December 2026 · Android build 21 and standalone HTML

The [0.14.0 audit](../ui-audit-0.14.0/README.md) covered the path from opening the app to saving and reviewing a word. The same path was checked in the local 0.15.0 builds using disposable data.

## Home and vocabulary

<a href="home.png"><img src="home.png" alt="First review with an Add your first word shortcut" width="216"></a>
<a href="resume.png"><img src="resume.png" alt="Resume Story on page 2" width="216"></a>
<a href="words320.png"><img src="words320.png" alt="Two complete vocabulary entries at 320 pixels" width="201"></a>

- The sample screen omits the zero-day streak and separate daily target. After the sample session the primary action offers to add a first word. A [pinned notebook](pinned.png) takes precedence over other notebooks. A saved reading position takes precedence over the notebook, including in [dark mode](dark.png). Resuming reopened page 2. Saving a draft there updated Inbox on return.
- At 320 × 680 the first result moved from 332 to 272 CSS pixels below the top. Two complete entries fit before navigation. At 360 × 790 all three sample entries fit. The info control beside progress opens the mastery explanation.
- [Shared meanings](shared.png) have one level picker. Filtering down to one meaning and changing its level updated both notebooks. Moving both meanings into a single notebook restored independent levels. The per-card favorites and selection controls remain separate.
- **Set up Ask Puppy** opens the provider settings. Saving the provider opens the question form. Tests used dummy credentials and intercepted provider requests.

## Capture and practice

<a href="keyboard15.png"><img src="keyboard15.png" alt="Android editor with keyboard, term, example and save actions visible" width="200"></a>
<a href="study15.png"><img src="study15.png" alt="Android study screen with Card saved above the footer" width="200"></a>
<a href="study200.png"><img src="study200.png" alt="Android study screen at 200 percent text size" width="200"></a>

- The [example field](add.png) starts at 268 CSS pixels on the 360 × 790 layout, previously 694. Enter moves from the term to the example. Drafts, translation-only cards and example-only cards passed their regression checks.
- The [save message](toast.png) has its own space. The eligible count and Start stayed clear at 320, 360 and 390 px. Selecting [Patterns without a matching card](patterns.png) explained why and offered **Use flashcards**. Switching back enabled Start.
- [Flashcard audio](answer.png) sits beside each prompt and answer. [Grammar](grammar.png) uses divided rows. [Activity](activity.png) showed the calendar before any reviews and displayed accuracy after grading. The [empty library](library.png) had one Add books action, which moved to the header after import.

## Checks

All 15 browser suites passed, including the [new UI regression test](../../tests/ui.cjs), the 0.14.0 upgrade, 21 automated accessibility and overflow checks, and palette checks in both themes. Core layouts were inspected at 320 × 680, 360 × 790, 390 × 844 and 1280 × 800. The two remaining Impeccable 4.13.21 warnings both identify the intentional book-cover spine.

On an isolated Android API 37 emulator, a draft saved in 0.14.0 survived the upgrade to 0.15.0. It was finished with the software keyboard open. The enlarged-text check used 200% system font scale. The final package also passed signature, alignment, asset integrity and release metadata checks. Physical devices and live provider billing were outside this test run.
