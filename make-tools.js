// Writes the pages and paperwork for every real tool, from workshop/list.js.
//
//   node make-tools.js
//
// It makes tools/index.html, each tool's index.html, CREDITS.txt and LICENSE.txt, and tools/offline.js.
// It never touches a tool.js, an icon, or a tool marked "own" (Task Board).
const fs = require("fs");
const path = require("path");
global.window = {};
require("./workshop/list.js");
const { rooms, tools } = window.Shelf;
// One tool can do many jobs. Each job is counted once, from "covers" in workshop/list.js.
const jobs = new Set(tools.flatMap((t) => t.covers)).size;
const at = (...p) => path.join(__dirname, ...p);
const foot = require("./make-foot.js");
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const need = (ok, why) => { if (!ok) throw new Error(why); };

const item = (t, root) => `<li><a href="${root}tools/${t.id}/index.html" data-tool="${t.id}"><img src="${root}tools/${t.id}/icon.webp" width="320" height="320" alt="" loading="lazy"><strong>${esc(t.name)}</strong><span>${esc(t.line)}</span></a></li>`;
const float = ["photo-filters", "pdf-joiner", "video-trimmer", "text-finder", "colour-lab", "fake-data", "audio-trimmer", "timer"];

const page = (t, root) => {
  const title = t ? `${t.name}: free, in your browser` : "The workshop: free tools that run on your computer";
  const about = t ? `${t.line} Free, with no account and no upload.` : `${tools.length} free tools for pictures, PDFs, sound, video, text and code. No subscription, no account, and your files never leave your computer.`;
  const off = t ? " hidden" : "";
  return `<!doctype html>
<!-- Written by make-tools.js. Change that file, or workshop/, not this one. -->
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(about)}">
<meta name="theme-color" content="#bfe0ff">
<link rel="icon" href="${t ? "icon.webp" : `${root}assets/logo/mark.svg`}" type="image/${t ? "webp" : "svg+xml"}">
<!-- SITE:START --><link rel="stylesheet" href="${root}workshop/foot.css"><link rel="manifest" href="${t ? "app" : "workshop"}.webmanifest"><script src="${root}workshop/app.js"></script><!-- SITE:END -->
<link rel="stylesheet" href="${root}workshop/shop.css">
</head>
<body data-root="${root}"${t ? ` data-tool="${t.id}"` : ""} data-title="The workshop: free tools that run on your computer">
<a class="skip" href="#main">Skip to content</a>
<!-- SITE:START -->
<header class="nav">
  <div class="wrap nav-row">
    <a class="home-link" href="${root}index.html" aria-label="The Open Sourced, home page"><img class="wordmark" src="${root}assets/logo/wordmark.svg" width="831" height="116" alt=""></a>
    <button class="btn" type="button" data-do="find">Find a tool <kbd>Ctrl K</kbd></button>
  </div>
</header>
<!-- SITE:END -->
<main id="main">
<noscript><p class="wrap" style="padding-top:6rem">These tools run inside your browser, so they need JavaScript switched on.</p></noscript>

<section class="feed" id="home" aria-labelledby="home-title"${off}>
  <div class="feed-copy wrap">
    <h1 id="home-title" tabindex="-1">Feed Otto a file.</h1>
    <p class="lede" id="home-line">Then pick a tool. No account, no subscription, and your files never leave your computer.</p>
    <div class="when-idle">
      <div class="actions">
        <button class="btn btn-lg" type="button" data-do="choose">Choose a file</button>
        <button class="btn btn-lg btn-quiet" type="button" data-do="paste">Paste some text</button>
      </div>
      <p class="tries">No file handy? Try <button class="link" type="button" data-sample="photo">a photo</button> <button class="link" type="button" data-sample="pdf">a PDF</button> <button class="link" type="button" data-sample="sound">a tune</button> <button class="link" type="button" data-sample="video">a video</button></p>
    </div>
    <div class="when-full">
      <div class="holding" id="holding"></div>
      <div class="actions"><button class="btn btn-quiet" type="button" data-do="empty">Spit it out</button></div>
    </div>
  </div>
  <div class="feed-stage">
    <!-- SITE:START --><div class="floaters">${float.map((id) => tools.find((x) => x.id === id)).map((x) => `<a href="${root}tools/${x.id}/index.html" data-tool="${x.id}" aria-label="${esc(x.name)}"><img src="${root}tools/${x.id}/icon.webp" width="320" height="320" alt=""></a>`).join("")}</div><!-- SITE:END -->
    <button class="feed-otto" type="button" data-do="choose" aria-label="Otto the mascot. Choose a file to feed him"><span class="otto-in" id="otto"><img class="otto-lid" src="${root}assets/img/otto-lid.webp" width="784" height="870" alt=""><img class="otto-body" src="${root}assets/img/otto-body.webp" width="784" height="870" alt=""><img class="otto-closed" src="${root}assets/img/otto-closed.webp" width="784" height="870" alt=""></span></button>
  </div>
  <div class="when-full wrap"><ul class="shelf picks" id="picks"></ul></div>
</section>

<section class="bench" id="bench" aria-labelledby="bench-title"${t ? "" : " hidden"}></section>
<!-- SITE:START -->
<section class="recent home-only" id="recent" aria-labelledby="recent-title" hidden><div class="wrap"><h2 id="recent-title">Used lately</h2><ul></ul></div></section>

<section class="shelves home-only" id="shelves" aria-labelledby="shelves-title"${off}>
  <div class="wrap">
    <h2 id="shelves-title">Everything on the shelf</h2>
    <p class="lede">${tools.length} tools that do ${jobs} jobs between them.</p>
    <button class="btn btn-lg" type="button" data-do="find">Find a tool</button>
${rooms.map((r) => `    <div class="room" id="room-${r.id}">
      <div class="room-head"><h3>${esc(r.name)}</h3><p class="lede">${esc(r.line)}</p></div>
      <ul class="shelf">
${tools.filter((x) => x.room === r.id).map((x) => `        ${item(x, root)}`).join("\n")}
      </ul>
    </div>`).join("\n")}
  </div>
</section>

<section class="nothing home-only" aria-labelledby="nothing-title"${off}>
  <div class="wrap">
    <div>
      <h2 id="nothing-title">Here’s your bill</h2>
      <p class="lede">Every tool works inside this page, using your own computer. We never get your files, so we can’t lose them, sell them or peek.</p>
      <p>Don’t take our word for it. Open a tool, turn off your Wi-Fi, and use it.</p>
    </div>
    <div class="printer">
      <img id="till" src="${root}tools/invoice-maker/icon.webp" width="320" height="320" alt="">
      <div class="slot"><div class="bill" id="bill"><h3>Otto’s workshop</h3><dl>
        <div><dt>Subscription</dt><dd>None</dd></div>
        <div><dt>Files uploaded</dt><dd>0</dd></div>
        <div><dt>Account</dt><dd>None</dd></div>
        <div><dt>Watermark</dt><dd>None</dd></div>
        <div><dt>Daily limit</dt><dd>None</dd></div>
        <div><dt>Tracking</dt><dd>None</dd></div>
        <div><dt>Ads</dt><dd>None</dd></div>
        <div><dt>Total</dt><dd>$0</dd></div>
      </dl></div></div>
    </div>
  </div>
</section>

<section class="own home-only" aria-labelledby="own-title"${off}>
  <div class="wrap">
    <h2 id="own-title">Use it here, or take it home</h2>
    <div class="ways">
      <div><img src="${root}assets/img/otto-wave.webp" width="774" height="848" alt="Otto waving" loading="lazy"><h3>In your browser</h3><p>Open a tool and use it. There’s nothing to install and nothing to sign up for.</p></div>
      <div><img src="${root}assets/img/otto-builder.webp" width="738" height="913" alt="Otto building something" loading="lazy"><h3>On your computer</h3><p>Every tool has a download button. It becomes an app with its own icon and window, on Windows or Mac. It opens from our site, and works with no internet too.</p></div>
      <div><img src="${root}assets/img/otto-code.webp" width="842" height="716" alt="Otto holding two curly braces" loading="lazy"><h3>Built by your AI agent</h3><p>Copy a tool’s code into Claude Code or Codex. It checks your computer, picks the simplest setup and puts the tool on your desktop, in our design or yours.</p></div>
    </div>
    <p class="small">Free to use, change and share, at home or at work. Just don’t sell it.</p>
  </div>
</section>
<!-- SITE:END -->
</main>
<!-- SITE:START -->
${foot({ root, line: "Your files stay with you. So does your money.", shop: true })}
<dialog class="finder" id="finder" aria-label="Find a tool">
  <div class="finder-top"><input id="q" type="search" placeholder="What do you need done?" aria-label="What do you need done?" autocomplete="off" spellcheck="false"><form method="dialog"><button class="btn btn-quiet">Close</button></form></div>
  <p id="found-count" role="status"></p>
  <ul id="found"></ul>
</dialog>
<script src="${root}workshop/foot.js" defer></script>
<!-- SITE:END -->
<input type="file" id="file" hidden>
<div class="toast" id="toast" role="status"></div>
<div class="sr" id="say" role="status" aria-live="polite"></div>
<script src="${root}workshop/list.js"></script>
<script src="${root}workshop/kit.js"></script>
<script src="${root}workshop/shop.js"></script>
</body>
</html>
`;
};

/* ---- Credits ---- */
const block = (o) => Object.entries(o).map(([k, v]) => `${`${k}:`.padEnd(10)}${v}`).join("\n");
const lic = (id, f) => `${id}, full text in ../../workshop/vendor/licenses/${f}.txt`;
const LIB = {
  "pdf-lib": [
    { Name: "@cantoo/pdf-lib 2.11.1", By: "Andrew Dillon, kept up by Cantoo\n          Copyright (c) 2019 Andrew Dillon", Source: "https://github.com/cantoo-scribe/pdf-lib", Licence: lic("MIT", "pdf-lib"), "Used for": "making and changing PDFs", Changed: "no, apart from a note at the top" },
    { Name: "culori 4.0.2", By: "Copyright (c) 2018 Dan Burzo", Source: "https://github.com/Evercoder/culori", Licence: lic("MIT", "culori"), "Used for": "colours, inside pdf-lib", Changed: "no" },
    { Name: "node-html-better-parser 1.5.9", By: "Copyright 2019 Tao Qiufeng", Source: "https://www.npmjs.com/package/node-html-better-parser", Licence: lic("MIT", "node-html-better-parser"), "Used for": "reading SVG, inside pdf-lib", Changed: "no" },
    { Name: "html-entities 2.6.1", By: "Copyright (c) 2021 Dulin Marat", Source: "https://github.com/mdevils/html-entities", Licence: lic("MIT", "html-entities"), "Used for": "reading SVG, inside pdf-lib", Changed: "no" },
    { Name: "tslib 2.9.1", By: "Microsoft Corporation", Source: "https://github.com/microsoft/tslib", Licence: lic("0BSD", "tslib"), "Used for": "small helpers, inside pdf-lib", Changed: "no" },
  ],
  pdfjs: [{ Name: "PDF.js 3.11.174", By: "Copyright 2023 Mozilla Foundation", Source: "https://github.com/mozilla/pdf.js", Licence: lic("Apache-2.0", "pdfjs"), "Used for": "showing and reading PDF pages", Changed: "no" }, { Name: "Adobe CMap files, from PDF.js", By: "Copyright 1990-2009 Adobe Systems Incorporated", Source: "https://github.com/mozilla/pdf.js/tree/master/external/bcmaps", Licence: "BSD-3-Clause, full text in ../../workshop/vendor/cmaps/LICENSE", "Used for": "Chinese, Japanese and Korean PDFs", Changed: "no" }],
  fflate: [{ Name: "fflate 0.8.4", By: "Copyright (c) 2026 Arjun Barrett", Source: "https://github.com/101arrowz/fflate", Licence: lic("MIT", "fflate"), "Used for": "ZIP files", Changed: "no, apart from a note at the top" }],
  mp4: [{ Name: "mp4-muxer 5.2.2", By: "Copyright (c) 2023 Vanilagy", Source: "https://github.com/Vanilagy/mp4-muxer", Licence: lic("MIT", "mp4-muxer"), "Used for": "putting picture and sound into MP4 and M4A files", Changed: "no, apart from a note at the top" }],
  gifenc: [{ Name: "gifenc 1.0.3", By: "Copyright (c) 2017 Matt DesLauriers", Source: "https://github.com/mattdesl/gifenc", Licence: lic("MIT", "gifenc"), "Used for": "making GIFs", Changed: "yes. Wrapped so it works from a plain script tag" }],
  qrcode: [{ Name: "QR Code Generator for JavaScript 2.0.4", By: "Copyright (c) 2009 Kazuhiko Arase", Source: "https://github.com/kazuhikoarase/qrcode-generator", Licence: lic("MIT", "qrcode-generator"), "Used for": "making QR codes. QR Code is a registered trademark of DENSO WAVE INCORPORATED", Changed: "no" }],
  jsqr: [{ Name: "jsQR 1.4.0", By: "Cosmo Wolfe and Jefff Nelson", Source: "https://github.com/cozmo/jsQR", Licence: lic("Apache-2.0", "jsqr"), "Used for": "reading QR codes", Changed: "no, apart from a note at the top" }],
  marked: [{ Name: "marked 18.4.4", By: "Copyright (c) 2018-2026, MarkedJS. Copyright (c) 2011-2018, Christopher Jeffrey", Source: "https://github.com/markedjs/marked", Licence: lic("MIT", "marked"), "Used for": "turning Markdown into a page", Changed: "no" }],
  barcode: [{ Name: "JsBarcode 3.12.3", By: "Copyright (c) 2016 Johan Lindell", Source: "https://github.com/lindell/JsBarcode", Licence: lic("MIT", "jsbarcode"), "Used for": "making barcodes", Changed: "no" }],
  yaml: [{ Name: "js-yaml 5.6.1", By: "Copyright (C) 2011-2015 by Vitaly Puzrin", Source: "https://github.com/nodeca/js-yaml", Licence: lic("MIT", "js-yaml"), "Used for": "reading and writing YAML", Changed: "no, apart from a note at the top" }],
  sql: [{ Name: "sql.js 1.17.0", By: "Copyright (c) 2017 sql.js authors", Source: "https://github.com/sql-js/sql.js", Licence: lic("MIT", "sql-js"), "Used for": "running SQLite inside the browser", Changed: "no, apart from a note at the top" }, { Name: "SQLite, inside sql.js", By: "D. Richard Hipp and the SQLite developers", Source: "https://sqlite.org/copyright.html", Licence: "public domain", "Used for": "reading and searching database files", Changed: "no" }],
  upng: [{ Name: "UPNG.js 2.1.0", By: "Copyright (c) 2017 Photopea", Source: "https://github.com/photopea/UPNG.js", Licence: lic("MIT", "upng"), "Used for": "making PNGs smaller", Changed: "no, apart from a note at the top" }, { Name: "pako 1.0.11", By: "Copyright (C) 2014-2017 Vitaly Puzrin and Andrei Tuputcyn\n          Copyright (C) 1995-2013 Jean-loup Gailly and Mark Adler", Source: "https://github.com/nodeca/pako", Licence: lic("MIT and Zlib", "pako"), "Used for": "squeezing data, for UPNG.js", Changed: "no, apart from a note at the top" }],
};
const fonts = [["Gabarito", "Naipe Foundry, Leandro Assis, Álvaro Franca and Felipe Casaprima\n          Copyright 2023 The Gabarito Project Authors", "https://github.com/naipefoundry/gabarito", "headings and buttons"], ["Onest", "Dmitri Voloshin and Andrey Kudryavtsev\n          Copyright 2021 The Onest Project Authors", "https://github.com/simpals/onest", "all other text"]].map(([n, by, src, use]) => ({ Name: n, By: by, Source: src, Licence: `OFL-1.1, full text in ../../assets/fonts/${n}-OFL.txt`, "Used for": use, Changed: "yes. Cut down to the characters we use and saved as WOFF2" }));
const credits = (t) => {
  const libs = [...new Set([...t.libs, "fflate", ...(t.libs.includes("pdf-lib") ? ["pdfjs"] : [])])];
  return `CREDITS: ${t.name.toUpperCase()}\n\nThank you to the people whose work helped make this tool.\n\n\nOUR CODE\n\nWritten for The Open Sourced.\nIt is ours, and LICENSE.txt covers it.\n\n\nOTHER PEOPLE'S CODE\n\nIt stays under its own licence. Ours does not cover it.\n\n${libs.flatMap((l) => LIB[l]).map(block).join("\n\n")}\n\n\nFONTS\n\n${fonts.map(block).join("\n\n")}\n\n\nPICTURES\n\nOtto, the logo, the icon and the sample photo are ours, and LICENSE.txt covers\nthem.\n`;
};

const licence = fs.readFileSync(at("LICENSE.txt"), "utf8");
const write = (p, s) => { if (!fs.existsSync(p) || fs.readFileSync(p, "utf8") !== s) fs.writeFileSync(p, s); };
write(at("tools", "index.html"), page(null, "../"));
for (const t of tools) {
  need(fs.existsSync(at("tools", t.id, "icon.webp")), `${t.id} has no icon.webp`);
  // Lets the browser add this one tool to the computer, with its own icon and window.
  write(at("tools", t.id, "app.webmanifest"), JSON.stringify({ name: t.name, short_name: t.name, description: t.line, start_url: "index.html", scope: "./", display: "standalone", background_color: "#bfe0ff", theme_color: "#bfe0ff", icons: [{ src: "icon.webp", sizes: "320x320", type: "image/webp" }] }, null, 2) + "\n");
  if (t.own) continue;
  need(fs.existsSync(at("tools", t.id, "tool.js")), `${t.id} has no tool.js`);
  write(at("tools", t.id, "index.html"), page(t, "../../"));
  write(at("tools", t.id, "CREDITS.txt"), credits(t));
  write(at("tools", t.id, "LICENSE.txt"), licence);
}
// The two belts of icons on the homepage.
const home = at("index.html"); const front = fs.readFileSync(home, "utf8"); const every = tools; const half = Math.ceil(every.length / 2);
const ride = (list, copy) => `<ul${copy ? ' aria-hidden="true"' : ""}>${list.map((t) => `<li><a href="${t.own ? `tools/${t.id}/index.html` : `tools/index.html#${t.id}`}"${copy ? ' tabindex="-1"' : ""}><img src="tools/${t.id}/icon.webp" width="320" height="320" alt="" loading="lazy"><span>${t.name}</span></a></li>`).join("")}</ul>`;
const mixed = every.map((t, i) => [(i * 37) % every.length, t]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
write(home, front.replace(/(<!-- BELTS:START[^>]*-->)[\s\S]*?(<!-- BELTS:END -->)/, (_, a, b) => `${a}\n${[mixed.slice(0, half), mixed.slice(half)].map((l) => `  <div class="belt"><div class="belt-run">${ride(l)}${ride(l, true)}</div></div>`).join("\n")}\n  ${b}`).replace(/(<!-- FOOT:START[^>]*-->)[\s\S]*?(<!-- FOOT:END -->)/, (_, a, b) => `${a}\n${foot({ top: "#top", line: "Stop paying for a pile of tools, and start shipping with tools you own." })}\n${b}`).replace(/<h2 id="shop-title">[^<]*</, `<h2 id="shop-title">${every.length} real tools. ${jobs} jobs. Nothing to pay.<`));
write(at("tools", "workshop.webmanifest"), JSON.stringify({ name: "Otto’s workshop", short_name: "Workshop", description: "Free tools that run on your computer.", start_url: "index.html", scope: "./", display: "standalone", background_color: "#bfe0ff", theme_color: "#bfe0ff", icons: [{ src: "../assets/logo/icon-180.png", sizes: "180x180", type: "image/png" }, { src: "../assets/logo/icon-512.png", sizes: "512x512", type: "image/png" }] }, null, 2) + "\n");

/* ---- Works with no internet after the first visit ---- */
const list = [];
for (const f of fs.readdirSync(at("workshop", "vendor"))) if (f.endsWith(".js")) list.push(`../workshop/vendor/${f}`);
for (const f of ["shop.css", "foot.css", "shop.js", "app.js", "foot.js", "kit.js", "list.js", "samples.js"]) list.push(`../workshop/${f}`);
for (const f of ["Gabarito.woff2", "Onest.woff2"]) list.push(`../assets/fonts/${f}`);
for (const f of ["otto-lid", "otto-body", "otto-closed", "otto-wave", "otto-builder", "otto-code"]) list.push(`../assets/img/${f}.webp`);
list.push("../assets/logo/wordmark.svg", "../assets/logo/mark.svg", "index.html", "./", "workshop.webmanifest");
for (const t of tools) list.push(`${t.id}/index.html`, `${t.id}/icon.webp`, `${t.id}/app.webmanifest`, ...(t.own ? [] : [`${t.id}/tool.js`]));
let sum = 0;
for (const f of list) if (f !== "./") for (const b of fs.readFileSync(at("tools", f))) sum = (sum * 31 + b) >>> 0;
write(at("tools", "offline.js"), `// Written by make-tools.js. Keeps a copy of the workshop on your computer, so it opens with no internet.\nconst BOX = "workshop-${sum.toString(36)}";\nconst FILES = ${JSON.stringify(list, null, 1)};\n// Some web hosts turn x/index.html into x/. Browsers refuse to open a saved page that was redirected, so save a plain copy.\nconst plain = async (r) => { if (!r.ok) throw new Error(\`Couldn’t save \${r.url}\`); return r.redirected ? new Response(await r.blob(), { headers: r.headers }) : r; };\nself.addEventListener("install", (e) => e.waitUntil(caches.open(BOX).then((c) => Promise.all(FILES.map((f) => fetch(f).then(plain).then((r) => c.put(f, r))))).then(() => self.skipWaiting())));\nself.addEventListener("activate", (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x.startsWith("workshop-") && x !== BOX).map((x) => caches.delete(x)))).then(() => self.clients.claim())));\nself.addEventListener("fetch", (e) => {\n  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;\n  e.respondWith(caches.match(e.request.url.replace(/[?#].*$/, "").replace(/\\/$/, "/index.html")).then((hit) => hit || fetch(e.request)));\n});\n`);
console.log(`Wrote ${tools.length - tools.filter((t) => t.own).length} tool pages and the workshop page.`);
