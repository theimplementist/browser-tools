/*!
 * Copyright (c) 2026 Vaibhav Singh Chauhan (The Open Sourced)
 * MIT + Commons Clause: use it, change it, share it, don't sell it.
 * Keep this note. Full text in LICENSE.txt
 */
(() => {
  const { el, pause, size, clock, canvas, pen, blob } = Kit;
  Workshop.tool("recorder", {
    mount(host, api) {
      let mode = "screen"; let streams = []; let rec = null; let timer = 0; let dead = false; let url = ""; const o = { mic: true, side: false, sound: true };
      const eye = el("div", { class: "eye" }); const time = el("output", { class: "big-num" }, "0:00"); const line = el("p", { class: "note" }); const main = el("button", { class: "btn btn-lg btn-hot", type: "button" }, "Record"); const hold = el("button", { class: "btn btn-lg btn-quiet", type: "button", hidden: true }, "Pause"); const out = el("div", { class: "edit" });
      const LINES = { screen: "Records your screen, a window or a tab.", camera: "Records you, waving.", voice: "Records your microphone.", photo: "Takes one photo with your camera." }; const free = () => { streams.forEach((s) => s.getTracks().forEach((t) => t.stop())); streams = []; };
      const tabs = el("div", { class: "chips", role: "group", "aria-label": "What to record" }, Object.entries({ screen: "Screen", camera: "Camera", voice: "Voice", photo: "Photo" }).map(([k, n]) => { const i = el("input", { type: "radio", name: "rec-mode", value: k }); i.checked = k === mode; i.addEventListener("change", () => { if (rec) { i.checked = false; return; } mode = k; free(); show(); }); return el("label", { class: "chip" }, i, el("span", {}, n)); }));
      const opts = api.form([{ id: "mic", type: "toggle", label: "Record my microphone too", value: true, show: () => mode === "screen" }, { id: "sound", type: "toggle", label: "Include the computer’s sound", hint: "Your browser asks which sounds to share", value: true, show: () => mode === "screen" }, { id: "side", type: "toggle", label: "Mirror me", value: false, show: () => mode === "photo" }], o, () => {});
      const show = () => { opts.refresh(); eye.replaceChildren(el("p", {}, LINES[mode])); main.textContent = mode === "photo" ? "Open the camera" : "Record"; time.textContent = "0:00"; time.hidden = mode === "photo"; line.textContent = ""; };
      const oops = (e) => { free(); rec = null; main.disabled = false; line.textContent = e.name === "NotAllowedError" ? "Your browser didn’t give permission. Press Record again and choose Allow, or check the icon next to the address." : e.name === "NotFoundError" ? `There’s no ${mode === "voice" ? "microphone" : "camera"} on this computer that your browser can see.` : e.message && !(e instanceof DOMException) ? e.message : "The recording couldn’t start. Another app may be using the camera or microphone."; show2(); };
      const show2 = () => { main.textContent = mode === "photo" ? "Open the camera" : "Record"; hold.hidden = true; tabs.classList.remove("busy"); };
      const ask = async (kind, c) => { if (!navigator.mediaDevices?.[kind]) throw new Error(`This browser can’t record ${kind === "getDisplayMedia" ? "the screen. Use Chrome, Edge or Firefox on a computer" : "from here"}.`); const s = await navigator.mediaDevices[kind](c); streams.push(s); return s; };
      const count = async () => { for (const n of [3, 2, 1]) { if (dead) return; time.textContent = n; if (!api.still.matches) time.animate([{ transform: "scale(1.9)", opacity: 0 }, { transform: "scale(1)", opacity: 1 }], { duration: 320, easing: "cubic-bezier(.23, 1, .32, 1)" }); api.say(String(n)); await pause(700); } };
      const give = (b, name) => {
        URL.revokeObjectURL(url); url = URL.createObjectURL(b); const isPic = /^image/.test(b.type); const isVid = /^video/.test(b.type); const take = el("button", { class: "btn btn-hot", type: "button", onclick: () => api.take(b, name) }, "Take it ", el("small", {}, size(b.size)));
        out.replaceChildren(el("figure", { class: "one" }, isPic ? el("img", { src: url, alt: "Your photo" }) : el(isVid ? "video" : "audio", { src: url, controls: true, playsInline: true })), el("div", { class: "edit-bar" }, take, el("button", { class: "btn btn-quiet", type: "button", onclick: () => api.pass([{ name, blob: b }]) }, "Send it to another tool"))); if (!api.still.matches) out.animate([{ transform: "translateY(40px) scale(.9)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 420, easing: "cubic-bezier(.23, 1, .32, 1)" }); out.scrollIntoView({ block: "nearest" }); api.say("Recording ready");
      };
      const view = (s) => { const v = el("video", { muted: true, playsInline: true, autoplay: true }); v.srcObject = s; if (mode !== "screen") v.style.transform = "scaleX(-1)"; eye.replaceChildren(v); return v; };
      // Wait for a real frame. A camera can say it's open well before it sends a picture.
      const ready = (v) => new Promise((ok, no) => { const late = setTimeout(() => no(new Error(mode === "screen" ? "The screen opened but sent no picture. Try again." : "The camera opened but sent no picture. Close other apps that use it, then try again.")), 10000); const got = () => { clearTimeout(late); ok(); }; if (v.requestVideoFrameCallback) v.requestVideoFrameCallback(got); else if (v.videoWidth) got(); else v.addEventListener("loadeddata", got, { once: true }); v.play().catch(() => {}); });
      // Records quietly during the countdown. It wakes the video encoder, and tells us if this format really saves a picture.
      const hasPicture = (b) => new Promise((ok) => { const v = document.createElement("video"); const u = URL.createObjectURL(b); const end = (yes) => { URL.revokeObjectURL(u); ok(yes); }; v.muted = true; v.preload = "auto"; v.onloadeddata = () => end(v.videoWidth > 0); v.onerror = () => end(false); setTimeout(() => end(false), 4000); v.src = u; });
      const rehearse = (s, type) => { try { const bits = []; const r = new MediaRecorder(s, { mimeType: type, videoBitsPerSecond: 6e6 }); r.ondataavailable = (e) => { if (e.data.size) bits.push(e.data); }; r.start(); return () => new Promise((ok) => { r.onstop = () => ok(bits.length ? hasPicture(new Blob(bits, { type: type.split(";")[0] })) : false); if (r.state === "inactive") ok(false); else r.stop(); }); } catch { return async () => false; } };
      const meter = (s) => { const ac = new AudioContext(); const an = ac.createAnalyser(); an.fftSize = 256; ac.createMediaStreamSource(s).connect(an); const d = new Uint8Array(an.fftSize); const bars = el("div", { class: "bars" }, Array.from({ length: 32 }, () => el("i"))); eye.replaceChildren(bars); let on = true; const tick = () => { if (!on || dead) return ac.close(); an.getByteTimeDomainData(d); [...bars.children].forEach((b, i) => { b.style.transform = `scaleY(${Math.max(0.04, Math.min(1, (Math.abs(d[i * 8] - 128) / 128) * 3))})`; }); requestAnimationFrame(tick); }; tick(); return () => { on = false; }; };
      const start = async () => {
        main.disabled = true; line.textContent = "";
        try {
          let s; let quit = () => {}; let mix;
          if (mode === "voice") { s = await ask("getUserMedia", { audio: { echoCancellation: true, noiseSuppression: true } }); quit = meter(s); }
          else if (mode === "camera") { s = await ask("getUserMedia", { video: { width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: true }); await ready(view(s)); }
          else {
            const d = await ask("getDisplayMedia", { video: { frameRate: 30 }, audio: o.sound }); s = d; await ready(view(d));
            if (o.mic) { const m = await ask("getUserMedia", { audio: true }).catch(() => null); if (m) { mix = new AudioContext(); const to = mix.createMediaStreamDestination(); mix.createMediaStreamSource(m).connect(to); if (d.getAudioTracks().length) mix.createMediaStreamSource(new MediaStream(d.getAudioTracks())).connect(to); s = new MediaStream([...d.getVideoTracks(), ...to.stream.getAudioTracks()]); } else line.textContent = "No microphone, so this records the screen without your voice."; }
          }
          if (dead) return free(); const types = mode === "voice" ? ["audio/mp4", "audio/webm;codecs=opus", "audio/webm"] : ["video/mp4;codecs=avc1.42E01E,mp4a.40.2", "video/mp4", "video/webm;codecs=vp9,opus", "video/webm"]; let type = types.find((t) => MediaRecorder.isTypeSupported(t)); const trial = mode !== "voice" && /mp4/.test(type || "") ? rehearse(s, type) : null; await count(); if (trial && !(await trial())) type = types.find((t) => /webm/.test(t) && MediaRecorder.isTypeSupported(t)) || type; if (dead) return free(); const bits = []; rec = new MediaRecorder(s, { ...(type && { mimeType: type }), videoBitsPerSecond: 6e6 }); const t0 = { at: performance.now(), got: 0 };
          const clockOn = () => { time.textContent = clock((t0.got + (rec?.state === "recording" ? performance.now() - t0.at : 0)) / 1000).replace(/\.\d$/, ""); };
          rec.ondataavailable = (e) => { if (e.data.size) bits.push(e.data); };
          rec.onstop = () => { clearInterval(timer); quit(); mix?.close(); free(); rec = null; show2(); eye.classList.remove("on"); if (dead) return; const plain = (type || "video/webm").split(";")[0]; const b = new Blob(bits, { type: plain }); show(); if (!b.size) { line.textContent = "Nothing was recorded. Try again."; return; } if (mode !== "voice") hasPicture(b).then((yes) => { if (!yes && !dead) line.textContent = "The picture didn’t save this time, only the sound. Close a few busy apps and record again."; }); const e = plain.endsWith("mp4") ? (mode === "voice" ? "m4a" : "mp4") : "webm"; give(b, `${mode}-${new Date().toISOString().slice(0, 16).replace(/[T:]/g, "-")}.${e}`); };
          s.getVideoTracks()[0]?.addEventListener("ended", () => { if (rec && rec.state !== "inactive") rec.stop(); });
          rec.onpause = () => { t0.got += performance.now() - t0.at; hold.textContent = "Carry on"; clockOn(); }; rec.onresume = () => { t0.at = performance.now(); hold.textContent = "Pause"; };
          rec.start(1000); t0.at = performance.now(); timer = setInterval(clockOn, 250); eye.classList.add("on"); tabs.classList.add("busy"); main.textContent = "Stop"; main.disabled = false; hold.hidden = false; hold.textContent = "Pause"; api.act(); api.say("Recording");
        } catch (e) { oops(e); }
      };
      const photo = async () => {
        if (!streams.length) { main.disabled = true; try { await ready(view(await ask("getUserMedia", { video: { width: { ideal: 1920 } } }))); main.textContent = "Say cheese"; } catch (e) { return oops(e); } main.disabled = false; return; }
        main.disabled = true; time.hidden = false; await count(); time.hidden = true; const v = eye.querySelector("video"); if (dead || !v) return; const c = canvas(v.videoWidth, v.videoHeight); const x = pen(c); if (o.side) { x.translate(c.width, 0); x.scale(-1, 1); } x.drawImage(v, 0, 0); if (!api.still.matches) eye.animate([{ filter: "brightness(6)" }, { filter: "none" }], 420); main.disabled = false; give(await blob(c, "image/jpeg", 0.93), "photo.jpg");
      };
      main.onclick = () => { if (mode === "photo") return photo(); if (rec) return rec.stop(); start(); }; hold.onclick = () => { if (rec?.state === "recording") rec.pause(); else rec?.resume(); };
      host.append(el("div", { class: "desk" }, tabs, eye, time, el("div", { class: "edit-bar" }, main, hold), line, opts, out)); show();
      return () => { dead = true; clearInterval(timer); if (rec && rec.state !== "inactive") rec.stop(); free(); URL.revokeObjectURL(url); };
    },
  });
})();
