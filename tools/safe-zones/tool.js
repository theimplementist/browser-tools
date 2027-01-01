/*!
 * Copyright (c) 2026 Vaibhav Singh Chauhan (The Open Sourced)
 * MIT + Commons Clause: use it, change it, share it, don't sell it.
 * Keep this note. Full text in LICENSE.txt
 */
(() => {
  const { multi, out, pic, words, canvas, pen, picture, blob, video } = Kit;
  const NOTE = "These areas are approximate. Apps move their buttons, so change the edges to match yours.";
  const edges = (t, r, b, l) => ({ top: ["Top edge, px", t, { min: 0 }], right: ["Right edge, px", r, { min: 0 }], bottom: ["Bottom edge, px", b, { min: 0 }], left: ["Left edge, px", l, { min: 0 }], fit: ["Picture", "fill", [["fill", "Fill the frame"], ["whole", "Show all of it"]]] });
  const zone = (w, h, name, corner) => async (o, files) => {
    const sw = w - o.left - o.right; const sh = h - o.top - o.bottom; if (sw < 1 || sh < 1) throw new Error("The edges leave no safe space. Make them smaller.");
    const over = canvas(w, h); const y = pen(over); y.fillStyle = "rgba(200,30,30,0.45)"; y.fillRect(0, 0, w, h); y.clearRect(o.left, o.top, sw, sh);
    if (corner) y.fillRect(...corner);
    y.strokeStyle = "#ffffff"; y.lineWidth = 6; y.setLineDash([24, 14]); y.strokeRect(o.left, o.top, sw, sh);
    const p = await pic(files); const c = canvas(w, h); const x = pen(c); x.fillStyle = "#0e1626"; x.fillRect(0, 0, w, h); const k = Math[o.fit === "fill" ? "max" : "min"](w / p.width, h / p.height); x.drawImage(p, (w - p.width * k) / 2, (h - p.height * k) / 2, p.width * k, p.height * k); x.drawImage(over, 0, 0);
    return { files: [{ name: `${name}-check.png`, blob: await blob(c) }, { name: `${name}-overlay.png`, blob: await blob(over) }], stats: [["Frame", `${w} x ${h}`], ["Safe space", `${sw} x ${sh}`]], note: `Keep words and faces out of the red. The overlay is see-through, so you can lay it on your own design. ${NOTE}` };
  };
  multi("safe-zones", {
    "vertical-video-safe-zone": ["Vertical video, 9:16", edges(270, 120, 380, 60), zone(1080, 1920, "vertical")],
    "square-post-safe-zone": ["Square post, 1:1", edges(54, 54, 54, 54), zone(1080, 1080, "square")],
    "thumbnail-safe-zone": ["Video thumbnail, 16:9", edges(40, 40, 40, 40), zone(1280, 720, "thumbnail", [1060, 600, 180, 80])],
    "banner-safe-zone": ["Wide banner, 3:1", edges(60, 150, 60, 380), zone(1500, 500, "banner")],
  }, { ask: "Check a", noFile: "Or choose a picture" });
})();
