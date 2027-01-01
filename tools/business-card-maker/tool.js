/*!
 * Copyright (c) 2026 Vaibhav Singh Chauhan (The Open Sourced)
 * MIT + Commons Clause: use it, change it, share it, don't sell it.
 * Keep this note. Full text in LICENSE.txt
 */
(() => {
  const { multi, out, svg, svgText, words, rgb, canvas, pen, need, size, copy } = Kit;
  const FRONT = { name: ["Name", "Pip Example"], role: ["What you do", "Maker of tiny mugs"], org: ["Business", "Tiny Mugs"], colour: ["Colour", "#0e1626"], look: ["Look", "band", [["band", "Side band"], ["full", "All colour"], ["plain", "Plain"]]] };
  const BACK = { mail: ["Email", "hello@example.com"], phone: ["Phone", "+44 1632 960123"], web: ["Website", "https://example.com"], scan: ["Scanning opens", "contact", [["contact", "Your contact card"], ["web", "Your website"]]] };
  const inkOn = (c) => { const [r, g, b] = rgb(c); return r * 0.299 + g * 0.587 + b * 0.114 > 135 ? "#0e1626" : "#ffffff"; };
  const fit = (s, px, room) => { const x = pen(canvas(1, 1)); x.font = `700 ${px}px Arial, sans-serif`; return Math.min(px, (px * room) / Math.max(1, x.measureText(s).width)).toFixed(1); };
  const front = (o, w = 850, h = 550) => { if (!o.name.trim()) throw new Error("Type a name."); const full = o.look === "full"; const ink = full ? inkOn(o.colour) : "#0e1626"; const x = o.look === "band" ? 130 : 70; const room = w - x - 60; return `<rect width="${w}" height="${h}" fill="${full ? o.colour : "#ffffff"}"/>${o.look === "band" ? `<rect width="70" height="${h}" fill="${o.colour}"/>` : ""}${svgText(x, 110, o.org, { size: fit(o.org, 38, room), bold: true, fill: ink })}${svgText(x, h - 130, o.name, { size: fit(o.name, 70, room), bold: true, fill: ink })}${svgText(x, h - 76, o.role, { size: fit(o.role, 34, room), fill: ink })}`; };
  const safe = (s) => s.trim().replace(/([\\;,])/g, "\\$1"); const site = (s) => (/^https?:\/\//i.test(s.trim()) ? s.trim() : `https://${s.trim()}`);
  const back = async (o, w = 850, h = 550) => {
    await need("qrcode"); if (o.scan === "web" && !o.web.trim()) throw new Error("Type a website for the code to open."); if (!o.name.trim()) throw new Error("Type a name.");
    const words = o.name.trim().split(/\s+/); const last = words.length > 1 ? words.pop() : "";
    const data = o.scan === "web" ? site(o.web) : ["BEGIN:VCARD", "VERSION:3.0", `N:${safe(last)};${safe(words.join(" "))};;;`, `FN:${safe(o.name)}`, o.org.trim() && `ORG:${safe(o.org)}`, o.role.trim() && `TITLE:${safe(o.role)}`, o.phone.trim() && `TEL:${safe(o.phone)}`, o.mail.trim() && `EMAIL:${safe(o.mail)}`, o.web.trim() && `URL:${site(o.web)}`, "END:VCARD"].filter(Boolean).join("\r\n");
    qrcode.stringToBytes = qrcode.stringToBytesFuncs["UTF-8"]; const q = qrcode(0, "M"); try { q.addData(data); q.make(); } catch { throw new Error("That’s too much for one code. Make the words shorter."); }
    const n = q.getModuleCount(); const s = 350 / n; const y0 = (h - 350) / 2; let d = ""; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) { let e = x; while (e + 1 < n && q.isDark(y, e + 1)) e++; d += `M${x} ${y}h${e - x + 1}v1h-${e - x + 1}z`; x = e; }
    const rows = [o.phone, o.mail, o.web.replace(/^https?:\/\//i, "")].map((x) => x.trim()).filter(Boolean); const left = 490; const top = h / 2 - ((rows.length - 1) * 56) / 2 + 10;
    return `<rect width="${w}" height="${h}" fill="#ffffff"/><rect width="${w}" height="24" fill="${o.colour}"/><path transform="translate(80 ${y0}) scale(${s})" d="${d}" fill="#000000" shape-rendering="crispEdges"/>${rows.map((r, i) => svgText(left, top + i * 56, r, { size: fit(r, 30, w - left - 40), fill: "#0e1626" })).join("")}`;
  };
  multi("business-card-maker", {
    "business-card-front": ["Front of the card", FRONT, async (o) => { const d = svg(850, 550, front(o)); return out.svg(d, "card-front", { copy: d, note: "85 x 55 mm. Keep the SVG for a print shop." }); }],
    "business-card-qr-code": ["Back, with a scan code", { ...FRONT, ...BACK }, async (o) => { const d = svg(850, 550, await back(o)); return out.svg(d, "card-back", { copy: d, note: "Scan it with your phone before you print a big batch." }); }],
    "business-card-print-sheet": ["Sheet of 10 to print", { ...FRONT, ...BACK, side: ["Print", "both", [["both", "Front and back"], ["front", "Front only"], ["back", "Back only"]]], paper: ["Paper", "a4", [["a4", "A4"], ["letter", "US Letter"]]] }, async (o) => {
      const us = o.paper === "letter"; const [pw, ph, w, h] = us ? [215.9, 279.4, 88.9, 50.8] : [210, 297, 85, 55]; const vw = Math.round(w * 10); const vh = Math.round(h * 10); const sides = []; if (o.side !== "back") sides.push(front(o, vw, vh)); if (o.side !== "front") sides.push(await back(o, vw, vh));
      const px = (pw - w * 2) / 2; const py = (ph - h * 5) / 2; let marks = ""; for (const x of [0, 1, 2]) marks += `<path d="M${px + w * x} ${py - 6}v5M${px + w * x} ${py + h * 5 + 1}v5"/>`; for (let y = 0; y < 6; y++) marks += `<path d="M${px - 6} ${py + h * y}h5M${px + w * 2 + 1} ${py + h * y}h5"/>`;
      const sheet = (c, k) => `<svg class="sheet" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${pw} ${ph}"><defs><g id="card${k}">${c}</g></defs>${Array.from({ length: 10 }, (_, i) => `<use href="#card${k}" transform="translate(${(px + (i % 2) * w).toFixed(2)} ${(py + Math.floor(i / 2) * h).toFixed(2)}) scale(0.1)"/>`).join("")}<g stroke="#000" stroke-width="0.2" fill="none">${marks}</g></svg>`;
      return out.page(`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Business cards</title><style>@page{size:${pw}mm ${ph}mm;margin:0}body{margin:0;background:#fff}.sheet{display:block;width:100%;-webkit-print-color-adjust:exact;print-color-adjust:exact}@media print{.sheet{width:${pw}mm;height:${(ph - 0.1).toFixed(1)}mm;break-after:page}.sheet:last-child{break-after:auto}}</style>${sides.map(sheet).join("")}</html>`, "business-cards.html", { stats: [["Cards on a sheet", 10], ["Card size", `${w} x ${h} mm`], ["Sheets", sides.length]], note: "Save the page, open it, and print at 100% size on thick paper. For two sides, flip on the long edge. Cut along the small marks." });
    }],
  }, { ask: "Make the" });
})();
