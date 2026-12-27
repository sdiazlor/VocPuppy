# VocPuppy 0.11.4 verification

27 December 2026 · Build 17 · Signed Android APK and standalone HTML · Local builds

The [original audit](../audit-0.11.3/README.md) covered 0.11.3. The five high-priority scenarios now pass in local tests. Existing installations can keep their package, signing certificate and storage. Export a full backup before updating.

## Visible changes

| Screen | Before | After |
| --- | --- | --- |
| First session | [Three cards against a goal of ten](../audit-0.11.3/completed.png) | [Completed sample and a first-word action](completed.png) |
| Delete | [All meanings selected](../audit-0.11.3/delete.png) | [One card selected and a count on the button](delete.png) |
| Vocabulary at 320 pixels | [Clipped filter strip](../audit-0.11.3/list320.png) | [Visible Filters and one level control](list320.png) |
| Study at 320 pixels | [Wrapped mode label](../audit-0.11.3/study320.png) | [Stacked modes and a separate Start area](study320.png) |
| Study at 150% Android text | [Split label](../audit-0.11.3/largestudy-full.png) | [Full Flashcards label](study150.png) |
| Home at 200% Android text | [Overlapping artwork](../audit-0.11.3/hugehome-full.png) | [Whole labels and a separate streak](home200.png) |
| Add at 200% Android text | [Clipped selection](../audit-0.11.3/hugeadd-full.png) | [Stacked Type and answer fields](add200.png) |

[Add at 320 pixels](add320.png) shows the term, proposed personal notebook and definition together. On the 320 × 680 vocabulary screen, the first card starts about 107 pixels higher than it did in 0.11.3. Screenshots use synthetic libraries.

## Verification by finding

| Finding | What changed and what was checked |
| --- | --- |
| H1 · Stale windows | A revision check covers full saves, restores and review changes in IndexedDB. Two-window tests reversed the order of writes and exercised a pending review. Stale saves preserved the form and displayed a conflict. The older window needs a reload after copying pending edits. |
| H2 · Unsaved cards | Verified Back, Keep editing, Save changes, term-only and photo-only drafts, unchanged forms, and incoming shares with an unfinished reader card. Checked Android Back on the emulator. |
| H3 · Deletion | Single and batch tests covered narrow and explicit all-copy deletion. The notebook prompt includes the name and card count. |
| H4 · CSV | Checked a one-card search, a level filter, zero matches, 1,100 results across pages and the full 1,102-card notebook. |
| H5 · Android release | Verified signature, expected certificate, package, version, non-debuggable flags, ZIP alignment, assets and DEX checks. Installed 0.11.4 over 0.11.3 on an API 37 emulator. The saved fourth card survived. Development builds use a separate app ID and debug key. |
| M1–M4 · Daily use | Completed the sample, added a personal card and removed Sample without losing it. Checked the editor, keyboard, filters, large text, narrow screens and both themes. |
| M5–M6 · Feedback and failures | The accessibility suite passed on 18 views. Tests covered answer focus, grading once before Back, review replay, closed storage, transaction conflicts and rollback. |
| M7 · Data choices | Tested manual update checks, cancelled restore and replacement. Backup notices describe readable data and excluded book files. Dictionary lookup names the provider. |
| M8 · Android privacy | Verified private preview defaults and clearing via the mocked bridge, plus reminder reconciliation on restore. On the emulator, tested denied permission, confirmed Android scheduled the 10 a.m. alarm after reboot before reopening the app, then cleared it and verified its removal. |
| Hardening | Added explicit Android transfer exclusions. Kept the local WebView origin and restricted WebView HTTP(S) requests to dictionary lookup and the selected AI request. Inline script handlers were replaced with bound callbacks. Standalone scripts use hashes. CSV and JSON reads have size limits, progress and cancellation. Checked cancellation, oversized input and the CSV column boundary. |

## Checks and limits

All 12 browser suites passed against the bundled HTML, including [audit regressions](../../tests/audit.cjs). Additional checks passed with separate WebView assets, offline PDF rendering and a browser upgrade from 0.7. Android debug and release lint each reported zero errors and one warning for enabling JavaScript, which the app requires. The [build and test instructions](../../README.md#android-studio-and-local-testing) cover local reproduction.

These tests used disposable profiles, generated documents, mocked external services and an Android emulator. A physical phone, TalkBack, live provider connections, notification delivery timing, launcher widget rendering and a manufacturer-specific device transfer remain unverified. Import limits are conservative safeguards. Actual capacity depends on device memory. JSON files above 64 MB cannot be restored directly in this version. Backups are unencrypted. Keep a separate private copy of books and signing materials.
