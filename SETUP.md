# Deliverable Builder — Setup & Usage Guide

You have a Python/R/SQL background. This guide assumes nothing about JavaScript, React, or web development. It walks you from "I just unzipped this folder" to "I'm authoring deliverables and exporting HTML files."

---

## Part 1 — One-time setup

### Step 1: Install Node.js

JavaScript needs a runtime to run on your computer. That runtime is called Node.js. Think of it as the Python interpreter but for JavaScript.

1. Go to https://nodejs.org
2. Download the **LTS** version (the green button on the left). LTS means "Long Term Support" — it's the stable one.
3. Run the installer. Click through the defaults — you don't need to change anything.
4. Open a terminal:
   - **Mac:** Open the Terminal app (Applications → Utilities → Terminal)
   - **Windows:** Open PowerShell (Start menu → type "PowerShell")
5. Verify it worked. Type:
   ```
   node --version
   ```
   You should see something like `v22.x.x` or `v20.x.x`. If you see "command not found," restart your terminal and try again. If still nothing, restart your computer.

You only have to do this once, ever.

### Step 2: Install VS Code

If you already have VS Code, skip to Step 3.

1. Go to https://code.visualstudio.com
2. Download for your OS, run the installer.
3. (Optional but recommended) During Mac install, drag the app to Applications. On Windows, check "Add to PATH" if asked.

### Step 3: Open the project in VS Code

1. Unzip `deliverable-builder.zip` somewhere you'll remember. Your Desktop is fine. Documents folder is fine. Don't put it inside iCloud Drive or OneDrive — sync services sometimes lock files and that breaks the dev server.
2. Open VS Code.
3. Go to **File → Open Folder** and pick the `deliverable-builder` folder you just unzipped. (On Mac it's "File → Open" and you select the folder.)
4. You should see a file tree on the left with `src/`, `package.json`, `index.html`, etc.

### Step 4: Open VS Code's terminal

1. In VS Code, go to **Terminal → New Terminal** (or press `` Ctrl+` `` — that's the backtick, top-left of your keyboard).
2. A terminal panel opens at the bottom of VS Code. It's already in the project folder. You'll use this terminal for everything below.

### Step 5: Install the project's dependencies

In the VS Code terminal, type:

```
npm install
```

Press Enter. This downloads all the libraries the project depends on (React, Vite, etc.) into a folder called `node_modules`. It takes 30 seconds to a minute the first time.

You'll see some messages about "deprecated packages" and "vulnerabilities." This is normal for any JavaScript project — ignore it. As long as the last line says something like `added 62 packages`, you're good.

You only have to run `npm install` once per project, OR after pulling new changes that update `package.json`.

---

## Part 2 — Running the app

### Start the dev server

In the VS Code terminal:

```
npm run dev
```

You'll see something like:
```
  VITE v5.4.21  ready in 432 ms

  ➜  Local:   http://localhost:5173/
  ➜  press h + enter to show help
```

Your browser should open automatically to `http://localhost:5173`. If it doesn't, click the link in the terminal or open it manually.

**You should now see the editor:** dark interface, three columns (slide list, editor panel, live preview).

### Stop the dev server

Click the terminal in VS Code and press `Ctrl+C` (Mac and Windows). The server stops. Run `npm run dev` again to restart.

### What "dev server" actually does

It's a live-reloading web server. When you edit any file in `src/` and save it, the browser refreshes automatically with your changes — usually within a second. This is the main reason JavaScript development feels fast: no compile step, no manual refresh. Just save and look.

---

## Part 3 — Using the editor

The interface has three zones, left to right:

- **Slide list** — every slide in your deliverable. Click to switch.
- **Editor panel** — edit the selected slide. Has two tabs for content slides: **Text** and **Demo Widget**.
- **Live preview** — shows what the slide actually looks like, updated in real time.

The header has:
- Editable deliverable title (top left)
- Theme button (brand colors and fonts)
- Load (open a saved .json file)
- Save .json (download your work as JSON)
- Export HTML (the main output — produces the standalone deliverable)

### Authoring a deliverable — typical flow

1. **Set the title.** Click the title field in the header and type something descriptive.
2. **Set the theme.** Click "Theme" and put in your brand colors. Default is a navy/blue palette. Changes preview live.
3. **Edit slide 1 (the title slide).** Click it in the left list. In the Text tab, edit the eyebrow ("Executive Briefing"), title, and lede.
4. **Edit slide 2 (the first content slide).** This is the side-by-side template — text on the left, interactive demo on the right.
   - In the **Text** tab, edit the eyebrow, title, lede, bullets, and stats. Each block has up/down arrows to reorder, an × to delete, and you can add new blocks at the bottom.
   - In the **Demo Widget** tab, generate a widget (see Part 4 below).
5. **Add more content slides** as needed using the "+ Content slide" button at the bottom of the slide list.
6. **Edit the closing slide.**
7. **Save your work.** Click "Save .json" to download a JSON file. You can reload it later with the "Load" button. Save often — the editor doesn't auto-save, and refreshing the browser loses unsaved changes.
8. **Export.** Click "Export HTML" to download a single self-contained `.html` file. Open it in any browser, navigate with arrow keys or the dot navigation, and the demo widgets work interactively.

---

## Part 4 — Generating widgets (the manual paste flow)

This is the part that's different from anything you've used before. The app is built to call the Claude API directly later, but for now it uses your existing Claude.ai subscription via copy/paste. Here's how it works:

1. Select a content slide. Click the **Demo Widget** tab.
2. Fill in:
   - **Demo Label** — what shows above the widget (e.g. "Live Demo · Match Engine")
   - **App URL** — what shows in the fake browser bar (e.g. `cash-engine.am.io / matching`)
   - **Widget Category** — pick the closest category, or leave on auto-detect. This loads a category-specific guide and few-shot example into the prompt.
   - **Describe the Widget** — write what you want. Be specific about what data it shows, how the user interacts with it, and what value it demonstrates. Examples:
     - *"Build a process automation demo for invoice matching. Show 5 invoices being processed one at a time. Each invoice has a vendor, amount, and PO number. After matching, show the matched PO number. Include a Run button and a progress bar."*
     - *"Build a forecasting explorer with two sliders: revenue growth (-5% to +20%) and gross margin (30% to 60%). Show the resulting EBITDA as a big number that updates live. Include three preset buttons: Bear, Base, Bull."*
3. Click **Generate Widget**.
4. A panel appears with three steps:
   - **Step 1:** Click "Copy to clipboard" to copy the full prompt
   - **Step 2:** Open https://claude.ai in a new tab, start a new chat, paste the prompt, and wait for the response
   - **Step 3:** Copy the entire response from Claude.ai and paste it into the textarea in the editor. Click "Use this widget."
5. The widget renders in the live preview on the right.

### Refining a widget

Once a widget exists, the prompt field changes to "Refinement Request." Write what you want to change ("add a confidence score column", "make the header navy", "add a fifth row"), click **Refine Widget**, and you go through the same paste flow. The previous widget code is included in the prompt automatically so Claude knows what to modify.

Click **Clear** to start over from scratch.

### Why the manual paste flow

You're already paying for Claude.ai. The Claude API is a separate billing system — using it costs extra per request. The manual paste flow lets you use your existing subscription during development. When you're ready to make this a paid product for clients, switching to the API is a one-line change in `src/lib/useProvider.js` (instructions are in the file).

---

## Part 5 — File structure (so you can navigate the codebase)

Most of the time you won't need to touch any code. But if you want to:

```
deliverable-builder/
├── index.html              ← page that loads the React app (don't edit)
├── package.json            ← dependency list (only edit when adding packages)
├── vite.config.js          ← dev server config (rarely edit)
├── src/
│   ├── main.jsx            ← React entry point (don't edit)
│   ├── App.jsx             ← top-level component, owns all state
│   ├── styles.css          ← editor UI styles (NOT slide styles)
│   │
│   ├── components/         ← React UI components
│   │   ├── SlideManager.jsx    left sidebar
│   │   ├── BlockEditor.jsx     text zone editor
│   │   ├── DemoEditor.jsx      widget editor with paste flow
│   │   ├── LivePreview.jsx     iframe preview
│   │   └── ThemeSettings.jsx   brand modal
│   │
│   ├── lib/                ← non-UI logic
│   │   ├── dataModel.js          deliverable JSON shape + factories
│   │   ├── constraintFramework.js  AI rules + few-shot examples
│   │   ├── promptBuilder.js      assembles system prompt
│   │   ├── slideRenderer.js      slide JSON → HTML
│   │   └── useProvider.js        ← change ONE line here to switch providers
│   │
│   ├── providers/          ← AI provider implementations
│   │   ├── providerInterface.js     contract definition
│   │   ├── manualPasteProvider.js   V1 default — copy/paste flow
│   │   └── anthropicApiProvider.js  stub for future API integration
│   │
│   └── templates/          ← export-related code
│       ├── slideTemplate.js  slide CSS (parameterized by theme)
│       └── exporter.js       produces standalone HTML file
```

### The most important files

If you only ever look at three files, look at these:

1. **`src/lib/constraintFramework.js`** — this is the rulebook the AI follows when generating widgets. Change the rules, change the output. The two embedded few-shot examples are in here too. Editing this file is the highest-leverage way to improve widget quality.

2. **`src/lib/useProvider.js`** — the one-line swap point between manual paste and API. When you're ready to switch to the API, this is the file you edit.

3. **`src/templates/slideTemplate.js`** — the CSS that styles all rendered slides. If you want to change how the deliverables look (not the editor — the actual exported slides), this is the file.

---

## Part 6 — Common things you'll want to do

### Add a new block type to the text zone

Three places to edit:
1. `src/lib/dataModel.js` — add a factory function (e.g. `newQuoteBlock`) and register it in `BLOCK_FACTORIES` and `BLOCK_LABELS`
2. `src/lib/slideRenderer.js` — add a `renderQuote` function and a case in the `renderBlock` switch
3. `src/components/BlockEditor.jsx` — add a `QuoteEditor` sub-component and a case in the `BlockBody` switch
4. `src/templates/slideTemplate.js` — add CSS for the new block

### Tighten or change the AI's widget rules

Edit `src/lib/constraintFramework.js`. The `CORE_CONSTRAINTS` constant is the system-prompt body. Edit the text. Save. Generate a new widget to test the change.

### Switch from manual paste to API calls

When you're ready (you have an API key and want to pay per request):

1. Implement the `generate()` function in `src/providers/anthropicApiProvider.js` — there's a fully-commented sketch in the file showing exactly what to write.
2. Get an API key from https://console.anthropic.com
3. Create a file at the project root called `.env.local` (with the leading dot) and put this in it:
   ```
   VITE_ANTHROPIC_API_KEY=sk-ant-your-key-here
   ```
4. In `src/lib/useProvider.js`, comment out the manual provider import and uncomment the API one. Same for the export line.
5. Restart the dev server (`Ctrl+C` then `npm run dev`).

The editor UI will automatically switch from the paste flow to direct generation because it checks `provider.mode`. No other changes needed.

**Important:** never commit `.env.local` to git. Add it to `.gitignore` if you ever start using version control.

### Change the slide visual style

Edit `src/templates/slideTemplate.js`. This is the CSS that wraps all rendered slides. Save the file and the live preview updates immediately because the iframe rebuilds on theme change.

---

## Part 7 — Troubleshooting

### "npm: command not found"
You didn't install Node.js, or you need to restart your terminal/computer after installing it.

### "Cannot find module" or weird import errors
Run `npm install` again. Sometimes dependencies get out of sync.

### The browser opens to a blank page
1. Look at the VS Code terminal — there's probably an error message in red.
2. Look at the browser's developer console (right-click the page → Inspect → Console tab). Errors usually point to the file and line.
3. If you can't tell what's wrong, the simplest fix is: stop the dev server (`Ctrl+C`), delete `node_modules` (in the file tree, right-click → delete), run `npm install` again, then `npm run dev`.

### "Port 5173 is already in use"
Another instance of the dev server is still running. Either find that terminal and stop it with `Ctrl+C`, or kill the process:
- Mac: `killall node`
- Windows (PowerShell): `Get-Process node | Stop-Process`

### The widget I pasted doesn't render
1. Open the browser dev console (right-click → Inspect → Console). If the widget's JavaScript has errors, they'll show up there.
2. Click "Show" in the "Current Widget Code" section under the demo editor and verify the code looks complete (starts with `<div>` or `<style>`, ends with `</script>`).
3. If Claude's response had explanation text before the code, the parser should strip code fences but might miss prose. Edit the code preview manually if needed — easiest fix is to clear the widget and regenerate, being more explicit in the prompt about wanting code only.

### The exported HTML file looks broken when I open it
1. Open the browser dev console while viewing the exported file — JavaScript errors there will tell you what's wrong.
2. Common cause: a widget's CSS has a selector that isn't scoped to its root class, so it conflicts with another widget. Regenerate that widget with an explicit reminder in the prompt: "scope all CSS selectors to .widget-[name]."

### My changes to a file don't show up in the browser
1. Make sure you saved the file. VS Code shows a dot on the tab if there are unsaved changes — `Ctrl+S` / `Cmd+S` to save.
2. Check the dev server terminal — if there's a syntax error, the page will stop updating until you fix it.
3. As a last resort, hard-refresh the browser: `Ctrl+Shift+R` (Windows) or `Cmd+Shift+R` (Mac).

### I lost my work
Saved files only exist if you clicked "Save .json" and chose where to save the file. The editor does not auto-save and there is no undo history yet. **Habit: save .json after every meaningful chunk of work.** You can reload the JSON later with the Load button.

---

## Part 8 — Where to go from here

The V1 you have is the minimum viable version. Things that would make sense to add next, in roughly this order:

1. **Auto-save** — write to localStorage every few seconds so refreshes don't lose work
2. **Image upload** — for cover slide backgrounds, logos, inline images
3. **Image-based block type** — diagrams, screenshots, photos
4. **Drag-to-reorder for slides and blocks** — currently only up/down arrows
5. **Better widget refinement** — track each refinement turn separately, allow rolling back
6. **Title and closing slide variants** — more layouts than just one each
7. **PDF export** — render the current state to a flat PDF for printing
8. **API provider implementation** — when you're ready to charge customers
9. **Hosted version** — when API is in place, deploy to Vercel/Netlify so consultants don't need to install anything

None of this is required to use the tool. Build what you need when you need it.

---

## Quick reference — commands you'll actually use

| Command | What it does |
|---------|--------------|
| `npm install` | Install dependencies (after first clone or after `package.json` changes) |
| `npm run dev` | Start the dev server on http://localhost:5173 |
| `npm run build` | Build a production version (only needed for deployment) |
| `Ctrl+C` (in terminal) | Stop the dev server |
| `Ctrl+`` ` (in VS Code) | Open/close the integrated terminal |
| `Cmd+S` / `Ctrl+S` | Save the current file (triggers auto-reload in browser) |
