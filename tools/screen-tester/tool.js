/*!
 * Copyright (c) 2026 Vaibhav Singh Chauhan (The Open Sourced)
 * MIT + Commons Clause: use it, change it, share it, don't sell it.
 * Keep this note. Full text in LICENSE.txt
 */
(() => {
  const { multi, out, lines, tidy, pixels, rgb, el, canvas, size, list } = Kit;
  const COLS = [["White", "#ffffff"], ["Black", "#000000"], ["Red", "#ff0000"], ["Green", "#00ff00"], ["Blue", "#0000ff"], ["Grey", "#808080"]];
  const flat = (c) => (x, w, h) => { x.fillStyle = c; x.fillRect(0, 0, w, h); };
  const ramp = (rgb, steps) => (x, w, h) => { for (let i = 0; i < w; i++) { const k = steps ? Math.min(steps - 1, Math.floor(i / w * steps)) / (steps - 1) : w > 1 ? i / (w - 1) : 0; x.fillStyle = `rgb(${rgb.map((v) => Math.round(v * k)).join(",")})`; x.fillRect(i, 0, 1, h); } };
  const grid = (x, w, h) => { x.fillStyle = "#fff"; x.fillRect(0, 0, w, h); x.fillStyle = "#000"; const a = Math.floor(w / 2); const b = Math.floor(h / 2); for (let i = 0; i < a; i += 2) x.fillRect(i, 0, 1, b); for (let i = 0; i < b; i += 2) x.fillRect(a, i, w - a, 1); for (let i = 0; i < a; i += 40) x.fillRect(i, b, 1, h - b); for (let i = b; i < h; i += 40) x.fillRect(0, i, a, 1); let y = b + 8; for (const s of [10, 12, 14, 18, 24, 32]) { y += s * 1.5; x.font = `${s}px Arial, sans-serif`; x.fillText(`${s} dots tall. Can you read this?`, a + 8, y, w - a - 16); } };
  // Fills the whole screen, one drawing at a time. Click or press a key to move on.
  const full = async (list, back) => {
    let i = 0; let shut = false; const c = canvas(1, 1); c.style.cssText = "display:block;width:100%;height:100%"; const tip = el("p", { style: "position:absolute;left:1rem;right:1rem;bottom:1rem;margin:0 auto;width:fit-content;max-width:90%;padding:.5rem 1rem;border-radius:1rem;background:#0e1626;color:#fff" }, "Click or press space for the next one. Press Escape to leave.");
    const d = el("dialog", { "aria-label": "Screen test", "data-full": "1", style: "position:fixed;inset:0;width:100%;height:100%;max-width:none;max-height:none;margin:0;padding:0;border:0;overflow:hidden;background:#000" }, c, tip);
    const paint = () => { const k = window.devicePixelRatio || 1; c.width = Math.max(1, Math.round(innerWidth * k)); c.height = Math.max(1, Math.round(innerHeight * k)); list[i][1](c.getContext("2d"), c.width, c.height); d.dataset.now = list[i][0]; };
    const end = () => { if (shut) return; shut = true; clearTimeout(t); window.removeEventListener("resize", paint); document.removeEventListener("fullscreenchange", gone); if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); if (d.open) d.close(); d.remove(); back?.focus?.(); }; const gone = () => { if (!document.fullscreenElement) end(); };
    const next = () => { tip.style.display = "none"; if (++i >= list.length) end(); else paint(); };
    d.addEventListener("click", next); d.addEventListener("keydown", (e) => { if (e.key === " " || e.key === "Enter" || e.key === "ArrowRight") { e.preventDefault(); next(); } }); d.addEventListener("close", end);
    // Going full screen first keeps the test on top of it. If the browser says no, it still fills the window.
    try { await document.documentElement.requestFullscreen(); } catch { /* fills the window instead */ }
    const t = setTimeout(() => { tip.style.display = "none"; }, 4000); document.body.append(d); d.showModal(); paint(); window.addEventListener("resize", paint); document.addEventListener("fullscreenchange", gone);
  };
  const show = (list, note, stats) => { const small = el("div", { style: "display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,8rem),1fr));gap:.75rem" }, list.map(([n, f]) => { const c = canvas(320, 200); f(c.getContext("2d"), 320, 200); c.style.cssText = "display:block;width:100%;border-radius:.6rem;border:1px solid var(--line)"; return el("figure", { style: "margin:0;min-width:0" }, c, el("figcaption", {}, n)); })); return { node: el("div", { style: "display:grid;gap:1rem;min-width:0" }, el("div", {}, el("button", { type: "button", class: "btn btn-hot", "data-do": "full", onclick: (e) => full(list, e.currentTarget) }, "Fill my screen")), small), note, ...(stats && { stats }) }; };
  multi("screen-tester", {
    "dead-pixel-test": ["Look for dead pixels", { one: ["Colours", "all", [["all", "All of them"], ...COLS.map(([n]) => [n, n])]] }, (o) => show(COLS.filter(([n]) => o.one === "all" || n === o.one).map(([n, c]) => [n, flat(c)]), "Wipe the screen first. A dead pixel stays black on every colour. A stuck one keeps its own colour.")],
    "screen-gradient-test": ["Check smooth colours", { hue: ["Colour", "grey", [["grey", "Grey"], ["red", "Red"], ["green", "Green"], ["blue", "Blue"]]] }, (o) => { const c = { grey: [255, 255, 255], red: [255, 0, 0], green: [0, 255, 0], blue: [0, 0, 255] }[o.hue]; return show([["Smooth", ramp(c)], ["16 steps", ramp(c, 16)]], "The smooth one should have no clear stripes. In the steps, you should see all 16."); }],
    "screen-sharpness-test": ["Check sharpness", {}, () => show([["Fine lines", grid]], "Fill your screen to judge it. Lines should be crisp, not grey or wavy. If they blur, set your screen to its own full size in your settings, and page zoom to 100%.")],
    "what-is-my-screen-size": ["Facts about my screen", {}, () => { const k = window.devicePixelRatio || 1; const m = (q) => matchMedia(q).matches; const w = Math.round(screen.width * k); const h = Math.round(screen.height * k); const g = (a, b) => (b ? g(b, a % b) : a); const d = g(w, h) || 1; return out.rows([["Screen in real dots", `${w} × ${h}`], ["Screen as pages see it", `${screen.width} × ${screen.height}`], ["Dots for each page pixel", tidy(k)], ["This window", `${innerWidth} × ${innerHeight}`], ["Shape", `${w / d}:${h / d}`], ["Colour depth", `${screen.colorDepth} bits`], ["Wide colours", m("(color-gamut: p3)") ? "Yes" : "No"], ["Extra bright (HDR)", m("(dynamic-range: high)") ? "Yes" : "No"], ["Touch", navigator.maxTouchPoints ? `Yes, ${navigator.maxTouchPoints} fingers` : "No"]], "Page zoom changes the real dots number. Set zoom to 100% first."); }],
  }, { ask: "What do you want to check?" });
})();
