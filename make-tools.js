// Writes the pages and paperwork for every real tool, from workshop/list.js.
//
//   node make-tools.js
//
// On the website it also makes sitemap.xml and llms.txt, so search engines and AI tools can find every tool.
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
const { W, J, R } = require("./words.js");
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const need = (ok, why) => { if (!ok) throw new Error(why); };
// The website itself has the legal pages. The copy of the tools on their own gets no addresses, sitemap or search text.
const web = fs.existsSync(at("privacy.html"));
const clean = web ? require("./make-clean.js") : (s) => s;
const SITE = "https://theopensourced.com";
const where = (t) => `${SITE}/tools/${t ? `${t.id}/` : ""}`;
const heading = (t) => `${t.find}, free`;
const titled = (t) => { const full = `${heading(t)} | ${t.name}`; return full.length <= 60 ? full : heading(t); };
// Jobs are stored as search words like "pdf-to-jpg". Written out for people here.
const CAPS = Object.fromEntries("PDF JPG PNG WebP AVIF BMP GIF ICO SVG EXIF DXF QR CSV TSV JSON YAML XML HTML CSS SQL URL UUID SSH RSA OG GST UPC EAN DTMF UTM HTTP CIDR IPv6 IP API EMI VAT BMI ISO MIME ZIP POS P2P OCR TIFF DOCX PPTX DOC EPUB LaTeX CV UUIDv4 X LinkedIn YouTube Instagram GitHub JavaScript TypeScript Git Markdown Aadhaar Morse Unix Base64 macOS Windows".split(" ").map((w) => [w.toLowerCase(), w]));
const said = (job) => { const s = job.split("-").map((w) => CAPS[w] || w).join(" "); return s[0].toUpperCase() + s.slice(1); };
// Where things go. Only claim what is true for that tool.
const privacy = (t) => ({
  "file-sender": "Your files go straight to the other person’s computer. We never get them.",
  "request-maker": "Your requests go from your browser to the address you type. They do not pass through us.",
  whiteboard: "On your own, everything stays on your computer. A shared board goes straight between the two computers.",
})[t.id] || t.fetches || "Your files stay on your computer. Nothing is uploaded.";
const intro = (t) => `${t.name} is a free tool from The Open Sourced that runs in your browser. ${t.line}`;
const head = (t, title, about, real) => !web ? "" : `
<!-- SITE:START --><link rel="canonical" href="${where(t)}"><meta property="og:type" content="website"><meta property="og:site_name" content="The Open Sourced"><meta property="og:url" content="${where(t)}"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(about)}"><meta property="og:image" content="${SITE}/assets/og.png">${t ? `<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@type": "SoftwareApplication", name: t.name, alternateName: t.find, description: real.id === t.id ? intro(t) : about, url: where(t), image: `${where(real)}icon.webp`, applicationCategory: "UtilitiesApplication", operatingSystem: "Any, in a web browser", offers: { "@type": "Offer", price: "0", priceCurrency: "USD" }, publisher: { "@type": "Organization", name: "The Open Sourced", url: `${SITE}/` } }).replace(/</g, "\\u003c")}</script>` : ""}<!-- SITE:END -->`;
// The words about one tool, written into its page so that anything can read them without running it.
// A tool made of many small jobs can say its own steps from what it asks for. Other tools have theirs in words.js.
const told = (t) => {
  if (W[t.id]) { const [steps, limit, ...qa] = W[t.id].split(" | "); return { steps: steps.split(" > "), limit, qa: qa.map((x) => { const i = x.indexOf("? ") + 1; return [x.slice(0, i), x.slice(i + 1)]; }) }; }
  const names = t.covers.slice(0, 3).map((j) => said(j).replace(/^(.)(?=[a-z])/, (c) => c.toLowerCase()));
  return { steps: [t.covers.length > 1 ? `Pick what you need, such as ${names.slice(0, -1).join(", ")} or ${names[names.length - 1]}.` : "Look at the sample to see how it works.", t.takes.length ? "Type your own details over the sample, or open a file." : "Type your own details over the sample.", "Check the result, then copy it or save it."], limit: "", qa: [] };
};
const jobsOf = (t) => J.filter((j) => j[1] === t.id);
const story = (t, root, j) => {
  if (!web) return "";
  const room = tools.filter((x) => x.room === t.room); const from = room.indexOf(t);
  const near = [1, 2, 3, 4, 5].map((n) => room[(from + n) % room.length]);
  const w = j ? { steps: j[6], limit: j[7], qa: j.slice(8) } : told(t);
  const qa = [...w.qa, ...(t.fetches || ["file-sender", "request-maker", "whiteboard"].includes(t.id) ? [] : [["Are my files uploaded?", "No. The work happens on your own computer. To check, open the page, switch off your internet and use it."]])];
  const more = jobsOf(t).filter((x) => x !== j);
  return `
<!-- SITE:START -->
<section class="about" id="about" data-for="${t.id}" aria-labelledby="about-title">
  <div class="wrap">
    <h2 id="about-title">${esc(j ? j[4] : heading(t))}</h2>
    <p class="lede">${esc(j ? `${j[5]} It’s free and runs in your browser.` : intro(t))}</p>
    <p>${esc(privacy(t))} There is no account, no watermark and no monthly plan.</p>${web && ["subtitle-burner", "subtitle-editor", "transcriber"].includes(t.id) ? `
    <p>Caption videos often? <a href="https://owncaptions.com/" target="_blank" rel="noopener">OwnCaptions</a> is our pay-once app. It listens, writes the words and styles them for you, on your own computer.</p>` : ""}
    <h3>How to do it</h3>
    <ol class="steps-list">${w.steps.map((x) => `<li>${esc(x)}</li>`).join("")}</ol>${w.limit ? `
    <h3>Good to know</h3>
    <p>${esc(w.limit)}</p>` : ""}${!j && t.covers.length > 1 ? `
    <h3>Jobs it covers</h3>
    <ul class="jobs">${t.covers.map((x) => `<li>${esc(said(x))}</li>`).join("")}</ul>` : ""}${qa.length ? `
    <h3>Questions people ask</h3>
    <dl class="asked">${qa.map(([q, a]) => `<div><dt>${esc(q)}</dt><dd>${esc(a)}</dd></div>`).join("")}</dl>` : ""}
    <h3>Make it yours</h3>
    <p>Use it here or add it to your computer as an app. To build your own with an AI agent such as Claude Code or Codex, <a href="${window.Shelf.community}">get the code from our free Whop community</a>. You can use and change the code at home or at work. Just don’t sell it. <a href="${root}tools/${t.id}/LICENSE.txt">Read the licence</a>.</p>${j || more.length ? `
    <h3>Ready for one job</h3>
    <ul class="near">${[...(j ? [[t.id, 0, 0, 0, `Everything ${t.name} does`]] : []), ...more].map((x) => `<li><a href="${root}tools/${x[0]}/index.html">${esc(x[4])}</a></li>`).join("")}</ul>` : ""}
    <h3>Tools next to it</h3>
    <ul class="near">${near.map((x) => `<li><a href="${root}tools/${x.id}/index.html">${esc(x.find)} with ${esc(x.name)}</a></li>`).join("")}<li><a href="${root}tools/${R[t.room][0]}/index.html">All ${esc(R[t.room][1].replace(/^Free /, "free "))}</a></li></ul>
  </div>
</section>
<!-- SITE:END -->`;
};

const item = (t, root) => `<li><a href="${root}tools/${t.id}/index.html" data-tool="${t.id}"><img src="${root}tools/${t.id}/icon.webp" width="320" height="320" alt="" loading="lazy"><strong>${esc(t.name)}</strong><span>${esc(t.line)}</span></a></li>`;
const float = ["photo-filters", "pdf-joiner", "video-trimmer", "text-finder", "colour-lab", "fake-data", "audio-trimmer", "timer"];

const page = (t, root, j) => {
  const title = j ? j[3] : t ? titled(t) : "The workshop: free tools that run on your computer";
  const about = j ? `${j[4]}. ${j[5].replace(/^This page opens/, "Opens")} No account.` : t ? `${heading(t)} in your browser with ${t.name}. ${t.line} No account.` : `${tools.length} free tools for pictures, PDFs, sound, video, text and code. No subscription, no account, and your files never leave your computer.`;
  const off = t ? " hidden" : "";
  return clean(`<!doctype html>
<!-- Written by make-tools.js. Change that file, or workshop/, not this one. -->
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(about)}">
<meta name="theme-color" content="#bfe0ff">${head(j ? { ...t, id: j[0], find: j[4] } : t, title, about, t)}
<link rel="icon" href="${t ? (j ? `${root}tools/${t.id}/icon.webp` : "icon.webp") : `${root}assets/logo/icon-48.png`}" type="image/${t ? "webp" : "png"}">
<!-- SITE:START --><link rel="stylesheet" href="${root}workshop/foot.css"><link rel="manifest" href="${t ? (j ? `${root}tools/${t.id}/app` : "app") : "workshop"}.webmanifest"><script src="${root}workshop/app.js"></script><!-- SITE:END -->
<link rel="stylesheet" href="${root}workshop/shop.css">
<!-- SITE:START --><link rel="stylesheet" href="${root}workshop/flow.css"><!-- SITE:END -->
</head>
<body data-root="${root}"${t ? ` data-tool="${t.id}"${j ? ` data-set="${esc(JSON.stringify(j[2]))}" data-job="${esc(j[4])}" data-page="${esc(title)}"` : ""}` : ""} data-title="The workshop: free tools that run on your computer">
<a class="skip" href="#main">Skip to content</a>
${web ? `<!-- SITE:START -->${foot.bar()}<!-- SITE:END -->` : ""}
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
    <${t ? "h2" : "h1"} id="home-title" tabindex="-1">Feed Otto a file.</${t ? "h2" : "h1"}>
    <p class="lede" id="home-line">Then pick a tool. No account, no subscription, and your files never leave your computer.</p>
    <div class="when-idle">
      <div class="actions">
        <button class="btn btn-lg" type="button" data-do="choose">Choose a file</button>
        <a class="btn btn-lg btn-quiet" href="#shelves" data-do="browse">Pick a tool</a>
      </div>
      <p class="tries">No file handy? Try <button class="link" type="button" data-sample="photo">a photo</button> <button class="link" type="button" data-sample="pdf">a PDF</button> <button class="link" type="button" data-sample="sound">a tune</button> <button class="link" type="button" data-sample="video">a video</button> or <button class="link" type="button" data-do="paste">paste some text</button></p>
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

<section class="bench" id="bench" aria-labelledby="bench-title"${t ? "" : " hidden"}>${t ? `
  <div class="wrap"><div class="bench-top"><img class="bench-icon" src="${j ? `${root}tools/${t.id}/` : ""}icon.webp" width="320" height="320" alt=""><div class="bench-name"><h1 id="bench-title">${esc(t.name)} <span class="job">${esc(j ? j[4] : t.find)}</span></h1><p class="lede">${esc(t.line)}</p></div></div></div>
` : ""}</section>${t ? story(t, root, j) : ""}
<!-- SITE:START -->
<section class="recent home-only" id="recent" aria-labelledby="recent-title" hidden><div class="wrap"><h2 id="recent-title">Used lately</h2><ul></ul></div></section>

<section class="shelves home-only lip" id="shelves" aria-labelledby="shelves-title"${off}>
  <div class="wrap">
    <h2 id="shelves-title">Pick a tool</h2>
    <p class="lede">${tools.length} tools that do ${jobs.toLocaleString("en-US")} jobs between them.</p>
    <div class="pick-bar" id="pick-bar">
      <input id="pick-q" type="search" placeholder="What do you need to do?" aria-label="What do you need to do?" autocomplete="off" spellcheck="false">
      <ul class="pick-rooms" aria-label="Rooms"><li><button type="button" data-room="" aria-pressed="true">All</button></li>${rooms.map((r) => `<li><button type="button" data-room="${r.id}" aria-pressed="false"><img src="${root}tools/${tools.find((x) => x.room === r.id).id}/icon.webp" width="320" height="320" alt="">${esc(r.name)}</button></li>`).join("")}</ul>
    </div>
    <p class="pick-say" id="pick-say" role="status"></p>
    <ul class="shelf" id="pick-found" hidden></ul>
${rooms.map((r) => `    <div class="room" id="room-${r.id}">
      <div class="room-head"><h3>${esc(r.name)}</h3><p class="lede">${esc(r.line)}</p></div>
      <ul class="shelf">
${tools.filter((x) => x.room === r.id).map((x) => `        ${item(x, root)}`).join("\n")}
      </ul>
      <button class="btn btn-quiet more" type="button" data-more="${r.id}" hidden>See all ${tools.filter((x) => x.room === r.id).length}</button>
    </div>`).join("\n")}
    <h3 class="rooms-title">One page for each room</h3>
    <ul class="near rooms-list">${rooms.map((r) => `<li><a href="${root}tools/${R[r.id][0]}/index.html">${esc(R[r.id][1])}</a></li>`).join("")}</ul>
  </div>
</section>

<section class="nothing home-only lip" aria-labelledby="nothing-title"${off}>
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
        <div><dt>Tracking cookies</dt><dd>None</dd></div>
        <div><dt>Other companies’ ads</dt><dd>None</dd></div>
        <div><dt>Total</dt><dd>$0</dd></div>
      </dl></div></div>
    </div>
  </div>
</section>

<section class="own home-only lip" aria-labelledby="own-title"${off}>
  <div class="wrap">
    <h2 id="own-title">Use it here, or take it home</h2>
    <div class="ways">
      <div><img src="${root}assets/img/otto-wave.webp" width="774" height="848" alt="Otto waving" loading="lazy"><h3>In your browser</h3><p>Open a tool and use it. There’s nothing to install and nothing to sign up for.</p></div>
      <div><img src="${root}assets/img/otto-builder.webp" width="738" height="913" alt="Otto building something" loading="lazy"><h3>On your computer</h3><p>Every tool has a download button. It becomes an app with its own icon and window, on Windows or Mac. It opens from our site, and works with no internet too.</p></div>
      <div><img src="${root}assets/img/otto-code.webp" width="842" height="716" alt="Otto holding two curly braces" loading="lazy"><h3>Built by your AI agent</h3><p>${web ? `Get the code from our <a href="${window.Shelf.community}">free Whop community</a> and give it to Claude Code or Codex.` : "Give this folder to Claude Code or Codex."} It checks your computer, picks the simplest setup and puts the tool on your desktop, in our design or yours.</p></div>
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
<script src="${root}workshop/flow.js" defer></script>
<!-- SITE:END -->
<input type="file" id="file" hidden>
<div class="toast" id="toast" role="status"></div>
<div class="sr" id="say" role="status" aria-live="polite"></div>
<script src="${root}workshop/list.js"></script>
<script src="${root}workshop/kit.js"></script>
<script src="${root}workshop/shop.js"></script>
</body>
</html>
`);
};

// One page for each room, made of plain links, so it can be read without running anything.
const roomPage = (r) => { const root = "../../"; const [slug, h, line] = R[r.id]; const mine = tools.filter((t) => t.room === r.id); const title = `${h}: no account, no uploads`; const about = `${mine.length} ${h.replace(/^Free /, "free ")} that run in your browser. ${line} No account.`; const url = `${SITE}/tools/${slug}/`;
  return clean(`<!doctype html>
<!-- Written by make-tools.js. Change that file, not this one. -->
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(about)}">
<meta name="theme-color" content="#bfe0ff">
<link rel="canonical" href="${url}"><meta property="og:type" content="website"><meta property="og:site_name" content="The Open Sourced"><meta property="og:url" content="${url}"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(about)}">
<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@type": "CollectionPage", name: h, url, description: about, mainEntity: { "@type": "ItemList", itemListElement: mine.map((t, i) => ({ "@type": "ListItem", position: i + 1, name: t.name, url: where(t) })) } }).replace(/</g, "\\u003c")}</script>
<link rel="icon" href="${root}assets/logo/icon-48.png" sizes="48x48" type="image/png">
<link rel="stylesheet" href="${root}workshop/foot.css"><link rel="stylesheet" href="${root}workshop/shop.css"><link rel="stylesheet" href="${root}workshop/flow.css">
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
${web ? `<!-- SITE:START -->${foot.bar()}<!-- SITE:END -->` : ""}
<header class="nav"><div class="wrap nav-row"><a class="home-link" href="${root}index.html" aria-label="The Open Sourced, home page"><img class="wordmark" src="${root}assets/logo/wordmark.svg" width="831" height="116" alt=""></a><a class="btn" href="${root}tools/index.html">All tools</a></div></header>
<main id="main">
<section class="room-page"><div class="wrap">
  <h1>${esc(h)}</h1>
  <p class="lede">${esc(line)} ${mine.length} tools, free in your browser. No account and no monthly plan.</p>
  <ul class="shelf">
${mine.map((t) => `    <li><a href="${root}tools/${t.id}/index.html"><img src="${root}tools/${t.id}/icon.webp" width="320" height="320" alt="" loading="lazy"><strong>${esc(t.name)}</strong><span>${esc(t.find)}. ${esc(t.line)}</span></a></li>`).join("\n")}
  </ul>
</div></section>
<section class="about"><div class="wrap">${J.some((j) => mine.some((t) => t.id === j[1])) ? `
  <h2>Ready for one job</h2>
  <ul class="near">${J.filter((j) => mine.some((t) => t.id === j[1])).map((j) => `<li><a href="${root}tools/${j[0]}/index.html">${esc(j[4])}</a></li>`).join("")}</ul>` : ""}
  <h2>More rooms</h2>
  <ul class="near">${rooms.filter((x) => x !== r).map((x) => `<li><a href="${root}tools/${R[x.id][0]}/index.html">${esc(R[x.id][1])}</a></li>`).join("")}</ul>
</div></section>
</main>
${foot({ root, line: "Your files stay with you. So does your money.", shop: true })}
<script src="${root}workshop/foot.js" defer></script>
<script src="${root}workshop/flow.js" defer></script>
</body>
</html>
`); };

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
  // Ours: no credit needed.
  reader: [], paper: [], peer: [],
  ocr: [{ Name: "Tesseract OCR 5.1.0, built for browsers as tesseract.js-core 6.1.2", By: "Ray Smith and the Tesseract authors. Built by the tesseract.js authors", Source: "https://github.com/naptha/tesseract.js-core", Licence: lic("Apache-2.0", "tesseract"), "Used for": "reading words in pictures", Changed: "no" }, { Name: "Leptonica, libpng, libjpeg, LibTIFF, libwebp, zlib, GIFLIB, OpenLibm and Emscripten, inside Tesseract", By: "their authors, named in the licence file. This software is based in part on the work of the\n          Independent JPEG Group", Source: "https://github.com/naptha/tesseract.js-core/blob/master/.gitmodules", Licence: "BSD, libpng, IJG, Zlib and MIT licences, full texts in ../../workshop/vendor/licenses/tesseract.txt", "Used for": "opening pictures, inside Tesseract", Changed: "no" }, { Name: "English data from tessdata_best 4.0.0, packed by @tesseract.js-data/eng 1.0.0", By: "Google Inc. and the Tesseract authors", Source: "https://github.com/tesseract-ocr/tessdata_best", Licence: lic("Apache-2.0", "tessdata"), "Used for": "knowing what English letters and words look like", Changed: "saved as text, so it loads from a folder too" }],
  talk: [{ Name: "The Fox and the Grapes, from Aesop’s Fables, Volume 1", By: "read by Joplin James for LibriVox", Source: "https://archive.org/details/aesop_fables_volume_one_librivox", Licence: "public domain", "Used for": "the sample recording", Changed: "yes. Cut to the story and saved smaller" }],
  asr: [{ Name: "TinyASR, the engine, its language packs, tinypar and tinylid", By: "Telegram and the TinyASR authors. The Uzbek pack was made with kotib.ai", Source: "https://github.com/dkaraush/tinyasr", Licence: lic("Apache-2.0", "tinyasr"), "Used for": "turning talking into words, finding paragraphs and working out the language", Changed: "no. The engine is saved as text, so it loads from a folder too. The language packs are\n          fetched from https://huggingface.co/TelegramMessenger/TinyASR when you need them" }, { Name: "YODAS v3, the recordings most of the language packs learned from", By: "ESPnet", Source: "https://huggingface.co/datasets/espnet/yodas3", Licence: "CC-BY-3.0, https://creativecommons.org/licenses/by/3.0/", "Used for": "teaching TinyASR. None of the recordings are in this tool", Changed: "yes, by the TinyASR authors, into language packs" }, { Name: "Silero VAD", By: "Copyright (c) 2020-present Silero Team", Source: "https://github.com/snakers4/silero-vad", Licence: lic("MIT", "silero-vad"), "Used for": "telling talking from silence", Changed: "saved as text, so it loads from a folder too" }, { Name: "Whisper tiny, the listening half", By: "Copyright (c) 2022 OpenAI", Source: "https://github.com/openai/whisper", Licence: lic("MIT", "whisper"), "Used for": "working out the language, inside tinylid. It doesn’t write any of the words", Changed: "yes, by the TinyASR authors, into tinylid" }],
  hand: [["Caveat", "Copyright 2014 The Caveat Project Authors", "https://github.com/googlefonts/caveat", "OFL-1.1", "caveat"], ["Kalam", "Copyright (c) 2014, Indian Type Foundry", "https://fontsource.org/fonts/kalam", "OFL-1.1", "kalam"], ["Reenie Beanie", "Copyright (c) 2010, James Grieshaber", "https://fontsource.org/fonts/reenie-beanie", "OFL-1.1", "reenie-beanie"], ["Homemade Apple", "Copyright (c) 2010 by Font Diner, Inc.", "https://fontsource.org/fonts/homemade-apple", "Apache-2.0", "homemade-apple"]].map(([n, by, src, id, f]) => ({ Name: `${n}, a font`, By: by, Source: src, Licence: lic(id, f), "Used for": "handwriting", Changed: "no. Latin letters only, as packed by Fontsource" })),
  upng: [{ Name: "UPNG.js 2.1.0", By: "Copyright (c) 2017 Photopea", Source: "https://github.com/photopea/UPNG.js", Licence: lic("MIT", "upng"), "Used for": "making PNGs smaller", Changed: "no, apart from a note at the top" }, { Name: "pako 1.0.11", By: "Copyright (C) 2014-2017 Vitaly Puzrin and Andrei Tuputcyn\n          Copyright (C) 1995-2013 Jean-loup Gailly and Mark Adler", Source: "https://github.com/nodeca/pako", Licence: lic("MIT and Zlib", "pako"), "Used for": "squeezing data, for UPNG.js", Changed: "no, apart from a note at the top" }],
};
const fonts = [["Gabarito", "Naipe Foundry, Leandro Assis, Álvaro Franca and Felipe Casaprima\n          Copyright 2023 The Gabarito Project Authors", "https://github.com/naipefoundry/gabarito", "headings and buttons"], ["Onest", "Dmitri Voloshin and Andrey Kudryavtsev\n          Copyright 2021 The Onest Project Authors", "https://github.com/simpals/onest", "all other text"]].map(([n, by, src, use]) => ({ Name: n, By: by, Source: src, Licence: `OFL-1.1, full text in ../../assets/fonts/${n}-OFL.txt`, "Used for": use, Changed: "yes. Cut down to the characters we use and saved as WOFF2" }));
// Published numbers we use, which aren't code.
const SIGHT = [{ Name: "A Physiologically-based Model for Simulation of Color Vision Deficiency (2009)", By: "Gustavo M. Machado, Manuel M. Oliveira and Leandro A. F. Fernandes", Source: "https://www.inf.ufrgs.br/~oliveira/pubs_files/CVD_Simulation/CVD_Simulation.html", Licence: "none stated on the page. We use only the published numbers, none of their code", "Used for": "showing how colours look to people with colour blindness", Changed: "no" }];
const STUDY = { "photo-filters": SIGHT, "colour-blindness": SIGHT };
const credits = (t) => {
  const libs = new Set([...t.libs, ...(t.uses || []).flatMap((id) => tools.find((x) => x.id === id).libs), "fflate"]); if (libs.has("pdf-lib") || libs.has("reader")) libs.add("pdfjs");
  return `CREDITS: ${t.name.toUpperCase()}\n\nThank you to the people whose work helped make this tool.\n\n\nOUR CODE\n\nWritten for The Open Sourced.\nIt is ours, and LICENSE.txt covers it.\n\n\nOTHER PEOPLE'S CODE\n\nIt stays under its own licence. Ours does not cover it.\n\n${[...[...libs].flatMap((l) => LIB[l]), ...(STUDY[t.id] || [])].map(block).join("\n\n")}\n\n\nFONTS\n\n${fonts.map(block).join("\n\n")}\n\n\nPICTURES\n\nOtto, the logo, the icon and the sample photo are ours, and LICENSE.txt covers\nthem.\n`;
};

const licence = fs.readFileSync(at("LICENSE.txt"), "utf8");
const write = (p, s) => { if (!fs.existsSync(p) || fs.readFileSync(p, "utf8") !== s) fs.writeFileSync(p, s); };
write(at("tools", "index.html"), page(null, "../"));
for (const t of tools) {
  need(fs.existsSync(at("tools", t.id, "icon.webp")), `${t.id} has no icon.webp`);
  // Lets the browser add this one tool to the computer, with its own icon and window.
  write(at("tools", t.id, "app.webmanifest"), JSON.stringify({ name: t.name, short_name: t.name, description: t.line, ...(web ? { id: `/tools/${t.id}/index.html`, start_url: "./" } : { start_url: "index.html" }), scope: "./", display: "standalone", background_color: "#bfe0ff", theme_color: "#bfe0ff", icons: [{ src: "icon.webp", sizes: "320x320", type: "image/webp" }] }, null, 2) + "\n");
  if (t.own) continue;
  need(fs.existsSync(at("tools", t.id, "tool.js")), `${t.id} has no tool.js`);
  write(at("tools", t.id, "index.html"), page(t, "../../"));
  write(at("tools", t.id, "CREDITS.txt"), credits(t));
  write(at("tools", t.id, "LICENSE.txt"), licence);
}
// Job pages and room pages. Only the website has them.
const extra = [];
if (web) {
  for (const j of J) { const t = tools.find((x) => x.id === j[1]); need(t && !tools.some((x) => x.id === j[0]), `${j[0]}: no such tool, or the address is taken`); fs.mkdirSync(at("tools", j[0]), { recursive: true }); write(at("tools", j[0], "index.html"), page(t, "../../", j)); extra.push(`${SITE}/tools/${j[0]}/`); }
  for (const r of rooms) { need(R[r.id] && !tools.some((x) => x.id === R[r.id][0]), `${r.id} has no page words`); fs.mkdirSync(at("tools", R[r.id][0]), { recursive: true }); write(at("tools", R[r.id][0], "index.html"), roomPage(r)); extra.push(`${SITE}/tools/${R[r.id][0]}/`); }
}
// The OwnCaptions bar on the pages that are written by hand.
for (const f of ["index.html", "404.html", "tools/task-board/index.html"]) {
  const file = path.join(__dirname, f); if (!fs.existsSync(file)) continue;
  const html = fs.readFileSync(file, "utf8"); if (!fs.existsSync(path.join(__dirname, "404.html"))) continue; /* the tools-only copy has no bar */ if (!html.includes("<!-- BAR:START -->")) throw new Error(`make-tools.js: ${f} has no place for the bar`);
  const next = html.replace(/<!-- BAR:START -->[\s\S]*?<!-- BAR:END -->/, () => `<!-- BAR:START -->${foot.bar()}<!-- BAR:END -->`); if (next !== html) fs.writeFileSync(file, next);
}
// The two belts of icons on the homepage.
const home = at("index.html"); const front = fs.readFileSync(home, "utf8"); const every = tools; const half = Math.ceil(every.length / 2);
const ride = (list, copy) => `<ul${copy ? ' aria-hidden="true"' : ""}>${list.map((t) => `<li><a href="${t.own ? `tools/${t.id}/index.html` : `tools/index.html#${t.id}`}"${copy ? ' tabindex="-1"' : ""}><img src="tools/${t.id}/icon.webp" width="320" height="320" alt="" loading="lazy"><span>${t.name}</span></a></li>`).join("")}</ul>`;
const mixed = every.map((t, i) => [(i * 37) % every.length, t]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
write(home, clean(front.replace(/(<!-- BELTS:START[^>]*-->)[\s\S]*?(<!-- BELTS:END -->)/, (_, a, b) => `${a}\n${[mixed.slice(0, half), mixed.slice(half)].map((l) => `  <div class="belt"><div class="belt-run">${ride(l)}${ride(l, true)}</div></div>`).join("\n")}\n  ${b}`).replace(/(<!-- FOOT:START[^>]*-->)[\s\S]*?(<!-- FOOT:END -->)/, (_, a, b) => `${a}\n${foot({ top: "#top", line: "Stop paying for a pile of tools, and start shipping with tools you own." })}\n${b}`).replace(/<h2 id="shop-title">[^<]*</, `<h2 id="shop-title">${every.length} real tools. ${jobs.toLocaleString("en-US")} jobs. Nothing to pay.<`)));
write(at("tools", "workshop.webmanifest"), JSON.stringify({ name: "Otto’s workshop", short_name: "Workshop", description: "Free tools that run on your computer.", start_url: "index.html", scope: "./", display: "standalone", background_color: "#bfe0ff", theme_color: "#bfe0ff", icons: [{ src: "../assets/logo/icon-180.png", sizes: "180x180", type: "image/png" }, { src: "../assets/logo/icon-512.png", sizes: "512x512", type: "image/png" }] }, null, 2) + "\n");

/* ---- For search engines and AI tools ---- */
if (web) {
  const pages = [`${SITE}/`, where(), ...tools.map(where), ...extra, ...["privacy", "terms", "cookies", "disclaimer"].map((p) => `${SITE}/${p}`)];
  write(at("sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages.map((u) => `  <url><loc>${u}</loc></url>`).join("\n")}\n</urlset>\n`);
  write(at("llms.txt"), `# The Open Sourced\n\n> ${tools.length} free tools for pictures, PDFs, sound, video, words, code and everyday jobs. They run in your browser, with no account and no monthly plan. The code can be used and changed, at home or at work, but not sold (MIT with the Commons Clause).\n\nEach tool can be used on its page, added to a computer as an app, or built on your own computer by an AI agent, using the code from the free Whop community at ${window.Shelf.community}. The website is ${SITE}.\n\n${rooms.map((r) => `## ${r.name}\n\n${tools.filter((t) => t.room === r.id).map((t) => `- [${t.name}](${where(t)}): ${t.find}. ${t.line} ${privacy(t)}`).join("\n")}`).join("\n\n")}\n\n## Pages for one job\n\nEach opens a tool already set up for that job.\n\n${J.map((j) => `- [${j[3]}](${SITE}/tools/${j[0]}/): ${j[5]}`).join("\n")}\n\n## Rooms\n\n${Object.values(R).map((r) => `- [${r[1]}](${SITE}/tools/${r[0]}/)`).join("\n")}\n`);
}

/* ---- Works with no internet after the first visit ---- */
const list = [];
for (const f of fs.readdirSync(at("workshop", "vendor"))) if (f.endsWith(".js")) list.push(`../workshop/vendor/${f}`);
for (const f of fs.readdirSync(at("workshop", "vendor", "hand"))) list.push(`../workshop/vendor/hand/${f}`);
for (const f of fs.readdirSync(at("workshop", "shared"))) list.push(`../workshop/shared/${f}`);
// The scan reader's 8 MB (vendor/ocr) and the transcriber's 9 MB (vendor/asr) are left out. They are kept the first time someone uses them.
for (const f of ["shop.css", "foot.css", "shop.js", "app.js", "foot.js", "flow.js", "flow.css", "kit.js", "list.js", "samples.js"]) list.push(`../workshop/${f}`);
for (const f of ["Gabarito.woff2", "Onest.woff2"]) list.push(`../assets/fonts/${f}`);
for (const f of ["otto-lid", "otto-body", "otto-closed", "otto-wave", "otto-builder", "otto-code"]) list.push(`../assets/img/${f}.webp`);
list.push("../assets/logo/wordmark.svg", "../assets/logo/icon-48.png", "../assets/logo/o-body.webp", "../assets/logo/o-lid.webp", "index.html", "./", "workshop.webmanifest");
for (const t of tools) list.push(`${t.id}/index.html`, `${t.id}/icon.webp`, `${t.id}/app.webmanifest`, ...(t.own ? [] : [`${t.id}/tool.js`]));
let sum = 0;
for (const f of list) if (f !== "./") for (const b of fs.readFileSync(at("tools", f))) sum = (sum * 31 + b) >>> 0;
write(at("tools", "offline.js"), `// Written by make-tools.js. Keeps a copy of the workshop on your computer, so it opens with no internet.\nconst BOX = "workshop-${sum.toString(36)}";\nconst FILES = ${JSON.stringify(list, null, 1)};\n// Some web hosts turn x/index.html into x/. Browsers refuse to open a saved page that was redirected, so save a plain copy.\nconst plain = async (r) => { if (!r.ok) throw new Error(\`Couldn’t save \${r.url}\`); return r.redirected ? new Response(await r.blob(), { headers: r.headers }) : r; };\nself.addEventListener("install", (e) => e.waitUntil(caches.open(BOX).then((c) => Promise.all(FILES.map((f) => fetch(f).then(plain).then((r) => c.put(f, r))))).then(() => self.skipWaiting())));\nself.addEventListener("activate", (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x.startsWith("workshop-") && x !== BOX).map((x) => caches.delete(x)))).then(() => self.clients.claim())));\nself.addEventListener("fetch", (e) => {\n  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;\n  e.respondWith(caches.match(e.request.url.replace(/[?#].*$/, "").replace(/\\/$/, "/index.html")).then((hit) => hit || fetch(e.request).then((r) => { if (r.ok && /\\/vendor\\/(ocr|asr)\\//.test(e.request.url)) { const copy = r.clone(); e.waitUntil(caches.open(BOX).then((c) => c.put(e.request.url, copy))); } return r; })));\n});\n`);
console.log(`Wrote ${tools.length - tools.filter((t) => t.own).length} tool pages and the workshop page.`);
