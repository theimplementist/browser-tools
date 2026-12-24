/*!
 * Copyright (c) 2026 Vaibhav Singh Chauhan (The Open Sourced)
 * MIT + Commons Clause: use it, change it, share it, don't sell it.
 * Keep this note. Full text in LICENSE.txt
 */
(() => {
  const { size, base, ext, bytes, need } = Kit;
  const LIMIT = 1.5e9;
  const unpack = async (f, job) => {
    const u = await bytes(f); if (u[0] !== 0x50 || u[1] !== 0x4b) throw new Error(`${f.name} isn’t a ZIP inside. RAR and 7z files need another app.`); if (u[6] & 1) throw new Error(`${f.name} is locked with a password, and this tool can’t open locked ZIPs.`);
    // Look at the sizes first. A tiny "ZIP bomb" can swell to fill the whole computer.
    let total = 0; const names = []; const peek = await new Promise((ok) => fflate.unzip(u, { filter: (x) => { total += x.originalSize; names.push(x); return false; } }, (e) => ok(e))); if (peek && !names.length) throw new Error(`${f.name} is damaged, so it can’t be opened.`); if (total > LIMIT) throw new Error(`${f.name} would unpack to ${size(total)}, which is too much for a browser tab.`); job.check();
    const got = await new Promise((ok, no) => fflate.unzip(u, (e, d) => (e ? no(new Error(`${f.name} is damaged, so it can’t be opened.`)) : ok(d))));
    return Object.entries(got).filter(([n]) => !n.endsWith("/") && !/(^|\/)(__MACOSX|\.DS_Store)/.test(n)).map(([n, d]) => { const name = n.replace(/\\/g, "/").split("/").filter((p) => p && p !== "." && p !== "..").join("/"); const t = { png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", webp: "image/webp", gif: "image/gif", pdf: "application/pdf", mp3: "audio/mpeg", wav: "audio/wav", mp4: "video/mp4", txt: "text/plain" }[ext(name)] || ""; return { name, blob: new Blob([d], { type: t }) }; });
  };
  Workshop.tool("file-zipper", {
    sample: ["photo", "pdf", "text"],
    options: [{ id: "way", type: "pick", label: "Do what", value: "auto", of: [["auto", "Work it out"], ["zip", "Zip them"], ["open", "Unpack"]] }, { id: "name", type: "text", label: "Name of the ZIP", value: "", hint: "files", show: (o) => o.way !== "open" }, { id: "level", type: "pick", label: "Squeeze", value: 6, of: [[1, "Quick"], [6, "Normal"], [9, "Hardest"]], show: (o) => o.way !== "open" }],
    async run(files, o, job) {
      await need("fflate"); const open = o.way === "open" || (o.way === "auto" && files.every((f) => ext(f.name) === "zip")); const before = files.reduce((a, f) => a + f.size, 0);
      if (open) { const all = (await job.each(files, (f) => unpack(f, job))).flat(); if (!all.length) throw new Error("That ZIP is empty."); return { files: all, stats: [["Files inside", String(all.length)], ["Zipped", size(before)], ["Unpacked", size(all.reduce((a, f) => a + f.blob.size, 0))]] }; }
      if (before > LIMIT) throw new Error(`That’s ${size(before)}. A browser can zip up to 1.5 GB at once.`); const box = {}; const used = new Set();
      await job.each(files, async (f) => { let n = f.webkitRelativePath || f.name; for (let i = 2; used.has(n); i++) n = `${base(f.name)} (${i})${ext(f.name) ? `.${ext(f.name)}` : ""}`; used.add(n); box[n] = [await bytes(f), { level: /\.(jpe?g|png|webp|zip|mp4|m4a|mp3|gif)$/i.test(n) ? 0 : o.level, mtime: f.lastModified || Date.now() }]; });
      job.progress(0.8); const d = await new Promise((ok, no) => fflate.zip(box, (e, x) => (e ? no(e) : ok(x)))); const less = Math.round((1 - d.length / before) * 100);
      return { files: [{ name: `${(o.name.trim() || (files.length === 1 ? base(files[0].name) : "files")).replace(/[\\/:*?"<>|]/g, "-").replace(/\.zip$/i, "")}.zip`, blob: new Blob([d], { type: "application/zip" }) }], stats: [["Files", String(files.length)], ["Before", size(before)], ["Zipped", size(d.length)]], note: less < 3 ? "Photos, videos and music are already squeezed, so zipping them mostly keeps them together." : `${less}% smaller.` };
    },
  });
})();
