# For AI agents

A person has given you this repo so you can build them their own version of one or more tools. Read this first.

## Ask first, if they haven't said

1. Which tools? The list is in `README.md`. The details are in `workshop/list.js`.
2. Our design or theirs?

Don't ask what computer they have. Look for yourself.

## Set it up

1. Look at this computer before you choose anything: the system and its version, the browsers it has, and what comes built in. Only look. Don't change settings.
2. Read the code and check it is safe. It should not send files anywhere.
3. Pick the simplest setup that does the job on this computer. First choice: keep the folder as it is, somewhere it won't be moved, and add a desktop icon that opens the tool in its own browser window. If this computer has no browser that can do that, let the icon open the page in the normal browser.
4. Only if the person needs something a browser page can't do, write a small app with what the computer already includes. Ask first, and say what it adds.
5. Keep it hard to break. No Tauri, Electron or other app frameworks, no packages or build tools to install, no server, nothing running in the background, and no installer.
6. Tell the person what you found and what you picked, in one or two plain sentences.
7. Test it the way they will use it: open it from the icon, use a real file, go offline if you can, then close it and open it again. Don't say it works until it does. Then tell them how to remove it.

## How the simplest setup works

Everything runs from a folder, with no server. Copy the folder somewhere they will keep it, then make a shortcut to `tools/<name>/index.html`, using that tool's `icon.webp` turned into an `.ico` (Windows) or `.icns` (Mac). On Windows, opening it with `msedge --app="file:///..."` or `chrome --app="file:///..."` gives it its own window.

Add `data-only="<name>"` to the `<body>` tag of the tool's page to hide the links to the other tools.

Tools that remember things keep them in that browser on that computer, so always open the tool the same way, from the same place.

## Using the design

`design/DESIGN.md` is the guide: colours, type, motion, Otto and words. `design/index.html` is the real homepage, and its styles are in `design/styles.css`. The tools’ own styles are in `workshop/shop.css`. If they want their own design, change the values in `:root` first.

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
