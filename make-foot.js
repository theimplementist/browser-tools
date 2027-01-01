/*!
 * Copyright (c) 2026 Vaibhav Singh Chauhan (The Open Sourced)
 * MIT + Commons Clause: use it, change it, share it, don't sell it.
 * Keep this note. Full text in LICENSE.txt
 */
// The footer, written once and used by every page.
// Change it here, then run: node make-tools.js (on the website, node make-legal.js too)
// Its look is in workshop/foot.css and its movement is in workshop/foot.js.
const fs = require("fs");
const path = require("path");
const at = (...p) => path.join(__dirname, ...p);
globalThis.window ||= {};
if (!window.Shelf) require("./workshop/list.js");
const { rooms, tools } = window.Shelf;

const logo = fs.readFileSync(at("assets", "logo", "wordmark-on-dark.svg"), "utf8").trim().replace(/<svg[^>]*>/, '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-2 14 831 116" class="wordmark" aria-hidden="true" focusable="false">');
// The tools standing on the logo: which one, how far along, and the top of the letter it stands on.
// Both numbers are in the logo's own units. "small" ones stay on phones, where there is room for four.
const STAND = [["invoice-maker", 29, 35.9, "small"], ["timer", 140, 53.7], ["fake-data", 314, 53.7, "small"], ["recorder", 409, 53.7], ["video-shrinker", 492, 35, "small"], ["pdf-locker", 602, 55], ["whiteboard", 743, 53.7, "small"]];
// The legal pages are about the website, so the separate repo has none.
const legal = [["privacy", "Privacy"], ["terms", "Terms"], ["cookies", "Cookies"], ["disclaimer", "Disclaimer"]].filter(([f]) => fs.existsSync(at(`${f}.html`)));

// root: the way back to the site folder. top: where the logo goes. line: the closing words. here: this page, if it is in the list.
module.exports = ({ root = "", top = `${root}index.html`, line, here = "", shop = false }) => {
  const link = (to, name) => `<li><a href="${/^https:/.test(to) ? "" : root}${to}"${to === here ? ' aria-current="page"' : ""}>${name}</a></li>`;
  const small = [...(legal.length ? [["index.html#code", "How the code works"], ["https://theopensourced.substack.com/subscribe", "Get new releases"]] : []), ...legal.map(([f, n]) => [`${f}.html`, n]), ["LICENSE.txt", "Licence"], ["CREDITS.txt", "Credits"]];
  const stand = STAND.map(([id, x, y, size]) => {
    const t = tools.find((q) => q.id === id);
    if (!t) throw new Error(`make-foot.js: there is no tool called ${id}`);
    return `<li${size ? "" : ' class="roomy"'} style="--x:${x};--y:${y}"><a href="${root}tools/${shop ? `${id}/index.html" data-tool="${id}` : `index.html#${id}`}"><img src="${root}tools/${id}/icon.webp" width="320" height="320" alt="" loading="lazy"><span>${t.name}</span></a></li>`;
  });
  return `<footer class="foot">
  <div class="wrap">
    <div class="foot-top">
      <div>
        <p class="foot-line">${line}</p>
        <a class="btn btn-lg btn-hot" href="${root}tools/index.html${shop ? "#shelves" : ""}">Pick a tool</a>
      </div>
      <nav aria-label="Tools by room">
        <ul class="foot-rooms">
          ${rooms.map((r) => `<li><a href="${root}tools/index.html#room-${r.id}">${r.name}</a></li>`).join("\n          ")}
        </ul>
      </nav>
    </div>
    <div class="foot-sign">
      <a class="mast" href="${top}" aria-label="The Open Sourced, ${top === "#top" ? "back to top" : "home page"}">${logo}</a>
      <ul class="foot-stand" aria-label="A few of the tools">
        ${stand.join("\n        ")}
      </ul>
    </div>
    <div class="foot-end">
      <p>Free to use, change and share, at home or at work. Just don’t sell it.</p>
      <nav aria-label="Footer">
        <ul>
          ${small.map(([to, n]) => link(to, n)).join("\n          ")}${shop ? '\n          <li><button type="button" data-do="forget">Forget my settings</button></li>' : ""}
        </ul>
      </nav>
    </div>
  </div>
</footer>`;
};
