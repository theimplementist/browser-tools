# Design: The Open Sourced

The locked look. Read this before making any new page, and share it across pages. Change it on purpose, here first.

## The idea

A bright toy workshop: blunt, honest, handy. Otto's head is a lid, so you can always look inside. Every page should use that idea somewhere: things go in, things come out, nothing is hidden.

- Genre: playful
- Shape of the first page: a character on a stage
- Theme: custom, big fields of flat colour, rounded type, one 3D mascot

## Tokens

The `:root` block at the top of `styles.css` is the source of truth. Use the names, never loose values.

```css
:root {
  --sky: #bfe0ff;  --sky-deep: #8fc6f8;  --yellow: #ffcf33;  --orange: #ff6b1a;
  --paper: #f4f9fe;  --card: #fdfeff;
  --ink: #0e1626;  --ink-2: #1b2740;  --ink-soft: #3d4a61;
  --on-ink: #f4f9fe;  --on-ink-soft: #b7c4d8;
  --line: #0e162626;  --field-line: #66748c;
  --font-display: "Gabarito", "Trebuchet MS", sans-serif;
  --font-body: "Onest", "Segoe UI", sans-serif;
  --r-panel: clamp(1.5rem, 2.6vw, 2.5rem);  --r-inner: 1.125rem;  --r-pill: 999px;
}
```

Spacing (`--space-1` to `--space-9`, `--gap-s/m/l`, `--pad`, `--gutter`), type sizes, easings and the shadow live in the same block. Under 700px wide, the three biggest spaces shrink together, so sections sit 3.5rem from their edges on every page.

## Colour

- Each section is one flat colour, edge to edge: sky, paper, ink, yellow or orange. No gradients.
- Neighbouring sections never share a colour. Sky opens the page and ink closes it.
- Text on sky, yellow, orange and paper is ink. Text on ink is `--on-ink`.
- Never put white text on orange. It is too hard to read.
- Shadows only go on things that float: cards, labels and the header.

## Type

- Headings: Gabarito 800, tight (line height about 1, letter spacing -.025em), sentence case, big.
- Everything else: Onest. Code uses the computer's own code font.
- No small label above a heading, no all-capitals, no single coloured word in a heading.

## Controls

- Main button: ink pill, 2.875rem tall, 3.25rem for the large one, Gabarito 700.
- Second button: white pill, same shape and height.
- On ink: orange pill with ink text. For the AI agent action: yellow pill with ink text.
- Everything you can tap is at least 2.75rem (44px) tall. Focus ring is 3px ink, or yellow on ink.
- One main action per page, repeated in the same words. On the homepage it is "Pick a tool".

## Otto

- Round, flocked, safety orange, with small black oval eyes, a small smile and a hinged lid that is sky blue inside.
- Otto does a job in every picture: ripping, holding, building, waving. Never just decoration.
- One main Otto per section. Props share the same soft toy look, in yellow, sky, orange and cream.
- Pictures have clear backgrounds and sit straight on the section colour, often standing on its bottom edge.

## Logo

- The O of "Open" is the real 3D Otto with the lid up, made from our own Otto pictures. Files are in `assets/logo/`. The lid and the ball are separate pictures, so the lid can lift and the eyes can move.
- The icon in the browser tab is the same Otto, `icon-32.png` and `icon-48.png`. Pages that put the logo in their code use the `.inline.svg` files.
- Colour version on light backgrounds, `wordmark-on-dark.svg` on ink, one-colour versions for print or busy places.
- Do not redraw it, tilt it or recolour the O.

## Motion

- Character: springy and physical. Things have weight: they squash, pop, land and settle.
- One strong idea per section, tied to what the section says. No generic fade-ups.
- Controls answer fast, in 140 to 260ms. Big moments run about one second.
- Only move, turn, scale or fade things. A second click must turn a movement round, not make it jump.
- With "reduce motion" on, everything shows finished and still. The page must also read without scripts.
- No animation library. The homepage’s own scenes are in `motion.js`. What every page shares is in `workshop/flow.css` and `workshop/flow.js`:
  - Page to page: the new page slides up like a sheet of card. In the workshop, the icon you pick flies to its place on the tool page, and back.
  - Section to section: each colour rolls up over the last with a round top edge (`lip`).
  - Arriving: headings rise, tools drop onto their shelf, cards swing up. Only things below the screen wait, and nothing in view ever blinks out.
  - Layers: `data-drift` makes a layer scroll at its own speed.
  - Pointer: big buttons lean towards it, panels tilt, and a "Try it" sticker follows it over the films.
- The films on the homepage are recordings of the real tools, never sped up. If a tool’s look changes, record its film again.

## Words

- Short, plain sentences a child could follow. Say "you" more than "we".
- No em dashes, no hype, no made-up numbers, reviews or logos. Numbers shown must come from the real tools.
- Say plainly when something is not ready yet.

## The workshop

- The drop page opens on sky with one job: feed Otto. The words change to "Yum, a picture." and only the tools that can use the file stay on show.
- The picker: one big search box, then the rooms as buttons. It stays at the top while you look. Every room shows one row, and "See all" opens the rest.
- Shelves: tools stand on a thick ink line, sorted into rooms. No cards, no boxes. A tool is its icon, its name and one short line.
- Each room has its own colour behind the bench: pictures sky, PDFs and words yellow, sound, video and code deep sky, handy sky. Three rooms joined later: money and launch, and teams and planning, on sky, and marketing and sales on yellow.
- A tool page is always the same: icon and name, a big work area on the left, settings on the right, one orange button that takes the result. On phones the settings go underneath.
- While it works: a belt carries the file through the tool, Otto catches it, and a progress bar shows how far along it is. There is always a Stop button.
- Each icon has its own move that acts out the job: the clamp squeezes, the axe chops, the anvil drops.
- Icons: one toy object each, same soft light and the same yellow, sky, orange, ink and cream. Never an emoji or a line icon.
- Search (Ctrl K) forgives one wrong letter and knows the plain words for a job.
- Errors say what happened and what to do next, in words a child could follow.

## The OwnCaptions bar

- One thin white bar, fixed at the top of every page, written once in `make-foot.js` (`bar`). It doesn’t scroll sideways and it has no close button.
- It says what the sale is for, and names no price, because the price lives on owncaptions.com. It opens a new tab, so nobody loses a file they are working on.
- Its words light up one at a time, like captions, once when the page opens and again on hover.
- Anything else that sticks to the top uses `var(--bar, 0px)` so it sits below the bar.
- The homepage section `#fund` tells the whole story. The three caption tools have one line about it in their "about" part.

## Page skeleton

- Header: logo and one button, nothing else. It hides on the way down and returns on the way up.
- Content is at most 1360px wide. Panels use `--r-panel`.
- Footer: ink, and the same on every page. One closing line with "Pick a tool", the nine rooms, then the giant logo as a shelf with real tools standing on its letters, then the small links. When it comes into view, the O pops its lid and throws the tools out, and they land on the letters. Phones show four tools. It is written once, in `make-foot.js`.
- Check every page at 360, 390, 768, 1280 and 1920 wide. No sideways scrolling.
