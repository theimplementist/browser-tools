/*!
 * Copyright (c) 2026 Vaibhav Singh Chauhan (The Open Sourced)
 * MIT + Commons Clause: use it, change it, share it, don't sell it.
 * Keep this note. Full text in LICENSE.txt
 */
(() => {
  const { el, base, canvas, blob, need } = Kit;
  const KINDS = { CODE128: ["Code 128, any text", /^[\x20-\x7e]+$/, "letters, numbers and simple signs"], EAN13: ["EAN-13, shop products", /^\d{12,13}$/, "12 or 13 digits"], EAN8: ["EAN-8, small products", /^\d{7,8}$/, "7 or 8 digits"], UPC: ["UPC-A, US and Canada", /^\d{11,12}$/, "11 or 12 digits"], CODE39: ["Code 39, labels", /^[0-9A-Z \-.$/+%]+$/, "capital letters, numbers and - . $ / + %"], ITF14: ["ITF-14, boxes", /^\d{13,14}$/, "13 or 14 digits"] };
  const check = (s) => String((10 - ([...s].reverse().reduce((a, c, i) => a + +c * (i % 2 ? 1 : 3), 0) % 10)) % 10);
  Workshop.tool("barcode-maker", {
    options: [{ id: "kind", type: "select", label: "Kind", value: "CODE128", of: Object.entries(KINDS).map(([k, v]) => [k, v[0]]) }, { id: "text", type: "area", label: "Codes, one on each line", value: "TINY-MUG-001", rows: 4 }, { id: "show", type: "toggle", label: "Print the letters below", value: true }, { id: "h", type: "range", label: "Height", min: 30, max: 200, value: 100, unit: " px" }, { id: "w", type: "range", label: "Bar width", min: 1, max: 5, value: 3, unit: " px" }, { id: "ink", type: "colour", label: "Bars", value: "#000000" }, { id: "back", type: "colour", label: "Behind", value: "#ffffff" }],
    async run(_, o, job) {
      await need("barcode"); const codes = o.text.split(/\r?\n/).map((s) => s.trim()).filter(Boolean); if (!codes.length) throw new Error("Type a code first."); if (codes.length > 200) throw new Error("Keep it to 200 codes at a time."); const [, re, says] = KINDS[o.kind]; const full = { EAN13: 13, EAN8: 8, UPC: 12, ITF14: 14 }[o.kind]; let added = 0; const files = []; const used = {};
      for (const raw of codes) {
        let t = o.kind === "CODE39" ? raw.toUpperCase() : full ? raw.replace(/[\s-]/g, "") : raw; if (!re.test(t)) throw new Error(`“${raw}” doesn’t fit. ${KINDS[o.kind][0].split(",")[0]} takes ${says}.`); if (full) { const c = check(t.slice(0, full - 1)); if (t.length === full - 1) { t += c; added++; } else if (t[full - 1] !== c) throw new Error(`The last digit of ${raw} should be ${c}. Check the number, or leave the last digit off and it’s worked out for you.`); }
        const opt = { format: o.kind, displayValue: o.show, height: o.h, width: o.w, lineColor: o.ink, background: o.back, margin: o.w * 11, fontSize: 20 }; const c = canvas(1, 1); JsBarcode(c, t, opt); const s = document.createElementNS("http://www.w3.org/2000/svg", "svg"); JsBarcode(s, t, { ...opt, xmlDoc: document }); let n = t.replace(/[^\w.-]+/g, "-"); used[n] = (used[n] || 0) + 1; if (used[n] > 1) n += `-${used[n]}`; files.push({ name: `${n}.png`, blob: await blob(c) }, { name: `${n}.svg`, blob: new Blob([new XMLSerializer().serializeToString(s)], { type: "image/svg+xml" }) }); job.check();
      }
      const pics = files.filter((f) => f.name.endsWith(".png")); return { files, quiet: true, node: el("div", { class: "codes" }, pics.slice(0, 40).map((f) => el("img", { src: URL.createObjectURL(f.blob), alt: `Barcode ${base(f.name)}` }))), stats: [["Barcodes", String(codes.length)]], note: full ? `${added ? "The last check digit was worked out for you. " : ""}To sell in shops, your number has to come from GS1. This only draws it.` : "You get each one as a PNG, and as an SVG that prints sharp at any size." };
    },
  });
})();
