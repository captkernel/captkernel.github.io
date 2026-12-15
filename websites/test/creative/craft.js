// craft demos: dye (dye bath) and career (career scrubber).
// See CONTRACT.md. Garment titles come from src/shared/work.js, career facts from src/shared/content.js.
const { register, REDUCED, loadImg, hint, loop, sizeCanvas } = window.CE;

/* ---------------- shared helpers ---------------- */
const S = (n) => `.stage[data-demo="${n}"]`;
const ALL = `:is(${S("dye")}, ${S("career")})`;

function h(tag, props = {}, parent) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === "class") e.className = v;
    else if (k === "text") e.textContent = v;
    else if (k === "style") e.style.cssText = v;
    else e.setAttribute(k, v);
  }
  if (parent) parent.appendChild(e);
  return e;
}
function onResize(el, fn) {
  let w = el.clientWidth, ht = el.clientHeight, t = 0;
  new ResizeObserver(() => {
    if (Math.abs(el.clientWidth - w) < 2 && Math.abs(el.clientHeight - ht) < 2) return;
    w = el.clientWidth; ht = el.clientHeight; clearTimeout(t); t = setTimeout(fn, 120);
  }).observe(el);
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const hexRgb = (hx) => { const n = parseInt(hx.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const rgbHex = (r, g, b) => "#" + [r, g, b].map((v) => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, "0")).join("");
function rgbHsl(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2;
  if (mx === mn) return [0, 0, l];
  const d = mx - mn, s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
  const hh = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [hh / 6, s, l];
}
function hslRgb(hh, s, l) {
  if (!s) return [l * 255, l * 255, l * 255];
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
  const f = (t) => { t = (t + 1) % 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < 1 / 2 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; };
  return [f(hh + 1 / 3) * 255, f(hh) * 255, f(hh - 1 / 3) * 255];
}
const lum = (r, g, b) => (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;

// Garment titles, copied from src/shared/work.js.
const TITLES = {
  "f-tee-ecru": "Washed ecru boxy tee, \"Timeless Archive\" print",
  "f-cutwork": "Ecru camp-collar shirt with sunburst cutwork embroidery",
  "f-wool": "Cream wool-melton zip jacket with blue embroidery",
  "f-polo-crest": "Cream knit polo with navy tipping and \"Legacy Club\" crest",
  "f-core-linen": "Natural pleated wide-leg trouser (core)",
  "f-halfzip-ecru": "Ecru half-zip with green raglan piping and tipped rib",
};
const title = (id) => TITLES[id] || id;


/* ---------------- styles (scoped to these stages) ---------------- */
const css = `
${ALL} .cr-vh { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
${ALL} button:focus-visible, ${ALL} input:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }

${S("dye")} { min-height: 380px; }
${S("dye")} .crdy-row { position: absolute; left: 12px; right: 12px; top: 12px; z-index: 6; display: flex; flex-wrap: wrap; gap: 6px; }
${S("dye")} .crdy-chip { display: inline-flex; align-items: center; gap: 7px; font: 500 12px/1 var(--text); min-height: 34px; padding: 0 12px 0 8px; border-radius: 999px; border: 1px solid var(--rule); background: rgba(247,245,239,.85); color: var(--ink); cursor: pointer; transition: border-color .2s, background .2s; }
${S("dye")} .crdy-chip i { width: 16px; height: 16px; border-radius: 50%; box-shadow: inset 0 -3px 5px rgba(0,0,0,.3), inset 0 2px 3px rgba(255,255,255,.35); }
${S("dye")} .crdy-chip[aria-pressed="true"] { border-color: var(--ink); background: #fff; }

${S("career")} { min-height: 380px; }
${S("career")} .crca-card { position: absolute; left: 20px; right: 20px; top: 18px; padding: 16px 18px 16px 20px; background: #f8f6f0; border-radius: 4px; border-left: 6px solid var(--band, var(--ink)); box-shadow: 0 16px 26px -22px rgba(0,0,0,.55); max-width: min(560px, calc(100% - 190px)); }
${S("career")}.narrow .crca-card { max-width: none; }
${S("career")}.narrow .crca-now { display: none; }
${S("career")} .crca-when { margin: 0; font: 500 12px/1 var(--mono); color: var(--ink-2); letter-spacing: .02em; }
${S("career")} .crca-emp { margin: 8px 0 0; font: 700 clamp(24px, 3.2vw, 34px)/1 var(--display); font-stretch: 78%; letter-spacing: -.01em; }
${S("career")} .crca-title { margin: 4px 0 0; font: 600 15px/1.3 var(--text); }
${S("career")} .crca-sum { margin: 8px 0 0; font: 400 15px/1.4 var(--text); color: var(--ink-2); }
${S("career")} .crca-also { margin: 6px 0 0; font: 400 13px/1.35 var(--text); color: var(--ink-2); }
${S("career")} .crca-sum:empty, ${S("career")} .crca-also:empty { display: none; }
${S("career")} .crca-now { position: absolute; right: 22px; top: 22px; font: 300 clamp(34px, 5vw, 56px)/1 var(--display); font-stretch: 60%; color: var(--ink); text-align: right; font-variant-numeric: tabular-nums; }
${S("career")} .crca-tl { position: absolute; left: 20px; right: 20px; bottom: 42px; height: 112px; }
${S("career")} .crca-in { position: absolute; left: 9px; right: 9px; top: 0; bottom: 0; }
${S("career")}.narrow .crca-lab { font-size: 10px; }
${S("career")} .crca-lab { position: absolute; font: 500 11px/1 var(--mono); color: var(--ink-2); white-space: nowrap; transition: color .2s; }
${S("career")} .crca-lab.on { color: var(--ink); font-weight: 700; }
${S("career")} .crca-tick { position: absolute; width: 1px; background: var(--ink-2); opacity: .5; }
${S("career")} .crca-study { position: absolute; top: 46px; height: 4px; border-radius: 2px; background: repeating-linear-gradient(90deg, #8f8466 0 4px, transparent 4px 6px); }
${S("career")} .crca-seg { position: absolute; top: 54px; height: 16px; border-radius: 1px; opacity: .55; transition: opacity .25s, transform .25s; transform-origin: 50% 50%; }
${S("career")} .crca-seg.on { opacity: 1; transform: scaleY(1.25); }
${S("career")} .crca-yr { position: absolute; top: 80px; font: 500 11px/1 var(--mono); color: var(--ink-2); transform: translateX(-50%); }
${S("career")} .crca-yr::before { content: ""; position: absolute; left: 50%; top: -8px; height: 5px; width: 1px; background: var(--ink-2); }
${S("career")} .crca-range { position: absolute; left: 0; right: 0; top: 38px; height: 40px; margin: 0; background: transparent; -webkit-appearance: none; appearance: none; cursor: ew-resize; touch-action: none; }
${S("career")} .crca-range::-webkit-slider-runnable-track { height: 40px; background: transparent; }
${S("career")} .crca-range::-moz-range-track { height: 40px; background: transparent; }
${S("career")} .crca-range::-webkit-slider-thumb { -webkit-appearance: none; width: 18px; height: 40px; border-radius: 9px; background: var(--ink); border: 3px solid #f8f6f0; box-shadow: 0 3px 8px rgba(0,0,0,.35); }
${S("career")} .crca-range::-moz-range-thumb { width: 12px; height: 34px; border-radius: 9px; background: var(--ink); border: 3px solid #f8f6f0; box-shadow: 0 3px 8px rgba(0,0,0,.35); }
`;
document.head.appendChild(h("style", { text: css, "data-craft": "" }));

/* ================================================================
   dye: recolour by lightness and dip into a bath
   ================================================================ */
register("dye", (s) => {
  const IDS = ["f-tee-ecru", "f-cutwork", "f-wool", "f-polo-crest", "f-core-linen", "f-halfzip-ecru"];
  const DYES = [["Madder", "#a3342b"], ["Indigo", "#26386e"], ["Marigold", "#e39b17"], ["Bottle green", "#1d5a3f"], ["Rani pink", "#cf2870"], ["Ink", "#23242f"]];
  const WATER = "#bccaca";
  const c = h("canvas", { class: "fill", role: "img" }, s);
  const row = h("div", { class: "crdy-row", role: "group", "aria-label": "Dye baths" }, s);
  const chips = [["Original", null], ...DYES].map(([name, col], i) => {
    const b = h("button", { class: "crdy-chip", type: "button", "aria-pressed": String(i === 0) }, row);
    h("i", { style: `background:${col || "conic-gradient(#e9e2d2 0 50%, #c9bfa9 0)"}`, "aria-hidden": "true" }, b);
    b.appendChild(document.createTextNode(name));
    b.addEventListener("click", () => dip(i - 1));
    return b;
  });
  const next = h("button", { class: "ctl", type: "button", text: "Next garment" }, s);
  hint(s, "Pick a dye bath");

  let V, gi = 0, dye = -1, shown = null, bath = WATER, bathFrom = WATER, bathT = 1, anim = null, drops = [], wet = 0;
  const src = {}; // id -> { im, lum, a, w, h, mean, data }
  const cache = new Map();

  async function prep(id) {
    if (src[id]) return src[id];
    const im = await loadImg(id);
    const w = im.naturalWidth, ht = im.naturalHeight;
    const o = document.createElement("canvas"); o.width = w; o.height = ht;
    const ox = o.getContext("2d", { willReadFrequently: true }); ox.drawImage(im, 0, 0);
    const data = ox.getImageData(0, 0, w, ht);
    const d = data.data, L = new Uint8Array(w * ht);
    let sum = 0, cnt = 0;
    for (let p = 0, q = 0; p < d.length; p += 4, q++) {
      const l = lum(d[p], d[p + 1], d[p + 2]); L[q] = Math.round(l * 255);
      const a = d[p + 3] / 255; sum += l * a; cnt += a;
    }
    const orig = document.createElement("canvas"); orig.width = w; orig.height = ht; orig.getContext("2d").drawImage(im, 0, 0);
    return (src[id] = { w, h: ht, L, data, mean: cnt ? sum / cnt : 0.7, orig });
  }
  function dyed(id, di) {
    const key = id + di; if (cache.has(key)) return cache.get(key);
    const g = src[id], [dh, ds, dl] = rgbHsl(...hexRgb(DYES[di][1]));
    const lut = [];
    for (let i = 0; i < 256; i++) {
      const l = i / 255, nl = clamp(dl + (l - g.mean) * 1.18, 0.03, 0.965);
      const sat = ds * (nl > 0.72 ? 1 - ((nl - 0.72) / 0.25) * 0.55 : 1) * (nl < 0.12 ? 0.6 + nl * 3.3 : 1);
      lut.push(hslRgb(dh, clamp(sat, 0, 1), nl));
    }
    const out = new ImageData(g.w, g.h), o = out.data, d = g.data.data;
    for (let p = 0, q = 0; p < d.length; p += 4, q++) {
      if (!d[p + 3]) continue;
      const v = lut[g.L[q]]; o[p] = v[0]; o[p + 1] = v[1]; o[p + 2] = v[2]; o[p + 3] = d[p + 3];
    }
    const cv = document.createElement("canvas"); cv.width = g.w; cv.height = g.h; cv.getContext("2d").putImageData(out, 0, 0);
    cache.set(key, cv); return cv;
  }
  const imageFor = (id, di) => (di < 0 ? src[id].orig : dyed(id, di));
  function setLabel() {
    c.setAttribute("aria-label", `${title(IDS[gi])}, ${dye < 0 ? "in its original colour" : "dyed " + DYES[dye][0]}`);
  }

  function geo() {
    const { w, h: H } = V, top = row.offsetHeight + 22, floor = H - 56, vt = floor - 66;
    const g = src[IDS[gi]], availH = vt - 14 - top, availW = w * 0.88;
    const k = Math.min(availW / g.w, availH / g.h), dw = g.w * k, dh = g.h * k;
    return { w, H, top, floor, vt, dw, dh, gx: (w - dw) / 2, gy: top + (availH - dh) / 2, vx0: w * 0.12, vx1: w * 0.88 };
  }
  function mix(a, b, t) { const A = hexRgb(a), B = hexRgb(b); return rgbHex(lerp(A[0], B[0], t), lerp(A[1], B[1], t), lerp(A[2], B[2], t)); }

  function draw(t) {
    if (!V || !shown) return;
    const x = V.x, q = geo();
    x.clearRect(0, 0, q.w, q.H);
    let off = 0, amp = 1.6, level = 0;
    if (anim) {
      const p = clamp((t - anim.t0) / anim.dur, 0, 1), travel = q.vt + 10 - q.gy;
      if (p < 0.42) off = easeInOut(p / 0.42) * travel;
      else if (p < 0.56) off = travel;
      else off = (1 - easeOut((p - 0.56) / 0.44)) * travel;
      if (p >= 0.49 && !anim.swapped) { anim.swapped = true; shown = anim.to; wet = 1; }
      const bottom = q.gy + q.dh + off;
      level = clamp(1 - Math.abs(bottom - q.vt) / 50, 0, 1);
      amp = 1.6 + level * 5;
      if (anim.swapped && p > 0.62 && p < 0.97 && Math.random() < 0.5) {
        drops.push({ x: q.gx + q.dw * (0.15 + Math.random() * 0.7), y: Math.min(bottom, q.vt) - 2, v: 0.5 + Math.random(), r: 1.4 + Math.random() * 1.6 });
      }
      if (p >= 1) anim = null;
    }
    const bc = bathT < 1 ? mix(bathFrom, bath, bathT) : bath;
    // floor and soft shadow
    x.fillStyle = "rgba(21,20,18,.06)"; x.fillRect(0, q.floor, q.w, q.H - q.floor);
    x.fillStyle = "rgba(21,20,18,.18)"; x.fillRect(0, q.floor, q.w, 1);
    const shA = 0.22 * clamp(1 - off / (q.vt - q.gy + 1), 0, 1);
    if (shA > 0.01) {
      x.save(); x.translate(q.w / 2, q.vt - 12); x.scale(1, 0.05);
      const sh = x.createRadialGradient(0, 0, 0, 0, 0, q.dw * 0.42);
      sh.addColorStop(0, `rgba(40,30,20,${shA})`); sh.addColorStop(1, "rgba(40,30,20,0)");
      x.fillStyle = sh; x.beginPath(); x.arc(0, 0, q.dw * 0.42, 0, 7); x.fill(); x.restore();
    }
    // garment, clipped to above the floor of the vat
    x.save(); x.beginPath(); x.rect(0, 0, q.w, q.floor); x.clip();
    x.drawImage(shown, q.gx, q.gy + off, q.dw, q.dh);
    if (wet > 0.01) { x.globalAlpha = wet * 0.35; x.globalCompositeOperation = "multiply"; x.drawImage(shown, q.gx, q.gy + off, q.dw, q.dh); x.globalAlpha = 1; x.globalCompositeOperation = "source-over"; }
    x.restore();
    // drops
    drops = drops.filter((d) => d.y < q.vt + 4);
    x.fillStyle = bc;
    for (const d of drops) { d.v += 0.35; d.y += d.v; x.beginPath(); x.ellipse(d.x, d.y, d.r * 0.8, d.r * 1.3, 0, 0, 7); x.fill(); }
    // bath liquid with a moving surface
    const tt = t / 1000;
    x.beginPath(); x.moveTo(q.vx0, q.floor);
    for (let X = q.vx0; X <= q.vx1 + 0.5; X += 6) {
      const u = (X - q.vx0) / (q.vx1 - q.vx0);
      const Y = q.vt + Math.sin(u * 13 + tt * 2.1) * amp * 0.6 + Math.sin(u * 29 - tt * 3.3) * amp * 0.4;
      x.lineTo(X, Y);
    }
    x.lineTo(q.vx1, q.floor); x.closePath();
    const lg = x.createLinearGradient(0, q.vt, 0, q.floor);
    lg.addColorStop(0, bc); lg.addColorStop(1, mix(bc, "#000000", 0.35));
    x.globalAlpha = 0.95; x.fillStyle = lg; x.fill(); x.globalAlpha = 1;
    x.strokeStyle = "rgba(255,255,255,.35)"; x.lineWidth = 1.2; x.stroke();
    // vat walls and rim
    const wall = x.createLinearGradient(0, q.vt - 8, 0, q.floor);
    wall.addColorStop(0, "#8c7d66"); wall.addColorStop(1, "#5d523f");
    x.fillStyle = wall;
    x.fillRect(q.vx0 - 9, q.vt - 8, 9, q.floor - q.vt + 8);
    x.fillRect(q.vx1, q.vt - 8, 9, q.floor - q.vt + 8);
    x.fillStyle = "#a8987d"; x.fillRect(q.vx0 - 12, q.vt - 10, 15, 4); x.fillRect(q.vx1 - 3, q.vt - 10, 15, 4);
    x.fillStyle = "rgba(255,255,255,.18)"; x.fillRect(q.vx0 - 8, q.vt - 6, 2, q.floor - q.vt + 4); x.fillRect(q.vx1 + 1, q.vt - 6, 2, q.floor - q.vt + 4);
    if (!anim && wet > 0) wet = Math.max(0, wet - 0.012);
    if (bathT < 1) bathT = Math.min(1, bathT + 0.06);
  }

  async function dip(di) {
    if (anim || di === dye) return;
    const id = IDS[gi]; await prep(id);
    chips.forEach((b, i) => b.setAttribute("aria-pressed", String(i === di + 1)));
    bathFrom = bath; bath = di < 0 ? WATER : DYES[di][1]; bathT = 0; dye = di; setLabel();
    const to = imageFor(id, di);
    if (REDUCED) { shown = to; bathT = 1; draw(0); return; }
    anim = { t0: performance.now(), dur: 1900, to, swapped: false };
  }
  next.addEventListener("click", async () => {
    if (anim) return;
    const ni = (gi + 1) % IDS.length; await prep(IDS[ni]);
    if (anim) return;
    gi = ni; shown = imageFor(IDS[gi], dye); setLabel(); draw(performance.now());
  });
  async function init() { V = sizeCanvas(c); await prep(IDS[gi]); shown = imageFor(IDS[gi], dye); setLabel(); draw(0); }
  init();
  onResize(s, () => { V = sizeCanvas(c); draw(performance.now()); });
  loop(s, (t) => draw(t));
});


/* ================================================================
   career: scrub through her years
   ================================================================ */
// Data, copied from src/shared/content.js (roles, early, education). Nothing here is invented.
// Dates: "Mon YYYY", a bare "YYYY" (the whole year) or "Present". Ends are inclusive.
// Where two entries share a month (a handover), the one that starts later wins.
const CAREER = {
  start: "Jan 2014",
  study: { place: "Design school, India", what: "Bachelor in Fashion Design", from: "2012", to: "2016", when: "2012 to 2016" },
  entries: [
    { employer: "Weaving centre", short: "Weaving centre", title: "Internship", from: "2014", to: "2014", when: "2014", summary: "Kosa silk weaving and Chhattisgarh motifs.", internship: true, tone: "#9a8a5c" },
    { employer: "Ethnic wear label", short: "Ethnic label", title: "Internship", from: "2015", to: "2015", when: "2015", summary: "SS16 ethnic wear trend research, and prints selected for production.", internship: true, tone: "#b59255" },
    { employer: "Luxury embroidery house", short: "Embroidery house", title: "Merchandiser", from: "May 2016", to: "Aug 2016", when: "May 2016 to Aug 2016", summary: "Embroidery for luxury runway work.", tone: "#9b3b2e" },
    { employer: "Large retail group", short: "Retail group", title: "Assistant Designer", from: "Sep 2016", to: "Dec 2019", when: "Sep 2016 to Dec 2019", summary: "Four womenswear brands, from concept to tech pack.", tone: "#2f416c" },
    { employer: "Global fashion label", short: "Global label", title: "Design Manager", from: "Dec 2019", to: "May 2026", when: "Dec 2019 to May 2026", summary: "More than six years building ranges, core programs and a team.", tone: "#151412" },
    { employer: "D2C fashion brand", short: "D2C brand", title: "Design Lead, Womenswear", from: "May 2026", to: "Present", when: "May 2026 to Present", summary: "I lead design and product strategy for womenswear.", tone: "#e8471c" },
  ],
};

// Pure timeline model: month indices counted from CAREER.start; no DOM.
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
function careerModel(data, today = new Date()) {
  const [m0, y0] = data.start.split(" "), base = +y0 * 12 + MONTHS.indexOf(m0);
  const nowAbs = today.getFullYear() * 12 + today.getMonth();
  const at = (d, edge) => { // edge "from" gives the first month, "to" the last month of a date string
    if (d === "Present") return nowAbs - base;
    const p = d.split(" ");
    if (p.length === 1) return +p[0] * 12 + (edge === "to" ? 11 : 0) - base;
    return +p[1] * 12 + MONTHS.indexOf(p[0]) - base;
  };
  const entries = data.entries.map((e) => ({ ...e, a: Math.max(0, at(e.from, "from")), b: at(e.to, "to") }));
  const study = { ...data.study, a: Math.max(0, at(data.study.from, "from")), b: at(data.study.to, "to") };
  const max = Math.max(nowAbs - base, ...entries.map((e) => e.b));
  const label = (m) => `${MONTHS[(base + m) % 12]} ${Math.floor((base + m) / 12)}`;
  const year0 = Math.floor(base / 12), yearOf = (m) => Math.floor((base + m) / 12);
  // what was active in month m: the latest-starting entry, else her degree, else nothing
  function resolve(m) {
    const live = entries.filter((e) => m >= e.a && m <= e.b);
    const studying = m >= study.a && m <= study.b;
    if (live.length) {
      const e = live.reduce((p, c) => (c.a >= p.a ? c : p));
      return { entry: e, also: e.internship && studying ? `Alongside: ${study.what}, ${study.place}, ${study.when}.` : "" };
    }
    if (studying) return { entry: { employer: study.place, title: study.what, when: study.when, summary: "", tone: "#8f8466" }, also: "" };
    return null;
  }
  return { entries, study, max, label, resolve, year0, yearOf, monthOfYear: (y) => y * 12 - base };
}

register("career", (s) => {
  const M = careerModel(CAREER);
  const card = h("div", { class: "crca-card" }, s);
  const cWhen = h("p", { class: "crca-when" }, card), cEmp = h("h3", { class: "crca-emp" }, card), cRole = h("p", { class: "crca-title" }, card);
  const cSum = h("p", { class: "crca-sum" }, card), cAlso = h("p", { class: "crca-also" }, card);
  const nowEl = h("div", { class: "crca-now", "aria-hidden": "true" }, s);
  const tl = h("div", { class: "crca-tl" }, s);
  const inn = h("div", { class: "crca-in", "aria-hidden": "true" }, tl);
  const pct = (m) => ((m / M.max) * 100).toFixed(3) + "%";
  const span = (a, b) => `left:${pct(a)};width:calc(${pct(Math.min(b, M.max) + 1 - a)} - 1px)`;
  h("div", { class: "crca-study", style: span(M.study.a, M.study.b) }, inn);
  const marks = M.entries.map((e, i) => ({
    e,
    seg: h("div", { class: "crca-seg", style: `${span(e.a, e.b)};background:${e.tone}` }, inn),
    tick: h("div", { class: "crca-tick", style: `left:${pct(e.a)}` }, inn),
    lab: h("span", { class: "crca-lab", text: e.short }, inn),
    last: i === M.entries.length - 1,
  }));
  const years = h("div", {}, inn);
  const id = "crca-range-" + Math.random().toString(36).slice(2, 7);
  h("label", { class: "cr-vh", for: id, text: "Point in her career, by month" }, tl);
  const range = h("input", { class: "crca-range", type: "range", id, min: "0", max: String(M.max), step: "1", value: "0" }, tl);
  hint(s, "Drag or use the arrow keys");

  let cur;
  function update() {
    const m = +range.value, hit = M.resolve(m), e = hit && hit.entry;
    nowEl.textContent = M.label(m);
    range.setAttribute("aria-valuetext", e ? `${M.label(m)}: ${e.employer}, ${e.title}` : `${M.label(m)}: no role on record`);
    const key = e ? e.employer + e.title : "none";
    if (key === cur) return;
    cur = key;
    marks.forEach((k) => { const on = k.e === e; k.seg.classList.toggle("on", on); k.lab.classList.toggle("on", on); });
    card.style.setProperty("--band", e ? e.tone : "var(--rule)");
    cWhen.textContent = e ? e.when : M.label(m);
    cEmp.textContent = e ? e.employer : "No role on record";
    cRole.textContent = e ? e.title : "";
    cSum.textContent = e ? e.summary : "Nothing in her CV covers this month.";
    cAlso.textContent = hit ? hit.also : "";
    if (!REDUCED) card.animate([{ opacity: 0, transform: "translateY(10px)" }, { opacity: 1, transform: "none" }], { duration: 340, easing: "cubic-bezier(.2,.8,.2,1)" });
  }

  // Lay labels into rows so neighbouring start dates never collide; year marks thin out on narrow stages.
  function fit() {
    const W = inn.clientWidth, narrow = s.clientWidth < 560, step = narrow ? 13 : 18, gap = 8;
    s.classList.toggle("narrow", narrow);
    const rowsEnd = [];
    for (const k of marks) {
      const w = k.lab.offsetWidth, x = (k.e.a / M.max) * W;
      const left = k.last ? Math.min(x, W - w) : x;
      let row = rowsEnd.findIndex((end) => left >= end + gap);
      if (row < 0) { row = rowsEnd.length; rowsEnd.push(0); }
      rowsEnd[row] = left + w;
      const top = row * step;
      k.lab.style.left = left + "px"; k.lab.style.top = top + "px";
      k.tick.style.top = top + 11 + "px"; k.tick.style.height = Math.max(0, 54 - top - 11) + "px";
    }
    years.textContent = "";
    const every = narrow ? 3 : 2;
    for (let y = M.year0; M.monthOfYear(y) <= M.max; y += every) h("span", { class: "crca-yr", text: String(y), style: `left:${pct(M.monthOfYear(y))}` }, years);
  }
  range.addEventListener("input", update);
  fit(); onResize(s, fit);
  if (document.fonts) document.fonts.ready.then(fit);
  update();
});
