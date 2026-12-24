/*!
 * Copyright (c) 2026 Vaibhav Singh Chauhan (The Open Sourced)
 * MIT + Commons Clause: use it, change it, share it, don't sell it.
 * Keep this note. Full text in LICENSE.txt
 */
(() => {
  const { el, get } = Kit;
  const store = { read() { try { return JSON.parse(localStorage.getItem("workshop:play")); } catch { return null; } }, write(v) { try { localStorage.setItem("workshop:play", JSON.stringify(v)); } catch { /* private window: nothing is kept */ } } };
  const START = { html: '<h1>Hello, Otto</h1>\n<p>He has eaten <b id="n">0</b> mugs.</p>\n<button id="feed">Feed him</button>', css: "body {\n  font-family: system-ui, sans-serif;\n  padding: 2rem;\n  background: #ffcf33;\n}\n\nbutton {\n  padding: 0.8em 1.4em;\n  border: 0;\n  border-radius: 99px;\n  background: #0e1626;\n  color: white;\n  font-size: 1rem;\n}", js: 'let mugs = 0;\n\ndocument.querySelector("#feed").onclick = () => {\n  mugs++;\n  document.querySelector("#n").textContent = mugs;\n  console.log("Mugs so far:", mugs);\n};' };
  const NAMES = { html: "HTML", css: "CSS", js: "JavaScript" };
  // Runs inside the preview, before your code. It passes console lines and errors back out.
  const WIRE = (key) => `(()=>{const s=(v,d=0)=>{if(typeof v==="string")return d?JSON.stringify(v):v;if(typeof v==="function")return "function "+(v.name||"");if(v instanceof Error)return String(v);if(v instanceof Element)return "<"+v.tagName.toLowerCase()+">";if(v&&typeof v==="object"){try{return JSON.stringify(v,null,1).replace(/\\n\\s*/g," ")}catch{return String(v)}}return String(v)};const go=(k,a)=>parent.postMessage({key:${JSON.stringify(key)},k,t:a.map((x)=>s(x)).join(" ")},"*");for(const k of ["log","info","warn","error","debug"]){const was=console[k];console[k]=(...a)=>{go(k,a);was.apply(console,a)}}addEventListener("error",(e)=>go("error",[e.message+(e.lineno?" (line "+e.lineno+")":"")]));addEventListener("unhandledrejection",(e)=>go("error",["Not caught: "+(e.reason&&e.reason.message||e.reason)]))})();`;
  Workshop.tool("playground", {
    jobs: { "html-playground": { tab: "html" }, "css-playground": { tab: "css" }, "javascript-playground": { tab: "js" } },
    mount(host, api) {
      const kept = store.read(); const code = { ...START, ...(kept && typeof kept === "object" ? kept : {}) }; let key = ""; let timer; let auto = true; const tabs = {}; const boxes = {};
      const frame = el("iframe", { class: "play-view", title: "Your page", sandbox: "allow-scripts allow-modals allow-forms" }); const lines = el("div", { class: "play-log mono", role: "log", "aria-label": "Console", tabindex: "0" });
      const say = (k, t) => { lines.append(el("p", { class: k === "error" ? "is-error" : k === "warn" ? "is-warn" : "" }, t.slice(0, 4000))); while (lines.children.length > 300) lines.firstChild.remove(); lines.scrollTop = lines.scrollHeight; };
      const page = (wire) => `<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<title>My page</title>${wire ? `<script>${WIRE(key)}</script>` : ""}\n<style>\n${code.css.replace(/<\/style/gi, "<\\/style")}\n</style>\n</head>\n<body>\n${code.html}\n<script>${wire ? "" : "\n"}${code.js.replace(/<\/script/gi, "<\\/script")}\n</script>\n</body>\n</html>\n`;
      const run = () => { clearTimeout(timer); key = String(Math.random()); lines.replaceChildren(); frame.srcdoc = page(true); };
      const later = () => { store.write(code); clearTimeout(timer); if (auto) timer = setTimeout(run, 500); };
      const hear = (e) => { if (e.source === frame.contentWindow && e.data?.key === key) say(e.data.k, String(e.data.t)); }; addEventListener("message", hear);
      const show = (k) => { for (const x of Object.keys(NAMES)) { tabs[x].setAttribute("aria-pressed", String(x === k)); boxes[x].hidden = x !== k; } };
      for (const k of Object.keys(NAMES)) {
        tabs[k] = el("button", { type: "button", class: "play-tab", onclick: () => show(k) }, NAMES[k]); const a = el("textarea", { class: "text-in mono", rows: "16", spellcheck: "false", autocapitalize: "off", "aria-label": `Your ${NAMES[k]}` }); a.value = code[k]; a.addEventListener("input", () => { code[k] = a.value; later(); });
        a.addEventListener("keydown", (e) => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); run(); } if (e.key === "Tab" && !e.shiftKey && !e.ctrlKey && !e.altKey && a.dataset.esc !== "1") { e.preventDefault(); a.setRangeText("  ", a.selectionStart, a.selectionEnd, "end"); a.dispatchEvent(new Event("input")); } a.dataset.esc = e.key === "Escape" ? "1" : ""; }); boxes[k] = a;
      }
      const again = el("input", { type: "checkbox", role: "switch", "aria-label": "Run as I type", onchange: () => { auto = again.checked; } }); again.checked = true;
      host.append(el("div", { class: "edit" }, el("div", { class: "edit-bar" }, el("button", { class: "btn btn-hot", type: "button", onclick: run }, "Run"), el("label", { class: "tiny" }, "Run as I type", again), el("button", { class: "btn btn-quiet", type: "button", onclick: () => get(new Blob([page(false)], { type: "text/html" }), "my-page.html") }, "Save as a web page"), el("button", { class: "btn btn-quiet", type: "button", onclick: () => { const was = { ...code }; Object.assign(code, START); for (const k of Object.keys(NAMES)) boxes[k].value = code[k]; later(); run(); undo.hidden = false; undo.onclick = () => { Object.assign(code, was); for (const k of Object.keys(NAMES)) boxes[k].value = code[k]; later(); run(); undo.hidden = true; }; } }, "Start again")),
        el("div", { class: "pair" }, el("div", { class: "pane" }, el("div", { class: "play-tabs" }, Object.values(tabs)), Object.values(boxes)), el("div", { class: "pane" }, frame, el("h3", {}, "Console"), lines)), el("p", { class: "note" }, "Ctrl and Enter runs it. Tab adds spaces; press Escape first to move on. Your code is kept in this browser only.")));
      const undo = el("button", { class: "link", type: "button", hidden: true }, "Bring my code back"); host.querySelector(".edit-bar").append(undo); void api;
      show({ "css-playground": "css", "javascript-playground": "js" }[Workshop.now?.job] || "html"); run();
      return () => { clearTimeout(timer); removeEventListener("message", hear); };
    },
  });
})();
