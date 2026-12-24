/*!
 * Copyright (c) 2026 Vaibhav Singh Chauhan (The Open Sourced)
 * MIT + Commons Clause: use it, change it, share it, don't sell it.
 * Keep this note. Full text in LICENSE.txt
 */
(() => {
  const { rename, pdf, savePdf, pages, upright, typist } = Kit;
  const SPOTS = [["bl", "Bottom left"], ["bc", "Bottom middle"], ["br", "Bottom right"], ["tl", "Top left"], ["tc", "Top middle"], ["tr", "Top right"]];
  Workshop.tool("pdf-stamper", {
    sample: "pdf",
    options: [
      { id: "what", type: "pick", label: "Stamp on", value: "num", of: [["num", "Page numbers"], ["mark", "Watermark"], ["head", "Header and footer"], ["date", "Date"], ["bates", "Bates numbers"]] },
      { id: "form", type: "select", label: "Looks like", value: "Page {n} of {total}", of: [["{n}", "3"], ["Page {n}", "Page 3"], ["{n} of {total}", "3 of 12"], ["Page {n} of {total}", "Page 3 of 12"], ["- {n} -", "- 3 -"]], show: (o) => o.what === "num" },
      { id: "text", type: "text", label: "Words", value: "Draft", show: (o) => o.what === "mark" },
      { id: "top", type: "text", label: "Along the top", value: "Otto’s workshop", show: (o) => o.what === "head" },
      { id: "foot", type: "text", label: "Along the bottom", value: "Page {n} of {total}", hint: "{n} is the page number", show: (o) => o.what === "head" },
      { id: "date", type: "date", label: "Date", value: () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; }, show: (o) => o.what === "date" },
      { id: "pre", type: "text", label: "Starts with", value: "CASE-", half: true, show: (o) => o.what === "bates" },
      { id: "digits", type: "number", label: "Digits", min: 1, max: 12, value: 6, half: true, show: (o) => o.what === "bates" },
      { id: "start", type: "number", label: "First number", min: 0, value: 1, show: (o) => o.what === "num" || o.what === "bates" },
      { id: "spot", type: "select", label: "Where", value: "bc", of: SPOTS, show: (o) => ["num", "date", "bates"].includes(o.what) },
      { id: "size", type: "range", label: "Letter size", min: 6, max: 160, value: 12, unit: " pt", show: (o) => o.what !== "mark" },
      { id: "wide", type: "range", label: "Watermark width", min: 10, max: 100, value: 70, unit: "%", show: (o) => o.what === "mark" },
      { id: "tilt", type: "range", label: "Tilt", min: -90, max: 90, value: 45, unit: "°", show: (o) => o.what === "mark" },
      { id: "solid", type: "range", label: "How solid", min: 5, max: 100, value: 20, unit: "%", show: (o) => o.what === "mark" },
      { id: "ink", type: "colour", label: "Colour", value: "#0e1626" },
      { id: "pages", type: "text", label: "On pages", value: "1-last", hint: "2-last" },
    ],
    async run(files, o, job) {
      let n = Math.floor(o.start ?? 1); let drawn = 0;
      const out = await job.each(files, async (f) => {
        const d = await pdf(f); const t = await typist(d).ready(); const list = d.getPages(); const on = new Set(pages(o.pages, list.length)); let i = o.what === "bates" ? n : Math.floor(o.start ?? 1); const total = on.size + (o.what === "num" ? i - 1 : 0); const day = o.date ? new Date(`${o.date}T12:00`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }) : "";
        const fill = (s) => s.replaceAll("{n}", i).replaceAll("{total}", total).replaceAll("{date}", day);
        for (const [k, p] of list.entries()) {
          if (!on.has(k)) continue; const u = upright(p); const st = { size: o.size, colour: o.ink }; const m = Math.max(24, o.size);
          const put = (s, spot) => { const w = t.width(s, st); return t.line(p, s, { ...st, x: spot[1] === "l" ? m : spot[1] === "c" ? (u.w - w) / 2 : u.w - m - w, y: spot[0] === "b" ? m * 0.9 : u.h - m * 0.9 - o.size * 0.72 }); };
          if (o.what === "num") await put(fill(o.form), o.spot); else if (o.what === "date") await put(day || "", o.spot); else if (o.what === "bates") await put(`${o.pre}${String(i).padStart(o.digits || 1, "0")}`, o.spot);
          else if (o.what === "head") { await put(fill(o.top), "tc"); await put(fill(o.foot), "bc"); }
          else { if (!o.text.trim()) throw new Error("Type the words for the watermark."); const b = { bold: true }; const s = Math.min(400, ((u.w * o.wide) / 100 / t.width(o.text, { ...b, size: 100 })) * 100); const w = t.width(o.text, { ...b, size: s }); const a = (o.tilt * Math.PI) / 180; const h = s * 0.7; await t.line(p, o.text, { ...b, size: s, colour: o.ink, opacity: o.solid / 100, angle: o.tilt, x: u.w / 2 - (Math.cos(a) * w) / 2 + (Math.sin(a) * h) / 2, y: u.h / 2 - (Math.sin(a) * w) / 2 - (Math.cos(a) * h) / 2 }); }
          i++;
        }
        if (o.what === "bates") n = i; drawn += t.drawn; return savePdf(d, rename(f, "stamped", "pdf"));
      });
      return { files: out, note: drawn ? "Some of those letters aren’t in the standard PDF fonts, so they were drawn as pictures. They look right, but you can’t search for them." : "" };
    },
  });
})();
