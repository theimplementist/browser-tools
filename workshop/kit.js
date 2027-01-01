/*!
 * Copyright (c) 2026 Vaibhav Singh Chauhan (The Open Sourced)
 * MIT + Commons Clause: use it, change it, share it, don't sell it.
 * Keep this note. Full text in LICENSE.txt
 */
// The kit: small helpers every tool shares. Nothing in here talks to a server.
(() => {
  const ROOT = document.body.dataset.root || "";
  const LIBS = {
    "pdf-lib": ["pdf-lib.min.js"], pdfjs: ["pdf.min.js"], fflate: ["fflate.js"], mp4: ["mp4-muxer.js"], gifenc: ["gifenc.js"],
    qrcode: ["qrcode.js"], jsqr: ["jsQR.js"], marked: ["marked.umd.js"], barcode: ["JsBarcode.all.min.js"], upng: ["pako.min.js", "UPNG.js"], yaml: ["js-yaml.js"], sql: ["sql-wasm-inline.js"],
    // Ours, but only some tools want them, so they load when asked for.
    reader: ["pdf.min.js", "shared/reader.js"], paper: ["shared/paper.js"], ocr: ["ocr/tesseract-core-simd-lstm.wasm.js", "ocr/eng.js", "shared/ocr.js"], peer: ["shared/peer.js"], hand: [], talk: ["shared/talk.js"],
    asr: ["shared/asr.js"], "asr-engine": ["asr/engine.js", "asr/helpers.js"], "asr-guess": ["asr/guess.js"],
  };
  const home = (f) => (f.startsWith("shared/") ? `workshop/${f}` : `workshop/vendor/${f}`);
  const loaded = {};
  const script = (src) => (loaded[src] ||= new Promise((ok, no) => {
    const s = document.createElement("script");
    s.src = src;
    s.onload = ok;
    s.onerror = () => { delete loaded[src]; s.remove(); no(new Error("Part of this tool didn’t load. Refresh the page and try again.")); };
    document.head.append(s);
  }));
  const need = async (...names) => { for (const n of names) for (const f of LIBS[n]) await script(ROOT + home(f)); };
  // Lets one tool run another tool's work, without its page.
  const borrow = async (id) => { if (!Workshop.specs[id]) await script(`${ROOT}tools/${id}/tool.js`); const s = Workshop.specs[id]; return { ...s, defaults: () => Object.fromEntries((s.options || []).map((p) => [p.id, typeof p.value === "function" ? p.value() : p.value])) }; };

  const el = (tag, props = {}, ...kids) => {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(props)) {
      if (v == null || v === false) continue;
      if (k === "class") e.className = v;
      else if (k === "style") e.style.cssText = v;
      else if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
      else if (k in e && !k.includes("-") && typeof v !== "string") e[k] = v;
      else e.setAttribute(k, v === true ? "" : v);
    }
    e.append(...kids.flat().filter((x) => x != null && x !== false));
    return e;
  };
  const pause = (ms = 0) => new Promise((r) => setTimeout(r, ms));
  const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
  const size = (b) => (b < 1000 ? `${b} B` : b < 1e6 ? `${(b / 1e3).toFixed(b < 1e4 ? 1 : 0)} KB` : b < 1e9 ? `${(b / 1e6).toFixed(b < 1e7 ? 2 : 1)} MB` : `${(b / 1e9).toFixed(2)} GB`);
  const clock = (s) => { const m = Math.floor(s / 60); const r = s - m * 60; return `${m}:${r < 9.95 ? "0" : ""}${r.toFixed(1)}`; };
  const base = (n) => n.replace(/\.[^.\/\\]+$/, "") || "file";
  const ext = (n) => (n.match(/\.([^.\/\\]+)$/) || ["", ""])[1].toLowerCase();
  const rename = (file, tail, e) => `${base(file.name)}${tail ? `-${tail}` : ""}.${e || ext(file.name)}`;
  const many = (n, one, more = `${one}s`) => `${n.toLocaleString("en-US")} ${n === 1 ? one : more}`;
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

  /* ---- Pictures ---- */
  const TYPES = { jpg: "image/jpeg", png: "image/png", webp: "image/webp" };
  const canvas = (w, h) => {
    w = Math.max(1, Math.round(w)); h = Math.max(1, Math.round(h));
    if (w * h > 260e6 || w > 16384 || h > 16384) throw new Error(`${w} by ${h} pixels is more than a browser can draw. Try a smaller size.`);
    return Object.assign(document.createElement("canvas"), { width: w, height: h });
  };
  const pen = (c) => { const x = c.getContext("2d", { willReadFrequently: true }); x.imageSmoothingQuality = "high"; return x; };
  const picture = (blob) => new Promise((ok, no) => {
    const url = URL.createObjectURL(blob);
    const i = new Image();
    i.onload = async () => {
      // An SVG with no size of its own still needs one to be drawn.
      if (!i.naturalWidth) { i.width = 1024; i.height = 1024; }
      i.w = i.naturalWidth || 1024; i.h = i.naturalHeight || 1024;
      ok(i);
    };
    i.onerror = () => { URL.revokeObjectURL(url); no(new Error(`Your browser can’t open ${blob.name || "this picture"}. ${/hei[cf]/i.test(blob.name || "") ? "iPhone HEIC photos only open in Safari. Send it to yourself as a JPG." : "It may be damaged, or not a picture at all."}`)); };
    i.src = url;
  });
  const draw = (src, w = src.w || src.width, h = src.h || src.height) => { const c = canvas(w, h); pen(c).drawImage(src, 0, 0, c.width, c.height); return c; };
  const blob = (c, type = "image/png", q) => new Promise((ok, no) => c.toBlob((b) => (!b ? no(new Error("The browser ran out of room making that picture. Try a smaller size.")) : b.type !== type ? no(new Error(`This browser can’t save ${type.split("/")[1].toUpperCase()} pictures. Pick another format.`)) : ok(b)), type, q));
  const flat = (c, colour = "#fff") => { const o = canvas(c.width, c.height); const x = pen(o); x.fillStyle = colour; x.fillRect(0, 0, o.width, o.height); x.drawImage(c, 0, 0); return o; };
  // Save in the format it came in, or PNG when a browser can't write that one.
  const save = async (c, name, type, q = 0.92) => {
    let e = type || ({ jpeg: "jpg", jpg: "jpg", webp: "webp" }[ext(name)] || "png");
    const b = await blob(e === "jpg" ? flat(c) : c, TYPES[e], q);
    return { name: `${base(name)}.${e}`, blob: b };
  };

  /* ---- PDFs ---- */
  const bytes = async (f) => new Uint8Array(await f.arrayBuffer());
  const pdfTrouble = (e, f) => {
    if (/password|encrypt/i.test(`${e.name} ${e.message}`)) return new Error(`${f.name} is locked with a password. Open it in PDF Locker first and take the password off.`);
    return new Error(`${f.name} doesn’t open as a PDF. It may be damaged.`);
  };
  const pdf = async (f, opts = {}) => {
    await need("pdf-lib");
    let d;
    try { d = await PDFLib.PDFDocument.load(await bytes(f), { updateMetadata: false, ...opts }); d.getPageCount(); } catch (e) { throw opts.raw ? e : pdfTrouble(e, f); }
    return d;
  };
  const newPdf = async () => { await need("pdf-lib"); return PDFLib.PDFDocument.create(); };
  const savePdf = async (d, name) => ({ name, blob: new Blob([await d.save()], { type: "application/pdf" }) });
  const pdfView = async (f, password) => {
    await need("pdfjs");
    pdfjsLib.GlobalWorkerOptions.workerSrc = `${ROOT}workshop/vendor/pdf.worker.min.js`;
    try {
      return await pdfjsLib.getDocument({ data: await bytes(f), password, isEvalSupported: false, cMapUrl: `${ROOT}workshop/vendor/cmaps/`, cMapPacked: true, verbosity: 0 }).promise;
    } catch (e) { throw password !== undefined ? e : pdfTrouble(e, f); }
  };
  const pageShot = async (doc, n, scale = 1, maxSide) => {
    const page = await doc.getPage(n);
    let v = page.getViewport({ scale });
    if (maxSide) v = page.getViewport({ scale: scale * Math.min(1, maxSide / Math.max(v.width, v.height)) });
    const c = canvas(v.width, v.height);
    const x = pen(c);
    x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height);
    await page.render({ canvasContext: x, viewport: v, intent: "print" }).promise;
    return c;
  };
  // "1-3, 7, last" becomes [0, 1, 2, 6, 9]
  const pages = (text, count) => {
    const out = [];
    for (const bit of String(text).toLowerCase().replace(/last|end/g, count).split(/[,;\s]+(?![-–])/).filter(Boolean)) {
      const m = bit.match(/^(\d+)(?:[-–](\d+)?)?$/);
      if (!m) throw new Error(`“${bit}” isn’t a page. Write pages like 1-3, 7, last.`);
      const a = +m[1]; const b = m[2] ? +m[2] : /[-–]/.test(bit) ? count : a;
      if (a < 1 || b < 1 || a > count || b > count) throw new Error(`This PDF has ${many(count, "page")}, so “${bit}” isn’t in it.`);
      for (let i = a; a <= b ? i <= b : i >= b; i += a <= b ? 1 : -1) out.push(i - 1);
    }
    return out;
  };

  /* ---- Writing on PDFs ---- */
  // Pages can be turned or cropped. This gives a page's size as you see it, and turns "as you see it" points into real ones.
  const upright = (page) => {
    const a = ((page.getRotation().angle % 360) + 360) % 360; const b = page.getCropBox(); const { width: W, height: H } = b; const odd = a % 180 === 90;
    const at = (x, y) => { const [p, q] = a === 90 ? [W - y, x] : a === 180 ? [W - x, H - y] : a === 270 ? [y, H - x] : [x, y]; return { x: p + b.x, y: q + b.y }; };
    return { w: odd ? H : W, h: odd ? W : H, at, turn: a };
  };
  const ink = (h) => PDFLib.rgb(...[1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255));
  // Writes real text where the built-in PDF letters allow it. Other alphabets and emoji are drawn as sharp pictures instead.
  const typist = (doc) => {
    const names = { sans: ["Helvetica", "HelveticaBold", "HelveticaOblique", "HelveticaBoldOblique"], serif: ["TimesRoman", "TimesRomanBold", "TimesRomanItalic", "TimesRomanBoldItalic"], mono: ["Courier", "CourierBold", "CourierOblique", "CourierBoldOblique"] };
    const css = { sans: "Arial, sans-serif", serif: "'Times New Roman', serif", mono: "'Courier New', monospace" }; const got = {}; const pics = new Map(); const probe = pen(canvas(1, 1)); let drawn = 0;
    const face = (o) => got[names[o.font || "sans"][(o.bold ? 1 : 0) + (o.italic ? 2 : 0)]];
    const look = (o, s) => `${o.italic ? "italic " : ""}${o.bold ? 700 : 400} ${s}px ${css[o.font || "sans"]}`;
    const plain = (t, o) => { try { face(o).encodeText(t); return true; } catch { return false; } };
    return {
      async ready() { for (const l of Object.values(names)) for (const n of l) got[n] = await doc.embedFont(PDFLib.StandardFonts[n]); return this; },
      get drawn() { return drawn; },
      width(t, o) { if (plain(t, o)) return face(o).widthOfTextAtSize(t, o.size); probe.font = look(o, 100); return (probe.measureText(t).width * o.size) / 100; },
      // x and y are the start of the line, as you see the page, measured from its bottom left corner.
      async line(page, t, o) {
        if (!t) return; const u = upright(page); const { x, y } = u.at(o.x, o.y); const rotate = PDFLib.degrees(u.turn + (o.angle || 0)); const opacity = o.opacity ?? 1;
        if (plain(t, o)) return page.drawText(t, { x, y, size: o.size, font: face(o), color: ink(o.colour || "#0e1626"), rotate, opacity });
        drawn++; const s = Math.min(o.size * 5, 400); const k = o.size / s; const id = [t, look(o, s), o.colour].join("|"); probe.font = look(o, s); const w = probe.measureText(t).width; const low = s * 0.32;
        if (!pics.has(id)) { const c = canvas(w + 4, s * 1.4); const p = pen(c); p.font = look(o, s); p.fillStyle = o.colour || "#0e1626"; p.textBaseline = "alphabetic"; p.fillText(t, 2, s * 1.08); pics.set(id, await doc.embedPng(await bytes(await blob(c)))); }
        const a = ((u.turn + (o.angle || 0)) * Math.PI) / 180; page.drawImage(pics.get(id), { x: x + Math.sin(a) * low * k, y: y - Math.cos(a) * low * k, width: (w + 4) * k, height: s * 1.4 * k, rotate, opacity });
      },
      wrap(t, max, o) {
        const out = [];
        for (const para of t.split("\n")) {
          let line = "";
          for (let w of para.split(" ")) {
            const next = line ? `${line} ${w}` : w; if (this.width(next, o) <= max) { line = next; continue; }
            if (line) out.push(line);
            while (this.width(w, o) > max && w.length > 1) { let n = w.length - 1; while (n > 1 && this.width(w.slice(0, n), o) > max) n--; out.push(w.slice(0, n)); w = w.slice(n); }
            line = w;
          }
          out.push(line);
        }
        return out;
      },
    };
  };
  // A picture file, ready to draw on a PDF page.
  const embed = async (doc, f) => {
    const u = await bytes(f); const tag = String.fromCharCode(...u.subarray(0, 400)); const i = await picture(f);
    if (u[0] === 0xff && u[1] === 0xd8 && !tag.includes("Exif") && !tag.includes("Adobe")) { try { return await doc.embedJpg(u); } catch { /* an odd JPG: redraw it below */ } }
    const c = draw(i); const jpg = u[0] === 0xff && u[1] === 0xd8;
    return jpg ? doc.embedJpg(await bytes(await blob(c, "image/jpeg", 0.93))) : doc.embedPng(await bytes(await blob(c)));
  };
  // Back and next buttons for a PDF. show(n) draws page n.
  const pager = (count, show) => {
    let n = 1; const text = el("span", { role: "status" }); const go = (to) => { n = clamp(to, 1, count); text.textContent = `Page ${n} of ${count}`; a.disabled = n === 1; b.disabled = n === count; show(n); };
    const a = el("button", { class: "btn btn-quiet", type: "button", onclick: () => go(n - 1) }, "Back"); const b = el("button", { class: "btn btn-quiet", type: "button", onclick: () => go(n + 1) }, "Next");
    const node = el("div", { class: "edit-bar" }, count > 1 ? [a, text, b] : []); return { node, go, get n() { return n; } };
  };

  /* ---- Cards you can put in order, by dragging or with the arrows ---- */
  const cards = (list, { face, label, acts = () => [], onchange = () => {}, noun = "page" }) => {
    const node = el("ul", { class: "pages" }); let from = -1;
    const shift = (a, b, focus) => { if (b < 0 || b >= list.length || a === b) return; const [x] = list.splice(a, 1); list.splice(b, 0, x); paint(); onchange(list); if (focus) node.children[b]?.querySelector(focus)?.focus(); };
    const paint = () => node.replaceChildren(...list.map((x, i) => {
      const li = el("li", { class: "page", draggable: "true" }, face(x, i), el("span", { class: "page-n" }, label(x, i)), el("div", { class: "page-acts" },
        el("button", { type: "button", class: "go-l", "aria-label": `Move ${noun} ${i + 1} back`, disabled: i === 0, onclick: () => shift(i, i - 1, ".go-l") }, "←"), acts(x, i, paint), el("button", { type: "button", class: "go-r", "aria-label": `Move ${noun} ${i + 1} on`, disabled: i === list.length - 1, onclick: () => shift(i, i + 1, ".go-r") }, "→")));
      li.addEventListener("dragstart", (e) => { from = i; e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", ""); li.classList.add("held"); }); li.addEventListener("dragend", () => { from = -1; li.classList.remove("held"); });
      li.addEventListener("dragover", (e) => { if (from >= 0) { e.preventDefault(); li.classList.add("over"); } }); li.addEventListener("dragleave", () => li.classList.remove("over")); li.addEventListener("drop", (e) => { if (from >= 0) { e.preventDefault(); e.stopPropagation(); shift(from, i); } });
      return li;
    }));
    paint(); return { node, paint, list };
  };
  // The same, for a pile of files. Changing the order runs the tool again.
  const faces = new WeakMap();
  const order = (files, job) => {
    if (files.length < 2) return "";
    const face = (f) => { if (!faces.has(f)) { const c = /^image\//.test(f.type) ? el("img", { src: URL.createObjectURL(f), alt: "" }) : el("span", { class: "sheet" }, ext(f.name)); faces.set(f, c); } return faces.get(f); };
    return el("details", { class: "order", open: true }, el("summary", {}, "Change the order"), cards(files, { face, label: (f) => (f.name.length > 22 ? `${f.name.slice(0, 12)}…${f.name.slice(-8)}` : f.name), noun: "file", onchange: () => job.rerun(), acts: (f, i) => el("button", { type: "button", "aria-label": `Take out ${f.name}`, onclick: () => { files.splice(i, 1); job.rerun(); } }, "×") }).node);
  };

  /* ---- Sound and video ---- */
  const audio = async (f) => {
    const raw = await f.arrayBuffer();
    try { return await new OfflineAudioContext(2, 1, 48000).decodeAudioData(raw); } catch { throw new Error(`There’s no sound your browser can read in ${f.name}.`); }
  };
  const sound = (channels, length, rate) => new AudioBuffer({ numberOfChannels: channels, length: Math.max(1, Math.round(length)), sampleRate: rate });
  const wav = (b) => {
    const ch = b.numberOfChannels; const n = b.length; const v = new DataView(new ArrayBuffer(44 + n * ch * 2));
    const put = (at, s) => [...s].forEach((c, i) => v.setUint8(at + i, c.charCodeAt(0)));
    put(0, "RIFF"); v.setUint32(4, 36 + n * ch * 2, true); put(8, "WAVEfmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, ch, true);
    v.setUint32(24, b.sampleRate, true); v.setUint32(28, b.sampleRate * ch * 2, true); v.setUint16(32, ch * 2, true); v.setUint16(34, 16, true); put(36, "data"); v.setUint32(40, n * ch * 2, true);
    const data = Array.from({ length: ch }, (_, c) => b.getChannelData(c));
    for (let i = 0, at = 44; i < n; i++) for (let c = 0; c < ch; c++, at += 2) { const s = clamp(data[c][i], -1, 1); v.setInt16(at, s < 0 ? s * 32768 : s * 32767, true); }
    return new Blob([v], { type: "audio/wav" });
  };
  const resample = async (b, rate, channels = Math.min(2, b.numberOfChannels)) => {
    if (b.sampleRate === rate && b.numberOfChannels === channels) return b;
    const o = new OfflineAudioContext(channels, Math.max(1, Math.ceil(b.duration * rate)), rate);
    const s = o.createBufferSource(); s.buffer = b; s.connect(o.destination); s.start();
    return o.startRendering();
  };
  const canAac = async () => { try { return (await AudioEncoder.isConfigSupported({ codec: "mp4a.40.2", sampleRate: 48000, numberOfChannels: 2, bitrate: 128000 })).supported; } catch { return false; } };
  const encodeSound = async (b, muxer, bitrate, job) => {
    let bad;
    const enc = new AudioEncoder({ output: (c, m) => muxer.addAudioChunk(c, m), error: (e) => { bad = e; } });
    enc.configure({ codec: "mp4a.40.2", sampleRate: b.sampleRate, numberOfChannels: b.numberOfChannels, bitrate });
    const step = 4096; const ch = b.numberOfChannels;
    for (let i = 0; i < b.length; i += step) {
      if (bad) throw bad;
      const n = Math.min(step, b.length - i); const d = new Float32Array(n * ch);
      for (let c = 0; c < ch; c++) d.set(b.getChannelData(c).subarray(i, i + n), c * n);
      const a = new AudioData({ format: "f32-planar", sampleRate: b.sampleRate, numberOfFrames: n, numberOfChannels: ch, timestamp: Math.round((i / b.sampleRate) * 1e6), data: d });
      enc.encode(a); a.close();
      if (enc.encodeQueueSize > 40) { await pause(1); job?.check(); }
    }
    await enc.flush(); enc.close();
    if (bad) throw bad;
  };
  const m4a = async (b, bitrate = 160000, job) => {
    if (!(await canAac())) throw new Error("This browser can’t make M4A files. Pick WAV, or use Chrome or Edge.");
    await need("mp4");
    b = await resample(b, 48000);
    const target = new Mp4Muxer.ArrayBufferTarget();
    const mux = new Mp4Muxer.Muxer({ target, fastStart: "in-memory", audio: { codec: "aac", sampleRate: 48000, numberOfChannels: b.numberOfChannels } });
    await encodeSound(b, mux, bitrate, job);
    mux.finalize();
    return new Blob([target.buffer], { type: "audio/mp4" });
  };
  const saveSound = async (b, name, format, job) => (format === "m4a" ? { name: `${base(name)}.m4a`, blob: await m4a(b, 160000, job) } : { name: `${base(name)}.wav`, blob: wav(b) });
  const video = (f) => new Promise((ok, no) => {
    const v = document.createElement("video");
    v.muted = true; v.playsInline = true; v.preload = "auto";
    v.onloadeddata = async () => {
      if (!v.videoWidth) return no(new Error(`${f.name} has no picture your browser can read.`));
      // Recordings made in a browser don't know their own length until you ask for the end.
      if (!isFinite(v.duration)) { v.currentTime = 1e7; await new Promise((r) => { v.ondurationchange = () => isFinite(v.duration) && r(); setTimeout(r, 4000); }); v.currentTime = 0; }
      ok(v);
    };
    v.onerror = () => no(new Error(`Your browser can’t play ${f.name}. MP4 and WebM usually work.`));
    v.src = URL.createObjectURL(f);
  });
  const seek = (v, t) => new Promise((ok) => {
    const to = clamp(t, 0, Math.max(0, v.duration - 0.001));
    if (Math.abs(v.currentTime - to) < 1e-4 && v.readyState >= 2) return ok();
    const done = () => { clearTimeout(late); v.removeEventListener("seeked", done); ok(); };
    const late = setTimeout(done, 3000);
    v.addEventListener("seeked", done); v.currentTime = to;
  });
  // Redraw a video frame by frame into a new MP4. paint(ctx, video, w, h) draws one frame.
  const film = async (v, { w, h, from = 0, to = v.duration, speed = 1, fps = 30, bitrate, paint, sound: track, job }) => {
    if (!window.VideoEncoder) throw new Error("This browser can’t make videos yet. Use a recent Chrome, Edge or Safari.");
    await need("mp4");
    w = Math.max(2, Math.round(w / 2) * 2); h = Math.max(2, Math.round(h / 2) * 2);
    bitrate ||= clamp(w * h * fps * 0.1, 3e5, 2e7);
    let config;
    for (const codec of ["avc1.640033", "avc1.64002a", "avc1.4d0033", "avc1.42001f"]) {
      const c = { codec, width: w, height: h, bitrate: Math.round(bitrate), framerate: fps };
      if ((await VideoEncoder.isConfigSupported(c).catch(() => ({}))).supported) { config = c; break; }
    }
    if (!config) throw new Error(`Your browser can’t make an MP4 at ${w} by ${h}. Try a smaller size.`);
    if (track && !(await canAac())) throw new Error("This browser can’t add sound to an MP4. Switch the sound off, or use Chrome or Edge.");
    if (track) track = await resample(track, 48000);
    const target = new Mp4Muxer.ArrayBufferTarget();
    const mux = new Mp4Muxer.Muxer({ target, fastStart: "in-memory", video: { codec: "avc", width: w, height: h, frameRate: fps }, ...(track && { audio: { codec: "aac", sampleRate: 48000, numberOfChannels: track.numberOfChannels } }) });
    let bad;
    const enc = new VideoEncoder({ output: (c, m) => mux.addVideoChunk(c, m), error: (e) => { bad = e; } });
    enc.configure(config);
    const c = canvas(w, h); const x = c.getContext("2d"); x.imageSmoothingQuality = "high";
    const total = Math.max(1, Math.round(((to - from) / speed) * fps));
    try {
      for (let i = 0; i < total; i++) {
        job?.check();
        if (bad) throw bad;
        await seek(v, from + ((i + 0.5) / fps) * speed);
        x.setTransform(1, 0, 0, 1, 0, 0);
        paint ? paint(x, v, w, h) : x.drawImage(v, 0, 0, w, h);
        const frame = new VideoFrame(c, { timestamp: Math.round((i * 1e6) / fps), duration: Math.round(1e6 / fps) });
        enc.encode(frame, { keyFrame: i % (fps * 2) === 0 }); frame.close();
        while (enc.encodeQueueSize > 8) await pause(2);
        job?.progress((i + 1) / total * 0.95, `Frame ${i + 1} of ${total}`);
      }
      await enc.flush();
    } finally { if (enc.state !== "closed") enc.close(); }
    if (bad) throw bad;
    if (track) await encodeSound(track, mux, 128000, job);
    mux.finalize();
    return new Blob([target.buffer], { type: "video/mp4" });
  };
  const cutSound = (b, from, to) => {
    const a = Math.round(from * b.sampleRate); const n = Math.max(1, Math.min(b.length, Math.round(to * b.sampleRate)) - a);
    const o = sound(b.numberOfChannels, n, b.sampleRate);
    for (let c = 0; c < b.numberOfChannels; c++) o.copyToChannel(b.getChannelData(c).subarray(a, a + n), c);
    return o;
  };
  // Change speed without changing pitch: overlap short slices, lined up where they match best.
  const stretch = (b, speed) => {
    if (Math.abs(speed - 1) < 0.005) return b;
    const sr = b.sampleRate; const win = Math.round(sr * 0.06); const hop = win >> 1; const hunt = Math.round(sr * 0.012);
    const n = Math.round(b.length / speed); const out = sound(b.numberOfChannels, n, sr); const lead = b.getChannelData(0);
    const spots = []; let last = 0;
    for (let at = 0; at < n; at += hop) {
      let pos = Math.round(at * speed);
      if (at) {
        const ideal = last + hop; let best = -Infinity; let pick = pos;
        for (let d = -hunt; d <= hunt; d += 4) {
          const p = pos + d; if (p < 0 || p + hop >= b.length || ideal + hop >= b.length) continue;
          let s = 0; for (let i = 0; i < hop; i += 8) s += lead[p + i] * lead[ideal + i];
          if (s > best) { best = s; pick = p; }
        }
        pos = pick;
      }
      spots.push([at, pos]); last = pos;
    }
    for (let c = 0; c < b.numberOfChannels; c++) {
      const src = b.getChannelData(c); const dst = out.getChannelData(c);
      for (const [at, pos] of spots) for (let i = 0; i < win && at + i < n; i++) {
        const g = at === 0 && i < hop ? 1 : 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / win);
        dst[at + i] += (src[pos + i] || 0) * g;
      }
    }
    return out;
  };

  /* ---- Files ---- */
  const zip = async (files) => {
    await need("fflate");
    const box = {}; const used = new Set();
    for (const f of files) {
      let n = f.name; for (let i = 2; used.has(n); i++) n = `${base(f.name)} (${i})${ext(f.name) ? `.${ext(f.name)}` : ""}`;
      used.add(n); box[n] = [await bytes(f.blob), { level: /\.(jpe?g|png|webp|zip|mp4|m4a|gif|pdf)$/i.test(n) ? 0 : 6 }];
    }
    return new Promise((ok, no) => fflate.zip(box, (e, d) => (e ? no(e) : ok(new Blob([d], { type: "application/zip" })))));
  };
  const get = (blob, name) => {
    const a = el("a", { href: URL.createObjectURL(blob), download: name });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  };
  const table = {
    guess: (t) => { const line = t.split(/\r?\n/, 1)[0]; return [",", "\t", ";", "|"].map((d) => [line.split(d).length, d]).sort((a, b) => b[0] - a[0])[0][1]; },
    read: (t, d = table.guess(t)) => {
      const rows = []; let row = []; let cell = ""; let q = false; t = t.replace(/^\uFEFF/, "");
      for (let i = 0; i < t.length; i++) {
        const c = t[i];
        if (q) { if (c === '"') { if (t[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; }
        else if (c === '"' && cell === "") q = true;
        else if (c === d) { row.push(cell); cell = ""; }
        else if (c === "\n" || c === "\r") { if (c === "\r" && t[i + 1] === "\n") i++; row.push(cell); rows.push(row); row = []; cell = ""; }
        else cell += c;
      }
      if (cell !== "" || row.length) { row.push(cell); rows.push(row); }
      return rows.filter((r) => r.length > 1 || r[0] !== "");
    },
    write: (rows, d = ",") => rows.map((r) => r.map((c) => { c = c == null ? "" : String(c); return c.includes(d) || /["\r\n]/.test(c) ? `"${c.replace(/"/g, '""')}"` : c; }).join(d)).join("\r\n"),
  };
  const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
  const random = (n) => { const lim = Math.floor(2 ** 32 / n) * n; const a = new Uint32Array(1); do crypto.getRandomValues(a); while (a[0] >= lim); return a[0] % n; };

  // Turns a web page into Markdown. Nothing in the page runs, because it is only read, never shown.
  const toMd = (html) => {
    const d = typeof html === "string" ? new DOMParser().parseFromString(html, "text/html") : html; d.querySelectorAll("script, style, noscript, template, head, iframe, svg, button, select, textarea").forEach((e) => e.remove());
    const safe = (t) => t.replace(/([\\`*_[\]])/g, "\\$1").replace(/<(?=[a-z/!])/gi, "\\<"); const wrapIn = (t, m) => t.replace(/^(\s*)([\s\S]*?)(\s*)$/, (_, a, b, c) => (b ? `${a}${m}${b}${m}${c}` : a + c)); const squash = (t) => t.replace(/[ \t\r\n]+/g, " "); const BLOCK = /^(P|DIV|SECTION|ARTICLE|MAIN|HEADER|FOOTER|NAV|ASIDE|H[1-6]|UL|OL|DL|DT|DD|PRE|BLOCKQUOTE|TABLE|HR|FIGURE|FIGCAPTION|FORM|ADDRESS|DETAILS|SUMMARY|FIELDSET)$/;
    const line = (n) => [...n.childNodes].map((c) => { if (c.nodeType === 3) return safe(squash(c.data)); if (c.nodeType !== 1) return ""; const t = c.tagName; if (t === "BR") return "  \n"; if (/^(STRONG|B)$/.test(t)) return wrapIn(line(c), "**"); if (/^(EM|I)$/.test(t)) return wrapIn(line(c), "*"); if (/^(DEL|S|STRIKE)$/.test(t)) return wrapIn(line(c), "~~"); if (/^(CODE|KBD|SAMP|TT)$/.test(t)) { const s = squash(c.textContent); if (!s.trim()) return s; const f = "`".repeat(Math.max(0, ...(s.match(/`+/g) || []).map((x) => x.length)) + 1); return f.length > 1 ? `${f} ${s} ${f}` : f + s + f; } if (t === "A") { const s = line(c); const h = c.getAttribute("href"); return h && s.trim() && !/^\s*(javascript|vbscript|data):/i.test(h) ? wrapIn(s, "").replace(/\S[\s\S]*\S|\S/, (x) => `[${x}](${/[\s()]/.test(h) ? `<${h}>` : h})`) : s; } if (t === "IMG") { const h = c.getAttribute("src"); return h ? `![${safe(c.alt || "")}](${/[\s()]/.test(h) ? `<${h}>` : h})` : ""; } if (t === "INPUT") return c.type === "checkbox" ? (c.checked || c.hasAttribute("checked") ? "[x] " : "[ ] ") : ""; return line(c); }).join("");
    const guard = (t) => t.replace(/^(\s*)(#{1,6}\s|[-+]\s|>)/gm, "$1\\$2").replace(/^(\s*\d+)([.)]\s)/gm, "$1\\$2"); const tidy = (t) => t.replace(/ *\n */g, (x) => (/ {2}\n/.test(x) ? "  \n" : "\n")).replace(/ {2,}(?!\n| )/g, " ").trim().replace(/( {2}\n)+$/, "");
    const cell = (c) => tidy(line(c)).replace(/\s*\n/g, " ").replace(/\|/g, "\\|");
    const block = (n) => { const out = []; let run = []; const flush = () => { if (run.length) { const box = document.implementation.createHTMLDocument("").createElement("div"); box.append(...run.map((x) => x.cloneNode(true))); const t = tidy(line(box)); if (t) out.push(guard(t)); run = []; } };
      for (const c of n.childNodes) { if (c.nodeType !== 1 && c.nodeType !== 3) continue; if (c.nodeType === 3 || !(BLOCK.test(c.tagName) || c.querySelector("p,div,h1,h2,h3,h4,h5,h6,ul,ol,pre,blockquote,table"))) { run.push(c); continue; } flush(); const t = c.tagName;
        if (/^H[1-6]$/.test(t)) { const s = tidy(line(c)).replace(/\s*\n/g, " "); if (s) out.push(`${"#".repeat(+t[1])} ${s}`); } else if (t === "HR") out.push("---"); else if (t === "PRE") { const s = c.textContent.replace(/\n$/, ""); const f = "`".repeat(Math.max(2, ...(s.match(/`{3,}/g) || []).map((x) => x.length)) + 1); out.push(`${f}${(c.querySelector("code")?.className.match(/language-([\w+#-]+)/) || [])[1] || ""}\n${s}\n${f}`); }
        else if (t === "BLOCKQUOTE") { const s = block(c); if (s) out.push(s.split("\n").map((l) => (l ? `> ${l}` : ">")).join("\n")); } else if (t === "UL" || t === "OL") { let i = +(c.getAttribute("start") || 1); const items = [...c.children].filter((x) => x.tagName === "LI").map((li) => { const m = t === "OL" ? `${i++}. ` : "- "; const loose = [...li.children].filter((x) => x.tagName === "P").length > 1; const s = block(li); return m + (loose ? s : s.replace(/\n\n(?=(?:[-]|\d+\.) )/g, "\n")).replace(/\n(?=.)/g, `\n${" ".repeat(m.length)}`); }); if (items.length) out.push(items.join("\n")); }
        else if (t === "TABLE") { const rows = [...c.rows].map((r) => [...r.cells].flatMap((x) => [cell(x), ...Array(Math.max(0, Math.min(50, x.colSpan) - 1)).fill("")])); const w = Math.max(0, ...rows.map((r) => r.length)); if (w) { const full = rows.map((r) => `| ${Array.from({ length: w }, (_, i) => r[i] || "").join(" | ")} |`); full.splice(1, 0, `| ${Array(w).fill("---").join(" | ")} |`); out.push(full.join("\n")); } } else { const s = block(c); if (s) out.push(s); } }
      flush(); return out.join("\n\n"); };
    return `${block(d.body).trim()}\n`;
  };

  /* ---- Drag boxes on top of a picture. Used by crop, hide, sign and more. ---- */
  // boxes are {x, y, w, h} from 0 to 1.
  const boxes = (host, view, { list = [], one = false, fixed = false, ratio = null, look = "ink", onchange = () => {}, content } = {}) => {
    const wrap = el("div", { class: `boxes look-${look}` }, view);
    host.append(wrap);
    let live = null;
    const min = 0.012;
    const paint = () => {
      wrap.querySelectorAll(".box").forEach((b) => b.remove());
      list.forEach((b, i) => {
        const e = el("div", { class: "box", tabindex: "0", role: "group", "aria-label": `Box ${i + 1}. Arrow keys move it, Shift and arrows resize it${one ? "" : ", Delete removes it"}.` });
        const place = () => { e.style.cssText = `left:${b.x * 100}%;top:${b.y * 100}%;width:${b.w * 100}%;height:${b.h * 100}%`; };
        place();
        if (content) e.append(content(b, i));
        for (const k of ["nw", "ne", "sw", "se"]) e.append(el("i", { class: `grip ${k}`, "data-grip": k }));
        if (!one) e.append(el("button", { class: "box-x", type: "button", "aria-label": `Remove box ${i + 1}`, onclick: (v) => { v.stopPropagation(); list.splice(i, 1); paint(); onchange(list); } }, "×"));
        e.addEventListener("keydown", (v) => {
          const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[v.key];
          if (d) {
            v.preventDefault();
            if (v.shiftKey) { b.w = clamp(b.w + d[0] * 0.01, min, 1 - b.x); b.h = clamp(b.h + d[1] * 0.01, min, 1 - b.y); if (shape()) b.h = clamp(b.w / shape(), min, 1 - b.y); }
            else { b.x = clamp(b.x + d[0] * 0.01, 0, 1 - b.w); b.y = clamp(b.y + d[1] * 0.01, 0, 1 - b.h); }
            place(); onchange(list);
          } else if (!one && (v.key === "Delete" || v.key === "Backspace")) { list.splice(i, 1); paint(); onchange(list); }
        });
        wrap.append(e); e.box = b; e.place = place;
      });
    };
    // The ratio is in real pixels, so turn it into a ratio of 0 to 1 sides.
    const shape = () => (ratio ? ratio / (wrap.offsetWidth / wrap.offsetHeight) : null);
    const spot = (v) => { const r = wrap.getBoundingClientRect(); return [clamp((v.clientX - r.left) / r.width, 0, 1), clamp((v.clientY - r.top) / r.height, 0, 1)]; };
    wrap.addEventListener("pointerdown", (v) => {
      if (v.button || v.target.closest(".box-x")) return;
      const [x, y] = spot(v); const e = v.target.closest(".box"); const grip = v.target.dataset.grip;
      if (e && grip) { const b = e.box; live = { b, e, ax: grip.includes("w") ? b.x + b.w : b.x, ay: grip.includes("n") ? b.y + b.h : b.y }; }
      else if (e) live = { b: e.box, e, dx: x - e.box.x, dy: y - e.box.y, move: true };
      else if (!one && !fixed) { const b = { x, y, w: 0, h: 0 }; list.push(b); paint(); live = { b, e: wrap.lastElementChild, ax: x, ay: y, fresh: true }; }
      if (live) { v.preventDefault(); live.e.focus({ preventScroll: true }); wrap.setPointerCapture(v.pointerId); }
    });
    wrap.addEventListener("pointermove", (v) => {
      if (!live) return;
      const [x, y] = spot(v); const { b } = live;
      if (live.move) { b.x = clamp(x - live.dx, 0, 1 - b.w); b.y = clamp(y - live.dy, 0, 1 - b.h); }
      else {
        let w = Math.abs(x - live.ax); let h = Math.abs(y - live.ay); const left = x < live.ax; const up = y < live.ay; const s = shape();
        if (s) { h = w / s; const room = up ? live.ay : 1 - live.ay; if (h > room) { h = room; w = h * s; } }
        w = Math.max(w, live.fresh ? 0 : min); h = Math.max(h, live.fresh ? 0 : min);
        b.w = w; b.h = h; b.x = clamp(left ? live.ax - w : live.ax, 0, 1 - w); b.y = clamp(up ? live.ay - h : live.ay, 0, 1 - h);
      }
      live.e.place(); onchange(list, true);
    });
    const drop = () => {
      if (!live) return;
      const { b, fresh } = live; live = null;
      if (fresh && (b.w < min || b.h < min)) { list.splice(list.indexOf(b), 1); paint(); }
      onchange(list);
    };
    wrap.addEventListener("pointerup", drop); wrap.addEventListener("pointercancel", drop);
    paint();
    return {
      wrap, list, paint,
      ratio(r) {
        ratio = r; const s = shape(); const b = list[0];
        if (!s || !b) return;
        const cx = b.x + b.w / 2; const cy = b.y + b.h / 2; let w = Math.max(b.w, 0.8); let h = w / s; if (h > 0.9) { h = 0.9; w = h * s; }
        Object.assign(b, { w, h, x: clamp(cx - w / 2, 0, 1 - w), y: clamp(cy - h / 2, 0, 1 - h) }); paint(); onchange(list);
      },
    };
  };

  /* ---- A strip with two handles. Used to trim sound and video. ---- */
  const strip = (host, { duration, back, onchange = () => {}, onseek = () => {} }) => {
    const s = { from: 0, to: duration };
    const wrap = el("div", { class: "strip" }, back);
    const keep = el("div", { class: "keep" }); const head = el("i", { class: "head" });
    const grip = (k, label) => el("button", { type: "button", class: `end ${k}`, role: "slider", "aria-label": label, "aria-valuemin": "0", "aria-valuemax": duration.toFixed(1) });
    const a = grip("from", "Start"); const b = grip("to", "End");
    wrap.append(keep, head, a, b); host.append(wrap);
    const gap = Math.min(0.1, duration / 4);
    const show = () => {
      keep.style.left = `${(s.from / duration) * 100}%`; keep.style.right = `${100 - (s.to / duration) * 100}%`;
      a.style.left = keep.style.left; b.style.left = `${(s.to / duration) * 100}%`;
      a.setAttribute("aria-valuenow", s.from.toFixed(1)); a.setAttribute("aria-valuetext", clock(s.from)); b.setAttribute("aria-valuenow", s.to.toFixed(1)); b.setAttribute("aria-valuetext", clock(s.to));
    };
    const set = (k, t) => { s[k] = k === "from" ? clamp(t, 0, s.to - gap) : clamp(t, s.from + gap, duration); show(); onchange(s, k); };
    let live = null;
    const time = (v) => { const r = wrap.getBoundingClientRect(); return clamp((v.clientX - r.left) / r.width, 0, 1) * duration; };
    wrap.addEventListener("pointerdown", (v) => { live = v.target === a ? "from" : v.target === b ? "to" : "head"; wrap.setPointerCapture(v.pointerId); if (live === "head") onseek(time(v)); });
    wrap.addEventListener("pointermove", (v) => { if (live === "head") onseek(time(v)); else if (live) set(live, time(v)); });
    wrap.addEventListener("pointerup", () => { live = null; }); wrap.addEventListener("pointercancel", () => { live = null; });
    for (const [e, k] of [[a, "from"], [b, "to"]]) e.addEventListener("keydown", (v) => { const d = { ArrowLeft: -1, ArrowRight: 1, ArrowDown: -1, ArrowUp: 1 }[v.key]; if (d) { v.preventDefault(); set(k, s[k] + d * (v.shiftKey ? 1 : 0.1)); } });
    show();
    return { ...s, get from() { return s.from; }, get to() { return s.to; }, set, head: (t) => { head.style.left = `${(t / duration) * 100}%`; } };
  };
  const wave = (b, w = 1200, h = 160, colour = "#0e1626") => {
    const c = canvas(w, h); const x = pen(c); const d = b.getChannelData(0); const step = Math.max(1, Math.floor(d.length / w)); x.fillStyle = colour;
    let top = 0.05; const peaks = [];
    for (let i = 0; i < w; i += 4) { let p = 0; for (let j = i * step, e = Math.min(d.length, (i + 4) * step); j < e; j += Math.max(1, step >> 5)) p = Math.max(p, Math.abs(d[j])); peaks.push(p); top = Math.max(top, p); }
    peaks.forEach((p, i) => { const t = Math.max(2, (p / top) * h * 0.92); x.beginPath(); x.roundRect(i * 4, (h - t) / 2, 2.6, t, 1.3); x.fill(); });
    return c;
  };
  const copy = async (t) => { try { await navigator.clipboard.writeText(t); } catch { const a = el("textarea", { style: "position:fixed;opacity:0" }); a.value = t; document.body.append(a); a.select(); document.execCommand("copy"); a.remove(); } };
  // Rows of [name, value]. Click a row to copy its value.
  const list = (rows) => el("div", { class: "copy-list" }, rows.map(([k, v]) => { const s = el("span", {}, k); let t; return el("button", { type: "button", onclick: async () => { await copy(String(v)); s.textContent = "Copied"; clearTimeout(t); t = setTimeout(() => { s.textContent = k; }, 1300); } }, el("b", {}, String(v)), s); }));
  // Keeps something in this browser for a tool that needs to remember. Says false if there was no room.
  const keep = (name) => ({ read() { try { return JSON.parse(localStorage.getItem(`workshop:${name}`)); } catch { return null; } }, write(v) { try { localStorage.setItem(`workshop:${name}`, JSON.stringify(v)); return true; } catch { return false; } } });

  window.Kit = { ROOT, home, borrow, keep, copy, list, need, script, el, pause, clamp, size, clock, base, ext, rename, many, esc, TYPES, canvas, pen, picture, draw, blob, flat, save, bytes, pdf, newPdf, savePdf, pdfView, pageShot, pages, audio, sound, wav, resample, saveSound, canAac, video, seek, film, cutSound, stretch, zip, get, toMd, table, hex, random, upright, ink, typist, embed, pager, cards, order, boxes, strip, wave };
})();

// The many-jobs maker: a tool that is a list of small jobs says only what each one asks for and works out.
(() => {
  const { el, esc, canvas, pen, picture, draw, blob, table, list } = Kit;
  const COLOURS = ["#ff6b1a", "#2f7fc4", "#ffcf33", "#0e1626", "#8fc6f8", "#66748c", "#b8480a", "#7a9b2e"];
  // [label, starting value, choices or limits] becomes a full option.
  const option = (job, id, s, by = "what") => {
    const [label, value, more] = Array.isArray(s) ? s : [id, s]; const { show, ...rest } = more && !Array.isArray(more) ? more : {}; const own = (o) => Object.fromEntries(Object.entries(o).filter(([k]) => k.startsWith(`${job}_`)).map(([k, v]) => [k.slice(job.length + 1), v])); const p = { id: `${job}_${id}`, label, value, show: (o) => o[by] === job && (!show || show(own(o))) };
    if (Array.isArray(more)) return { ...p, type: "select", of: more.map((x) => (Array.isArray(x) ? x : [x, String(x)])) };
    const type = typeof value === "number" ? "number" : typeof value === "boolean" ? "toggle" : /^#[\da-f]{6}$/i.test(value) ? "colour" : /^\d{4}-\d\d-\d\d$/.test(value) ? "date" : value.includes("\n") ? "area" : "text";
    return { ...p, type, ...(type === "area" && { rows: Math.min(12, value.split("\n").length + 1) }), ...rest };
  };
  const num = (v, name = "That box") => { if (v == null || v === "" || !Number.isFinite(+v)) throw new Error(`${name} needs a number.`); return +v; };
  // Every number a job asks for is checked before the job runs, so no job can answer with nonsense.
  const answer = async (jobs, n, input, o, job, by) => {
    const [, opts, fn] = jobs[n]; const v = {};
    for (const [k, s] of Object.entries(opts)) { const p = option(n, k, s, by); if (p.type === "button") continue; let x = o[p.id]; if (!p.show(o)) { v[k] = x; continue; } if (p.type === "number") { x = num(x, p.label); if (p.min != null && x < p.min) throw new Error(`${p.label} can’t be less than ${p.min}.`); if (p.max != null && x > p.max) throw new Error(`${p.label} can’t be more than ${p.max}.`); } else if (p.type === "date" && !x) throw new Error(`${p.label} needs a date.`); v[k] = x; }
    const r = await fn(v, input, job); return typeof r === "string" ? { text: r } : r;
  };
  const multi = (id, jobs, more = {}) => {
    const names = Object.keys(jobs);
    Workshop.tool(id, {
      jobs: Object.fromEntries(names.map((n) => [n, { what: n }])),
      options: [...(names.length > 1 ? [{ id: "what", type: "select", label: more.ask || "What do you need?", value: names[0], of: names.map((n) => [n, jobs[n][0]]) }] : []), ...names.flatMap((n) => Object.entries(jobs[n][1]).map(([k, s]) => ({ ...option(n, k, s), ...(names.length < 2 && { show: undefined }) })))],
      ...more,
      async run(input, o, job) {
        const n = names.length > 1 ? o.what : names[0]; return answer(jobs, n, input, { ...o, what: n }, job, "what");
      },
    });
  };
  // Gives a tool that already works some extra jobs. Its own settings step aside while one of them is picked.
  //   by: the setting that chooses the job, if the tool has one already. main: what to call the tool's first job, if it hasn't.
  const more = (id, spec, jobs, { by = "what", main = "The usual", ask = "What do you need?", group = "More" } = {}) => {
    const names = Object.keys(jobs); const mine = (o) => Object.hasOwn(jobs, o[by]); const old = spec.options || []; const has = old.find((p) => p.id === by); const extra = names.map((n) => [n, jobs[n][0], ...(has?.of[0][2] ? [jobs[n][3]?.group || group] : [])]);
    const picker = has ? { ...has, type: "select", of: [...has.of, ...extra] } : { id: by, type: "select", label: ask, value: "main", of: [["main", main], ...extra] };
    const sample = spec.example;
    Workshop.tool(id, {
      ...spec, ...(by !== "what" && { by }), jobs: { ...Object.fromEntries(Object.entries(spec.jobs || {}).map(([n, x]) => [n, has ? x : { [by]: "main", ...x }])), ...Object.fromEntries(names.map((n) => [n, { [by]: n }])) },
      ...(sample !== undefined && { sampleFor: (n) => jobs[n]?.[3]?.example ?? (typeof sample === "function" ? sample() : sample), example: () => jobs[Workshop.now?.o?.[by]]?.[3]?.example ?? (typeof sample === "function" ? sample() : sample) }),
      options: [picker, ...old.filter((p) => p !== has).map((p) => ({ ...p, show: (o) => !mine(o) && (!p.show || p.show(o)) })), ...names.flatMap((n) => Object.entries(jobs[n][1]).map(([k, s]) => option(n, k, s, by)))],
      run: (input, o, job) => { if (mine(o)) return answer(jobs, o[by], input, o, job, by); if (spec.typed && !input?.length) return { node: el("p", { class: "note" }, "Add a picture to start."), quiet: true }; return spec.run(input, o, job); },
    });
  };
  const file = (text, name, type = "text/plain") => ({ name, blob: new Blob([text], { type }) });
  const out = {
    rows: (rows, note, more) => ({ node: list(rows.map(([k, v]) => [k, String(v)])), copy: rows.map(([k, v]) => `${k}: ${v}`).join("\n"), ...(note && { note }), ...more }),
    text: (text, name, more) => ({ text, ...(name && { files: [file(text, name)], quiet: true }), ...more }),
    grid: (head, rows) => el("div", { class: "scroll" }, el("table", { class: "grid" }, el("thead", {}, el("tr", {}, head.map((h) => el("th", { scope: "col" }, String(h))))), el("tbody", {}, rows.slice(0, 500).map((r) => el("tr", {}, r.map((c) => el("td", {}, String(c ?? "")))))))),
    table: (head, rows, more = {}) => ({ node: el("div", {}, more.above || [], out.grid(head, rows), more.below || []), copy: [head, ...rows].map((r) => r.join("\t")).join("\n"), files: [file(table.write([head, ...rows]), `${more.name || "table"}.csv`, "text/csv")], quiet: true, ...(more.stats && { stats: more.stats }), ...(more.note && { note: more.note }) }),
    art: (svg) => { const d = el("div", { class: "drawn" }); d.innerHTML = svg; return d; },
    // A drawing, kept as SVG and as a sharp PNG.
    svg: async (svg, name = "drawing", more = {}) => { const b = new Blob([svg], { type: "image/svg+xml" }); const i = await picture(b); const k = Math.min(2, 8000 / Math.max(i.w, i.h)); return { node: el("div", {}, out.art(svg), more.below || []), files: [{ name: `${name}.png`, blob: await blob(draw(i, i.w * k, i.h * k)) }, { name: `${name}.svg`, blob: b }], quiet: true, ...(more.note && { note: more.note }), ...(more.stats && { stats: more.stats }), ...(more.copy && { copy: more.copy }) }; },
    pic: async (c, name = "picture.png", more) => ({ files: [{ name, blob: await blob(c) }], ...more }),
    page: (html, name = "page.html", more) => ({ node: el("iframe", { class: "page-view", sandbox: "", title: "Preview", srcdoc: html }), copy: html, files: [file(html, name, "text/html")], quiet: true, ...more }),
  };
  // "Mug, 4, yes" on each line becomes [["Mug", "4", "yes"]].
  const lines = (t, least = 1, by = ",") => { const rows = String(t).split("\n").map((l) => l.trim()).filter(Boolean).map((l) => l.split(by).map((x) => x.trim())); if (!rows.length) throw new Error("Type at least one line."); rows.forEach((r, i) => { if (r.length < least) throw new Error(`Line ${i + 1} needs ${least} parts with “${by}” between them: “${r.join(`${by} `)}”`); }); return rows; };
  const cash = (n, d = Math.abs(n) >= 1000 || Number.isInteger(n) ? 0 : 2) => `${n < 0 ? "-" : ""}$${Math.abs(n).toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d })}`;
  const pct = (n, d = 1) => `${+(n * 100).toFixed(d)}%`; const tidy = (n, d = 2) => (+n.toFixed(d)).toLocaleString("en-US", { maximumFractionDigits: d });
  const text = (x, y, s, o = {}) => `<text x="${x}" y="${y}" font-family="Arial, sans-serif" font-size="${o.size || 14}" ${o.bold ? 'font-weight="700"' : ""} text-anchor="${o.at || "start"}" fill="${o.fill || "#0e1626"}"${o.turn ? ` transform="rotate(${o.turn} ${x} ${y})"` : ""}>${esc(s)}</text>`;
  const svg = (w, h, body, back = "#ffffff") => `<svg xmlns="http://www.w3.org/2000/svg" width="${Math.round(w)}" height="${Math.round(h)}" viewBox="0 0 ${Math.round(w)} ${Math.round(h)}">${back ? `<rect width="100%" height="100%" fill="${back}"/>` : ""}${body}</svg>`;
  // One chart maker for every tool. type: bar, line, stack or pie. series: [[name, values]].
  const chart = (type, labels, series, { title = "", w = 760, h = 400, say = (n) => tidy(n, 1) } = {}) => {
    let b = title ? text(24, 32, title, { size: 18, bold: true }) : ""; const top = title ? 52 : 24;
    if (type === "pie") {
      const v = series[0][1].map((x) => Math.max(0, x)); const sum = v.reduce((a, x) => a + x, 0) || 1; const r = (h - top - 30) / 2; const cx = 24 + r; const cy = top + r; let a = -Math.PI / 2;
      v.forEach((x, i) => { const z = a + (x / sum) * Math.PI * 2; b += x / sum > 0.9999 ? `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${COLOURS[i % 8]}"/>` : `<path d="M${cx} ${cy}L${(cx + r * Math.cos(a)).toFixed(2)} ${(cy + r * Math.sin(a)).toFixed(2)}A${r} ${r} 0 ${z - a > Math.PI ? 1 : 0} 1 ${(cx + r * Math.cos(z)).toFixed(2)} ${(cy + r * Math.sin(z)).toFixed(2)}Z" fill="${COLOURS[i % 8]}" stroke="#fff" stroke-width="2"/>`; a = z; if (i < 14) b += `<rect x="${cx + r + 30}" y="${top + i * 24}" width="14" height="14" rx="4" fill="${COLOURS[i % 8]}"/>${text(cx + r + 52, top + 12 + i * 24, `${labels[i]}: ${say(x)} (${pct(x / sum)})`)}`; });
      return svg(w, h, b);
    }
    const all = type === "stack" ? labels.map((_, i) => series.reduce((a, s) => a + s[1][i], 0)) : series.flatMap((s) => s[1]); let hi = Math.max(0, ...all); let lo = Math.min(0, ...all); if (hi === lo) hi = lo + 1; const step = 10 ** Math.floor(Math.log10((hi - lo) / 4)); const jump = [1, 2, 5, 10].map((x) => x * step).find((x) => (hi - lo) / x <= 5); hi = Math.ceil(hi / jump) * jump; lo = Math.floor(lo / jump) * jump;
    const L = 78; const B = h - (series.length > 1 ? 66 : 42); const y = (v) => B - ((v - lo) / (hi - lo)) * (B - top); const W = (w - L - 20) / labels.length;
    for (let v = lo; v <= hi + jump / 2; v += jump) b += `<line x1="${L}" x2="${w - 20}" y1="${y(v)}" y2="${y(v)}" stroke="#0e1626" stroke-opacity="${Math.abs(v) < jump / 2 ? 0.6 : 0.12}"/>${text(L - 8, y(v) + 4, say(v), { at: "end", size: 12 })}`;
    const every = Math.ceil((labels.length * 58) / (w - L)); labels.forEach((l, i) => { if (i % every === 0) b += text(L + W * (i + 0.5), B + 20, String(l).slice(0, Math.max(6, Math.floor((W * every) / 7))), { at: "middle", size: 12 }); });
    if (type === "line") series.forEach(([, v], k) => { b += `<polyline points="${v.map((x, i) => `${(L + W * (i + 0.5)).toFixed(1)},${y(x).toFixed(1)}`).join(" ")}" fill="none" stroke="${COLOURS[k % 8]}" stroke-width="3" stroke-linejoin="round"/>`; if (v.length < 40) v.forEach((x, i) => { b += `<circle cx="${(L + W * (i + 0.5)).toFixed(1)}" cy="${y(x).toFixed(1)}" r="4" fill="${COLOURS[k % 8]}"/>`; }); });
    else labels.forEach((_, i) => { let base = 0; series.forEach(([, v], k) => { const n = type === "stack" ? 1 : series.length; const bw = (W * 0.72) / n; const x = L + W * 0.14 + W * i + (type === "stack" ? 0 : k * bw); const a = type === "stack" ? base : 0; const z = a + v[i]; base = z; b += `<rect x="${x.toFixed(1)}" y="${Math.min(y(a), y(z)).toFixed(1)}" width="${Math.max(1, bw - 2).toFixed(1)}" height="${Math.max(0.5, Math.abs(y(a) - y(z))).toFixed(1)}" rx="3" fill="${COLOURS[k % 8]}"/>`; }); });
    if (series.length > 1) { let x = L; for (const [k, [n]] of series.entries()) { b += `<rect x="${x}" y="${h - 28}" width="14" height="14" rx="4" fill="${COLOURS[k % 8]}"/>${text(x + 20, h - 16, n, { size: 13 })}`; x += 44 + String(n).length * 7.5; } }
    return svg(w, h, b);
  };
  // The picture someone gave us, or a drawing of our own to try things on.
  const ours = () => { const c = canvas(640, 420); const x = pen(c); x.fillStyle = "#bfe0ff"; x.fillRect(0, 0, 640, 420); x.fillStyle = "#ffcf33"; x.beginPath(); x.arc(500, 110, 56, 0, 7); x.fill(); x.fillStyle = "#ff6b1a"; x.beginPath(); x.moveTo(80, 340); x.lineTo(240, 110); x.lineTo(400, 340); x.fill(); x.fillStyle = "#0e1626"; x.fillRect(0, 340, 640, 80); return c; };
  const pic = async (files, most = 4096) => { if (!files?.[0]) return ours(); const i = await picture(files[0]); const k = Math.min(1, most / Math.max(i.w, i.h)); return draw(i, i.w * k, i.h * k); };
  const pixels = (c, fn) => { const x = pen(c); const d = x.getImageData(0, 0, c.width, c.height); fn(d.data, c.width, c.height); const o = canvas(c.width, c.height); pen(o).putImageData(d, 0, 0); return o; };
  const words = async (files, sample) => (files?.[0] ? files[0].text() : sample); const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); const hex6 = (r, g, b) => `#${[r, g, b].map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, "0")).join("")}`;
  const date = (s) => new Date(`${s}T12:00:00Z`); const iso = (d) => d.toISOString().slice(0, 10); const plus = (s, n) => iso(new Date(date(s).getTime() + n * 864e5));
  Object.assign(Kit, { multi, more, out, lines, cash, pct, tidy, chart, svg, svgText: text, ours, pic, pixels, words, rgb, hex6, file, date, iso, plus, COLOURS });
})();
