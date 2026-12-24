/*!
 * Copyright (c) 2026 Vaibhav Singh Chauhan (The Open Sourced)
 * MIT + Commons Clause: use it, change it, share it, don't sell it.
 * Keep this note. Full text in LICENSE.txt
 */
(() => {
  const { size, many, bytes } = Kit;
  // A locked file is: "OTTOLOCK1", 16 random bytes (salt), 12 random bytes (nonce), then AES-256-GCM. The name is locked inside too.
  const MARK = new TextEncoder().encode("OTTOLOCK1"); const TAG = "OTTO1:"; const TURNS = 600000;
  const key = async (pass, salt) => crypto.subtle.deriveKey({ name: "PBKDF2", hash: "SHA-256", salt, iterations: TURNS }, await crypto.subtle.importKey("raw", new TextEncoder().encode(pass.normalize("NFC")), "PBKDF2", false, ["deriveKey"]), { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
  const lock = async (data, pass) => { const salt = crypto.getRandomValues(new Uint8Array(16)); const iv = crypto.getRandomValues(new Uint8Array(12)); return [salt, iv, new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await key(pass, salt), data))]; };
  const unlock = async (u, pass) => { try { return new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv: u.subarray(16, 28) }, await key(pass, u.subarray(0, 16)), u.subarray(28))); } catch { throw new Error("That password doesn’t open it. Check your capitals and try again. If it’s surely right, the file may be damaged."); } };
  const isLocked = (u) => u.length > 53 && MARK.every((b, i) => u[i] === b); const clean = (n) => n.replace(/[\\/:*?"<>|\u0000-\u001f]/g, "-");
  Workshop.tool("file-locker", {
    sample: "pdf", noFile: "No file yet", wait: "Pick a password",
    waitLine: "Then press Lock. To open something again, drop the locked file in and use the same password. Nobody can reset it, including us, so keep it somewhere safe.",
    options: [{ id: "what", type: "pick", label: "Lock or unlock", value: "file", of: [["file", "Files"], ["text", "A message"]] }, { id: "text", type: "area", label: "Your message, or a locked one", value: "", rows: 5, hint: "The biscuits are behind the flour", show: (o) => o.what === "text" }, { id: "pass", type: "secret", label: "Password", value: "", hint: "8 letters or more" }, { id: "again", type: "secret", label: "Password again, when locking", value: "" }],
    async run(files, o, job) {
      if (!crypto.subtle) throw new Error("Your browser only allows locking on a secure page. Open this page over https, or run the downloaded copy."); if (!o.pass) throw new Error("Type a password first.");
      const strong = () => { if (o.pass.length < 8) throw new Error("Make the password at least 8 letters long. Password Maker can make you a good one."); if (o.pass !== o.again) throw new Error("The two passwords don’t match. Type them again."); };
      if (o.what === "text") {
        if (!o.text.trim()) throw new Error("Type a message to lock, or paste a locked one."); const t = o.text.trim();
        if (t.startsWith(TAG)) { let u; try { u = Uint8Array.from(atob(t.slice(TAG.length).replace(/\s/g, "")), (c) => c.charCodeAt(0)); } catch { throw new Error("Part of that locked message is missing. Copy all of it and try again."); } return { text: new TextDecoder().decode(await unlock(u, o.pass)), note: "Unlocked." }; }
        strong(); const u = await bytes(new Blob(await lock(new TextEncoder().encode(o.text), o.pass))); let s = ""; for (const b of u) s += String.fromCharCode(b); return { text: TAG + btoa(s), mono: true, note: "Send this to anyone. They paste it here and type the password. Tell them the password some other way." };
      }
      if (!files.length) throw new Error("Add a file first, or pick “A message”."); let locked = 0;
      const out = await job.each(files, async (f, _, sub) => {
        if (f.size > 1e9) throw new Error(`${f.name} is ${size(f.size)}. A browser can lock files up to 1 GB.`); const u = await bytes(f); sub(0.3);
        if (isLocked(u)) { const d = await unlock(u.subarray(MARK.length), o.pass); const n = (d[0] << 8) | d[1]; const [name, type = ""] = new TextDecoder().decode(d.subarray(2, 2 + n)).split("\u0000"); return { name: clean(name), blob: new Blob([d.subarray(2 + n)], { type }) }; }
        strong(); const name = new TextEncoder().encode(`${f.name}\u0000${f.type}`); const all = new Uint8Array(2 + name.length + u.length); all[0] = name.length >> 8; all[1] = name.length & 255; all.set(name, 2); all.set(u, 2 + name.length); locked++; return { name: `${f.name}.locked`, blob: new Blob([MARK, ...(await lock(all, o.pass))], { type: "application/octet-stream" }) };
      });
      return { files: out, stats: [[locked ? "Locked" : "Unlocked", many(out.length, "file")]], note: locked ? "Locked with AES-256. If you forget the password, the file is gone for good. Keep the original until you’ve tried unlocking it once." : "" };
    },
  });
})();
