/*!
 * Copyright (c) 2026 Vaibhav Singh Chauhan (The Open Sourced)
 * MIT + Commons Clause: use it, change it, share it, don't sell it.
 * Keep this note. Full text in LICENSE.txt
 */
(() => {
  const { el, rename, picture, bytes } = Kit;
  const latin = (u, a, n) => { let s = ""; for (let i = 0; i < n; i++) s += String.fromCharCode(u[a + i] ?? 0); return s; };
  // Reads the hidden notes a camera leaves in a photo.
  const exif = (u) => {
    const v = new DataView(u.buffer, u.byteOffset, u.byteLength); const le = v.getUint16(0) === 0x4949; const out = {}; const s16 = (a) => v.getUint16(a, le); const s32 = (a) => v.getUint32(a, le);
    const ifd = (at, tag) => {
      if (!at || at + 2 > u.length) return;
      for (let i = 0, n = s16(at); i < n; i++) {
        const e = at + 2 + i * 12; if (e + 12 > u.length) return; const id = s16(e); const type = s16(e + 2); const count = s32(e + 4); const len = ({ 1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 7: 1, 9: 4, 10: 8 }[type] || 1) * count; const p = len > 4 ? s32(e + 8) : e + 8; if (p + len > u.length) continue;
        const one = (k) => (type === 3 ? s16(p + k * 2) : type === 4 ? s32(p + k * 4) : type === 5 ? s32(p + k * 8) / (s32(p + k * 8 + 4) || 1) : type === 10 ? v.getInt32(p + k * 8, le) / (v.getInt32(p + k * 8 + 4, le) || 1) : u[p + k]);
        const val = type === 2 ? new TextDecoder().decode(u.subarray(p, p + count)).replace(/\0.*$/s, "").trim() : count === 1 ? one(0) : Array.from({ length: Math.min(count, 16) }, (_, k) => one(k));
        if (id === 0x8769) ifd(val, "e"); else if (id === 0x8825) ifd(val, "g"); else out[tag + id] = val;
      }
    };
    try { ifd(s32(4), "i"); } catch { /* a broken note is still removed below */ }
    return out;
  };
  const facts = (x) => {
    const f = []; const add = (k, v) => { if (v !== undefined && v !== "" && !Number.isNaN(v)) f.push([k, String(v)]); };
    if (Array.isArray(x.g2) && Array.isArray(x.g4)) { const deg = (a, r) => (a[0] + a[1] / 60 + a[2] / 3600) * (/[SW]/.test(r) ? -1 : 1); add("Exactly where it was taken", `${deg(x.g2, x.g1).toFixed(5)}, ${deg(x.g4, x.g3).toFixed(5)}`); }
    add("When", x.e36867 || x.i306); add("Camera", [x.i271, x.i272].filter(Boolean).join(" ")); add("Lens", x.e42036); add("Camera serial number", x.e42033); add("Owner", x.e42032); add("Taken by", x.i315); add("Copyright", x.i33432); add("Description", x.i270); add("Edited with", x.i305);
    if (x.e33434 > 0) add("Shutter", x.e33434 < 1 ? `1/${Math.round(1 / x.e33434)} s` : `${x.e33434} s`); if (x.e33437 > 0) add("Aperture", `f/${(+x.e33437).toFixed(1)}`); add("ISO", x.e34855); if (x.e37386) add("Zoom", `${Math.round(x.e37386)} mm`);
    return f;
  };
  const turn = (n) => new Uint8Array([0xff, 0xe1, 0, 34, 0x45, 0x78, 0x69, 0x66, 0, 0, 0x4d, 0x4d, 0, 0x2a, 0, 0, 0, 8, 0, 1, 1, 0x12, 0, 3, 0, 0, 0, 1, 0, n, 0, 0, 0, 0, 0, 0]);
  const jpeg = (u) => {
    const keep = [u.subarray(0, 2)]; let found = []; const extra = new Set(); let way = 1; let at = 2;
    while (at < u.length - 1) {
      if (u[at] !== 0xff) { at++; continue; } const m = u[at + 1]; if (m === 0xff) { at++; continue; }
      if (m === 0xd9) { keep.push(u.subarray(at, at + 2)); if (u.length - at > 64) extra.add("Extra data after the picture"); break; }
      const len = (u[at + 2] << 8) | u[at + 3]; const seg = u.subarray(at, at + 2 + len); const tag = latin(u, at + 4, 28);
      if (m === 0xda) { let e = at + 2 + len; while (e < u.length - 1 && !(u[e] === 0xff && u[e + 1] !== 0 && !(u[e + 1] >= 0xd0 && u[e + 1] <= 0xd7))) e++; keep.push(u.subarray(at, e)); at = e; continue; }
      if (m === 0xe1 && tag.startsWith("Exif")) { const x = exif(seg.slice(10)); way = x.i274 || 1; found = facts(x); if (!found.length) extra.add("Camera notes"); }
      else if (m === 0xe1) extra.add("Editing history (XMP)"); else if (m === 0xed) extra.add("Press details (IPTC)"); else if (m === 0xeb) extra.add("Origin record (C2PA)"); else if (m === 0xfe) extra.add("A comment");
      else if (m === 0xe0 || m === 0xee || (m === 0xe2 && tag.startsWith("ICC_PROFILE")) || m < 0xe0 || m > 0xef) keep.push(seg); else extra.add("Other hidden data");
      at += 2 + len;
    }
    if (way > 1 && way < 9) keep.splice(1, 0, turn(way));
    return { blob: new Blob(keep, { type: "image/jpeg" }), found, extra };
  };
  const png = (u) => {
    const keep = [u.subarray(0, 8)]; let found = []; const extra = new Set(); const v = new DataView(u.buffer, u.byteOffset, u.byteLength);
    for (let at = 8; at + 12 <= u.length;) { const len = v.getUint32(at); const type = latin(u, at + 4, 4); const seg = u.subarray(at, at + 12 + len); if (type === "eXIf") found = facts(exif(seg.slice(8, 8 + len))); else if (/^[tiz]TXt$/.test(type)) { const k = latin(seg, 8, Math.min(79, len)).split("\0")[0]; extra.add(`A note called “${k}”`); } else if (type === "tIME") extra.add("The time it was last changed"); else if (type === "caBX") extra.add("Origin record (C2PA)"); else keep.push(seg); at += 12 + len; if (type === "IEND") break; }
    return { blob: new Blob(keep, { type: "image/png" }), found, extra };
  };
  const webp = (u) => {
    const v = new DataView(u.buffer, u.byteOffset, u.byteLength); const keep = []; let found = []; const extra = new Set();
    for (let at = 12; at + 8 <= u.length;) { const len = v.getUint32(at + 4, true); const full = 8 + len + (len % 2); const type = latin(u, at, 4); const seg = u.slice(at, at + full); if (type === "EXIF") { const raw = latin(seg, 8, 4) === "Exif" ? seg.slice(14) : seg.slice(8); found = facts(exif(raw)); if (!found.length) extra.add("Camera notes"); } else if (type === "XMP ") extra.add("Editing history (XMP)"); else { if (type === "VP8X") seg[8] &= ~0x0c; keep.push(seg); } at += full; }
    const n = keep.reduce((a, s) => a + s.length, 4); const head = new Uint8Array(12); head.set([82, 73, 70, 70]); new DataView(head.buffer).setUint32(4, n, true); head.set([87, 69, 66, 80], 8);
    return { blob: new Blob([head, ...keep], { type: "image/webp" }), found, extra };
  };
  Workshop.tool("photo-privacy", {
    sample: "photo",
    async run(files, o, job) {
      const cards = el("div", { class: "tags" }); let total = 0;
      const out = await job.each(files, async (f) => {
        const u = await bytes(f); const kind = u[0] === 0xff && u[1] === 0xd8 ? jpeg : latin(u, 1, 3) === "PNG" ? png : latin(u, 0, 4) === "RIFF" && latin(u, 8, 4) === "WEBP" ? webp : null;
        if (!kind) throw new Error(`${f.name} isn’t a JPG, PNG or WebP. Turn it into one with Image Converter, which leaves the hidden notes behind too.`);
        const r = kind(u); await picture(r.blob); const n = r.found.length + r.extra.size; total += n;
        cards.append(el("div", { class: "tag-card pop" }, el("h3", {}, files.length > 1 ? f.name : n ? "This photo was telling people" : "Nothing hidden in here"), n ? el("dl", {}, r.found.map(([k, v]) => el("div", {}, el("dt", {}, k), el("dd", {}, v))), [...r.extra].map((k) => el("div", {}, el("dt", {}, k), el("dd", {}, "Found")))) : el("p", {}, "No place, no date and no camera details. It was already clean.")));
        return { name: rename(f, "clean"), blob: r.blob };
      });
      return { files: out, node: cards, stats: [["Hidden notes removed", String(total)]], note: "The picture itself is exactly the same, pixel for pixel. Only the notes are gone." };
    },
  });
})();
