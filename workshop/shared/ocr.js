/*!
 * Copyright (c) 2026 Vaibhav Singh Chauhan (The Open Sourced)
 * MIT + Commons Clause: use it, change it, share it, don't sell it.
 * Keep this note. Full text in LICENSE.txt
 */
// Reads the words in a picture with Tesseract, on this computer. It runs to one side, so the page doesn't freeze.
(() => {
  let worker = null; let ready = null; let count = 0; const waits = new Map();
  const code = () => {
    let api; let M;
    self.onmessage = async ({ data: q }) => {
      try {
        if (q.start) { M = await Core({ print() {}, printErr() {} }); M.FS.writeFile("/eng.traineddata", q.data); api = new M.TessBaseAPI(); if (api.Init("/", "eng", 1)) throw new Error("no start"); self.postMessage({ id: q.id }); return; }
        M.FS.writeFile("/input", q.png); api.SetPageSegMode(q.mode); if (api.SetImageFile(1, 0)) throw new Error("no picture"); api.SetSourceResolution(q.dpi); api.Recognize(null); const tsv = api.GetTSVText(0); const text = api.GetUTF8Text(); api.Clear(); self.postMessage({ id: q.id, tsv, text });
      } catch (e) { self.postMessage({ id: q.id, error: String(e?.message || e) }); }
    };
  };
  const ask = (m, move) => new Promise((ok, no) => { const id = ++count; waits.set(id, [ok, no]); worker.postMessage({ ...m, id }, move); });
  const stop = () => { worker?.terminate(); worker = null; ready = null; for (const [, no] of waits.values()) no(new Error("The reading stopped before it was done. Try again.")); waits.clear(); };
  const start = () => (ready ||= (async () => {
    await Kit.need("ocr", "fflate");
    // The engine is handed over as text, so this also works from a folder on your computer.
    worker = new Worker(URL.createObjectURL(new Blob([`var _scriptDir = "";\nvar Core = ${window.TesseractCore.toString()};\n(${code.toString()})();`], { type: "text/javascript" })));
    worker.onmessage = ({ data }) => { const w = waits.get(data.id); if (!w) return; waits.delete(data.id); if (data.error) w[1](new Error("The reader couldn’t get going in this browser. Try the latest Chrome, Edge, Firefox or Safari.")); else w[0](data); }; worker.onerror = () => stop();
    const raw = Uint8Array.from(atob(window.OcrEnglish), (c) => c.charCodeAt(0)); const data = fflate.gunzipSync(raw); await ask({ start: true, data }, [data.buffer]);
  })().catch((e) => { stop(); throw e; }));
  // Gives { text, words, lines }. Places are fractions of the picture, measured from its top left corner.
  const read = async (c, { mode = 3, dpi = 300 } = {}) => {
    await start(); const png = await Kit.bytes(await Kit.blob(c)); const r = await ask({ png, mode: String(mode), dpi }, [png.buffer]); const words = []; const lines = [];
    for (const row of r.tsv.split("\n")) { const [level, , block, par, line, , x, y, w, h, sure, ...t] = row.split("\t"); if (+level !== 5) continue; const text = t.join("\t").trim(); if (!text || +sure < 20) continue; const q = { t: text, x: x / c.width, y: y / c.height, w: w / c.width, h: h / c.height, sure: +sure, line: `${block}.${par}.${line}`, para: `${block}.${par}` }; words.push(q); const last = lines[lines.length - 1]; if (last && last.id === q.line) { last.words.push(q); last.t += ` ${text}`; const X = Math.max(last.x + last.w, q.x + q.w); const Y = Math.max(last.y + last.h, q.y + q.h); last.x = Math.min(last.x, q.x); last.y = Math.min(last.y, q.y); last.w = X - last.x; last.h = Y - last.y; } else lines.push({ id: q.line, para: q.para, t: text, x: q.x, y: q.y, w: q.w, h: q.h, words: [q] }); }
    return { text: lines.map((l, i) => (i && lines[i - 1].para !== l.para ? `\n${l.t}` : l.t)).join("\n"), words, lines, sure: words.length ? words.reduce((a, q) => a + q.sure, 0) / words.length : 0 };
  };
  Kit.ocr = { read, stop };
})();
