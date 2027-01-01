/*!
 * Copyright (c) 2026 Vaibhav Singh Chauhan (The Open Sourced)
 * MIT + Commons Clause: use it, change it, share it, don't sell it.
 * Keep this note. Full text in LICENSE.txt
 */
(() => {
  const { rename, bytes, savePdf, need } = Kit;
  const open = async (f, password) => {
    await need("pdf-lib"); let d;
    try { d = await PDFLib.PDFDocument.load(await bytes(f), { password, updateMetadata: false }); } catch (e) { if (/password incorrect/i.test(e.message) && !password) throw new Error(`${f.name} needs a password to open. Type it under “The password it has now”.`); if (/password incorrect/i.test(e.message)) throw new Error(`That isn’t the password for ${f.name}. Check for capital letters and try again.`); if (/encrypted/i.test(e.message)) throw new Error(`${f.name} already has a password. Type it under “The password it has now”.`); throw new Error(`${f.name} doesn’t open as a PDF. It may be damaged.`); }
    // Old file maps still mention the lock. Leave them out, or the new copy would ask for a password too.
    const { PDFName: N } = PDFLib; for (const [ref, x] of d.context.enumerateIndirectObjects()) if (x.dict?.get?.(N.of("Type")) === N.of("XRef") || (x.get?.(N.of("Filter")) === N.of("Standard") && x.get(N.of("O")))) d.context.delete(ref);
    return d;
  };
  Workshop.tool("pdf-locker", {
    sample: "pdf",
    jobs: { "pdf-protect": { how: "on" }, "pdf-unlock": { how: "off" }, "pdf-change-password": { how: "new" }, "pdf-remove-metadata": { how: "clean" }, "pdf-remove-restrictions": { how: "off" } },
    wait: "Choose a password",
    waitLine: "Then press Lock. If the PDF is locked already, pick “Take it off” and type the password you know.",
    options: [
      { id: "how", type: "pick", label: "What to do", value: "on", of: [["on", "Put a password on"], ["off", "Take it off, or lift the limits"], ["new", "Change it"], ["clean", "Take out hidden details"]] },
      { id: "old", type: "secret", label: "The password it has now", value: "", hint: "Empty if it opens without one", show: (o) => o.how === "off" || o.how === "new" },
      { id: "pass", type: "secret", label: "New password", value: "", show: (o) => o.how === "on" || o.how === "new" },
      { id: "again", type: "secret", label: "Same again", value: "", show: (o) => o.how === "on" || o.how === "new" },
      { id: "print", type: "toggle", label: "Let people print it", value: true, show: (o) => o.how === "on" || o.how === "new" },
      { id: "copy", type: "toggle", label: "Let people copy the words", value: true, show: (o) => o.how === "on" || o.how === "new" },
      { id: "edit", type: "toggle", label: "Let people change it", value: false, show: (o) => o.how === "on" || o.how === "new" },
    ],
    async run(files, o, job) {
      if (o.how === "clean") {
        let gone = 0; const seen = []; const out = await job.each(files, async (f) => {
          const d = await Kit.pdf(f); const { PDFName: N, PDFDict } = PDFLib; const c = d.context; for (const [k, v] of [["Title", d.getTitle()], ["Author", d.getAuthor()], ["Subject", d.getSubject()], ["Keywords", d.getKeywords()], ["Made with", d.getCreator()], ["Saved with", d.getProducer()]]) if (v) { gone++; if (files.length === 1) seen.push([k, v]); } const day = [["Made on", d.getCreationDate()], ["Changed on", d.getModificationDate()]]; for (const [k, v] of day) if (v) { gone++; if (files.length === 1) seen.push([k, v.toLocaleString()]); }
          if (c.trailerInfo.Info) { c.delete(c.trailerInfo.Info); c.trailerInfo.Info = undefined; } c.trailerInfo.ID = undefined; const drop = (dict) => { for (const k of ["Metadata", "PieceInfo", "LastModified"]) { const v = dict.get(N.of(k)); if (!v) continue; if (k === "Metadata") { gone++; if (v instanceof PDFLib.PDFRef) c.delete(v); } dict.delete(N.of(k)); } }; for (const [, x] of c.enumerateIndirectObjects()) { const dict = x instanceof PDFDict ? x : x.dict; if (dict) drop(dict); }
          const r = await savePdf(d, rename(f, "clean", "pdf")); return r;
        });
        return { files: out, node: seen.length ? Kit.list(seen) : undefined, stats: [["Taken out", String(gone)]], note: `${gone ? "" : "There were no hidden details to take out. "}Your copy has no author, dates or program names. Words, comments and pictures on the pages stay, and a picture can carry details of its own.` };
      }
      if (o.how !== "off") { if (!o.pass) throw new Error("Type a password first."); if (o.pass !== o.again) throw new Error("The two passwords don’t match. Type them again."); }
      const out = await job.each(files, async (f) => {
        const d = await open(f, o.how === "on" ? undefined : o.old || ""); if (o.how === "off") return savePdf(d, rename(f, "unlocked", "pdf"));
        // The owner password is random and thrown away, so the limits below can't be lifted with it.
        d.encrypt({ userPassword: o.pass, ownerPassword: Kit.hex(crypto.getRandomValues(new Uint8Array(24))), permissions: { printing: o.print ? "highResolution" : false, copying: o.copy, modifying: o.edit, annotating: o.edit, fillingForms: o.edit, documentAssembly: o.edit, contentAccessibility: true } });
        return { ...(await savePdf(d, rename(f, "locked", "pdf"))), password: o.pass };
      });
      return { files: out, note: o.how === "off" ? "This copy has no password and no limits on printing, copying or changing it. Only do this to files you’re allowed to change." : "Write the password down somewhere safe. There’s no way to get it back, and we never see it. The print and copy limits are polite requests: most readers follow them, but some don’t." };
    },
  });
})();
