<h1 align="center">🐾 VocPuppy</h1>

<p align="center">
  <strong>Turn what you read into words you can use.</strong>
</p>

<p align="center">
  <a href="https://github.com/sdiazlor/VocPuppy/releases/latest"><strong>Download for Android or browser</strong></a>
  · <a href="#get-started">Get started</a>
  · <a href="#practice-in-context">Explore study modes</a>
</p>

VocPuppy is an **English and Spanish vocabulary app** for Android and the web. Save a phrase from a book or message, listen to it in the original sentence and practice using it in conversation. Spaced review helps you remember it over time.

<p align="center">
  <img src="docs/screenshots/home.png" width="30%" alt="VocPuppy Home with Milo and three sample cards ready to try">
  <img src="docs/screenshots/reader.png" width="30%" alt="A new vocabulary card open below a passage in the book reader">
  <img src="docs/screenshots/flashcard.png" width="30%" alt="A flashcard for puppy with an example, a definition and audio controls">
</p>

## Get started

Choose a file under **Assets** on the [download page](https://github.com/sdiazlor/VocPuppy/releases/latest).

- **Android** — Install the signed `.apk` to share text from other apps, set daily reminders and add a home screen widget.
- **Browser** — Download the standalone `.html` file and open it in your browser.

Both work offline without an account. The interface is in English. Choose English or Spanish under **Settings → Main language** for new cards, notebooks, grammar lessons and Ask Puppy. Existing content keeps its original language.

On **Home**, listen to the preview and tap **Try 3 sample cards**. The first card uses the sentence you just heard. Choose **Add your first word** when you’re ready to start your own notebook.

To report a problem or suggest a change, choose **Settings → Give feedback**. Sign in to GitHub to [open a public issue](https://github.com/sdiazlor/VocPuppy/issues/new). Keep personal information, backups and API keys out of your report.

## Save a phrase as you read

1. Open **Book library → Add books** and choose a PDF, EPUB or TXT file.
2. In **Text view**, tap a word or the first and last words of a phrase. Choose **Add card** to capture the phrase, its page and the surrounding sentence when available.
3. Save the card with an example or definition. If you only have the phrase, tap **Save draft** and finish it later in **Inbox**.

Reading a scan? Type the phrase while the page stays open. For a short passage from elsewhere, choose **Add from text** on Home and paste it in.

Organize cards by book, topic or class in **Notebooks**. In the notebook editor, use **Resource or book** to type a title or URL, choose a saved source or link a book from the library. New cards inherit this source. Edit the title to unlink a book. If a word has several meanings, **My vocabulary** groups them together while keeping each meaning’s examples and review schedule separate.

## Practice in context

You’ve just made plans with a friend. How would you tell them you’re excited to see them?

The **Sample** notebook uses that situation to help you practice *look forward to* (*tener ganas de*). Try your own reply, then compare it with “I look forward to seeing you” and “I can’t wait to see you.”

Open **Study** to choose how you want to practice.

| Study mode | What you do |
| --- | --- |
| Flashcards | Recall the meaning, reveal the answer and choose **Review** or **Got it**. |
| Multiple choice | Pick the meaning that fits the sentence. |
| Dictation | Listen to a word or phrase and type what you hear. |
| Auto-play | Let cards advance automatically. Turn on **Read aloud** to listen hands-free. |
| Shadowing | Repeat sentences along with the audio at your own pace. VocPuppy doesn’t record you. |
| What would you say? | Say or type a reply, then compare it with sample answers. |

Graded a flashcard by mistake? Tap **Undo** on the next card or the session summary to grade it again.

Set a daily goal in **Settings** and adjust limits for individual notebooks. **Home** puts due cards first. **Activity** shows your study calendar, streaks and accuracy.

## Explore grammar and expressions

**Grammar** includes 54 English lessons with spoken examples. Choose **Edit lesson** or **New lesson** to alternate explanations with as many examples as you like. You can reorder sections and restore an edited built-in lesson.

**Ask Puppy** is optional. Try asking “How can I politely cancel dinner plans with a friend?” Pick the expressions you like, review the suggested meanings and examples, then save them to a notebook. The **Card assistant** can also fill in missing details on existing cards.

Connect a provider under **Settings → AI providers**. VocPuppy supports OpenRouter, OpenAI, Claude, Gemini and custom HTTPS services. The provider receives your questions, recent conversation context or selected card details, depending on the task. Check its terms and costs before connecting.

## Keep your vocabulary safe

VocPuppy stores your library on your device. Android and browser libraries are separate. **Export a backup before switching devices, clearing storage or opening a new standalone HTML file.**

- **Full backup** — Go to **Settings → Data and backups → Export full backup**. The JSON file includes notebooks, personalized grammar lessons, drafts, settings and review progress. It’s unencrypted, so store it privately. Keep book files separately.
- **Restore** — Choose **Restore backup** to transfer your library. Restoring replaces the current library. Export anything you want to keep first.
- **CSV** — Use **Notebooks → Import CSV files** to bring in vocabulary lists, or **Export CSV** inside a notebook to share selected vocabulary.

Reading and review work offline. Dictionary lookups, AI requests and some voices need a connection. Automatic update checks contact GitHub without sending your vocabulary. You can turn them off in **Settings**.

<details>
<summary><strong>CSV format and example</strong></summary>

Use UTF-8 with a comma, semicolon or tab separator. Each row needs a `term` and at least one of `example`, `definition` or `meaning`. Existing CSV files can include a translation in `meaning`. If you omit `lang`, the app uses your main language.

```csv
term,meaning,example,lang
look forward to,tener ganas de,I look forward to seeing you.,en
romper el hielo,break the ice,Contó un chiste para romper el hielo.,es
```

Import multiple files to create one notebook per filename. To add cards to an existing notebook, open it and choose **Import CSV**.

</details>

<details>
<summary><strong>Run from source</strong></summary>

**Android** — Open the project root in Android Studio and sync Gradle. The debug build installs alongside the regular app.

```sh
./gradlew assembleDebug
./gradlew :app:lintRelease :app:lintDebug
```

**Browser** — Bundle the app and start the local server from the project root.

```sh
python3 tools/preview.py
python3 tools/serve.py
```

Open [VocPuppy locally](http://127.0.0.1:8765/). Use the same browser profile and address to keep access to your local library.

</details>
