/*!
 * Copyright (c) 2026 Vaibhav Singh Chauhan (The Open Sourced)
 * MIT + Commons Clause: use it, change it, share it, don't sell it.
 * Keep this note. Full text in LICENSE.txt
 */
(() => {
  const { list } = Kit;
  const JUNK = /^(utm_\w+|fbclid|gclid|gclsrc|dclid|gbraid|wbraid|msclkid|twclid|ttclid|li_fat_id|igshid|igsh|mc_cid|mc_eid|_hs(enc|mi)|__hs\w+|vero_id|oly_\w+_id|yclid|_openstat|mkt_tok|s_cid|ref_src|ref_url|spm|scm|pk_\w+|mtm_\w+|matomo_\w+|si|_ga|_gl|cmpid|trk|trkinfo)$/i;
  const open = (t) => { const s = t.trim(); if (!s) throw new Error("Paste a link first."); let u; try { u = new URL(/^[a-z][a-z\d+.-]*:/i.test(s) && !/^[\w.-]+:\d+(\/|$)/.test(s) ? s : `https://${s}`); } catch { throw new Error(`“${s.slice(0, 60)}” isn’t a whole link. It should look like https://example.com/page`); } return u; };
  const pairs = (t) => t.split("\n").map((l) => l.trim()).filter(Boolean).map((l) => { const m = l.match(/^([^=:]+?)\s*[=:]\s*(.*)$/); return m ? [m[1], m[2]] : [l, ""]; });
  const nice = (s) => { try { return decodeURIComponent(s); } catch { return s; } };
  const github = (u) => {
    if (!/(^|\.)github\.com$|^raw\.githubusercontent\.com$|^gist\.github\.com$/.test(u.hostname)) throw new Error("That isn’t a GitHub link. It should start with https://github.com/");
    const raw = u.hostname.startsWith("raw."); const p = u.pathname.split("/").filter(Boolean).map(nice); if (u.hostname.startsWith("gist.")) return [["Kind", "Gist"], ["Owner", p[0] || "none"], ["Gist", p[1] || "none"]];
    if (!p.length) throw new Error("That’s GitHub’s front page. Paste a link to a project."); const [owner, name, kind, ...rest] = raw ? [p[0], p[1], "blob", ...p.slice(2)] : p; const repo = name?.replace(/\.git$/, ""); const out = [["Kind", !name ? "Person or team" : { blob: "File", tree: "Folder", issues: rest[0] ? "Issue" : "Issues", pull: "Pull request", commit: "Commit", releases: "Releases", actions: "Actions", wiki: "Wiki" }[kind] || "Project"], ["Owner", owner]];
    if (!name) return out; out.push(["Project", repo]); if (kind === "blob" || kind === "tree") { if (rest[0]) out.push(["Branch, tag or commit", rest[0]]); if (rest.length > 1) out.push([kind === "blob" ? "File" : "Folder", rest.slice(1).join("/")]); } if (["issues", "pull"].includes(kind) && rest[0]) out.push(["Number", rest[0]]); if (kind === "commit" && rest[0]) out.push(["Commit", rest[0]]); const ln = u.hash.match(/^#L(\d+)(?:-L(\d+))?/); if (ln) out.push(["Lines", ln[2] ? `${ln[1]} to ${ln[2]}` : ln[1]]);
    out.push(["Copy it with HTTPS", `git clone https://github.com/${owner}/${repo}.git`], ["Copy it with SSH", `git clone git@github.com:${owner}/${repo}.git`]); if (kind === "blob" && rest.length > 1) out.push(["Just the file", `https://raw.githubusercontent.com/${owner}/${repo}/${rest.join("/")}`]); return out;
  };
  const is = (...k) => (o) => k.includes(o.what);
  Workshop.tool("link-lab", {
    jobs: { "url-parser": { what: "apart" }, "query-string-parser": { what: "query" }, "url-cleaner": { what: "clean", only: "all" }, "utm-cleaner": { what: "clean", only: "utm" }, "utm-builder": { what: "tag" }, "query-string-builder": { what: "build" }, "github-url-parser": { what: "github" } },
    options: [
      { id: "what", type: "select", label: "What to do", value: "clean", of: [["clean", "Take the tracking off"], ["apart", "Take a link apart"], ["query", "Read the bit after the ?"], ["tag", "Add campaign tags (UTM)"], ["build", "Build a link from parts"], ["github", "Read a GitHub link"]] },
      { id: "links", type: "area", label: "Links, one on each line", rows: 5, value: "https://example.com/mugs?size=tiny&utm_source=news&utm_medium=email&fbclid=abc123#blue", show: is("clean") }, { id: "only", type: "pick", label: "Take off", value: "all", of: [["all", "All known tracking"], ["utm", "Just utm tags"], ["every", "Everything after the ?"]], show: is("clean") }, { id: "hash", type: "toggle", label: "Take off the # part too", value: false, show: is("clean") },
      { id: "link", type: "area", label: "Link", rows: 3, value: "https://otto:lid@shop.example.com:8080/mugs/tiny?size=small&colour=sky%20blue&colour=red#reviews", show: is("apart", "query") }, { id: "gh", type: "area", label: "GitHub link", rows: 3, value: "https://github.com/octocat/Hello-World/blob/master/README", show: is("github") },
      { id: "page", type: "text", label: "Your page", value: "https://example.com/mugs", show: is("tag", "build") }, { id: "source", type: "text", label: "Where it’s posted (source)", value: "newsletter", show: is("tag") }, { id: "medium", type: "text", label: "What kind of place (medium)", value: "email", show: is("tag") }, { id: "campaign", type: "text", label: "Campaign", value: "spring sale", show: is("tag") }, { id: "term", type: "text", label: "Search word (term)", value: "", hint: "Optional", show: is("tag") }, { id: "content", type: "text", label: "Which button (content)", value: "", hint: "Optional", show: is("tag") }, { id: "low", type: "toggle", label: "Small letters, no spaces", hint: "So “Spring Sale” and “spring sale” count as one", value: true, show: is("tag") },
      { id: "parts", type: "area", label: "One name = value on each line", rows: 5, value: "size = tiny\ncolour = sky blue\nmugs = 3", show: is("build") },
    ],
    run(_, o) {
      if (o.what === "clean") {
        const lines = o.links.split("\n").filter((l) => l.trim()); if (!lines.length) throw new Error("Paste a link first."); let gone = 0; const names = new Set();
        const out = lines.map((l) => { const u = open(l); const all = [...u.searchParams.keys()]; const drop = all.filter((k) => (o.only === "every" ? true : o.only === "utm" ? /^utm_/i.test(k) : JUNK.test(k))); drop.forEach((k) => names.add(k)); gone += drop.length; if (o.only === "every") u.search = ""; else if (drop.length) u.search = u.search.slice(1).split("&").filter((x) => { const k = nice(x.split("=")[0].replace(/\+/g, " ")); return !drop.includes(k); }).join("&"); if (o.hash) u.hash = ""; return u.href; });
        return { text: out.join("\n"), mono: true, stats: [["Links", String(lines.length)], ["Tags taken off", String(gone)]], note: names.size ? `Taken off: ${[...names].join(", ")}.` : "No tracking tags in there. It was already clean." };
      }
      if (o.what === "apart") { const u = open(o.link); const rows = [["Kind", u.protocol.replace(":", "")], u.username && ["Name", nice(u.username)], u.password && ["Password", nice(u.password)], ["Website", u.hostname], u.port && ["Port", u.port], ["Page", nice(u.pathname)], ...[...u.searchParams].map(([k, v]) => [k, v || "(empty)"]), u.hash && ["Part of the page", nice(u.hash.slice(1))]].filter(Boolean); return { node: list(rows), copy: rows.map(([k, v]) => `${k}: ${v}`).join("\n"), note: u.password ? "There’s a password in this link. Don’t share it." : "" }; }
      if (o.what === "query") { const s = o.link.trim(); const q = s.includes("?") ? s.slice(s.indexOf("?") + 1).split("#")[0] : /:\/\//.test(s) ? "" : s; const p = [...new URLSearchParams(q)]; if (!p.length) throw new Error("There’s nothing after a ? in that link."); const obj = {}; for (const [k, v] of p) Object.defineProperty(obj, k, { value: Object.hasOwn(obj, k) ? [obj[k], v].flat() : v, enumerable: true, configurable: true }); return { node: list(p.map(([k, v]) => [k, v || "(empty)"])), text: JSON.stringify(obj, null, 2), mono: true, stats: [["Parts", String(p.length)]] }; }
      if (o.what === "github") { const s = o.gh.trim().replace(/^git@github\.com:/, "https://github.com/"); const rows = github(open(s)); return { node: list(rows), copy: rows.map(([k, v]) => `${k}: ${v}`).join("\n") }; }
      const u = open(o.page);
      if (o.what === "tag") { const fix = (s) => (o.low ? s.trim().toLowerCase().replace(/\s+/g, "-") : s.trim()); if (!o.source.trim()) throw new Error("Say where the link will be posted, like “newsletter”."); for (const k of ["source", "medium", "campaign", "term", "content"]) { if (fix(o[k])) u.searchParams.set(`utm_${k}`, fix(o[k])); } return { text: u.href, mono: true, note: "Use the same words every time, or your reports will split one campaign into several." }; }
      const p = pairs(o.parts); for (const [k, v] of p) u.searchParams.append(k, v); return { text: u.href.replace(/\+/g, "%20"), mono: true, stats: [["Parts", String(p.length)], ["Letters", String(u.href.length)]], note: u.href.length > 2000 ? "That’s very long. Some apps cut links after about 2,000 letters." : "" };
    },
  });
})();
