# VocPuppy 0.11.3 · Usability, visual clarity and security audit

27 December 2026 · Android build 16 and standalone HTML · Local artifacts

> **Follow-up** — This report describes the original 0.11.3 build. See the [0.11.4 changes](../../README.md#version-0114) and [verification screenshots and tests](../verification-0.11.4/README.md) for the fixes. Screenshots and line numbers below refer to 0.11.3.

**Release recommendation — fix the five high-priority issues before wider distribution.** A learner can lose saved cards by using two browser tabs, lose an unfinished card by going back, or delete multiple meanings when trying to remove one. A filtered export can include unrelated cards. The Android package also ships with debugging enabled.

Keep the visual identity. The palette and contrast checks passed, the primary actions are easy to distinguish at default size, and the reader already offers a useful model for handling unsaved work. The most useful design changes are to make the destination, scope and outcome of each action clear.

## Fix first

| Priority | Finding | First change |
| --- | --- | --- |
| High · H1 | One browser tab can erase another tab’s saved cards | Prevent stale writes before saving the library |
| High · H2 | Back and incoming shares can discard work | Use one unsaved-changes check across editor exits |
| High · H3 | Deleting one card selects all matching meanings by default | Default to one card and show the count on Delete |
| High · H4 | A filtered CSV export includes hidden cards | Name the export scope and show the count |
| High · H5 | The versioned APK is a debuggable build | Create a production build and verify it before publishing |

**High** means a risk of losing user work, unintentionally disclosing data, or distributing a development build. **Medium** findings affect routine tasks, accessibility, privacy choices or recovery. **Hardening** items are preventive engineering recommendations. Priority reflects impact and is separate from how often an issue occurs.

### H1 · A stale tab overwrites a newer library

**Reproduced in Chrome.** Open the same HTML file twice. In tab A, save a fourth card called “lagoon”. A newly opened tab showed all four cards, confirming the save. In the older tab B, change just the daily goal to 21 and save. Reload A. The goal is 21 and only the three sample cards remain.

The app loads one in-memory copy per tab. A full save replaces the entire record and clears pending review changes. No check compares that copy with the latest stored revision.

**Fix and verify.** Read and compare a revision in the same IndexedDB read/write transaction as the write. Include review updates and restores in the concurrency strategy. Reject a stale save while preserving the pending edit, or merge independent changes. A single writable tab with a clearly explained read-only second tab is a simpler first release. Repeat the test in both save orders, including with a review pending. No committed card or review should disappear.

Evidence in [app.js, save and saveSettings](../../app/src/main/assets/app.js#L30) and [storage.js, review persistence and startup](../../app/src/main/assets/storage.js#L44).

### H2 · Back discards an unfinished card

**Reproduced on Android and in Chrome.** Type a term in Add, dismiss the keyboard, then press Android Back. Home appears with Inbox still at zero. Reopening Add in the browser showed an empty form. Back also discarded an edited definition. In a separate browser test, invoking the Android share handler with a book’s quick card open replaced the unsaved entry without asking.

**Fix and verify.** Reuse the change detection already used by Previous/Next and the book reader. Route the header arrow, Android Back and incoming shares through it. Offer **Keep editing**, **Save draft** for a new card or **Save changes** for an existing card, and **Discard**. Preserve the form if saving fails. Test term-only, photo-only and edited cards, incoming shares and untouched forms. Untouched forms should close immediately.

Evidence in [editor navigation](../../app/src/main/assets/app.js#L284), [Android Back](../../app/src/main/java/es/huellitas/vocab/MainActivity.java#L122), [shared text](../../app/src/main/assets/reader.js#L42) and [reader confirmation](../../app/src/main/assets/pdf.js#L618).

### H3 · Single-card deletion defaults to all meanings

**Reproduced.** With “puppy” in two notebooks, opening Delete card from one entry selected both, including the other definition. The dialog explains the scope, but the heading names one term and the final button says only “Delete”. Batch deletion defaults to the narrower scope. The current [quality test](../../tests/quality.cjs#L47) explicitly expects the broad single-card default.

[See the confirmation dialog](delete.png)

**Fix and verify.** Put **Only this card** first and select it. Make **All matching cards** opt-in and update the title and action to “Delete 2 cards” when selected. Keep Cancel focused. Move Delete away from Save in the editor. Show the notebook name and card count before deleting a notebook too. Update the test to confirm the other meaning survives the default action, and test deliberate all-copy deletion separately.

Evidence in [cards.js, remove](../../app/src/main/assets/cards.js#L49) and [app.js, removeDeck](../../app/src/main/assets/app.js#L183).

### H4 · Export includes cards hidden by search

**Reproduced.** Filter a four-card notebook to one result and select Export CSV. The file contained all four cards. On Android the neighboring Share vocabulary action uses the filtered list. A learner sending a file to a classmate could include personal vocabulary they never saw in the results.

**Fix and verify.** With a filter active, offer **Export 1 result** and **Export entire notebook (4)**. Default to the visible result set, including matches beyond the first page. Show the scope even when there are zero matches. Verify the row count and identities with a search, a level filter and a list longer than 50 cards. Retain the full-notebook option.

Evidence in [list actions](../../app/src/main/assets/app.js#L207), [sharing](../../app/src/main/assets/app.js#L382) and [exportData](../../app/src/main/assets/app.js#L707).

### H5 · The versioned Android package is debuggable

**Verified on the local APK.** The versioned and debug APKs were byte-for-byte identical. Android’s package inspection reported `application-debuggable`. The build script enables debug packaging and uses a local signing key with passwords recorded in the build configuration. The APK signature and integrity checks passed. Debugging increases exposure to someone with debugging access. This finding does not establish remote access or a leaked signing key.

**Fix and verify.** Produce a non-debuggable release build. Restrict signing key access, move signing credentials out of build files and separate future development signing from production signing. Preserve the existing installation’s signing identity while planning any key migration. An unrelated key can block upgrades. Make release verification fail if debugging is enabled or the signer is unexpected. Install the next version over 0.11.3 on a test device with saved cards and verify that the library survives.

Evidence in [local build script](../../tools/build-local.sh#L33), [Gradle signing config](../../app/build.gradle#L15) and [updater verification](../../app/src/main/java/es/huellitas/vocab/AppUpdates.java#L206). See Android’s [debuggable guidance](https://developer.android.com/privacy-and-security/risks/android-debuggable) and [app signing guidance](https://developer.android.com/studio/publish/app-signing).

## Everyday usability and visual clarity

### M1 · The first session ends with an unreachable goal

**Reproduced.** A new learner sees a goal of 10 and has three cards. After three correct answers, Home shows “3 of 10 cards”, “Practice” and “0 of 3 known”. The daily queue is empty. Practicing the same three again cannot raise the unique-card count. The first personal card also defaults to the removable Sample notebook.

[See Home after three correct answers](completed.png)

**Change.** Offer “Try 3 sample cards” on first launch. On completion, say “You’ve reviewed all 3 available cards” and offer **Add your first word** or **Change goal**. Explain that Known is a manual choice. Offer a personal notebook when saving the first real card. Verify that a learner can complete the sample, remove it and keep their own work.

Evidence in [initial data](../../app/src/main/assets/data.js#L48), [daily queue](../../app/src/main/assets/app.js#L69) and [default notebook](../../app/src/main/assets/app.js#L287).

### M2 · The important actions are far from the fields they affect

**Measured at 390 × 844 CSS pixels.** Home’s Start opens setup. The second Start begins at y=949 inside a 765-pixel content area. In Add, Save is at y=76, the term at y=312 and the notebook at y=1,022. Editing the first sample produced a 2,320-pixel form. A learner can save before seeing where the card will go.

**Change.** Let “Review 3 cards” start the default daily session and retain **Customize** for mode selection. In Add, lead with the term, destination and “Add an example, definition or translation”. Group lookup and AI options below the answer fields. Keep Save reachable while scrolling without covering inputs or the keyboard. Test at 320 × 680 and 390 × 844 with the keyboard open.

Evidence in [card editor](../../app/src/main/assets/app.js#L292) and [study setup](../../app/src/main/assets/app.js#L482).

### M3 · Larger text breaks labels and overlaps the illustration

**Reproduced on Android.** At 150% font scale the selected Flashcards button puts its last letter on a separate line. At 200% the title and Notebooks split mid-word, “10 cards” overlaps Milo and the selected Type is clipped. Chrome at 320 pixels also split Flashcards at default scale. These issues passed the document-width checks.

| Android at 150% | Home at 200% | Add at 200% |
| --- | --- | --- |
| [![Flashcards wraps its last letter](largestudy-full.png)](largestudy-full.png) | [![Goal overlaps the dog and navigation labels split](hugehome-full.png)](hugehome-full.png) | [![The selected Type is clipped](hugeadd-full.png)](hugeadd-full.png) |

**Change.** Let mode tiles and paired fields stack when labels no longer fit. Reserve a separate area for Milo or hide the decoration when space runs out. Move the streak to its own line and use short, whole navigation labels. Preserve text scaling. Repeat these three screenshots and check the longest labels in both themes.

Evidence in [header and hero](../../app/src/main/assets/app.css#L36) and [wrapping and selected-mode styles](../../app/src/main/assets/app.css#L435).

### M4 · Finding a card takes too much screen space

**Measured.** At 320 × 680 the first vocabulary row starts around y=418, with room for one complete card above navigation. The horizontal filter strip is 693 pixels wide in a 294-pixel area. Its scrollbar is hidden. The list also shows a Known checkbox and a level menu alongside each definition. Changing a level can affect other notebooks.

[See the narrow vocabulary list](list320.png) · [See the narrow study screen](study320.png)

**Change.** Keep search, result count and a visible Filters button with an active-filter count. Show the most common filters and move the rest into the same panel. Use a single labeled level control per row and explain when a change applies to multiple notebooks. Verify a learner can find Missed, clear filters and identify the affected copies without guessing a swipe gesture.

Evidence in [list rendering](../../app/src/main/assets/app.js#L194), [word rows](../../app/src/main/assets/app.js#L240) and [shared levels](../../app/src/main/assets/linked.js#L34).

### M5 · The accessibility test fails and answer feedback loses focus

**Reproduced.** Axe reported four affected views from two naming mismatches. “Draft” is announced as “Save to inbox”, while “Inbox · 0” is named only “Inbox”. The test’s empty Add form also prevents the assistant from opening in its intended test case. In multiple choice, selecting an answer removed the focused button, left focus on the document body and provided no live status for the result. Leaving the first graded question before Continue returned Home with zero review events.

**Change.** Use “Save draft” as both visible and accessible text. Include the Inbox count in the accessible name. Fill a term before opening the assistant in the test and assert the dialog is open. Move focus to the result or announce it once. Record a graded answer exactly once when checked, or explain that Continue commits it and guard Back. Test keyboard operation, TalkBack and leaving before Continue.

Evidence in [Inbox](../../app/src/main/assets/organize.js#L111), [Draft](../../app/src/main/assets/app.js#L293), [grading](../../app/src/main/assets/app.js#L620), [assistant entry](../../app/src/main/assets/assistant.js#L72) and [accessibility suite](../../tests/accessibility.cjs#L24). See [WCAG guidance on visible labels and accessible names](https://www.w3.org/WAI/WCAG22/Understanding/label-in-name.html).

### M6 · A failed save can report success

**Reproduced under a simulated storage failure.** Closing the test database before saving a goal of 26 produced “Settings saved”. Reload restored 10. Settings overwrites the error message. Notebook deletion, favorites and session completion also continue without checking the write result. Those additional paths were identified in code review.

**Change.** Await persistence before confirming success or leaving. Keep failed edits available for retry and restore the previous state for destructive changes. Schedule Android reminders only after a successful save. Test a closed database and an aborted transaction. The on-screen state and the next launch should agree.

Evidence in [save](../../app/src/main/assets/app.js#L30), [saveSettings](../../app/src/main/assets/app.js#L696) and the existing [rollback pattern](../../app/src/main/assets/app.js#L430).

## Privacy and security beyond the release build

### M7 · Explain what leaves the device

**Observed in Settings and verified in code.** “Your data stays on this device” is too broad. JSON exports contain readable personal data including photos, drafts and history. They exclude imported books. Restore confirms the incoming card count but gives no comparison with the current library. “Search Wiktionary” sends the term and language to FreeDictionaryAPI.com. Both builds check GitHub on launch and can check again on return after one minute. Those update checks do not include card content in the reviewed requests.

[See the backup screen](settings-backup.png)

**Change.** Put this beside Export — “This file includes photos, drafts and progress. It’s unencrypted. Store it privately. Books must be copied separately.” Before replacing data, compare current and incoming notebook, card and draft counts and offer **Back up first**. Identify the dictionary provider at the action. Explain automatic checks in Settings and allow manual-only checking. Keep the assistant’s prompt preview and explicit send action.

**Verify.** Restore into a populated test library, cancel and confirm nothing changed. Check that the exported contents match the notice. In manual-only mode, opening and resuming should make no update request.

Evidence in [Settings and export](../../app/src/main/assets/app.js#L683), [restore](../../app/src/main/assets/app.js#L716), [dictionary request](../../app/src/main/assets/dictionary.js#L141), [HTML updates](../../app/src/main/assets/updates.js#L17) and [Android updates](../../app/src/main/java/es/huellitas/vocab/AppUpdates.java#L56).

### M8 · Give learners control over reminders and widget text

**Code review.** On Android the app copies up to 250 terms and answers into widget preferences, even without an active widget. Reminders use the same list. Anyone who can see a configured widget or a notification with previews enabled may see study content. Restoring settings changes the displayed reminder time without reconciling the system alarm. Settings also tells users to save again after restarting the phone.

**Change.** Default reminders to “Time to practice” and offer a separate opt-in for showing vocabulary. Only cache previews when needed and clear them when disabled. Show the real permission and scheduling state. Reconcile alarms after restore and reboot, respecting the device owner’s choice before enabling previews. Test denied permission, a cleared reminder, a changed time, reboot and restoration with a different schedule.

Evidence in [preview generation](../../app/src/main/assets/app.js#L18), [widget](../../app/src/main/java/es/huellitas/vocab/WordWidget.java#L16), [reminders](../../app/src/main/java/es/huellitas/vocab/Reminder.java#L15) and [alarm scheduling](../../app/src/main/java/es/huellitas/vocab/MainActivity.java#L213). See Android’s [notification privacy options](https://developer.android.com/develop/ui/compose/notifications/create-notification) and [alarm scheduling guidance](https://developer.android.com/develop/background-work/services/alarms).

### Preventive hardening

- **Define Android transfer rules.** The [manifest](../../app/src/main/AndroidManifest.xml#L8) disables backup but omits separate data extraction rules. Android documents [manufacturer differences in device transfers](https://developer.android.com/identity/data/autobackup). Decide which data may move, specify cloud and device-transfer exclusions explicitly and verify them on a migration test. No actual transfer was observed.
- **Tighten the WebView policy in stages.** Keep the exact URL check in [Bridge.java](../../app/src/main/java/es/huellitas/vocab/Bridge.java#L10) and disabled file access in [MainActivity.java](../../app/src/main/java/es/huellitas/vocab/MainActivity.java#L38). Replace inline handlers before tightening [script policy](../../app/src/main/assets/index.html#L3). Limit network destinations where feasible while preserving the explicit custom AI endpoint. Test imported books, file selection and both distributions. Any change to the WebView origin requires a tested storage migration. See [Android WebView guidance](https://developer.android.com/privacy-and-security/risks/webview-unsafe-file-inclusion) and [MDN’s CSP guide](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CSP).
- **Keep large imports recoverable.** [Single CSV and JSON import](../../app/src/main/assets/app.js#L716) and [batch CSV import](../../app/src/main/assets/linked.js#L158) read whole files into memory. Establish limits from representative backups with photos, show progress, and offer cancellation before committing. Verify an oversized or interrupted import leaves the existing library intact. This is a resilience recommendation based on code review.

## Verification record

| Check | Result |
| --- | --- |
| Android | Installed the local 0.11.3 APK on a disposable Android API 37 emulator with WebView 145. Tested Home, Add, Back, Study and vocabulary layouts across default, 150% and 200% font settings. |
| Browser | Chrome 159, Playwright 1.66.1, isolated profiles and synthetic data. Checked phone layouts at 320 × 680 and 390 × 844. The palette suite also checked 768 pixels and both themes. |
| Project tests | 10 of 11 browser suites passed. Browser, card management, examples, imports, palette, PDF, quality, scroll, sentences and upgrade from 0.11.2 passed. Accessibility failed with four label findings using axe-core 4.14.1. |
| Android checks | APK integrity, bundled asset checks and Java release-asset tests passed. Offline Gradle lint completed with 7 warnings and 11 errors suppressed by the existing [baseline](../../app/lint-baseline.xml). The baseline covers resource, threading and constant checks. These are not 11 confirmed security defects. |
| Scope limits | Local files only. No public release was downloaded for comparison. No physical phone, live AI account, real user library, TalkBack session, in-place Android upgrade or penetration test was used. External service tests used mocks. |

**Preserve these protections.** The updater verifies the expected asset, download size, digest, package, increasing version code and signer. The Android bridge checks the caller URL. The [assistant](../../app/src/main/assets/assistant.js#L130) requires HTTPS, rejects redirects for generation and keeps connection details separate from the vocabulary backup. The [storage layer](../../app/src/main/assets/storage.js#L65) takes a pre-upgrade snapshot. Keep each of these behaviors in regression tests.

**Suggested release sequence.** First protect saved and unsaved work, narrow destructive defaults, clarify export scope and verify the release APK. Then correct save feedback, accessibility and large-text layouts. Next simplify the first session and editor, and finish the privacy controls. Re-run the failing accessibility suite and the five high-priority scenarios on the candidate build before release.
