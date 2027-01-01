/*!
 * Copyright (c) 2026 Vaibhav Singh Chauhan (The Open Sourced)
 * MIT + Commons Clause: use it, change it, share it, don't sell it.
 * Keep this note. Full text in LICENSE.txt
 */
(() => {
  const { rename, bytes, many, newPdf, savePdf, blob, need, pageShot, typist } = Kit; const text = (u) => { let s = ""; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return s; };
  const solid = async (d) => { const n = d.getPageCount(); if (!n) throw new Error("empty"); for (const p of d.getPages()) { p.getSize(); p.node.Contents(); } const b = await d.save(); const again = await PDFLib.PDFDocument.load(b); if (again.getPageCount() !== n) throw new Error("lost"); return { b, n }; };
  // Finds every object in the file by eye, for when the index at the end is missing or wrong.
  const salvage = async (u) => {
    const s = text(u); const objs = new Map(); const re = /(?:^|[\s>])(\d{1,7})\s+(\d{1,5})\s+obj\b/g; let m; while ((m = re.exec(s))) { const from = m.index + m[0].search(/\d/); let end = s.indexOf("endobj", re.lastIndex); const next = s.slice(re.lastIndex, end < 0 ? undefined : end).search(/[\r\n]\d{1,7}\s+\d{1,5}\s+obj\b/); if (end < 0 || (next >= 0 && !/stream/.test(s.slice(re.lastIndex, re.lastIndex + next)))) end = next >= 0 ? re.lastIndex + next : s.length; const body = s.slice(from, end).trimEnd(); if (/stream\r?\n/.test(body) && !/endstream\s*$/.test(body)) continue; objs.set(+m[1], `${body}\nendobj\n`); re.lastIndex = Math.max(re.lastIndex, end); } if (!objs.size) throw new Error("none"); if (/\/Encrypt\s+\d+\s+\d+\s+R/.test(s)) throw new Error("locked");
    const top = Math.max(...objs.keys()) + 1; let extra = ""; let root = [...objs].filter(([, b]) => /\/Type\s*\/Catalog\b/.test(b)).pop()?.[0]; if (!root) { const pages = [...objs].filter(([, b]) => /\/Type\s*\/Page\b(?!s)/.test(b)).map(([k]) => k); if (!pages.length && !/\/ObjStm/.test(s)) throw new Error("no pages"); if (pages.length) { extra = `${top} 0 obj\n<< /Type /Pages /Kids [${pages.map((k) => `${k} 0 R`).join(" ")}] /Count ${pages.length} >>\nendobj\n${top + 1} 0 obj\n<< /Type /Catalog /Pages ${top} 0 R >>\nendobj\n`; for (const k of pages) objs.set(k, objs.get(k).replace(/\/Parent\s+\d+\s+\d+\s+R/, `/Parent ${top} 0 R`)); root = top + 1; } } if (!root) throw new Error("no start");
    let out = "%PDF-1.7\n"; const at = []; for (const [k, b] of objs) { at.push([k, out.length]); out += b; } if (extra) { at.push([top, out.length]); at.push([top + 1, out.length + extra.indexOf(`${top + 1} 0 obj`)]); out += extra; } const xref = out.length; out += `xref\n0 1\n0000000000 65535 f \n${at.map(([k, a]) => `${k} 1\n${String(a).padStart(10, "0")} 00000 n \n`).join("")}trailer\n<< /Size ${top + 2} /Root ${root} 0 R >>\nstartxref\n${xref}\n%%EOF`; return Uint8Array.from(out, (c) => c.charCodeAt(0));
  };
  Workshop.tool("pdf-fixer", {
    sample: "pdf",
    async run(files, _, job) {
      const how = []; let count = 0; await need("pdf-lib", "pdfjs");
      const out = await job.each(files, async (f, _i, sub) => {
        const raw = await bytes(f); if (!raw.length) throw new Error(`${f.name} is empty. There’s nothing in it to fix. Get another copy.`); const all = text(raw); const start = all.indexOf("%PDF-"); const first = start > 0 ? raw.slice(start) : raw; const name = rename(f, "fixed", "pdf"); const mk = (b) => ({ name, blob: new Blob([b], { type: "application/pdf" }) }); const L = PDFLib;
        if (/^\s*(<!doctype|<html)/i.test(all.slice(0, 300))) throw new Error(`${f.name} is a web page, not a PDF. The download probably failed. Download it again.`); if (all.startsWith("PK")) throw new Error(`${f.name} is really a zip or Office file with the wrong ending.`); const seen = async (b) => { const task = pdfjsLib.getDocument({ data: b.slice(), isEvalSupported: false, stopAtErrors: false }); const d = await task.promise; return d; }; const look = await seen(first).catch((e) => { if (e.name === "PasswordException") throw new Error(`${f.name} needs a password. Take it off with PDF Locker first.`); return null; }); const want = look?.numPages || 0;
        // A page that opens but shows nothing isn't fixed, so the fix must hold as many pages as could be seen.
        const tries = [["Rebuilt", async () => solid(await L.PDFDocument.load(first, { throwOnInvalidObject: false, updateMetadata: false }))], ["Pieced back together", async () => solid(await L.PDFDocument.load(await salvage(first), { throwOnInvalidObject: false, updateMetadata: false }))]];
        for (const [label, go] of tries) { try { const r = await go(); if (r.n < want) continue; const d = await seen(r.b); const page = await d.getPage(1); await page.getOperatorList(); d.destroy(); look?.destroy(); count += r.n; how.push(label); return { ...mk(r.b), note: `${label}, ${many(r.n, "page")}` }; } catch (e) { console.info(label, e.message); } }
        if (look) { const d = await newPdf(); const t = await typist(d).ready(); let lost = 0; for (let n = 1; n <= look.numPages; n++) { sub(n / look.numPages); try { const v = (await look.getPage(n)).getViewport({ scale: 1 }); const c = await pageShot(look, n, 2.5, 3000); d.addPage([v.width, v.height]).drawImage(await d.embedJpg(await bytes(await blob(c, "image/jpeg", 0.9))), { x: 0, y: 0, width: v.width, height: v.height }); } catch { lost++; } } look.destroy(); if (d.getPageCount()) { count += d.getPageCount(); how.push("Photographed"); void t; return { ...(await savePdf(d, name)), note: `Saved as pictures, ${many(d.getPageCount(), "page")}${lost ? `, ${many(lost, "page")} lost` : ""}` }; } }
        throw new Error(`${f.name} is too damaged to fix. If the download was cut short, the missing part isn’t in the file. Download it again, or ask for another copy.`);
      });
      const pics = how.includes("Photographed"); return { files: out, stats: [["Pages saved", String(count)], ["How", [...new Set(how)].join(", ")]], note: `${pics ? "Some pages could only be saved as pictures. Run those through Scan Reader to get the words back. " : ""}Look through every page. A fix can only bring back what is still in the file.` };
    },
  });
})();
