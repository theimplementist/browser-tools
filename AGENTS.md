# For AI agents

A person has given you this repo so you can build them their own version of one or more tools. Read this first.

## Ask first, if they haven't said

1. Which tools? The list is in `README.md`. The details are in `workshop/list.js`.
2. Our design or theirs?
3. What computer do they use: Windows, Mac or Linux?

## The quickest version that works

Everything runs from a folder, with no server. To put it on someone's desktop, copy the folder somewhere they will keep it, then make a shortcut to `tools/<name>/index.html`, using that tool's `icon.webp` turned into an `.ico` (Windows) or `.icns` (Mac). On Windows, opening it with `msedge --app="file:///..."` or `chrome --app="file:///..."` gives it its own window.

Add `data-only="<name>"` to the `<body>` tag of the tool's page to hide the links to the other tools.

If they want a true desktop app, wrap the same folder in Tauri or Electron. The tools need no changes.

## How a tool is written

`tools/<name>/tool.js` calls `Workshop.tool("<name>", { ... })`:

- `options`: the settings. Each has an `id`, `type`, `label`, `value`, and sometimes `show(o)`.
- `run(files, options, job)`: does the work. Returns `{ files, text, node, stats, note }`, all optional. Call `job.progress(0 to 1)` during long work and `job.check()` to allow Stop. For text tools the first argument is the text.
- `stage(host, files, options, api)`: only for tools with something to drag or draw on. Returns `{ values() }`, which is passed to `run`.
- `mount(host, api)`: only for tools that run their own page, such as the timer. Returns a function that cleans up.
- Throw `new Error("plain words")` when something is wrong. The page shows it as it is.

`Kit` (in `workshop/kit.js`) holds the shared helpers. `Kit.need("pdf-lib")` loads a library from `workshop/vendor/`.

To use a tool's code in another app, take its `run`, the `Kit` helpers it names on its first line, and the libraries in its `CREDITS.txt`.

## Rules

- Files must stay on the person's computer. Don't add uploads, tracking, accounts or links to a CDN.
- Keep `LICENSE.txt` and `CREDITS.txt` with any copy, even if the name and design change. It must not be sold.
- Never guess an author or a licence. If you add a library, check its licence at the source and add it to `CREDITS.txt`.
- Don't call this "open source". It is free to use, change and share, but not to sell.
- Test with real files before you say it works: `node workshop/tests/run.js work <name>`.

## Add or change a tool

Edit `tools/<name>/tool.js`. For a new one, also add an `icon.webp`, a line in `workshop/list.js`, any library credit in `make-tools.js` and a check in `workshop/tests/checks.js`. Then run `node make-tools.js`, which writes the tool pages and credits. Don't edit those by hand.
