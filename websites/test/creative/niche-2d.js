// niche-2d demos: flowthread, pixelsort, wrap, cyanotype, repeat. See CONTRACT.md.
// Garment titles copied from src/shared/work.js; paragraph copy copied from src/shared/content.js.
const { register, W, REDUCED, rel, loadImg, hint, loop, sizeCanvas } = window.CE;

/* ---------------- shared helpers ---------------- */
const S = (n) => `.stage[data-demo="${n}"]`;
const MINE = `:is(${["flowthread", "pixelsort", "wrap", "cyanotype", "repeat"].map(S).join(", ")})`;

function h(tag, props = {}, parent) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === "class") e.className = v;
    else if (k === "text") e.textContent = v;
    else e.setAttribute(k, v);
  }
  if (parent) parent.appendChild(e);
  return e;
}
const btn = (text, parent, cls = "n2-btn") => h("button", { type: "button", class: cls, text }, parent);
function onResize(el, fn) {
  let w = el.clientWidth, ht = el.clientHeight, t = 0;
  new ResizeObserver(() => {
    if (Math.abs(el.clientWidth - w) < 2 && Math.abs(el.clientHeight - ht) < 2) return;
    w = el.clientWidth; ht = el.clientHeight; clearTimeout(t); t = setTimeout(fn, 140);
  }).observe(el);
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
function fit(iw, ih, bx, by, bw, bh) { const s = Math.min(bw / iw, bh / ih); const w = iw * s, hh = ih * s; return { x: bx + (bw - w) / 2, y: by + (bh - hh) / 2, w, h: hh, s }; }
function rng(a) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
// 2D gradient noise, roughly in [-1, 1].
function makeNoise(seed) {
  const r = rng(seed), a = [...Array(256).keys()], p = new Uint8Array(512);
  for (let i = 255; i > 0; i--) { const j = (r() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; }
  for (let i = 0; i < 512; i++) p[i] = a[i & 255];
  const fade = (t) => t * t * t * (t * (t * 6 - 15) + 10);
  const g = (hh, x, y) => { switch (hh & 7) { case 0: return x + y; case 1: return -x + y; case 2: return x - y; case 3: return -x - y; case 4: return x; case 5: return -x; case 6: return y; default: return -y; } };
  return (x, y) => {
    let X = Math.floor(x), Y = Math.floor(y); x -= X; y -= Y; X &= 255; Y &= 255;
    const u = fade(x), v = fade(y);
    return lerp(lerp(g(p[p[X] + Y], x, y), g(p[p[X + 1] + Y], x - 1, y), u), lerp(g(p[p[X] + Y + 1], x, y - 1), g(p[p[X + 1] + Y + 1], x - 1, y - 1), u), v);
  };
}
function rgbHsl(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2;
  if (mx === mn) return [0, 0, l];
  const d = mx - mn, s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
  const hh = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [hh / 6, s, l];
}
const TITLES = {
  "f-openknit": "Open-knit camp-collar shirt in sky blue and olive",
  "f-oxford": "Burgundy short-sleeve shirt with embroidered storefront sketch",
  "f-coach": "Green coach jacket with \"Legacy Club\" chest crest",
  "f-tee-monaco": "Burgundy boxy tee, Monte Carlo sketch and \"The spirit of Monaco\" script",
  "f-pant-pin": "Pinstripe pleated wide-leg trouser",
  "f-trucker": "Dark-indigo denim trucker jacket",
  "f-balloon": "Dark-indigo pleated balloon jean",
  "f-polo-crest": "Cream knit polo with navy tipping and \"Legacy Club\" crest",
  "f-cutwork": "Ecru camp-collar shirt with sunburst cutwork embroidery",
  "sh-stamp": "White boxy tee with travel-stamp collage back",
  "lg-stripe": "Brown and cream striped rugby polo with NY patches",
  "sh-polo": "Pink polo, \"Santa Monica\" palm-tree back graphic",
  "lg-ringer": "Black ringer tee, \"Sunday Basketball Club\"",
  "sh-azur": "Sky-blue ringer tee, \"Nice Côte d'Azur Summer 90'\"",
};
const title = (id) => TITLES[id] || id;

/* ---------------- scoped styles ---------------- */
const css = `
${MINE} .n2-btns { position: absolute; right: 12px; bottom: 12px; z-index: 6; display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 8px; }
${MINE} .n2-btn { font: 500 13px/1 var(--text); min-height: 40px; padding: 0 16px; border-radius: 999px; border: 1px solid var(--ink); background: var(--ground); color: var(--ink); cursor: pointer; transition: background-color 160ms, color 160ms; }
${MINE} .n2-btn:hover { background: #fbfaf6; }
${MINE} .n2-btn[aria-pressed="true"], ${MINE} .n2-btn--ink { background: var(--ink); color: var(--ground); }
${MINE} .n2-tag { position: absolute; left: 14px; top: 14px; z-index: 5; max-width: min(62%, 420px); font: 500 12px/1.35 var(--mono); color: var(--ink-2); pointer-events: none; }
${MINE} .n2-bar { position: absolute; left: 12px; top: 12px; right: 12px; z-index: 6; display: flex; flex-wrap: wrap; align-items: center; gap: 8px; pointer-events: none; }
${MINE} .n2-bar > * { pointer-events: auto; }
${MINE} .n2-seg { display: inline-flex; align-items: center; border: 1px solid var(--ink); border-radius: 999px; background: var(--ground); padding: 3px; gap: 2px; }
${MINE} .n2-seg__lab { font: 500 11px/1 var(--mono); text-transform: uppercase; letter-spacing: .08em; color: var(--ink-2); padding: 0 8px 0 10px; }
${MINE} .n2-seg button { border: 0; border-radius: 999px; background: transparent; color: var(--ink); font: 500 13px/1 var(--text); min-height: 32px; padding: 0 12px; cursor: pointer; }
${MINE} .n2-seg button[aria-pressed="true"] { background: var(--ink); color: var(--ground); }
${MINE} .n2-range { display: inline-flex; align-items: center; gap: 10px; min-height: 40px; padding: 0 14px; border: 1px solid var(--ink); border-radius: 999px; background: var(--ground); font: 500 11px/1 var(--mono); text-transform: uppercase; letter-spacing: .08em; color: var(--ink-2); }
${MINE} .n2-range output { min-width: 2.4em; text-align: right; color: var(--ink); font-variant-numeric: tabular-nums; letter-spacing: 0; }
${MINE} input[type=range] { -webkit-appearance: none; appearance: none; background: transparent; width: 132px; height: 28px; margin: 0; cursor: pointer; }
${MINE} input[type=range]::-webkit-slider-runnable-track { height: 2px; background: var(--ink); border-radius: 2px; }
${MINE} input[type=range]::-webkit-slider-thumb { -webkit-appearance: none; width: 16px; height: 16px; margin-top: -7px; border-radius: 50%; background: var(--ground); border: 2px solid var(--ink); }
${MINE} input[type=range]::-moz-range-track { height: 2px; background: var(--ink); }
${MINE} input[type=range]::-moz-range-thumb { width: 12px; height: 12px; border-radius: 50%; background: var(--ground); border: 2px solid var(--ink); }
${MINE} :is(button, input):focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }

${S("flowthread")} { min-height: 440px; }
${S("flowthread")} .n2-prog { position: absolute; left: 0; top: 0; height: 2px; width: 100%; background: var(--accent); transform-origin: 0 50%; transform: scaleX(0); z-index: 5; }

${S("pixelsort")} { min-height: 420px; cursor: ns-resize; }
${S("pixelsort")} .n2-bar { cursor: default; }

${S("wrap")} { background: #f4f1ea; }
${S("wrap")} .n2w-art { position: relative; padding: 28px clamp(18px, 4%, 40px) 76px; }
${S("wrap")} .n2w-kick { font: 500 11px/1.4 var(--mono); text-transform: uppercase; letter-spacing: .08em; color: var(--ink-2); margin-bottom: 18px; max-width: 52ch; }
${S("wrap")} .n2w-fig { float: left; position: relative; width: clamp(150px, 42%, 330px); shape-image-threshold: 0.3; shape-margin: 14px; margin: 4px 0 6px; cursor: grab; touch-action: none; }
${S("wrap")} .n2w-fig.is-drag { cursor: grabbing; }
${S("wrap")} .n2w-fig img { display: block; width: 100%; height: auto; pointer-events: none; }
${S("wrap")} .n2w-grip { position: absolute; left: 50%; bottom: -14px; transform: translateX(-50%); display: inline-flex; align-items: center; gap: 6px; min-height: 32px; padding: 0 12px 0 10px; border-radius: 999px; border: 0; background: var(--ink); color: var(--ground); font: 500 12px/1 var(--mono); letter-spacing: .04em; cursor: grab; box-shadow: 0 6px 16px -8px rgba(0,0,0,.5); }
${S("wrap")} .n2w-grip svg { width: 16px; height: 16px; }
${S("wrap")} .n2w-text { font: 400 clamp(18px, 1.75vw, 23px)/1.38 var(--display); font-stretch: 92%; letter-spacing: -0.003em; color: var(--ink); text-align: left; hyphens: auto; -webkit-hyphens: auto; text-wrap: pretty; }
${S("wrap")} .n2w-text.is-just { text-align: justify; }
${S("wrap")} .n2w-text b { font-weight: 640; }
${S("wrap")} .n2w-art::after { content: ""; display: block; clear: both; }

${S("cyanotype")} { min-height: 430px; background: #f1ece0; cursor: none; }
${S("cyanotype")} .n2-grain { mix-blend-mode: multiply; opacity: .32; pointer-events: none; }
${S("cyanotype")} .n2-btns, ${S("cyanotype")} .n2-btns * { cursor: pointer; }

${S("repeat")} { min-height: 560px; container-type: inline-size; }
${S("repeat")} .n2r-cv { position: absolute; inset: 0; width: 100%; height: 100%; cursor: grab; }
${S("repeat")} .n2r-cv:active { cursor: grabbing; }
${S("repeat")} .n2r-panel { position: absolute; right: 12px; top: 12px; bottom: 12px; width: 236px; z-index: 6; overflow: auto; display: grid; align-content: start; gap: 14px; padding: 14px; border-radius: 6px; background: var(--ground); border: 1px solid var(--rule); box-shadow: 0 18px 40px -24px rgba(0,0,0,.45); }
${S("repeat")} .n2r-panel fieldset { border: 0; margin: 0; padding: 0; min-width: 0; }
${S("repeat")} .n2r-panel legend, ${S("repeat")} .n2r-lab { font: 500 11px/1 var(--mono); text-transform: uppercase; letter-spacing: .08em; color: var(--ink-2); padding: 0; margin-bottom: 8px; }
${S("repeat")} .n2r-chips { display: flex; flex-wrap: wrap; gap: 6px; }
${S("repeat")} .n2r-chips button { font: 500 12px/1 var(--text); min-height: 34px; padding: 0 11px; border-radius: 999px; border: 1px solid var(--ink); background: transparent; color: var(--ink); cursor: pointer; }
${S("repeat")} .n2r-chips button[aria-pressed="true"] { background: var(--ink); color: var(--ground); }
${S("repeat")} .n2r-slide { display: grid; grid-template-columns: 1fr auto; align-items: center; row-gap: 2px; }
${S("repeat")} .n2r-slide .n2r-lab { margin: 0; }
${S("repeat")} .n2r-slide output { font: 500 12px/1 var(--mono); color: var(--ink); font-variant-numeric: tabular-nums; }
${S("repeat")} .n2r-slide input { grid-column: 1 / -1; width: 100%; }
${S("repeat")} .n2r-inset { display: grid; gap: 6px; }
${S("repeat")} .n2r-inset canvas { width: 100%; height: 116px; border-radius: 4px; display: block; }
${S("repeat")} .n2r-inset p { font: 500 11px/1.35 var(--mono); color: var(--ink-2); }
${S("repeat")} .stage__hint { background: var(--ground); padding: 7px 9px; border-radius: 4px; }
@container (max-width: 620px) {
  ${S("repeat")} .n2r-cv { height: 300px; bottom: auto; }
  ${S("repeat")} .n2r-panel { position: relative; inset: auto; width: auto; margin: 300px 0 0; border-radius: 0; border-width: 1px 0 0; box-shadow: none; padding-bottom: 52px; }
}
`;
if (!document.getElementById("n2-style")) { const st = document.createElement("style"); st.id = "n2-style"; st.textContent = css; document.head.appendChild(st); }

// A soft paper ground with fibre speckle, drawn once per size.
function paperFill(ctx, w, hh, base) {
  ctx.fillStyle = base; ctx.fillRect(0, 0, w, hh);
  const g = document.createElement("canvas"); g.width = g.height = 128; const gx = g.getContext("2d");
  const id = gx.createImageData(128, 128), r = rng(11);
  for (let i = 0; i < id.data.length; i += 4) { const v = r(); id.data[i] = id.data[i + 1] = id.data[i + 2] = v > 0.5 ? 255 : 60; id.data[i + 3] = Math.abs(v - 0.5) * 22; }
  gx.putImageData(id, 0, 0);
  ctx.fillStyle = ctx.createPattern(g, "repeat"); ctx.fillRect(0, 0, w, hh);
}

/* =====================================================================
   1. flowthread: a thread painting laid along a curl-noise current
   ===================================================================== */
register("flowthread", (stage) => {
  const GARMENTS = ["f-openknit", "f-oxford", "f-coach", "f-tee-monaco", "f-pant-pin", "f-trucker"];
  const cv = h("canvas", { class: "fill", role: "img" }, stage);
  const tag = h("p", { class: "n2-tag" }, stage);
  const prog = h("div", { class: "n2-prog", "aria-hidden": "true" }, stage);
  const btns = h("div", { class: "n2-btns" }, stage);
  const bRestart = btn("Restart", btns), bNext = btn("Next garment", btns);
  hint(stage, "Threads lay themselves along a current");
  const noise = makeNoise(7);
  const TOTAL = 190;
  let gi = 0, img = null, st = null, token = 0;

  function build() {
    if (!img) return;
    const { x: ctx, w, h: H } = sizeCanvas(cv);
    if (w < 20 || H < 20) return;
    paperFill(ctx, w, H, "#f1ede4");
    const iw = img.naturalWidth / 2, ih = img.naturalHeight; // front half only
    const f = fit(iw, ih, 28, 44, w - 56, H - 44 - 66);
    // a faint pencil tracing under the threads, like a transfer mark on cloth
    ctx.save(); ctx.globalAlpha = 0.07; ctx.filter = "grayscale(1)"; ctx.drawImage(img, 0, 0, iw, ih, f.x, f.y, f.w, f.h); ctx.restore();
    // low resolution colour and silhouette sample
    const C = 2, sw = Math.max(2, Math.round(f.w / C)), sh = Math.max(2, Math.round(f.h / C));
    const oc = document.createElement("canvas"); oc.width = sw; oc.height = sh;
    const ox = oc.getContext("2d", { willReadFrequently: true }); ox.drawImage(img, 0, 0, iw, ih, 0, 0, sw, sh);
    const px = ox.getImageData(0, 0, sw, sh).data;
    const inside = []; for (let i = 0; i < sw * sh; i++) if (px[i * 4 + 3] > 150) inside.push(i);
    if (!inside.length) return;
    // curl of a two-octave noise potential, precomputed on a 4px grid
    const G = 4, gw = Math.ceil(w / G) + 2, gh = Math.ceil(H / G) + 2;
    const fx = new Float32Array(gw * gh), fy = new Float32Array(gw * gh);
    const fr = 2.4 / Math.max(80, f.w), off = Math.random() * 200, e = 0.02;
    const psi = (x, y) => noise(x, y) + 0.45 * noise(x * 2.2 + 17.3, y * 2.2 - 4.1);
    for (let gy = 0; gy < gh; gy++) for (let gx = 0; gx < gw; gx++) {
      const X = gx * G * fr + off, Y = gy * G * fr - off;
      const dx = psi(X + e, Y) - psi(X - e, Y), dy = psi(X, Y + e) - psi(X, Y - e);
      const m = Math.hypot(dx, dy) || 1, k = gy * gw + gx;
      fx[k] = dy / m; fy[k] = -dx / m;
    }
    const N = Math.round(clamp((f.w * f.h) / 40, 1200, 3400));
    st = { ctx, w, H, f, sw, sh, px, inside, G, gw, fx, fy, N, X: new Float32Array(N), Y: new Float32Array(N), L: new Int16Array(N), J: new Int8Array(N), frame: 0, r: rng((Math.random() * 1e9) | 0) };
    for (let k = 0; k < N; k++) spawn(k);
    cv.setAttribute("aria-label", `Thread painting of the ${title(GARMENTS[gi])}, front view`);
    tag.textContent = title(GARMENTS[gi]) + " · front";
    if (REDUCED) { while (st.frame < TOTAL) frameStep(); prog.style.transform = "scaleX(1)"; }
    else prog.style.transform = "scaleX(0)";
  }
  function spawn(k) {
    const s = st, i = s.inside[(s.r() * s.inside.length) | 0];
    s.X[k] = s.f.x + ((i % s.sw) + s.r()) * (s.f.w / s.sw);
    s.Y[k] = s.f.y + (((i / s.sw) | 0) + s.r()) * (s.f.h / s.sh);
    s.L[k] = 3 + ((s.r() * 9) | 0); s.J[k] = ((s.r() - 0.5) * 26) | 0;
  }
  function sample(x, y) {
    const s = st, u = ((x - s.f.x) / s.f.w) * s.sw, v = ((y - s.f.y) / s.f.h) * s.sh;
    if (u < 0 || v < 0 || u >= s.sw || v >= s.sh) return -1;
    const i = (v | 0) * s.sw + (u | 0);
    return s.px[i * 4 + 3] > 150 ? i : -1;
  }
  function frameStep() {
    const s = st, p = s.frame / TOTAL;
    const sub = Math.round(lerp(11, 4, p)), lw = lerp(2.8, 0.85, Math.pow(p, 0.7)), alpha = lerp(0.38, 0.72, p), sp = 1.5;
    const buckets = new Map();
    for (let k = 0; k < s.N; k++) {
      if (s.L[k] <= 0) spawn(k);
      let x = s.X[k], y = s.Y[k];
      const ci = sample(x, y); if (ci < 0) { spawn(k); continue; }
      const j = s.J[k], q = ci * 4;
      const r = clamp(s.px[q] + j, 0, 255) >> 3, g = clamp(s.px[q + 1] + j, 0, 255) >> 3, b = clamp(s.px[q + 2] + j, 0, 255) >> 3;
      const key = (r << 10) | (g << 5) | b;
      let path = buckets.get(key); if (!path) { path = new Path2D(); buckets.set(key, path); }
      path.moveTo(x, y);
      let ok = true;
      for (let i = 0; i < sub; i++) {
        const gk = ((y / s.G) | 0) * s.gw + ((x / s.G) | 0);
        x += s.fx[gk] * sp; y += s.fy[gk] * sp;
        if (sample(x, y) < 0) { ok = false; break; }
        path.lineTo(x, y);
      }
      if (ok) { s.X[k] = x; s.Y[k] = y; s.L[k]--; } else s.L[k] = 0;
    }
    const ctx = s.ctx;
    ctx.save(); ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.lineWidth = lw; ctx.globalAlpha = alpha;
    for (const [key, path] of buckets) { ctx.strokeStyle = `rgb(${((key >> 10) & 31) * 8 + 4},${((key >> 5) & 31) * 8 + 4},${(key & 31) * 8 + 4})`; ctx.stroke(path); }
    ctx.restore();
    s.frame++;
  }
  async function load() {
    const my = ++token; const id = GARMENTS[gi];
    tag.textContent = title(id) + " · front";
    const im = await loadImg(id); if (my !== token) return;
    img = im; build();
  }
  loop(stage, () => { if (st && st.frame < TOTAL) { frameStep(); prog.style.transform = `scaleX(${st.frame / TOTAL})`; } });
  bRestart.addEventListener("click", build);
  bNext.addEventListener("click", () => { gi = (gi + 1) % GARMENTS.length; load(); });
  onResize(stage, build);
  load();
});

/* =====================================================================
   2. pixelsort: brightness runs per column, sorted
   ===================================================================== */
register("pixelsort", (stage) => {
  const TEES = ["sh-stamp", "lg-stripe", "sh-polo", "lg-ringer", "sh-azur"];
  const cv = h("canvas", { class: "fill", role: "img" }, stage);
  const bar = h("div", { class: "n2-bar" }, stage);
  const seg = h("div", { class: "n2-seg", role: "group", "aria-labelledby": "n2ps-sortlab" }, bar);
  h("span", { class: "n2-seg__lab", id: "n2ps-sortlab", text: "Sort by" }, seg);
  const bLum = h("button", { type: "button", "aria-pressed": "true", text: "Brightness" }, seg);
  const bHue = h("button", { type: "button", "aria-pressed": "false", text: "Hue" }, seg);
  const lab = h("label", { class: "n2-range" }, bar);
  lab.append("Threshold");
  const range = h("input", { type: "range", min: "5", max: "100", step: "1", value: "52" }, lab);
  const out = h("output", { text: "52" }, lab);
  const btns = h("div", { class: "n2-btns" }, stage);
  const bNext = btn("Next tee", btns);
  hint(stage, "Move up or down");

  let gi = 0, img = null, token = 0, byHue = false, th = 52, lastKey = "", raf = 0;
  let ctx, w, H, buf, bctx, bw, bh, src, lum, hueK, al, outData, out32, tmp;

  function prepare() {
    if (!img) return;
    ({ x: ctx, w, h: H } = sizeCanvas(cv));
    if (w < 20) return;
    bw = clamp(Math.round(w * 0.62), 220, 460); bh = Math.max(2, Math.round((bw * img.naturalHeight) / img.naturalWidth));
    buf = document.createElement("canvas"); buf.width = bw; buf.height = bh;
    bctx = buf.getContext("2d", { willReadFrequently: true });
    bctx.drawImage(img, 0, 0, bw, bh);
    const id = bctx.getImageData(0, 0, bw, bh), d = id.data, n = bw * bh;
    // key out the white studio ground (flood fill from the edges) so the garment keeps a transparent surround
    const isGround = (i) => { const q = i * 4, r = d[q], g = d[q + 1], b = d[q + 2]; return d[q + 3] < 20 || (Math.min(r, g, b) > 232 && Math.max(r, g, b) - Math.min(r, g, b) < 18); };
    const seen = new Uint8Array(n), stack = [];
    for (let x = 0; x < bw; x++) { stack.push(x, (bh - 1) * bw + x); }
    for (let y = 0; y < bh; y++) { stack.push(y * bw, y * bw + bw - 1); }
    while (stack.length) {
      const i = stack.pop(); if (seen[i] || !isGround(i)) continue; seen[i] = 1;
      const x = i % bw, y = (i / bw) | 0;
      if (x > 0) stack.push(i - 1); if (x < bw - 1) stack.push(i + 1); if (y > 0) stack.push(i - bw); if (y < bh - 1) stack.push(i + bw);
    }
    for (let i = 0; i < n; i++) if (seen[i]) d[i * 4 + 3] = 0;
    // soften the light fringe left by antialiasing
    for (let i = 0; i < n; i++) {
      if (seen[i]) continue; const x = i % bw, y = (i / bw) | 0;
      const nb = (x > 0 && seen[i - 1]) || (x < bw - 1 && seen[i + 1]) || (y > 0 && seen[i - bw]) || (y < bh - 1 && seen[i + bw]);
      if (nb) { const q = i * 4; if (Math.min(d[q], d[q + 1], d[q + 2]) > 205) d[q + 3] = 90; }
    }
    src = new Uint32Array(d.buffer.slice(0)); lum = new Float32Array(n); hueK = new Float32Array(n); al = new Uint8Array(n);
    for (let i = 0; i < n; i++) {
      const q = i * 4, r = d[q], g = d[q + 1], b = d[q + 2]; al[i] = d[q + 3];
      lum[i] = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
      const [hh, s, l] = rgbHsl(r, g, b); hueK[i] = s < 0.12 ? -1 + l : hh;
    }
    outData = bctx.createImageData(bw, bh); out32 = new Uint32Array(outData.data.buffer); tmp = new Int32Array(bh);
    cv.setAttribute("aria-label", `Pixel sorted ${title(TEES[gi])}`);
    lastKey = ""; sortNow();
  }
  function sortNow() {
    if (!src) return;
    const key = `${th}|${byHue}|${bw}`;
    if (key !== lastKey) {
      lastKey = key; out32.set(src);
      const t = th / 100, K = byHue ? hueK : lum, cmp = (a, b) => K[a] - K[b];
      for (let x = 0; x < bw; x++) {
        let y = 0;
        while (y < bh) {
          let i = y * bw + x;
          if (lum[i] < t || al[i] < 128) { y++; continue; }
          const y0 = y; let len = 0;
          while (y < bh) { i = y * bw + x; if (lum[i] < t || al[i] < 128) break; tmp[len++] = i; y++; }
          if (len > 1) { const run = tmp.subarray(0, len).sort(cmp); for (let k = 0; k < len; k++) out32[(y0 + k) * bw + x] = src[run[k]]; }
        }
      }
      bctx.putImageData(outData, 0, 0);
    }
    paint();
  }
  function paint() {
    ctx.clearRect(0, 0, w, H);
    const f = fit(bw, bh, 20, 66, w - 40, H - 66 - 62);
    ctx.imageSmoothingEnabled = false; ctx.drawImage(buf, f.x, f.y, f.w, f.h);
    // the threshold as a hairline at its height on the stage
    const y = Math.round((1 - th / 100) * (H - 1)) + 0.5;
    ctx.save(); ctx.strokeStyle = "#e8471c"; ctx.lineWidth = 1; ctx.setLineDash([3, 4]);
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = "#e8471c"; ctx.font = "500 11px 'Geist Mono', monospace"; ctx.textAlign = "right";
    ctx.fillText(`${th}`, w - 10, y < 80 ? y + 14 : y - 6);
    ctx.restore();
  }
  function setTh(v) {
    v = clamp(Math.round(v), 5, 100); if (v === th) return;
    th = v; range.value = String(v); out.textContent = String(v);
    if (!raf) raf = requestAnimationFrame(() => { raf = 0; sortNow(); });
  }
  stage.addEventListener("pointermove", (ev) => { if (bar.contains(ev.target) || btns.contains(ev.target)) return; const p = rel(ev, stage); setTh((1 - p.y / p.h) * 100); });
  stage.addEventListener("pointerdown", (ev) => { if (bar.contains(ev.target) || btns.contains(ev.target)) return; const p = rel(ev, stage); setTh((1 - p.y / p.h) * 100); });
  range.addEventListener("input", () => setTh(+range.value));
  const setMode = (hue) => { byHue = hue; bLum.setAttribute("aria-pressed", String(!hue)); bHue.setAttribute("aria-pressed", String(hue)); sortNow(); };
  bLum.addEventListener("click", () => setMode(false));
  bHue.addEventListener("click", () => setMode(true));
  async function load() { const my = ++token; const im = await loadImg(TEES[gi]); if (my !== token) return; img = im; prepare(); }
  bNext.addEventListener("click", () => { gi = (gi + 1) % TEES.length; load(); });
  onResize(stage, prepare);
  load();
});

/* =====================================================================
   3. wrap: a paragraph set around the garment's own silhouette
   ===================================================================== */
register("wrap", (stage) => {
  // content.js: intro, concept.line, concept.tees.line, and the concept label shown with this work
  const INTRO = "I lead womenswear design at a D2C fashion brand. Before that I spent more than six years as Design Manager at a global fashion label. Ten years in, I still start every range the same way: with last week's sales.";
  const LINE = "The brief asked for a premium line and a summer graphic tee range. I answered with a customer defined by mindset, a trend story and a 28 style range plan.";
  const TEES = "Two stories across four fits, with fabric, GSM, wash and print technique specified for every style.";
  const LABEL = "Concept work. An unpaid brief for a D2C menswear brand, not produced. Dec 2026.";
  const ID = "f-balloon";
  const art = h("article", { class: "n2w-art" }, stage);
  h("p", { class: "n2w-kick", text: LABEL }, art);
  const fig = h("div", { class: "n2w-fig" }, art);
  const im = new Image(); im.src = W(ID); im.alt = title(ID); im.draggable = false; im.decoding = "async"; fig.appendChild(im);
  fig.style.shapeOutside = `url("${im.src}")`;
  const grip = h("button", { type: "button", class: "n2w-grip", "aria-label": "Garment position. Use the left and right arrow keys to move it through the text." }, fig);
  grip.innerHTML = `<svg viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 4 1.5 8 5 12M11 4l3.5 4L11 12M2 8h12"/></svg><span aria-hidden="true">Drag</span>`;
  const p = h("p", { class: "n2w-text", lang: "en" }, art);
  const lead = h("b", { text: "I lead womenswear design at a D2C fashion brand." }, p);
  p.append(INTRO.slice(lead.textContent.length) + " " + LINE + " " + TEES);
  const btns = h("div", { class: "n2-btns" }, stage);
  const bJust = btn("Justify", btns); bJust.setAttribute("aria-pressed", "false");
  hint(stage, "Drag the garment through the text");

  let pos = 0;
  function place() {
    const span = Math.max(0, p.clientWidth - fig.offsetWidth), off = pos * span;
    if (pos <= 0.5) { fig.style.float = "left"; fig.style.marginLeft = off + "px"; fig.style.marginRight = "0px"; }
    else { fig.style.float = "right"; fig.style.marginRight = span - off + "px"; fig.style.marginLeft = "0px"; }
  }
  // hold the stage at its tallest layout so dragging never shifts the page
  function settle() {
    art.style.minHeight = "";
    const keep = pos; let tall = 0;
    for (const t of [0, 0.5, 0.51, 1]) { pos = t; place(); tall = Math.max(tall, art.offsetHeight); }
    pos = keep; place(); art.style.minHeight = tall + "px";
  }
  let drag = null;
  fig.addEventListener("pointerdown", (ev) => {
    const span = Math.max(1, p.clientWidth - fig.offsetWidth);
    drag = { x: ev.clientX, p: pos, span }; fig.setPointerCapture(ev.pointerId); fig.classList.add("is-drag"); ev.preventDefault();
  });
  fig.addEventListener("pointermove", (ev) => { if (!drag) return; pos = clamp(drag.p + (ev.clientX - drag.x) / drag.span, 0, 1); place(); });
  const end = () => { drag = null; fig.classList.remove("is-drag"); };
  fig.addEventListener("pointerup", end); fig.addEventListener("pointercancel", end);
  grip.addEventListener("keydown", (ev) => {
    const step = ev.shiftKey ? 0.15 : 0.05;
    if (ev.key === "ArrowLeft" || ev.key === "ArrowDown") pos = clamp(pos - step, 0, 1);
    else if (ev.key === "ArrowRight" || ev.key === "ArrowUp") pos = clamp(pos + step, 0, 1);
    else if (ev.key === "Home") pos = 0; else if (ev.key === "End") pos = 1; else return;
    ev.preventDefault(); place();
  });
  bJust.addEventListener("click", () => { const on = !p.classList.contains("is-just"); p.classList.toggle("is-just", on); bJust.setAttribute("aria-pressed", String(on)); settle(); });
  place();
  if (im.complete) settle(); else im.addEventListener("load", settle, { once: true });
  document.fonts && document.fonts.ready.then(settle);
  onResize(stage, settle);
});

/* =====================================================================
   4. cyanotype: a sun print, the garment held over sensitised paper
   ===================================================================== */
register("cyanotype", (stage) => {
  const ID = "f-coach";
  const cv = h("canvas", { class: "fill", role: "img", "aria-label": `Cyanotype sun print of the ${title(ID)}. Expose it with the pointer, or use Develop.` }, stage);
  const grain = h("canvas", { class: "fill n2-grain", "aria-hidden": "true" }, stage);
  const btns = h("div", { class: "n2-btns" }, stage);
  const bDev = btn("Develop", btns, "n2-btn n2-btn--ink"), bReset = btn("Reset", btns);
  hint(stage, "Hold the pointer over the paper like sunlight");
  const CELL = 2, noise = makeNoise(23);
  const PAPER = [243, 238, 226];
  // exposure ramp: sensitiser cream, grey cyan, then Prussian blue #0f3d8c deepening to #1a2a6c
  const STOPS = [[0, [236, 232, 212]], [0.1, [205, 211, 203]], [0.32, [118, 148, 184]], [0.6, [15, 61, 140]], [1, [26, 42, 108]]];
  const LUT = new Uint8ClampedArray(256 * 3);
  for (let i = 0; i < 256; i++) {
    const t = i / 255; let k = 1; while (k < STOPS.length - 1 && STOPS[k][0] < t) k++;
    const [t0, c0] = STOPS[k - 1], [t1, c1] = STOPS[k], u = smooth(0, 1, (t - t0) / (t1 - t0));
    for (let c = 0; c < 3; c++) LUT[i * 3 + c] = lerp(c0[c], c1[c], u);
  }
  let img = null, st = null, hover = false, down = false, pt = null, prev = null, developing = false, dirty = true;

  function build() {
    if (!img) return;
    const { x: ctx, w, h: H } = sizeCanvas(cv);
    if (w < 20 || H < 20) return;
    const bw = Math.ceil(w / CELL), bh = Math.ceil(H / CELL), n = bw * bh;
    const x0 = w * 0.07, x1 = w * 0.93, y0 = 26, y1 = H - 64;
    const coat = new Float32Array(n), gain = new Float32Array(n), tex = new Float32Array(n), mott = new Float32Array(n), grn = new Float32Array(n);
    // garment silhouette, held flat on the paper
    const f = fit(img.naturalWidth, img.naturalHeight, x0 + (x1 - x0) * 0.06, y0 + (y1 - y0) * 0.08, (x1 - x0) * 0.88, (y1 - y0) * 0.84);
    const oc = document.createElement("canvas"); oc.width = bw; oc.height = bh;
    const ox = oc.getContext("2d", { willReadFrequently: true }); ox.drawImage(img, f.x / CELL, f.y / CELL, f.w / CELL, f.h / CELL);
    const gd = ox.getImageData(0, 0, bw, bh).data, r = rng(5);
    for (let j = 0; j < bh; j++) for (let i = 0; i < bw; i++) {
      const k = j * bw + i, cx = (i + 0.5) * CELL, cy = (j + 0.5) * CELL;
      // brushed sensitiser: a coated sheet with ragged, streaky brush edges
      let d = Math.min(cx - x0, x1 - cx, cy - y0, y1 - cy);
      d += noise(cx * 0.05, cy * 0.05) * 6 + noise(cx * 0.006 + 3, cy * 0.11) * 13 + noise(cx * 0.11, cy * 0.004) * 9;
      coat[k] = smooth(-4, 12, d) * (0.93 + 0.07 * noise(cx * 0.004, cy * 0.09));
      const q = k * 4, a = gd[q + 3] / 255, l = (0.2126 * gd[q] + 0.7152 * gd[q + 1] + 0.0722 * gd[q + 2]) / 255;
      const block = a * (0.9 + 0.1 * (1 - l)); // lighter cloth lets a little light through
      gain[k] = coat[k] * (1 - block);
      tex[k] = 0.55 + 0.9 * (noise(cx * 0.035 + 40, cy * 0.035) * 0.5 + 0.5);
      mott[k] = noise(cx * 0.018 + 9, cy * 0.018 - 3) + 0.5 * noise(cx * 0.07, cy * 0.07);
      grn[k] = r() - 0.5;
    }
    const buf = document.createElement("canvas"); buf.width = bw; buf.height = bh;
    const bx = buf.getContext("2d"), id = bx.createImageData(bw, bh);
    st = { ctx, w, H, bw, bh, n, coat, gain, tex, mott, grn, E: new Float32Array(n), buf, bx, id, R: clamp(w * 0.075, 36, 70) };
    // fine paper fibre at full resolution
    const gw = grain.width = cv.width, gh = grain.height = cv.height, gx = grain.getContext("2d"), gi = gx.createImageData(gw, gh);
    for (let i = 0; i < gi.data.length; i += 4) { const v = r(); const fib = v > 0.992 ? 150 : 222 + v * 33; gi.data[i] = fib; gi.data[i + 1] = fib - 2; gi.data[i + 2] = fib - 8; gi.data[i + 3] = 255; }
    gx.putImageData(gi, 0, 0);
    developing = false; dirty = true;
    if (REDUCED) render();
  }
  function expose(px, py, amt) {
    const s = st, R = s.R, sig = R * 0.45, inv = 1 / (2 * sig * sig);
    const i0 = Math.max(0, ((px - R) / CELL) | 0), i1 = Math.min(s.bw - 1, ((px + R) / CELL) | 0);
    const j0 = Math.max(0, ((py - R) / CELL) | 0), j1 = Math.min(s.bh - 1, ((py + R) / CELL) | 0);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const dx = (i + 0.5) * CELL - px, dy = (j + 0.5) * CELL - py, d2 = dx * dx + dy * dy;
      if (d2 > R * R) continue;
      const k = j * s.bw + i, g = s.gain[k]; if (g <= 0.001) continue;
      s.E[k] = Math.min(g, s.E[k] + amt * Math.exp(-d2 * inv) * s.tex[k]);
    }
    dirty = true;
  }
  function exposeStroke(a, b, amt) {
    const d = Math.hypot(b.x - a.x, b.y - a.y), n = Math.max(1, Math.ceil(d / (st.R * 0.3)));
    for (let i = 1; i <= n; i++) expose(lerp(a.x, b.x, i / n), lerp(a.y, b.y, i / n), amt / n);
  }
  function render() {
    const s = st; if (!s) return;
    if (dirty) {
      const d = s.id.data;
      for (let k = 0; k < s.n; k++) {
        const c = s.coat[k], e = c > 0.01 ? clamp(s.E[k] / c, 0, 1) : 0, li = ((e * 255) | 0) * 3, q = k * 4;
        const m = s.mott[k] * 16 * e, gr = s.grn[k] * 9;
        d[q] = lerp(PAPER[0], LUT[li] + m * 0.4, c) + gr;
        d[q + 1] = lerp(PAPER[1], LUT[li + 1] + m * 0.6, c) + gr;
        d[q + 2] = lerp(PAPER[2], LUT[li + 2] + m, c) + gr;
        d[q + 3] = 255;
      }
      s.bx.putImageData(s.id, 0, 0); dirty = false;
    }
    const ctx = s.ctx;
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = "high";
    ctx.drawImage(s.buf, 0, 0, s.bw * CELL, s.bh * CELL);
    if (pt && (hover || down)) { // the patch of light under the pointer
      const g = ctx.createRadialGradient(pt.x, pt.y, 0, pt.x, pt.y, s.R);
      g.addColorStop(0, "rgba(255,246,214,.32)"); g.addColorStop(1, "rgba(255,246,214,0)");
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(pt.x, pt.y, s.R, 0, 7); ctx.fill();
      ctx.strokeStyle = "rgba(21,20,18,.28)"; ctx.lineWidth = 1; ctx.setLineDash([2, 4]); ctx.stroke(); ctx.setLineDash([]);
    }
  }
  let shown = false;
  loop(stage, () => {
    if (!st) return;
    if (developing) {
      let left = 0;
      for (let k = 0; k < st.n; k++) { const g = st.gain[k], e = st.E[k]; if (g - e > 0.004) { st.E[k] = e + (g - e) * 0.06 + 0.002; left++; } else st.E[k] = g; }
      dirty = true; if (!left) developing = false;
    } else if (pt && (hover || down)) {
      exposeStroke(prev || pt, pt, 0.024); prev = { ...pt };
    }
    if (dirty || pt) { render(); shown = true; }
    else if (!shown) { render(); shown = true; }
  });
  const isUi = (ev) => btns.contains(ev.target);
  stage.addEventListener("pointermove", (ev) => {
    if (isUi(ev)) { hover = false; return; }
    pt = rel(ev, stage); if (ev.pointerType === "mouse") hover = true;
    if (REDUCED && st && (hover || down)) { exposeStroke(prev || pt, pt, 0.06); prev = { ...pt }; render(); }
  });
  stage.addEventListener("pointerdown", (ev) => { if (isUi(ev)) return; down = true; pt = rel(ev, stage); prev = { ...pt }; stage.setPointerCapture(ev.pointerId); });
  const up = (ev) => { down = false; prev = null; if (ev.pointerType !== "mouse") { pt = null; if (REDUCED) render(); } };
  stage.addEventListener("pointerup", up); stage.addEventListener("pointercancel", up);
  stage.addEventListener("pointerleave", () => { hover = false; prev = null; pt = null; if (st) render(); });
  bDev.addEventListener("click", () => { if (!st) return; if (REDUCED) { st.E.set(st.gain); dirty = true; render(); } else developing = true; });
  bReset.addEventListener("click", () => { if (!st) return; developing = false; st.E.fill(0); dirty = true; render(); });
  onResize(stage, () => { build(); render(); });
  loadImg(ID).then((im) => { img = im; build(); render(); });
});

/* =====================================================================
   5. repeat: a motif put into the repeats a print designer uses
   ===================================================================== */
register("repeat", (stage) => {
  const MOTIFS = [
    { id: "f-cutwork", name: "Cutwork sun", r: [0.621, 0.19, 0.254, 0.48] },
    { id: "sh-stamp", name: "Travel stamps", r: [0.6175, 0.168, 0.268, 0.55] },
    { id: "sh-polo", name: "Palm graphic", r: [0.612, 0.14, 0.255, 0.73] },
  ];
  const REPEATS = [["block", "Block"], ["half", "Half drop"], ["brick", "Brick"], ["mirror", "Mirror"], ["turn", "Turned"]];
  const cv = h("canvas", { class: "n2r-cv", role: "img" }, stage);
  const panel = h("div", { class: "n2r-panel" }, stage);
  const ins = h("div", { class: "n2r-inset" }, panel);
  const icv = h("canvas", { role: "img", "aria-label": "The single motif with its repeat tile outlined" }, ins);
  const icap = h("p", {}, ins);
  const fsM = h("fieldset", {}, panel); h("legend", { text: "Motif" }, fsM);
  const chM = h("div", { class: "n2r-chips" }, fsM);
  const mBtns = MOTIFS.map((m, i) => { const b = h("button", { type: "button", "aria-pressed": String(i === 0), text: m.name }, chM); b.addEventListener("click", () => setMotif(i)); return b; });
  const fsR = h("fieldset", {}, panel); h("legend", { text: "Repeat" }, fsR);
  const chR = h("div", { class: "n2r-chips" }, fsR);
  const rBtns = REPEATS.map(([k, n]) => { const b = h("button", { type: "button", "aria-pressed": String(k === "half"), text: n }, chR); b.addEventListener("click", () => setRepeat(k)); return b; });
  const slider = (name, min, max, val, fmt) => {
    const l = h("label", { class: "n2r-slide" }, panel); h("span", { class: "n2r-lab", text: name }, l);
    const o = h("output", {}, l); const inp = h("input", { type: "range", min, max, step: "1", value: val }, l);
    const sync = () => (o.textContent = fmt(+inp.value)); sync();
    inp.addEventListener("input", () => { sync(); buildTile(); });
    return inp;
  };
  const sScale = slider("Scale", "35", "170", "70", (v) => v + "%");
  const sGap = slider("Spacing", "0", "90", "18", (v) => v + "%");
  hint(stage, "Drag the cloth to slide the repeat");

  let mi = 0, rep = "half", motif = null, token = 0, ctx, w, H, d, tile = null, pat = null, pan = { x: 0, y: 0 }, L = null;
  const weave = (() => { const c = document.createElement("canvas"); c.width = c.height = 4; const x = c.getContext("2d"); x.fillStyle = "rgba(0,0,0,.5)"; x.fillRect(0, 0, 2, 1); x.fillRect(2, 2, 2, 1); x.fillRect(1, 1, 1, 1); x.fillRect(3, 3, 1, 1); return c; })();

  function cut(im, r) {
    const nw = im.naturalWidth, nh = im.naturalHeight, sx = Math.round(r[0] * nw), sy = Math.round(r[1] * nh), sw = Math.round(r[2] * nw), sh = Math.round(r[3] * nh);
    const c = document.createElement("canvas"); c.width = sw; c.height = sh;
    const x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(im, sx, sy, sw, sh, 0, 0, sw, sh);
    const id = x.getImageData(0, 0, sw, sh), dd = id.data;
    // the ground is the cloth colour around the crop's edge; key it out so the motif prints clean
    const edge = []; const add = (i, j) => { const q = (j * sw + i) * 4; edge.push([dd[q], dd[q + 1], dd[q + 2]]); };
    for (let i = 0; i < sw; i += 2) { add(i, 0); add(i, sh - 1); } for (let j = 0; j < sh; j += 2) { add(0, j); add(sw - 1, j); }
    const med = [0, 1, 2].map((c2) => edge.map((e) => e[c2]).sort((a, b) => a - b)[edge.length >> 1]);
    for (let q = 0; q < dd.length; q += 4) {
      const dist = Math.hypot(dd[q] - med[0], dd[q + 1] - med[1], dd[q + 2] - med[2]);
      dd[q + 3] = Math.round(255 * smooth(18, 70, dist));
    }
    x.putImageData(id, 0, 0);
    return { c, w: sw, h: sh, ground: `rgb(${med[0]},${med[1]},${med[2]})` };
  }
  function layout(cw, ch, k) {
    const Q = Math.PI / 2;
    switch (k) {
      case "block": return { tw: cw, th: ch, cols: 1, rows: 1, it: [[0.5, 0.5, 0, 1, 1]] };
      case "half": return { tw: cw * 2, th: ch, cols: 2, rows: 1, it: [[0.25, 0.5, 0, 1, 1], [0.75, 1, 0, 1, 1]] };
      case "brick": return { tw: cw, th: ch * 2, cols: 1, rows: 2, it: [[0.5, 0.25, 0, 1, 1], [1, 0.75, 0, 1, 1]] };
      case "mirror": return { tw: cw * 2, th: ch * 2, cols: 2, rows: 2, it: [[0.25, 0.25, 0, 1, 1], [0.75, 0.25, 0, -1, 1], [0.25, 0.75, 0, 1, -1], [0.75, 0.75, 0, -1, -1]] };
      default: return { tw: cw * 2, th: ch * 2, cols: 2, rows: 2, it: [[0.25, 0.25, 0, 1, 1], [0.75, 0.25, Q, 1, 1], [0.75, 0.75, 2 * Q, 1, 1], [0.25, 0.75, 3 * Q, 1, 1]] };
    }
  }
  function buildTile() {
    if (!motif || !ctx) return;
    const base = clamp(Math.min(w, H) * 0.34, 90, 170), sc = +sScale.value / 100, gap = +sGap.value / 100;
    const mh = base * sc, mw = (mh * motif.w) / motif.h;
    let cw = mw * (1 + gap), ch = mh * (1 + gap);
    if (rep === "turn") cw = ch = Math.max(mw, mh) * (1 + gap);
    L = layout(cw, ch, rep);
    const tw = Math.max(1, Math.round(L.tw * d)) / d, th = Math.max(1, Math.round(L.th * d)) / d;
    L.tw = tw; L.th = th; L.mw = mw; L.mh = mh;
    tile = document.createElement("canvas"); tile.width = Math.round(tw * d); tile.height = Math.round(th * d);
    const t = tile.getContext("2d"); t.setTransform(d, 0, 0, d, 0, 0);
    t.fillStyle = motif.ground; t.fillRect(0, 0, tw, th);
    t.imageSmoothingQuality = "high";
    for (const [fx, fy, rot, sx, sy] of L.it) for (const ox of [-tw, 0, tw]) for (const oy of [-th, 0, th]) {
      t.save(); t.translate(fx * tw + ox, fy * th + oy); t.rotate(rot); t.scale(sx, sy); t.drawImage(motif.c, -mw / 2, -mh / 2, mw, mh); t.restore();
    }
    pat = ctx.createPattern(tile, "repeat");
    paint(); inset();
  }
  function paint() {
    if (!pat) return;
    pat.setTransform(new DOMMatrix([1 / d, 0, 0, 1 / d, w / 2 + pan.x, H / 2 + pan.y]));
    ctx.fillStyle = pat; ctx.fillRect(0, 0, w, H);
    ctx.save(); ctx.globalAlpha = 0.045; ctx.globalCompositeOperation = "multiply"; ctx.fillStyle = ctx.createPattern(weave, "repeat"); ctx.fillRect(0, 0, w, H); ctx.restore();
  }
  function inset() {
    const { x: c, w: iw, h: ih } = sizeCanvas(icv);
    if (!L || iw < 10) return;
    c.fillStyle = "#f7f5ef"; c.fillRect(0, 0, iw, ih);
    const k = Math.min((iw - 28) / L.tw, (ih - 28) / L.th), ox = (iw - L.tw * k) / 2, oy = (ih - L.th * k) / 2;
    // neighbouring repeats, faint
    const p2 = c.createPattern(tile, "repeat"); p2.setTransform(new DOMMatrix([k / d, 0, 0, k / d, ox, oy]));
    c.save(); c.globalAlpha = 0.28; c.fillStyle = p2; c.fillRect(0, 0, iw, ih); c.restore();
    c.drawImage(tile, ox, oy, L.tw * k, L.th * k);
    // one motif's footprint, and the tile
    const [fx, fy, rot] = L.it[0], rw = (rot % Math.PI ? L.mh : L.mw) * k, rh = (rot % Math.PI ? L.mw : L.mh) * k;
    c.strokeStyle = "rgba(21,20,18,.7)"; c.lineWidth = 1; c.strokeRect(ox + fx * L.tw * k - rw / 2 + 0.5, oy + fy * L.th * k - rh / 2 + 0.5, rw - 1, rh - 1);
    c.strokeStyle = "#e8471c"; c.lineWidth = 1.5; c.setLineDash([4, 3]); c.strokeRect(ox + 0.75, oy + 0.75, L.tw * k - 1.5, L.th * k - 1.5); c.setLineDash([]);
    icap.textContent = `Repeat tile: ${L.cols} across, ${L.rows} down, ${L.it.length} ${L.it.length > 1 ? "motifs" : "motif"}`;
  }
  function size() {
    ({ x: ctx, w, h: H } = sizeCanvas(cv)); d = Math.min(devicePixelRatio || 1, 2);
    buildTile();
  }
  async function setMotif(i) {
    mi = i; mBtns.forEach((b, j) => b.setAttribute("aria-pressed", String(j === i)));
    const my = ++token, m = MOTIFS[i], im = await loadImg(m.id); if (my !== token) return;
    motif = cut(im, m.r); pan = { x: 0, y: 0 };
    cv.setAttribute("aria-label", `${m.name} motif from the ${title(m.id)}, in a ${REPEATS.find((r) => r[0] === rep)[1].toLowerCase()} repeat`);
    buildTile();
  }
  function setRepeat(k) {
    rep = k; rBtns.forEach((b, j) => b.setAttribute("aria-pressed", String(REPEATS[j][0] === k)));
    const m = MOTIFS[mi]; cv.setAttribute("aria-label", `${m.name} motif from the ${title(m.id)}, in a ${REPEATS.find((r) => r[0] === k)[1].toLowerCase()} repeat`);
    buildTile();
  }
  let drag = null, raf = 0;
  cv.addEventListener("pointerdown", (ev) => { drag = { x: ev.clientX - pan.x, y: ev.clientY - pan.y }; cv.setPointerCapture(ev.pointerId); });
  cv.addEventListener("pointermove", (ev) => { if (!drag) return; pan = { x: ev.clientX - drag.x, y: ev.clientY - drag.y }; if (!raf) raf = requestAnimationFrame(() => { raf = 0; paint(); }); });
  const end = () => (drag = null); cv.addEventListener("pointerup", end); cv.addEventListener("pointercancel", end);
  size(); onResize(stage, size); new ResizeObserver(() => { const r = cv.getBoundingClientRect(); if (ctx && Math.abs(r.width - w) > 2) size(); }).observe(cv);
  setMotif(0);
});
