/*!
 * Copyright (c) 2026 Vaibhav Singh Chauhan (The Open Sourced)
 * MIT + Commons Clause: use it, change it, share it, don't sell it.
 * Keep this note. Full text in LICENSE.txt
 */
// Turns talking into words with TinyASR, on this computer. The work runs to one side, so the page doesn't freeze.
(() => {
  // Each language comes from a pack of 30 to 40 MB, fetched once from the place its makers publish it and then kept in the browser.
  // The version is pinned and every pack is checked against its fingerprint, so what arrives is what we tested.
  const FROM = "https://huggingface.co/TelegramMessenger/TinyASR/resolve/0b8ad96c026b90e3d47e20fa2b3d7b0c87a68239/models/";
  const PACKS = {
    "am": [36730123, "51a75b6df8bdc1b1d220015c5a9849499dfe63b8e1c59b7e9d4fa5777f6bb827"],
    "ar": [31288180, "ab77dcb6a17fd2b4b0d0ecf1534f6b1147ab28dbabcd6e5a4c4340bdd5eeb4e3"],
    "be": [36771925, "550c75a2e67f7d9a8f9a294a30d174ea3d4e6823035ce7905581f034c406f744"],
    "bg-sr-hr-bs-sl-mk": [36792910, "5a0818f88129b4ca15a6e5684901329a056661d9b8b8025d69ac8bb242d9d189"],
    "bn": [35834382, "acf676cdf33b97072f83224a5af7af105f1a4d86d7e448b6a4afc5d387cba791"],
    "el": [35845004, "d3f8672c1908d2bcc34c92ee33b32ea89deea0c0e94559b923d5b4a7f3cc2361"],
    "en-es-it-pt": [32201841, "7f2dcfcf16abd076769291aff538afa48ae08697c1ec69b90c7b9896f28b2e20"],
    "en-km": [30127841, "3c967ecf85208ef859f8610084df306b844f01a82f072aeda1413f960774d590"],
    "en-ru-uk": [33400935, "5215d4e6c90b9c119f1267862d83833ba5b6ea9c28c5df4ebefe4265e26f2f53"],
    "fa": [35815690, "88dce8f9af55e337f325834222808017fe5764a35e5a8ac52375b4779808e71f"],
    "fr-de": [32274593, "bad824503ae2250abab9004e36e863746e540209e01200a2294314e185a6b226"],
    "gu-bn-pa-si-or-as": [38290793, "5199fb8981ed019731d7baa1b078043607814b9c10ee76f0ef741a4583d9c83d"],
    "he": [37799563, "dcda824d137c690816796803af6dfccaab82beb3a1d9387e446803b12aa2d365"],
    "hi-mr-ur": [31845582, "e3e961db0dfb0fc7508b70015280a1e7aae97d5a458840ca08b7d475e59a94ed"],
    "hu-fi-et": [37774766, "1a9748a89206e1dd0d34111d36e9c26e6ce81118da9258287601adcaaebca353"],
    "id-ms": [31307736, "5f4dc3a9a59b4ffbac3dfcef3cbd487c1859cb3967f38c1400e7a85230ae7eac"],
    "ja": [38764152, "a45ae9ceefd835f445129186d305162ee40a2c7603b2c8bd762e4a51cbb303d7"],
    "ka-hy": [36813389, "28977ea8f4dae34968e1bc8f717dc8c34773fdbad97e5991c4fa369e22e5d73b"],
    "kk-ky": [37766858, "9af0bc3bb49824d7c5e02a9f81118b19d5d8984af75479a8ab18e8e0ccc7bd12"],
    "ko": [37771646, "90628502ceb88b0d06f7d47a0d01f2a2c5be7ff5df940050c8a58837396a24f0"],
    "ku": [36787158, "142e1985f19571e75761fecd7d40d27d67f6c21090e4245cdebbb28205b08ae8"],
    "lt-lv": [36807639, "908d833e27a77289c20ff114b9567e45836d33eb7b79af037df649906b7d6991"],
    "mn": [36715471, "4ad0c074a4996f2e7de27a96504b5967fb53dc218b1c701c7c7b34d87f50f295"],
    "my": [35838550, "d0deec7b8c745e5f66424c3b98e745d300b0c5f881372a040216dfcbdffda7ce"],
    "nl-sv-no-da-is-af": [38278216, "f3953e13b986071c11fc333ae6d9ca973fc0a67e9364fb5203e4ac7082e8d234"],
    "pl-cs-sk": [31813763, "66ecf9a7b787e9dc77e8b1eb56357e38f309101ea8c531825b34961f8da891fd"],
    "ro-sq": [36809390, "3ded1e7a2330cf38ebabbf1521d90f91ab6f3c32fbf01be009910fc190546d91"],
    "ta-te-kn-ml": [38749394, "650a602c38c3472f0edc7aed79419fa059dc1b8887dc2e49e2333503add04853"],
    "tg": [36742394, "362f72d70df36b7c7dfeb78b440165d2c3035468dcb39eed0997aa371ebe2f69"],
    "th-lo": [36804870, "0293cfe94a3a344c308365e348570427d6436f7bcc737da961d69eedc4c2b7d8"],
    "tk": [36778359, "17c8a03f92f6a80f3d20536fea81b685b8fe801f7b2226c767cf0f27fb27c967"],
    "tr-az": [31313496, "8c24de3262e4615cb0734a32be7ebf9e48eaddf60d9a9bfd4f95d16bb0691a78"],
    "tt-ba": [37754681, "3417ec872ce7cd9fff0935534a01d788d05b66d5c3e1b6c84f2b46d020442052"],
    "uz": [34192838, "28593eb4d94907077162a508c3953913e25ee1ae7e1c49888812e86e4a955546"],
    "vi": [36794068, "57435cb0ccc03aabd571b15fe550dcb5474f7abc75d4e7f541aaa7d5cf6d25fe"],
    "yue": [39728127, "8e7cce5aed5c546930259bb7f0eb5073b72194c2a403775b5b30e00c32fec29e"],
    "zh": [37248428, "533cd1ccf30fc6f4e0308dfa81f80f0323bacc51a927c1850a24e7a8e176bb59"],
  };
  // Code, name, its own name, pack, and mistakes in every 100 words, as measured by the makers on clear recordings (the FLEURS test, or Common Voice where FLEURS has none).
  // "c" counts letters, for writing without spaces. "x" means we found no free recordings to try it on ourselves. Then other spellings or accents it can write.
  const LANGS = [
    ["en", "English", "English", "en-ru-uk", 7.8], ["ru", "Russian", "Русский", "en-ru-uk", 5.1], ["uk", "Ukrainian", "Українська", "en-ru-uk", 6.5],
    ["es", "Spanish", "Español", "en-es-it-pt", 5.7], ["it", "Italian", "Italiano", "en-es-it-pt", 4.9], ["pt", "Portuguese", "Português", "en-es-it-pt", 6.5],
    ["fr", "French", "Français", "fr-de", 8.8], ["de", "German", "Deutsch", "fr-de", 7.7],
    ["nl", "Dutch", "Nederlands", "nl-sv-no-da-is-af", 11.3], ["sv", "Swedish", "Svenska", "nl-sv-no-da-is-af", 14.5], ["da", "Danish", "Dansk", "nl-sv-no-da-is-af", 16.8], ["is", "Icelandic", "Íslenska", "nl-sv-no-da-is-af", 10.8], ["af", "Afrikaans", "Afrikaans", "nl-sv-no-da-is-af", 18.8],
    ["no-Bokmål", "Norwegian", "Norsk", "nl-sv-no-da-is-af", 9.5, "", [["no-Bokmål", "Bokmål"], ["no-Nynorsk", "Nynorsk (rough: about 73 words in 100 come out right)"]]],
    ["pl", "Polish", "Polski", "pl-cs-sk", 7], ["cs", "Czech", "Čeština", "pl-cs-sk", 7.5], ["sk", "Slovak", "Slovenčina", "pl-cs-sk", 5.6],
    ["bg", "Bulgarian", "Български", "bg-sr-hr-bs-sl-mk", 9.2], ["hr", "Croatian", "Hrvatski", "bg-sr-hr-bs-sl-mk", 8.7], ["bs", "Bosnian", "Bosanski", "bg-sr-hr-bs-sl-mk", 8.2], ["sl", "Slovenian", "Slovenščina", "bg-sr-hr-bs-sl-mk", 10.3], ["mk", "Macedonian", "Македонски", "bg-sr-hr-bs-sl-mk", 6],
    ["sr", "Serbian", "Српски", "bg-sr-hr-bs-sl-mk", 6.4, "", [["sr", "Cyrillic letters"], ["sr_latn", "Latin letters"]]],
    ["be", "Belarusian", "Беларуская", "be", 10.6], ["lt", "Lithuanian", "Lietuvių", "lt-lv", 12.1], ["lv", "Latvian", "Latviešu", "lt-lv", 6.8],
    ["hu", "Hungarian", "Magyar", "hu-fi-et", 13.6], ["fi", "Finnish", "Suomi", "hu-fi-et", 9.1], ["et", "Estonian", "Eesti", "hu-fi-et", 9.7],
    ["ro", "Romanian", "Română", "ro-sq", 10.9], ["sq", "Albanian", "Shqip", "ro-sq", 12.8, "x"], ["el", "Greek", "Ελληνικά", "el", 10.6], ["ka", "Georgian", "ქართული", "ka-hy", 13.2], ["hy", "Armenian", "Հայերեն", "ka-hy", 13.5],
    ["tr", "Turkish", "Türkçe", "tr-az", 7.5], ["az", "Azerbaijani", "Azərbaycan dili", "tr-az", 10.6], ["kk", "Kazakh", "Қазақша", "kk-ky", 7.9], ["ky", "Kyrgyz", "Кыргызча", "kk-ky", 10.4],
    ["uz-Latn", "Uzbek", "Oʻzbekcha", "uz", 10.1, "", [["uz-Latn", "Latin letters"], ["uz-Cyrl", "Cyrillic letters"], ["uz-Latin-Russian", "Latin letters, with Russian mixed in"]]],
    ["tk", "Turkmen", "Türkmençe", "tk", 14.9, "x"], ["tt", "Tatar", "Татарча", "tt-ba", 6.5, "x"], ["ba", "Bashkir", "Башҡортса", "tt-ba", 6.3, "x"], ["tg", "Tajik", "Тоҷикӣ", "tg", 11.8], ["mn", "Mongolian", "Монгол", "mn", 11.9],
    ["ar", "Arabic", "العربية", "ar", 5, "", [["ar", "Standard Arabic"], ["ar-EG", "Egypt"], ["ar-Levantine", "Levant"], ["ar-Gulf", "Gulf"], ["ar-IQ", "Iraq"], ["ar-MA", "Morocco"], ["ar-DZ", "Algeria"], ["ar-TN", "Tunisia"], ["ar-LY", "Libya"], ["ar-SD", "Sudan"], ["ar-YE", "Yemen"], ["ar-MR", "Mauritania"]]],
    ["he", "Hebrew", "עברית", "he", 20.3], ["fa", "Persian", "فارسی", "fa", 5.5], ["ku-Kurmanji", "Kurdish (Kurmanji)", "Kurmancî", "ku", 34.8, "x"], ["ku-Sorani", "Kurdish (Sorani)", "سۆرانی", "ku", 27.8],
    ["hi", "Hindi", "हिन्दी", "hi-mr-ur", 10.4, "", [["hi", "English words in English letters"], ["hi-Deva", "Everything in Hindi letters"]]], ["mr", "Marathi", "मराठी", "hi-mr-ur", 18.2, "", [["mr", "English words in English letters"], ["mr-Deva", "Everything in Marathi letters"]]], ["ur", "Urdu", "اردو", "hi-mr-ur", 13.1],
    ["bn", "Bengali", "বাংলা", "bn", 14.4], ["gu", "Gujarati", "ગુજરાતી", "gu-bn-pa-si-or-as", 17.6], ["pa", "Punjabi", "ਪੰਜਾਬੀ", "gu-bn-pa-si-or-as", 16.6], ["or", "Odia", "ଓଡ଼ିଆ", "gu-bn-pa-si-or-as", 19.7], ["as", "Assamese", "অসমীয়া", "gu-bn-pa-si-or-as", 19.5], ["si", "Sinhala", "සිංහල", "gu-bn-pa-si-or-as", null],
    ["ta", "Tamil", "தமிழ்", "ta-te-kn-ml", 25], ["te", "Telugu", "తెలుగు", "ta-te-kn-ml", 21.2], ["kn", "Kannada", "ಕನ್ನಡ", "ta-te-kn-ml", 19], ["ml", "Malayalam", "മലയാളം", "ta-te-kn-ml", 18.7],
    ["id", "Indonesian", "Bahasa Indonesia", "id-ms", 5.9], ["ms", "Malay", "Bahasa Melayu", "id-ms", 8.5], ["vi", "Vietnamese", "Tiếng Việt", "vi", 6.8], ["am", "Amharic", "አማርኛ", "am", 17.8],
    ["zh-Hans", "Chinese (Mandarin)", "普通话", "zh", 10, "c", [["zh-Hans", "Simplified writing"], ["zh-Hant", "Traditional writing"]]], ["yue", "Cantonese", "廣東話", "yue", 11.1, "c"], ["ja", "Japanese", "日本語", "ja", 7.7, "c", [["ja", "Normal writing"], ["ja-Hira", "All in hiragana"], ["ja-Kana", "All in katakana"]]], ["ko", "Korean", "한국어", "ko", 5.5, "c"],
    ["th", "Thai", "ไทย", "th-lo", 8.7, "c"], ["lo", "Lao", "ລາວ", "th-lo", 15, "c"], ["my", "Burmese", "မြန်မာ", "my", 6.8, "c"], ["km", "Khmer", "ខ្មែរ", "en-km", 8.6, "c"],
  ].map(([id, name, own, pack, wrong, tag = "", kinds]) => ({ id, name, own, pack, right: wrong == null ? null : Math.round(100 - wrong), what: tag === "c" ? "letters" : "words", tried: tag !== "x", kinds, grade: wrong == null ? "new" : wrong <= 10 ? "great" : wrong <= 20 ? "good" : "rough", rtl: /^(ar|he|fa|ur|ku-Sorani)$/.test(id), tight: /^(zh-Hans|yue|ja|th|lo|my|km)$/.test(id) })).sort((a, b) => a.name.localeCompare(b.name, "en"));
  // Languages the guesser often takes for each other.
  const TWINS = [["kk", "ky"], ["hr", "sr", "bs"], ["id", "ms"], ["or", "bn", "as"], ["no-Bokmål", "da", "sv"]];
  const byId = Object.fromEntries(LANGS.map((l) => [l.id, l]));
  const twins = (id) => (TWINS.find((t) => t.includes(id)) || []).filter((x) => x !== id).map((x) => byId[x].name);
  const count = new Set(LANGS.map((l) => l.name.replace(/ \(.*/, ""))).size;

  /* ---- Language packs, kept in the browser ---- */
  const BOX = "otto-languages"; let door; const loose = new Map();
  const open = () => (door ||= new Promise((ok, no) => { const r = indexedDB.open(BOX, 1); r.onupgradeneeded = () => r.result.createObjectStore("packs"); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }).catch((e) => { door = null; throw e; }));
  const shelf = async (mode, fn) => { const db = await open(); return new Promise((ok, no) => { const t = db.transaction("packs", mode); const q = fn(t.objectStore("packs")); t.oncomplete = () => ok(q?.result); t.onerror = t.onabort = () => no(t.error); }); };
  const saved = async () => { try { return [...new Set([...(await shelf("readonly", (s) => s.getAllKeys())), ...loose.keys()])].filter((k) => PACKS[k]); } catch { return [...loose.keys()]; } };
  const forget = async () => { loose.clear(); try { await shelf("readwrite", (s) => s.clear()); } catch { /* nothing was kept */ } };
  const print = async (b) => (crypto.subtle ? [...new Uint8Array(await crypto.subtle.digest("SHA-256", b))].map((x) => x.toString(16).padStart(2, "0")).join("") : null);
  const pack = async (id, tell = () => {}) => {
    if (loose.has(id)) return loose.get(id);
    const [size, mark] = PACKS[id];
    try { const b = await shelf("readonly", (s) => s.get(id)); if (b?.byteLength === size) return b; } catch { /* fetch it instead */ }
    const lost = "The language pack didn’t arrive. Check your internet connection and try again. You only need it once for each language."; const stop = new AbortController(); let halt; let b;
    try {
      const r = await fetch(`${FROM}${id}.tzf.gz`, { signal: stop.signal, credentials: "omit", referrerPolicy: "no-referrer" }); if (!r.ok) throw new Error(lost);
      const all = new Uint8Array(size); let at = 0; const from = r.body.getReader();
      for (;;) { const { done, value } = await from.read(); if (done) break; if (at + value.length > size) throw new Error(lost); all.set(value, at); at += value.length; try { tell(at / size, at, size); } catch (e) { halt = e; stop.abort(); throw e; } }
      if (at !== size) throw new Error(lost); b = all.buffer;
    } catch (e) { throw halt || new Error(lost); }
    const got = await print(b); if (got && got !== mark) throw new Error("The language pack arrived damaged, so it wasn’t used. Try again.");
    try { await shelf("readwrite", (s) => s.put(b, id)); } catch { loose.set(id, b); }
    return b;
  };

  /* ---- Opening files a piece at a time, so long ones fit ---- */
  const RATE = 16000; const PIECE = 300; const u8 = async (b) => new Uint8Array(await b.arrayBuffer());
  const mix = (b) => { const a = b.getChannelData(0); if (b.numberOfChannels === 1) return a; const o = new Float32Array(a.length); const n = b.numberOfChannels; for (let c = 0; c < n; c++) { const d = b.getChannelData(c); for (let i = 0; i < o.length; i++) o[i] += d[i] / n; } return o; };
  const decode = async (buf) => mix(await new OfflineAudioContext(1, 1, RATE).decodeAudioData(buf));
  const four = (u, i) => String.fromCharCode(u[i], u[i + 1], u[i + 2], u[i + 3]);
  // WAV: raw numbers, so any stretch can be cut out and given its own small header.
  const wavParts = async (f) => {
    const head = await u8(f.slice(0, 12)); if (head.length < 12 || four(head, 0) !== "RIFF" || four(head, 8) !== "WAVE") return null;
    let at = 12; let fmt; let data;
    for (let i = 0; i < 64 && at + 8 <= f.size && !data; i++) { const h = await u8(f.slice(at, at + 8)); const n = new DataView(h.buffer).getUint32(4, true); const id = four(h, 0); if (id === "fmt ") fmt = await u8(f.slice(at + 8, at + 8 + n)); if (id === "data") data = [at + 8, Math.min(n || Infinity, f.size - at - 8)]; at += 8 + n + (n & 1); }
    if (!fmt || !data) return null; const v = new DataView(fmt.buffer); const per = v.getUint32(8, true); const block = v.getUint16(12, true); if (!per || !block) return null;
    const step = Math.floor((per * PIECE) / block) * block;
    return { of: data[1] / per, async *go() { for (let p = 0; p < data[1]; p += step) { const n = Math.min(step, data[1] - p); const h = new DataView(new ArrayBuffer(28 + fmt.length)); const put = (o, s) => [...s].forEach((c, i) => h.setUint8(o + i, c.charCodeAt(0))); put(0, "RIFF"); h.setUint32(4, 20 + fmt.length + n, true); put(8, "WAVEfmt "); h.setUint32(16, fmt.length, true); fmt.forEach((x, i) => h.setUint8(20 + i, x)); put(20 + fmt.length, "data"); h.setUint32(24 + fmt.length, n, true); yield await decode(await new Blob([h, f.slice(data[0] + p, data[0] + p + n)]).arrayBuffer()); } } };
  };
  // MP3: a long row of small frames. Each piece starts a few frames early, because a frame can lean on the ones before it.
  const frame = (u, i) => { if (u[i] !== 255 || (u[i + 1] & 224) !== 224) return null; const v = (u[i + 1] >> 3) & 3; const b = u[i + 2] >> 4; const r = (u[i + 2] >> 2) & 3; if (v === 1 || ((u[i + 1] >> 1) & 3) !== 1 || !b || b === 15 || r === 3) return null; const rate = [44100, 48000, 32000][r] / (v === 3 ? 1 : v === 2 ? 2 : 4); const kb = (v === 3 ? [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320] : [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160])[b]; return { len: Math.floor(((v === 3 ? 144 : 72) * kb * 1000) / rate) + ((u[i + 2] >> 1) & 1), secs: (v === 3 ? 1152 : 576) / rate }; };
  const mp3Parts = async (f) => {
    const h = await u8(f.slice(0, 10)); let at = 0; if (h.length === 10 && four(h, 0).startsWith("ID3")) at = 10 + ((h[6] & 127) << 21 | (h[7] & 127) << 14 | (h[8] & 127) << 7 | (h[9] & 127));
    const first = await u8(f.slice(at, at + 65536)); let s = 0; const sure = (u, i) => { const a = frame(u, i); const b = a && frame(u, i + a.len); return b && frame(u, i + a.len + b.len); }; while (s < first.length - 4 && !sure(first, s)) s++; if (s >= first.length - 4) return null; at += s;
    return { async *go() {
      let back = []; // where the last few frames start
      while (at < f.size - 4) {
        const from = back.length ? back[0] : at; const lead = at - from; const u = await u8(f.slice(from, from + lead + 1.3e7)); let i = lead; let secs = 0; const starts = [...back];
        while (i < u.length - 4 && secs < PIECE) { const q = frame(u, i); if (!q) { i++; continue; } if (i + q.len > u.length && from + u.length < f.size) break; starts.push(from + i); secs += q.secs; i += q.len; }
        if (!secs) return; let x; try { x = await decode(u.slice(0, Math.min(i, u.length)).buffer); } catch (e) { if (!lead) throw e; return; } const want = Math.round(secs * RATE);
        yield lead && x.length > want ? x.subarray(x.length - want) : x; at = from + i; back = starts.slice(-10);
      }
    } };
  };
  // MP4, M4A and MOV: read the list of sound samples, then fetch only those, so a huge video never has to fit in memory.
  const mp4Parts = async (f) => {
    if (!window.AudioDecoder || !window.EncodedAudioChunk) return null; const h = await u8(f.slice(0, 12)); if (four(h, 4) !== "ftyp") return null;
    let moov; for (let at = 0, n = 0; at + 8 <= f.size && n < 4000; n++) { const b = await u8(f.slice(at, at + 16)); const v = new DataView(b.buffer); let size = v.getUint32(0); const id = four(b, 4); if (size === 1) size = Number(v.getBigUint64(8)); if (!size) size = f.size - at; if (id === "moof" || size < 8) return null; if (id === "moov") moov = await u8(f.slice(at, at + size)); at += size; }
    if (!moov || moov.length < 16) return null; const v = new DataView(moov.buffer);
    const kids = (a, z) => { const o = {}; for (let i = a; i + 8 <= z;) { const n = v.getUint32(i); if (n < 8) break; (o[four(moov, i + 4)] ||= []).push([i + 8, Math.min(z, i + n)]); i += n; } return o; }; const root = kids(8, moov.length); if (root.mvex) return null;
    for (const t of root.trak || []) {
      const mdia = kids(...(kids(...t).mdia?.[0] || [0, 0])); if (!mdia.hdlr || four(moov, mdia.hdlr[0][0] + 8) !== "soun") continue;
      const md = mdia.mdhd[0][0]; const scale = v.getUint32(md + (moov[md] ? 20 : 12)); const st = kids(...kids(...mdia.minf[0]).stbl[0]); const e = st.stsd[0][0] + 8; if (four(moov, e + 4) !== "mp4a") return null;
      const channels = v.getUint16(e + 24); const rate = v.getUint32(e + 32) >>> 16; const older = v.getUint16(e + 16); let q = kids(e + 36 + (older === 1 ? 16 : older === 2 ? 36 : 0), e + v.getUint32(e)); if (!q.esds && q.wave) q = kids(...q.wave[0]); if (!q.esds) return null;
      let asc; let i = q.esds[0][0] + 4; const end = q.esds[0][1]; while (i < end && !asc) { const tag = moov[i++]; let n = 0; let c; do { c = moov[i++]; n = (n << 7) | (c & 127); } while (c & 128); if (tag === 3) { const g = moov[i + 2]; i += 3 + (g & 128 ? 2 : 0) + (g & 64 ? 1 + moov[i + 3] : 0) + (g & 32 ? 2 : 0); } else if (tag === 4) { if (moov[i] !== 0x40) return null; i += 13; } else if (tag === 5) asc = moov.slice(i, i + n); else i += n; }
      if (!asc) return null; const config = { codec: `mp4a.40.${asc[0] >> 3}`, sampleRate: rate, numberOfChannels: channels, description: asc }; try { if (!(await AudioDecoder.isConfigSupported(config)).supported) return null; } catch { return null; }
      const z = st.stsz[0][0]; const same = v.getUint32(z + 4); const total = v.getUint32(z + 8); const far = st.co64?.[0][0]; const near = st.stco?.[0][0]; const chunks = v.getUint32((far ?? near) + 4); const place = (c) => (far != null ? Number(v.getBigUint64(far + 8 + c * 8)) : v.getUint32(near + 8 + c * 4)); const sc = st.stsc[0][0]; const rules = Array.from({ length: v.getUint32(sc + 4) }, (_, k) => [v.getUint32(sc + 8 + k * 12) - 1, v.getUint32(sc + 12 + k * 12)]);
      const tt = st.stts[0][0]; let long = 0; let ticks = 0; for (let k = 0; k < v.getUint32(tt + 4); k++) { const n = v.getUint32(tt + 8 + k * 8); const d = v.getUint32(tt + 12 + k * 8); long += n * d; ticks ||= d; } const each = (ticks || 1024) / scale; if (!total || !chunks) return null;
      return { of: long / scale, async *go() {
        const out = []; let bad; const dec = new AudioDecoder({ output: (d) => { const m = new Float32Array(d.numberOfFrames); const c = new Float32Array(d.numberOfFrames); for (let k = 0; k < d.numberOfChannels; k++) { d.copyTo(c, { planeIndex: k, format: "f32-planar" }); for (let j = 0; j < m.length; j++) m[j] += c[j] / d.numberOfChannels; } out.push([m, d.sampleRate]); d.close(); }, error: (x) => { bad = x; } });
        const pour = async () => { await dec.flush(); if (bad) throw bad; const r = out[0]?.[1]; if (!r) return new Float32Array(0); const n = out.reduce((a, [m]) => a + m.length, 0); const b = new AudioBuffer({ numberOfChannels: 1, length: n, sampleRate: r }); const d = b.getChannelData(0); let p = 0; for (const [m] of out.splice(0)) { d.set(m, p); p += m.length; } const o = new OfflineAudioContext(1, Math.max(1, Math.round((n / r) * RATE)), RATE); const s = o.createBufferSource(); s.buffer = b; s.connect(o.destination); s.start(); return (await o.startRendering()).getChannelData(0); };
        try {
          dec.configure(config); let n = 0; let rule = 0; let had = 0; let c = 0;
          while (c < chunks && n < total) {
            const batch = []; for (; c < chunks && n < total && batch.length < 48; c++) { while (rules[rule + 1] && c >= rules[rule + 1][0]) rule++; const sizes = []; for (let k = 0; k < rules[rule][1] && n < total; k++, n++) sizes.push(same || v.getUint32(z + 12 + n * 4)); batch.push([place(c), sizes]); }
            const data = await Promise.all(batch.map(([p, s]) => u8(f.slice(p, p + s.reduce((a, b) => a + b, 0)))));
            for (let k = 0; k < batch.length; k++) { let p = 0; for (const s of batch[k][1]) { if (p + s > data[k].length) break; dec.decode(new EncodedAudioChunk({ type: "key", timestamp: Math.round(had * each * 1e6), data: data[k].subarray(p, p + s) })); p += s; had++; } }
            while (dec.decodeQueueSize > 400) { await Kit.pause(4); if (bad) throw bad; }
            if (had * each >= PIECE) { yield await pour(); had = 0; }
          }
          if (had) yield await pour();
        } finally { if (dec.state !== "closed") dec.close(); }
      } };
    }
    throw new Error(`${f.name} has no sound in it, so there’s nothing to write down.`);
  };
  const wholeParts = (f) => ({ async *go() { if (f.size > 1.9e9) throw new Error(`${f.name} is too big to open in one go. Save its sound as an MP3 or M4A first, then try that.`); yield await decode(await f.arrayBuffer()); } });
  const length = (f) => new Promise((ok) => { const m = document.createElement("video"); const u = URL.createObjectURL(f); const end = (n) => { clearTimeout(late); m.removeAttribute("src"); m.load(); URL.revokeObjectURL(u); ok(Number.isFinite(n) && n > 0 ? n : 0); }; const late = setTimeout(() => end(0), 5000); m.preload = "metadata"; m.onloadedmetadata = () => end(m.duration); m.onerror = () => end(0); m.src = u; });
  // Gives { of, go }: how long the file is, if that's known, and its sound in pieces, one channel at 16,000 numbers a second.
  const listen = async (f) => { let p = null; for (const way of [wavParts, mp3Parts, mp4Parts]) { try { p = await way(f); } catch (e) { if (/no sound in it/.test(e.message)) throw e; p = null; } if (p) break; } p ||= wholeParts(f); p.of ||= await length(f); return p; };

  /* ---- The crew: a few workers that write at the same time ---- */
  const work = () => {
    let x; let m = 0; let lid = 0; let err; let quiet; let para; const T = new TextDecoder(); const S = new TextEncoder();
    const mem = () => new Uint8Array(x.memory.buffer); const str = (p) => { if (!p) return ""; const u = mem(); let e = p; while (u[e]) e++; return T.decode(u.slice(p, e)); }; const put = (b) => { const p = x.tinyasr_alloc(b.length); mem().set(b, p); return [p, b.length]; }; const drop = (a) => x.tinyasr_dealloc(...a);
    const sound = (d, fn) => { const p = x.tinyasr_alloc(d.length * 4); new Float32Array(x.memory.buffer, p, d.length).set(d); try { return fn(p); } finally { x.tinyasr_dealloc(p, d.length * 4); } };
    const jobs = {
      async start(q) { let o; try { o = WebAssembly.validate(q.fast) ? q.fast : q.plain; } catch { o = q.plain; } x = (await WebAssembly.instantiate(o, { env: { now: () => performance.now() / 1000 } })).instance.exports; err = x.tinyasr_alloc(512); quiet = q.vad; para = q.para; },
      pack(q) { if (m) x.tinyasr_free(m); const a = put(new Uint8Array(q.data)); const v = put(quiet); m = x.tinyasr_load(a[0], a[1], v[0], v[1], err, 512); drop(a); drop(v); if (!m) throw new Error(str(err)); const p = put(para); x.tinyasr_set_para(m, p[0], p[1], err, 512); drop(p); },
      // The careful pass (4) reads best, but now and then it throws a whole stretch away. So any long gap gets a second, simpler pass (1), and whatever that hears is put back.
      write(q) {
        const pass = (pcm, care, say) => {
          const l = put(S.encode(`${q.lang}\0`)); const f = x.tinyasr_file_new(m, l[0], care, err, 512); drop(l); if (!f) throw new Error(str(err)); const words = []; const pull = () => { for (let r; (r = x.tinyasr_file_next(f));) words.push(...JSON.parse(str(r))); };
          for (let i = 0; i < pcm.length; i += 80000) { const s = pcm.subarray(i, i + 80000); sound(s, (p) => x.tinyasr_file_push(f, p, s.length)); pull(); if (say) self.postMessage({ id: q.id, at: x.tinyasr_file_position(f) }); }
          x.tinyasr_file_finish(f); pull(); x.tinyasr_file_free(f); return words;
        };
        const words = pass(q.pcm, 4, true); const all = q.pcm.length / 16000; const real = words.filter((w) => w.text.trim()); const out = []; let last = 0; const again = (from, to) => { if (to - from < (real.length ? 8 : 0.3)) return; const more = pass(q.pcm.subarray(Math.round(from * 16000), Math.round(to * 16000)), 1); for (const w of more) out.push({ ...w, start: w.start + from, end: w.end + from }); };
        for (const w of words) { if (w.text.trim()) { again(last, w.start); last = w.end; } out.push(w); } again(last, all); return out;
      },
      ears(q) { const a = put(q.data); lid = x.tinylid_load(a[0], a[1]); drop(a); if (!lid) throw new Error("no ears"); const v = put(quiet); x.tinylid_set_vad(lid, v[0], v[1]); drop(v); },
      guess(q) { const c = put(S.encode(`${q.of}\0`)); const o = x.tinyasr_alloc(32); const s = x.tinyasr_alloc(4); const r = sound(q.pcm, (p) => x.tinylid_detect(lid, p, q.pcm.length, c[0], o, 32, s)); const out = { found: r === 1 || !!str(o), lang: str(o), sure: new Float32Array(x.memory.buffer, s, 1)[0] }; drop(c); x.tinyasr_dealloc(o, 32); x.tinyasr_dealloc(s, 4); return r < 0 ? { found: false } : out; },
    };
    self.onmessage = async ({ data: q }) => { try { self.postMessage({ id: q.id, done: true, out: await jobs[q.do](q) }); } catch (e) { self.postMessage({ id: q.id, error: String(e?.message || e) }); } };
  };
  let crew = []; let kit; let n = 0; const text64 = (s) => fflate.gunzipSync(Uint8Array.from(atob(s), (c) => c.charCodeAt(0)));
  const hire = async () => {
    await Kit.need("asr-engine", "fflate"); kit ||= { fast: text64(AsrEngine.fast), plain: text64(AsrEngine.plain), vad: text64(AsrHelpers.vad), para: text64(AsrHelpers.para) };
    const url = URL.createObjectURL(new Blob([`(${work.toString()})()`], { type: "text/javascript" })); const w = new Worker(url); const waits = new Map(); const me = { w, pack: "", busy: false };
    w.onmessage = ({ data: d }) => { const q = waits.get(d.id); if (!q) return; if (d.at != null) { try { q.tell?.(d.at); } catch (e) { waits.delete(d.id); q.no(e); } return; } waits.delete(d.id); if (d.error) q.no(new Error("The writer tripped over this recording. Try again, or try another file.")); else q.ok(d.out); };
    w.onerror = (e) => { e.preventDefault?.(); for (const q of waits.values()) q.no(new Error("This computer ran out of room for the job. Close some tabs and try again.")); waits.clear(); };
    me.ask = (q, move, tell) => new Promise((ok, no) => { const id = ++n; waits.set(id, { ok, no, tell }); w.postMessage({ ...q, id }, move || []); }); me.fail = (e) => { for (const q of waits.values()) q.no(e); waits.clear(); };
    try { await me.ask({ do: "start", ...kit }); } catch { w.terminate(); throw new Error("The writer couldn’t get going in this browser. Try the latest Chrome, Edge, Firefox or Safari."); } finally { URL.revokeObjectURL(url); }
    crew.push(me); return me;
  };
  const stop = () => { for (const c of crew) { c.w.terminate(); c.fail(new Error("Stopped.")); } crew = []; };
  // Leave the computer some room for everything else it is doing.
  const hands = () => Math.max(1, Math.min(4, Math.floor((navigator.hardwareConcurrency || 2) / 2), (navigator.deviceMemory || 8) <= 4 ? 2 : 4));

  // Listens to up to three short stretches and adds up the votes.
  const guess = async (f, check = () => {}) => {
    await Kit.need("asr-guess"); let part; try { part = (await (await listen(f)).go().next()).value; } catch (e) { if (e instanceof DOMException || /decod/i.test(e.message)) throw new Error(`There’s no sound your browser can read in ${f.name}.`); throw e; } check(); if (!part?.length) return null; const me = crew[0] || (await hire()); if (!me.ears) { await me.ask({ do: "ears", data: text64(AsrGuess) }); me.ears = true; } const votes = {}; const span = RATE * 45; const all = Math.max(0, part.length - span); let heard = 0;
    for (const at of all ? [0, all / 2, all] : [0]) { check(); const pcm = part.slice(Math.round(at), Math.round(at) + span); const r = await me.ask({ do: "guess", pcm, of: LANGS.map((l) => l.id).join() }, [pcm.buffer]); if (!r.found || !byId[r.lang]) continue; heard++; votes[r.lang] = (votes[r.lang] || 0) + r.sure; if (heard === 1 && r.sure > 0.9) break; }
    const best = Object.entries(votes).sort((a, b) => b[1] - a[1])[0]; return best ? { lang: byId[best[0]], sure: best[1] / heard } : null;
  };

  // Cut long sound at quiet moments, so no word is split between two workers.
  const quietest = (d, from, to) => { const w = 3200; let best = Infinity; let at = to; for (let i = from; i + w <= to; i += 800) { let e = 0; for (let k = i; k < i + w; k += 4) e += d[k] * d[k]; if (e < best) { best = e; at = i + w / 2; } } return Math.round(at); };
  const join = (a, b) => { const o = new Float32Array(a.length + b.length); o.set(a); o.set(b, a.length); return o; };
  // Gives the words, each with its start and end in seconds. "code" is the exact spelling or accent wanted.
  const write = async (f, lang, code, tell) => {
    const data = await pack(lang.pack, (p, at, size) => tell(0, `Fetching ${lang.name}, once: ${Kit.size(at)} of ${Kit.size(size)}`, p)); const src = await listen(f); const raw = await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
    const most = src.of ? Math.min(hands(), Math.max(1, Math.round(src.of / 45))) : hands(); const seg = RATE * (src.of ? Math.min(240, Math.max(45, src.of / (most * 2))) : 120); const bits = []; const going = new Set(); let bad; let known = 0; let all = 0;
    const say = () => { const s = bits.reduce((a, b) => a + b.at, 0); const of = src.of || known; tell(1, `${Kit.clock(s).replace(/\.\d$/, "")} of ${Kit.clock(of).replace(/\.\d$/, "")} written`, of ? Math.min(1, s / of) : 0); };
    const give = async (pcm) => {
      while (going.size >= most) await Promise.race(going); if (bad) throw bad; let me = crew.find((c) => !c.busy); const bit = { from: all / RATE, len: pcm.length / RATE, at: 0, words: [] }; all += pcm.length; bits.push(bit); if (me) me.busy = true; else { me = await hire(); me.busy = true; }
      const p = (async () => { if (me.pack !== lang.pack) { me.pack = ""; const copy = raw.slice(0); await me.ask({ do: "pack", data: copy }, [copy]); me.pack = lang.pack; } bit.words = await me.ask({ do: "write", pcm, lang: code }, [pcm.buffer], (at) => { bit.at = Math.min(bit.len, at); say(); }); bit.at = bit.len; say(); })().catch((e) => { bad ||= e; }).finally(() => { me.busy = false; going.delete(p); }); going.add(p);
    };
    try {
      let left = new Float32Array(0); const near = RATE * 8;
      try { for await (const d of src.go()) { known += d.length / RATE; left = left.length ? join(left, d) : d; while (left.length > seg + near * 2) { const at = quietest(left, seg - near, seg + near); await give(left.slice(0, at)); left = left.subarray(at); } say(); } } catch (e) { if (bad) throw bad; if (e instanceof Error && !(e instanceof DOMException) && !/decod/i.test(e.message)) throw e; if (!known) throw new Error(`There’s no sound your browser can read in ${f.name}.`); }
      if (left.length > RATE / 5) await give(left.slice()); while (going.size && !bad) await Promise.race(going); if (bad) throw bad;
    } catch (e) { stop(); throw e; }
    const words = []; let last = -9;
    for (const b of bits) { let first = true; for (const w of b.words) { if (!w.text.trim()) { if (words.length) words[words.length - 1].stop = true; continue; } const s = Math.max(0, b.from + w.start); if (first && words.length && s - last > 1.2 && /[.!?。？！।؟۔]["”»]?$/.test(words[words.length - 1].t)) words[words.length - 1].stop = true; first = false; last = Math.max(s, b.from + w.end); words.push({ t: w.text.trim(), s, e: last, ...(w.join && { glue: true }) }); } }
    return { words, length: known };
  };
  Kit.asr = { LANGS, byId, twins, count, sizes: Object.fromEntries(Object.entries(PACKS).map(([k, v]) => [k, v[0]])), saved, forget, guess, write, stop, listen };
})();
