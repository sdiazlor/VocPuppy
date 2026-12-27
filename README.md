# VocPuppy

VocPuppy is a personal Android project for learning English and Spanish through examples, conversation and spaced review. Collect words and expressions from books or other apps, then practice saying them in context.

Both themes use blue (#5AA9E6), sky blue (#7FC8F8), smoke white (#F9F9F9), yellow (#FFE45E) and pink (#FF6392). Darker shades keep text readable. Change the theme in **Settings → Dark mode**. Saved notebook colors are preserved.

## Version 0.15.0

- **Home** keeps the one-tap review and offers a shortcut to resume your most recently opened book. Without a reading position, it shows a pinned or recent notebook, or a first-word shortcut for a new learner. The full collection is under **Notebooks**.
- **My vocabulary** shows the answer below each term. Open **Details → + Add another meaning** for another sense. Terms linked across notebooks have one level control with the affected notebooks listed, even when a search hides some meanings.
- **Add card** keeps the term and example together. Press Enter in the term field to move to the example. **Save draft** and **Save card** stay at the bottom of the editor.
- **Study options** shows the selected mode’s instructions and keeps the available count beside **Start**. If the selected mode needs information your cards lack, **Use flashcards** switches back to term and answer practice when available.
- **Activity** starts with the calendar. Accuracy appears after the first graded review. **Grammar** lists lessons by topic, and flashcard speakers sit beside the text they play.

See the [original UI audit](docs/ui-audit-0.14.0/README.md) and [verification screenshots](docs/verification-0.15.0/README.md).

### Version 0.14.0

- **Notebooks → Manage notebooks** lets you select several notebooks, pin or unpin them, set or clear daily limits, merge them, or delete them. Selections survive searches. Check the hidden count before applying an action. For a merge, choose which notebook to keep. It retains its settings and linked book, and receives all cards and drafts from the other selected notebooks. Merging and deleting require confirmation. Deleting notebooks keeps their drafts in Inbox and leaves book files and study history intact.
- **My vocabulary** and each notebook show one entry per term and source language. Meanings retain their examples, card IDs and review history. Open **Details → + Add another meaning** to start a new card for the same term. A term counts as known when all its cards in that view are mastered. Study and card selection still work per card.
- While adding vocabulary, look for saved meanings, examples and notebook names. Choose **Fill in** to reuse a meaning or **Add a new meaning** to enter a different one. Book capture and Ask Puppy also show existing meanings locally.
- Pinch in an open book to resize the page or text. The reader controls and card form stay the same size. On a desktop you can also use Ctrl or Command with the mouse wheel over the book.

### Version 0.13.0

Manage connections in **Settings → AI providers**. Ask Puppy, the card editor and bulk completion share one provider. GPT and Claude join OpenRouter Free and Gemini.

### Version 0.12.0

**Ask Puppy** on Home finds expressions and turns selected results into cards. The card editor and notebook selection tools can now request suggestions directly from the same provider. See [AI setup](#ai-setup).

### Previous version 0.11.4

The [0.11.3 audit](docs/audit-0.11.3/README.md) records the original issues. See [verification and comparison screenshots](docs/verification-0.11.4/README.md). In 0.11.4, Home starts the day's review in one tap. In 0.15.0 the **Customize** link is labeled **Study options**. **Try 3 sample cards** gives new learners a short first session. The first personal card defaults to a new **My words** notebook, separate from Sample. The progress bar covers today's available queue, which can be smaller than the configured goal. **Mastered** is a manual choice.

When leaving a changed card, choose **Keep editing**, **Save draft** or **Save changes**, or **Discard**. Drafts are in **Inbox**. If another window saved a newer library, VocPuppy blocks the older window's save. Copy any unsaved text before choosing **Reload**, then reapply your edit. Use one window when switching versions, since older releases lack this protection.

## Try it

- **Android 8 or later** — Download the signed APK from [Releases](https://github.com/sdiazlor/VocPuppy/releases/latest).
- **Browser** — Download the standalone HTML file from the same release and open it locally. Android features such as sharing from other apps and the home screen widget require the APK.
- **Android Studio** — Clone this repository and open the project root. See [Android Studio and local testing](#android-studio-and-local-testing).

VocPuppy has an English interface and supports English and Spanish study in both directions. A fresh install has one removable Sample notebook with three cards. Grammar lessons are independent of notebooks, progress and the practice queue.

## Update an existing installation

1. Open Settings in your current app and export a full JSON backup to a safe location outside the app. In the Spanish interface the option is called **Guardar copia completa**.
2. Open the latest signed APK on the same Android device and choose **Update**. Keep the existing installation. If Android refuses an update, check the signing certificate and version before proceeding.
3. Check your notebooks, inbox and activity. **Settings → Data and backups → Export pre-update backup** saves a copy of the previous data when a snapshot is available.

Install the latest APK manually once if you are upgrading from 0.9.0 or earlier. Starting with 0.10.0, VocPuppy checks the latest public GitHub release on startup and when you return after at least a minute since the last check. This sends request metadata to GitHub and excludes vocabulary. To check manually only, turn off **Automatically check for updates** in Settings and save. This preference stays with the device when you restore a backup.

When a newer version is available, tap **Update** on Home or in **Settings → App updates**. You can also select **Check for updates** there. With notification permission, Android shows one notification per new version. If prompted, allow installs from VocPuppy and return to the app. VocPuppy verifies the download size, SHA-256 digest, package ID, higher version code and signing certificate. Confirm the installation in Android. The standalone browser version offers an HTML download. Export a backup before switching files and restore it if the new file opens in a separate storage area.

The app keeps its package ID, entry URL and storage keys. On launch after a version change, it snapshots the saved record before migrating it. The Android marker uses the version name and code. The browser uses the release in storage.js. The latest pre-update snapshot remains available across normal launches. The next update replaces that snapshot. A storage or migration error stops startup to avoid initializing an empty library over existing data.

An in-app snapshot shares the app's local storage. Clearing storage, uninstalling or losing the device can remove both copies. Keep a separate full JSON export. The file is unencrypted and includes photos, notebooks, settings, drafts and review progress. Copy book files separately. Restore accepts JSON up to 64 MB and compares notebook, card and draft counts before replacing data. **Back up first** exports the current library and cancels the replacement. Start Restore again when ready. Android cloud backup and device transfer are excluded by the app's backup rules. CSV imports add vocabulary to a notebook and skip matching senses. Browser and Android stores are separate. Use JSON to move between them.

The legacy version 1 migration keeps personal English–Spanish cards, skips unsupported language pairs and unchanged entries from old built-in packs, and retains events for included cards. It omits old session summaries when some events were excluded. The 0.7 to 0.8 update retains the existing version 2 schema and translates only matching factory sample text.

## Book library

Open **Home → Book library → Add books** and select one or more files. You can mix unlocked PDFs up to 64 MB, unprotected EPUBs up to 32 MB and UTF-8 TXT files up to 10 MB. The import summary identifies skipped duplicates and unreadable files. The shelf shows PDF previews and remembers where you stopped in each book. EPUB and TXT books open as extracted text. The most recent document appears under **Continue reading**. With four or more files, you can search by filename.

- Turn on **Cascade** for continuous vertical reading in PDF, EPUB or TXT books. The reader keeps nearby pages loaded and remembers the mode and position for each book. Turn Cascade off for a centered page. You can jump to a page in either mode.
- Use **Add card** to type alongside any page, including a scan. Drag the divider or use the **Card height** slider to make more room for the book or the form. The slider supports arrow keys and remembers the chosen percentage on this device. The minus and plus buttons adjust page zoom or text size while you type. Scroll the form for more fields.
- Save a card with a term and an example, or save just the term as an Inbox draft. The book stays open. **Full editor** carries your entries and source to the complete card form, where you can add a translation and other details.
- Use the arrows to turn pages, or enter a page number and press Enter. The plus and minus controls change the zoom or text size. VocPuppy saves the page, scroll position, view and zoom for each PDF.
- In **Text view**, tap a word or the first and last words of an expression. **Add card** fills in the selection, its sentence when available, and the filename and page. Save a card or a draft to return to the document. From an existing card form, choose **Open book** and then **Use text**.
- **Page view** shows illustrations and scanned pages. Text selection needs a PDF text layer. Columns and complex layouts may need editing after selection.
- Files stay in this app or browser profile. Removing a book removes its local copy and position. Your cards and original file remain intact. Vocabulary backups and imports are separate from your books. Keep the originals and avoid clearing app or browser storage.

PDF rendering runs offline with Mozilla PDF.js 6.5.438. The generated pdf-assets.js file includes notices, modules, fonts, character maps and image decoders. To reproduce it, download the npm pdfjs-dist-6.5.438.tgz package and run `python3 tools/vendor-pdf.py pdfjs-dist-6.5.438.tgz`. The script checks the package digest. On file URLs, the reader adapts the bundled module for a classic worker.

## Grammar

Open **Home → Grammar**. Search titles, structures and examples or narrow the list by topic. Each of the 54 lessons has a form, an explanation and 8–10 examples. Tap the speaker beside any of the 510 sentences to hear it. Use Previous and Next lesson within the filtered results. There are no exercises in this section.

## AI setup

Choose **Set up Ask Puppy** on Home or open **Settings → AI providers**. Choose a service and enter your personal API key. Check any eligibility or billing notice and tap **Save and use provider**. This selects the provider without sending a test request. VocPuppy never switches services automatically.

- **OpenRouter Free** is the default. Create a key at [OpenRouter](https://openrouter.ai/keys). The [free router](https://openrouter.ai/docs/guides/routing/routers/free-router) selects a free model for each request. Responses can vary and free capacity can run out. OpenRouter and its selected provider process the content you send.
- **GPT** uses [GPT-5.4 mini](https://developers.openai.com/api/docs/models/gpt-5.4-mini) with an [OpenAI API key](https://platform.openai.com/api-keys). API charges are separate from ChatGPT subscriptions.
- **Claude** uses [Claude Haiku 5.5](https://platform.claude.com/docs/en/models/overview) with an [Anthropic API key](https://platform.claude.com/settings/keys). Paid API usage is separate from Claude subscriptions.
- **Gemini Free** uses Gemini 3.1 Flash-Lite. The endpoint accepts both free and paid projects. VocPuppy cannot check billing status. Only use an eligible project with billing disabled and confirm this in the app. Review [Google’s terms](https://ai.google.dev/gemini-api/terms) and [pricing](https://ai.google.dev/gemini-api/docs/pricing). Google restricts API use to adult developers for professional or business purposes and requires paid services for apps offered to users in the EEA, UK or Switzerland. For personal vocabulary study in Spain, choose OpenRouter.
- **Custom HTTPS service** accepts a chat completions URL, model and optional bearer token. Use a trusted service that permits requests from a local origin. Its prices and privacy terms apply.

Android can remember each named provider’s key separately using Android Keystore encryption. Select a saved provider and leave the key field blank to reuse its key. Choose **Disconnect and forget key** to remove that provider’s key. Gemini requires eligibility confirmation after a restart. Choosing a session-only provider clears the startup selection so a previously selected paid provider cannot resume automatically. Browser keys, custom connections and unsaved Android keys last until reload. Keys and chat history are excluded from vocabulary backups. Never share a key in a question.

### Find and save expressions

1. Choose **Home → Ask Puppy**, select the language you want to learn and ask a question in English or Spanish. Try “How can I politely cancel dinner plans with a friend?” Follow up with “Make those more casual.”
2. Check expressions across replies, pick an existing notebook or name a new one, then choose **Prepare**. Each question sends the question and up to three recent exchanges. Card preparation sends only selected terms, their language, temporary IDs, meanings and examples. Changing the target language or closing the dialog clears the conversation.
3. Expand suggestions to review them, then tap **Add to notebook**. The app skips matching senses and keeps different meanings separate. AI suggestions can be inaccurate.

## Add a card with an assistant

Tap **Add**, enter a word or expression, check its language and open **Card assistant**. The first example becomes optional context. Edit or remove it before handing off the prompt.

- **With an AI chat** choose **Copy prompt**, paste it into your preferred chat and copy its JSON reply. Return to VocPuppy and choose **Paste reply**. If the browser restricts clipboard access, open **View prompt** or paste the reply manually and select **Review reply**.
- **With a configured service** choose **Generate card**. The service receives the prompt containing the term, language and visible context.

The service should accept a JSON POST with a model and a messages array. A response can contain the card object directly or return its JSON text in choices[0].message.content. **View prompt** shows the exact field format. The app expects the original term and a senses array with a definition and examples for each sense.

Choose one meaning. Check the suggested fields, then select **Apply selected fields**. Existing fields start unchecked. Review the editable card and choose **Save card** or **Save and add another meaning**. Personal data such as the source, photo, notebook and mastery level stays under your control. Generated material can contain mistakes.

### Complete several cards

1. In a notebook or **My vocabulary**, tap **Select**, check the cards you want and choose **AI assistant**.
2. Tap **Complete selected cards**. Each request includes up to five cards with IDs, terms, languages, definitions or translations and first examples. Retry in the same dialog to reuse validated groups after a partial failure. The manual copy and paste controls remain available.
3. Expand a card to check its suggestions. Only empty fields are selected by default. Choose individual replacements or **Also replace existing fields**, then **Import selected fields**. Notebook assignments, sources, photos and study progress stay intact.

## Get help with What would you say?

**Copy question** copies the situation alone. **Copy AI prompt** includes the situation, practice language and tone. Leave the answer blank to ask for two natural replies or type your own reply to get feedback. After **Show answers**, each sample has a separate button to copy a prompt for improving that particular reply.

Paste the copied text into your AI chat. These buttons only use the clipboard. They do not send a request, reveal hidden answers or change the score. In the card editor, the same controls use the situation and any possible replies you entered.

## Build your vocabulary

A card needs a term plus an example, definition or translation. If you enter only examples, the first sentence appears in your list. Study rotates through the examples on successive reviews and reveals the sentence as the answer. Enter each example on its own line. A definition takes priority over a translation, followed by an example. Language-to-language practice still requires a translation.

- Save a definition, a translation or both. Add examples one per line. Tap each speaker to play an example. Record the book title, page, article or URL under **Topic, register and source**. Duplicate a card to make a separate editable copy.
- Use **Add from text** to paste a passage or open a PDF, unprotected EPUB or UTF-8 TXT file. Tap the first and last words of an expression. On Android, share text or select text in another app and choose VocPuppy. Save incomplete entries to **Inbox** and finish them later.
- **Search Wiktionary** sends the selected term and language to FreeDictionaryAPI.com. Review the definition and attribution. **More dictionaries** links to external dictionaries. Voice output and dictionary services can require a network connection.
- In **My vocabulary**, use All, Known or Learning, then open **Filters** for Missed, Repeated, type, topic, register or level. **Clear filters** also resets search. Select multiple entries to move, tag or update their level. Edit a notebook to choose its icon and background.
- Study flashcards, multiple choice, dictation and auto-play. Examples rotate over reviews. **Shadowing** repeats sentences at your chosen speed and pause length without recording your voice. **What would you say?** uses situations and sample replies. **Patterns** takes one gap, as in *Would you mind ___?*, and one fill per line, such as *helping me* or *opening the window*. Optionally add a hint with *Ask for help → helping me*.
- The daily queue prioritizes due cards and respects notebook limits. Auto-play does not increase the daily count. Activity tracks sessions and streaks. On Android, reminders and the widget default to **Time to practice**. Enable word previews only if you want vocabulary visible outside the app. Restore turns previews off and applies the saved reminder time. Settings shows notification permission and schedule status. Clear the time and save to turn reminders off.

## Organize cards

- In **New notebook** or **Edit notebook**, enter a resource title or URL, choose a saved source or link a book from your library. New cards start with that source. Editing the link leaves existing cards alone. Open a linked book from the notebook to capture cards there with page numbers. Book files stay on the device, so you may need to add the book again after restoring a backup.
- Use the dropdown beside a topic, source, tag or gender to reuse saved values. Tags are added individually. You can still type a new value.
- Open a card from a filtered list. **Previous** and **Next** follow that list, including results beyond the first screen. If you have edits, you can save before switching or cancel to keep editing.
- **Move or copy** searches all notebooks. Choose one or more destinations. The original moves to the first new destination. Extra copies start a separate review schedule. Check **Keep originals** to copy only. Existing matches stay untouched. Select **Pin** and then **Save pins**, or pin while moving. You can also pin a notebook in its editor.
- For a batch, choose **Select** in a notebook or My vocabulary. Switch **Select from** or search again to include cards from other notebooks. The selected count includes hidden results. Use **Move or copy to notebooks** to choose destinations.
- **Save card** stays near the top while you scroll. **Delete card** is at the bottom and defaults to **Only this card**. To delete other meanings in the same language too, explicitly select all matches and check the count.
- **Delete selected** defaults to the cards you checked, including any hidden by your current search. Choose **All matching cards** to include other notebooks and meanings in the same source language. Check the count before confirming. Study history stays in Activity.

## Study and accessibility

Multiple choice and dictation save each graded answer when it is checked. Continue advances without counting the same answer twice. Multiple choice generates alternatives for the current card. If there are no distinct choices, that question becomes a flashcard. On large libraries, IndexedDB records small review changes and merges them into the main record at the next full save or launch. Activity shows 50 newly added cards at a time.

The interface announces counts and selection state, restores keyboard focus after list changes and respects reduced motion. The accessibility test uses Playwright and axe-core. Automated checks supplement manual screen reader and device testing.

## Repeated terms

Open **Notebooks → Repeated terms** to search by term or notebook and jump to a matching card. The **Repeated** filter shows matches in a word list. VocPuppy groups the same term across notebooks by source language, ignoring case and extra spaces. It preserves accents. When existing copies disagree, the highest level wins. Changing a shared level updates all matching copies, including when you lower the level. Meanings, examples and review schedules remain independent.

## CSV

Choose **Notebooks → Import CSV files** to select several files. Each valid file creates a notebook named after the file without its extension. Name collisions get numbered suffixes such as Travel (2). The summary shows results for each file. To add a single file to an existing notebook, open that notebook and choose **Import CSV**.

In a notebook, **Export CSV** lets you choose all matching results across pages or the entire notebook. Both choices show counts. A CSV contains readable text. Check the scope before sharing.

Imports accept up to 10 MB per CSV file, 100,000 data rows and 128 columns. Cancel during reading or at the single-file confirmation to leave that file out. Stopping a batch keeps notebooks already saved.

Use UTF-8 and a comma, semicolon or tab separator. Include the term column and at least one of example, definition or meaning. The meaning column is the optional translation. Quote fields containing line breaks or separators and double any internal quotation marks.

```csv
term,meaning,pos,syn,example,notes,tags,gender,related,date,lang,known,definition,definitionLang,topic,register,origin,situation,responses,pattern,variants,level
```

Languages are en and es. Supported registers are neutral, formal, informal, colloquial and technical. Levels are new, recognize, recall, use and mastered. A known value of 1 means mastered. The example, responses and variants fields accept one item per line.

## Android Studio and local testing

Open the project root in Android Studio and sync Gradle with Android SDK 37. Run `./gradlew assembleDebug` to create a separate development build under `es.huellitas.vocab.dev` using the SDK debug key. Run `./gradlew :app:lintRelease :app:lintDebug` for Android checks.

For a signed local release, use `./tools/build-local.sh` with SDK 37, Build Tools 36.0.0, a JDK and Python 3. It builds the versioned APK and standalone HTML in `dist/`, checks the APK signature and alignment, and refuses a debuggable package, unexpected signer or mismatched package/version. The signing store uses alias `vocpuppy`. Override the store and password file paths with `VOCPUPPY_KEYSTORE` and `VOCPUPPY_PASSWORD_FILE` when needed. Defaults are `.local/vocpuppy-release.p12` and `~/Library/Application Support/VocPuppy/signing-password`. Keep them private and back them up separately. The original `.local/huellitas-debug.keystore` contains the same signing identity. Secure it offline as a legacy backup. Never distribute signing files or passwords with the project.

Increment versionCode and versionName in app/build.gradle for each release, update APP_RELEASE in storage.js, and keep the package name and WebView URL stable. Publish stable releases with a tag of the form `vX.Y.Z` and assets named `VocPuppy-X.Y.Z.apk` and `VocPuppy-X.Y.Z.html`.

Run `python3 tools/preview.py` and `python3 tools/serve.py`, then open http://127.0.0.1:8765/ in the same browser profile. The server serves only the bundled HTML. Opening the file directly can use a different storage area.

With Node.js, Playwright, pdf-lib, axe-core, Chromium and Python 3 installed, run the following from the project directory. Set CHROME to a Chromium executable if needed. The upgrade test accepts a path to the prior distribution as an argument and uses an isolated browser profile.

```sh
node tests/ui.cjs
node tests/audit.cjs
node tests/browser.cjs
node tests/sentences.cjs
node tests/palette.cjs
node tests/pdf.cjs
node tests/imports.cjs
node tests/quality.cjs
node tests/card-management.cjs
node tests/notebooks.cjs
node tests/upgrade.cjs dist/VocPuppy-0.14.0.html
node tests/upgrade.cjs dist/VocPuppy-0.13.0.html
node tests/ai.cjs
node tests/upgrade.cjs dist/VocPuppy-0.12.0.html
node tests/upgrade.cjs dist/VocPuppy-0.11.4.html
node tests/examples.cjs
node tests/scroll.cjs
node tests/upgrade.cjs dist/VocPuppy-0.11.3.html
node tests/upgrade.cjs dist/VocPuppy-0.11.2.html
node tests/upgrade.cjs dist/VocPuppy-0.11.1.html
node tests/accessibility.cjs
node tests/upgrade.cjs dist/VocPuppy-0.11.0.html
node tests/upgrade.cjs dist/VocPuppy-0.10.0.html
mkdir -p build/test-classes
javac -d build/test-classes app/src/main/java/es/huellitas/vocab/ReleaseAsset.java tests/ReleaseAssetTest.java
java -ea -cp build/test-classes es.huellitas.vocab.ReleaseAssetTest
node tests/upgrade.cjs dist/VocPuppy-0.9.0.html
node tests/upgrade.cjs dist/VocPuppy-0.8.2.html
node tests/upgrade.cjs dist/VocPuppy-0.8.1.html
node tests/upgrade.cjs dist/VocPuppy-0.7.html
python3 tests/check_apk.py
```

The APK test requires the Python cryptography package. Browser tests simulate Android bridge calls and the AI endpoint. For device testing, install the previous signed APK on a test device, save representative data and a backup, then install the next APK with adb install -r. Check the data, the snapshot and speech playback.
