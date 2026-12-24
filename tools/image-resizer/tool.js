/*!
 * Copyright (c) 2026 Vaibhav Singh Chauhan (The Open Sourced)
 * MIT + Commons Clause: use it, change it, share it, don't sell it.
 * Keep this note. Full text in LICENSE.txt
 */
(() => {
  const { size, ext, rename, canvas, pen, picture, save } = Kit;
  const PLACES = [["1280x720", "YouTube thumbnail, 1280 × 720"], ["2560x1440", "YouTube banner, 2560 × 1440"], ["1080x1080", "Instagram square, 1080 × 1080"], ["1080x1350", "Instagram post, 1080 × 1350"], ["1080x1920", "Story or Reel, 1080 × 1920"], ["1600x900", "X post, 1600 × 900"], ["1500x500", "X header, 1500 × 500"], ["1200x627", "LinkedIn post, 1200 × 627"], ["1584x396", "LinkedIn banner, 1584 × 396"], ["1200x630", "Link preview, 1200 × 630"]];
  Workshop.tool("image-resizer", {
    sample: "photo",
    options: [
      { id: "how", type: "pick", label: "How", value: "side", of: [["side", "Longest side"], ["percent", "Percent"], ["exact", "Exact size"], ["place", "For a website"]] },
      { id: "side", type: "number", label: "Longest side", min: 1, max: 16000, value: 1200, unit: "px", show: (o) => o.how === "side" },
      { id: "percent", type: "range", label: "Size", min: 1, max: 300, value: 50, unit: "%", show: (o) => o.how === "percent" },
      { id: "w", type: "number", label: "Width", min: 1, max: 16000, value: 800, half: true, show: (o) => o.how === "exact" },
      { id: "h", type: "number", label: "Height", min: 1, max: 16000, value: 600, half: true, show: (o) => o.how === "exact" },
      { id: "place", type: "select", label: "Where it’s going", value: "1280x720", of: PLACES, show: (o) => o.how === "place" },
      { id: "fit", type: "pick", label: "If the shape is different", value: "fill", of: [["fill", "Trim the edges"], ["bars", "Add bars"], ["stretch", "Stretch it"]], show: (o) => o.how === "exact" || o.how === "place" },
      { id: "back", type: "colour", label: "Bar colour", value: "#ffffff", show: (o) => (o.how === "exact" || o.how === "place") && o.fit === "bars" },
    ],
    async run(files, o, job) {
      const whole = (n, what) => { if (!(n >= 1)) throw new Error(`Type a ${what} of 1 pixel or more.`); return Math.round(n); };
      let first; let bigger = 0;
      const out = await job.each(files, async (f) => {
        const img = await picture(f); let w; let h;
        if (o.how === "side") { const k = whole(o.side, "side") / Math.max(img.w, img.h); w = Math.max(1, Math.round(img.w * k)); h = Math.max(1, Math.round(img.h * k)); }
        else if (o.how === "percent") { w = Math.max(1, Math.round((img.w * o.percent) / 100)); h = Math.max(1, Math.round((img.h * o.percent) / 100)); }
        else [w, h] = o.how === "place" ? o.place.split("x").map(Number) : [whole(o.w, "width"), whole(o.h, "height")];
        const c = canvas(w, h); const x = pen(c);
        if (o.how === "side" || o.how === "percent" || o.fit === "stretch") x.drawImage(img, 0, 0, w, h);
        else {
          const k = (o.fit === "bars" ? Math.min : Math.max)(w / img.w, h / img.h);
          if (o.fit === "bars") { x.fillStyle = o.back; x.fillRect(0, 0, w, h); }
          x.drawImage(img, (w - img.w * k) / 2, (h - img.h * k) / 2, img.w * k, img.h * k);
        }
        if (w > img.w || h > img.h) bigger++;
        first ||= [`${img.w} × ${img.h}`, `${w} × ${h}`];
        const r = await save(c, f.name); return { ...r, name: rename(f, `${w}x${h}`, ext(r.name)), note: `${w} × ${h}, ${size(r.blob.size)}` };
      });
      return { files: out, stats: files.length === 1 ? [["Before", first[0]], ["After", first[1]]] : [["Pictures", String(files.length)]], note: bigger ? "Making a picture bigger can’t add detail, so it may look a little soft." : "" };
    },
  });
})();
