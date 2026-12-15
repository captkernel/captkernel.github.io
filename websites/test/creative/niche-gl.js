// niche-gl demos: rd, lens, jelly, morph (see CONTRACT.md)
const { register, REDUCED, rel, loadImg, hint, loop, W } = window.CE;

/* ------------------------------------------------------------------ shared */
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const DPR = () => Math.min(window.devicePixelRatio || 1, 2);
const v3 = (c) => `vec3(${c.map((x) => x.toFixed(4)).join(",")})`;
const PAL = { green: hex("#1f4a3a"), madder: hex("#8a2a1c"), marigold: hex("#f2a516"), cream: hex("#f1e9d6") };

(function injectCSS() {
  const S = ["rd", "lens", "jelly", "morph"].map((n) => `.stage[data-demo="${n}"]`);
  const all = (sel) => S.map((s) => `${s} ${sel}`).join(",");
  const st = document.createElement("style");
  st.textContent = `
${all("canvas.fill")} { display: block; width: 100%; height: 100%; cursor: crosshair; }
${all(".ngl-fb")} { position: absolute; inset: 0; display: grid; place-items: center; }
${all(".ngl-fb img")} { grid-area: 1 / 1; max-width: 86%; max-height: 74%; object-fit: contain; transition: opacity 900ms ease; }
${all(".ngl-note")} { position: absolute; top: 12px; left: 14px; z-index: 5; font: 12px/1.3 var(--mono); color: var(--ink); background: color-mix(in srgb, var(--ground) 82%, transparent); padding: 4px 8px; }
${all(".ngl-cap")} { position: absolute; top: var(--s-3, 12px); left: var(--s-3, 12px); z-index: 5; font: 500 12px/1 var(--mono); color: var(--ink-2); pointer-events: none; }
${all(".ngl-fb ~ .ngl-cap")} { display: none; }
${all(".ngl-ctls")} { position: absolute; right: var(--s-3, 12px); bottom: var(--s-3, 12px); z-index: 6; display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 6px; max-width: 70%; }
${all(".ngl-ctls button")} { font: 500 13px/1 var(--text); min-height: 40px; padding: 0 16px; border-radius: 999px; border: 1px solid var(--ink); background: var(--ground); color: var(--ink); cursor: pointer; }
${all(".ngl-ctls button[aria-pressed='true']")} { background: var(--ink); color: var(--ground); }
${all(".ngl-ctls button:focus-visible")} { outline: 2px solid var(--accent); outline-offset: 2px; }
`;
  document.head.appendChild(st);
})();

function groundOf(stage) {
  const m = getComputedStyle(stage).backgroundColor.match(/[\d.]+/g);
  return m && m.length >= 3 ? [m[0] / 255, m[1] / 255, m[2] / 255] : hex("#e2ded3");
}
function el(tag, cls, parent, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; if (parent) parent.appendChild(e); return e; }
function makeCanvas(stage, label) { const c = el("canvas", "fill", stage); c.setAttribute("role", "img"); c.setAttribute("aria-label", label); return c; }
function controls(stage, label) { const d = el("div", "ngl-ctls", stage); d.setAttribute("role", "group"); d.setAttribute("aria-label", label); return d; }
function btn(parent, text, pressed) { const b = el("button", "", parent, text); b.type = "button"; if (pressed !== undefined) b.setAttribute("aria-pressed", String(pressed)); return b; }

function fallback(stage, canvas, note, content) {
  canvas.style.visibility = "hidden";
  if (stage.querySelector(".ngl-fb")) return;
  const d = el("div", "ngl-fb"); if (content) d.appendChild(content);
  el("span", "ngl-note", d, note);
  canvas.after(d);
}
function unfallback(stage, canvas) { canvas.style.visibility = ""; stage.querySelector(".ngl-fb")?.remove(); }
function fbImg(id, alt) { const i = new Image(); i.src = W(id); i.alt = alt; i.draggable = false; return i; }

function getGL(canvas) {
  const o = { alpha: false, antialias: false, depth: false, stencil: false, premultipliedAlpha: false, preserveDrawingBuffer: false, powerPreference: "high-performance" };
  let gl = null, v2 = false;
  try { gl = canvas.getContext("webgl2", o); v2 = !!gl; if (!gl) gl = canvas.getContext("webgl", o) || canvas.getContext("experimental-webgl", o); } catch { gl = null; }
  return gl ? { gl, v2 } : null;
}

function program(gl, vs, fs, attribs = ["aPos"]) {
  const sh = (type, src) => {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s));
    return s;
  };
  const p = gl.createProgram();
  gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs));
  attribs.forEach((a, i) => gl.bindAttribLocation(p, i, a)); gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(p));
  const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < n; i++) { const nm = gl.getActiveUniform(p, i).name.replace(/\[0\]$/, ""); u[nm] = gl.getUniformLocation(p, nm); }
  return { p, u };
}

function quad(gl) {
  const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  return b;
}
function bindQuad(gl, b) { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); }

const pow2 = (n) => 2 ** Math.ceil(Math.log2(Math.max(2, n)));
/** Draws an image into a power-of-two canvas (mipmaps in WebGL1 too), optionally inside a frame of fixed aspect. */
function potCanvas(img, fw, fh, pad = 1) {
  const c = document.createElement("canvas");
  c.width = fw || Math.min(1024, pow2(img.naturalWidth)); c.height = fh || Math.min(1024, pow2(img.naturalHeight));
  const x = c.getContext("2d"); x.imageSmoothingQuality = "high";
  if (fw) { const s = Math.min(c.width * pad / img.naturalWidth, c.height * pad / img.naturalHeight); const w = img.naturalWidth * s, h = img.naturalHeight * s; x.drawImage(img, (c.width - w) / 2, (c.height - h) / 2, w, h); }
  else x.drawImage(img, 0, 0, c.width, c.height);
  return c;
}
function texFrom(gl, src) {
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return t;
}
/** Alpha and luminance of an image at a small size (row 0 = top). */
function sampleImage(img, w, h) {
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  const x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(img, 0, 0, w, h);
  const d = x.getImageData(0, 0, w, h).data; const a = new Float32Array(w * h); let lum = 0, n = 0;
  for (let i = 0; i < w * h; i++) { a[i] = d[i * 4 + 3] / 255; if (a[i] > 0.9) { lum += (0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2]) / 255; n++; } }
  return { a, w, h, lum: n ? lum / n : 0.5 };
}
/** Random points well inside the silhouette (alpha map), spread by farthest-point sampling. */
function insidePoints(m, count, margin, rnd = Math.random) {
  const ok = (x, y) => { for (const [dx, dy] of [[0, 0], [margin, 0], [-margin, 0], [0, margin], [0, -margin]]) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= m.w || Y >= m.h || m.a[Y * m.w + X] < 0.9) return false; } return true; };
  const cand = []; for (let i = 0; i < 4000 && cand.length < 300; i++) { const x = (rnd() * m.w) | 0, y = (rnd() * m.h) | 0; if (ok(x, y)) cand.push([x, y]); }
  if (!cand.length) return [[m.w / 2, m.h / 2]];
  const out = [cand[(rnd() * cand.length) | 0]];
  while (out.length < Math.min(count, cand.length)) {
    let best = null, bd = -1;
    for (let i = 0; i < 40; i++) { const c = cand[(rnd() * cand.length) | 0]; const d = Math.min(...out.map((o) => Math.hypot(o[0] - c[0], o[1] - c[1]))); if (d > bd) { bd = d; best = c; } }
    out.push(best);
  }
  return out;
}
const mulberry = (s) => () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

/** Fit an image (iw x ih) into the canvas, leaving room for the caption and controls. Rect in canvas px, y from the bottom (GL). */
function fitRect(cw, ch, iw, ih, d, pad = 0.9, top = 34, bottom = 60) {
  const aw = cw * pad, ah = Math.max(40, ch - (top + bottom) * d);
  const s = Math.min(aw / iw, ah / ih); const w = iw * s, h = ih * s;
  const x = (cw - w) / 2, yTop = top * d + (ah - h) / 2;
  return { x, y: ch - yTop - h, w, h };
}
function fitCanvas(canvas) {
  const r = canvas.getBoundingClientRect(), d = DPR();
  const w = Math.max(1, Math.round(r.width * d)), h = Math.max(1, Math.round(r.height * d));
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; return true; }
  return false;
}

/** Runs a WebGL demo: init(gl, v2) returns { frame(t), still(), resize() }. Context loss shows the fallback; restore rebuilds. */
function glDemo(stage, canvas, note, content, init) {
  const st = { api: null };
  const fail = (err) => { if (err) console.warn("niche-gl", stage.dataset.demo, err); st.api = null; fallback(stage, canvas, note, content && content()); };
  const start = () => {
    const c = getGL(canvas); if (!c || c.gl.isContextLost()) return fail("no webgl");
    try { st.api = init(c.gl, c.v2); unfallback(stage, canvas); if (REDUCED) st.api.still(); } catch (e) { fail(e); }
  };
  canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); st.api = null; fallback(stage, canvas, note, content && content()); });
  canvas.addEventListener("webglcontextrestored", start);
  new ResizeObserver(() => { if (!st.api) return; st.api.resize(); if (REDUCED) st.api.still(); }).observe(stage);
  start();
  return st;
}

const VS_QUAD = `attribute vec2 aPos; varying vec2 vUv; void main(){ vUv = aPos * 0.5 + 0.5; gl_Position = vec4(aPos, 0.0, 1.0); }`;
// smooth sine-sum noise in [0,1]: lattice hashes can tear when the compiler reorders float math
const GLSL_NOISE = `
float noise(vec2 p){
  float v = sin(p.x * 1.7 + sin(p.y * 1.3) * 1.1) + sin(p.y * 2.3 + sin(p.x * 1.9 + 1.7) * 0.9)
          + 0.5 * sin((p.x + p.y) * 3.1 + 0.6) + 0.5 * sin((p.x - p.y) * 2.7 + 2.1);
  return v / 6.0 + 0.5; }`;

/* ============================================================ 1. rd: reaction-diffusion */
const RD_INIT = `precision highp float; varying vec2 vUv; uniform vec2 uSim; uniform vec3 uSeeds[8];
void main(){ float b = 0.0; vec2 p = vUv * uSim;
  for (int i = 0; i < 8; i++){ vec3 s = uSeeds[i]; if (s.z > 0.0 && length(p - s.xy) < s.z) b = 1.0; }
  gl_FragColor = b > 0.5 ? vec4(0.5, 0.25, 0.0, 1.0) : vec4(1.0, 0.0, 0.0, 1.0); }`;
const RD_STEP = `precision highp float; varying vec2 vUv;
uniform sampler2D uS, uMask; uniform vec2 uSim; uniform float uF, uK; uniform vec3 uBrush;
vec2 at(vec2 o){ return texture2D(uS, vUv + o / uSim).xy; }
void main(){
  vec2 c = at(vec2(0.0));
  vec2 lap = -c + 0.2 * (at(vec2(1.0, 0.0)) + at(vec2(-1.0, 0.0)) + at(vec2(0.0, 1.0)) + at(vec2(0.0, -1.0)))
              + 0.05 * (at(vec2(1.0, 1.0)) + at(vec2(-1.0, 1.0)) + at(vec2(1.0, -1.0)) + at(vec2(-1.0, -1.0)));
  float a = c.x, b = c.y, r = a * b * b;
  a += 1.0 * lap.x - r + uF * (1.0 - a);
  b += 0.5 * lap.y + r - (uK + uF) * b;
  if (uBrush.z > 0.0 && length(vUv * uSim - uBrush.xy) < uBrush.z) { a = 0.5; b = max(b, 0.25); }
  if (texture2D(uMask, vUv).a < 0.6) { a = 1.0; b = 0.0; }
  gl_FragColor = vec4(clamp(a, 0.0, 1.0), clamp(b, 0.0, 1.0), 0.0, 1.0); }`;
const RD_SHOW = `precision highp float;
uniform sampler2D uS, uImg; uniform vec2 uSim; uniform vec4 uRect; uniform vec3 uGround; uniform float uMeanLum, uDpr;
float simB(vec2 uv){ vec2 st = uv * uSim - 0.5; vec2 i = floor(st), f = fract(st);
  float a = texture2D(uS, (i + vec2(0.5, 0.5)) / uSim).y, b = texture2D(uS, (i + vec2(1.5, 0.5)) / uSim).y;
  float c = texture2D(uS, (i + vec2(0.5, 1.5)) / uSim).y, d = texture2D(uS, (i + vec2(1.5, 1.5)) / uSim).y;
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y); }
vec3 ramp(float v){ vec3 c = mix(${v3(PAL.cream)}, ${v3(PAL.marigold)}, smoothstep(0.0, 0.3, v));
  c = mix(c, ${v3(PAL.madder)}, smoothstep(0.25, 0.6, v)); return mix(c, ${v3(PAL.green)}, smoothstep(0.55, 0.95, v)); }
float inside(vec2 u){ return step(0.0, u.x) * step(u.x, 1.0) * step(0.0, u.y) * step(u.y, 1.0); }
void main(){
  vec2 uv = (gl_FragCoord.xy - uRect.xy) / uRect.zw;
  vec3 col = uGround;
  vec2 su = uv + vec2(-0.004, 0.035);
  col *= 1.0 - 0.17 * inside(su) * texture2D(uImg, su, 3.0).a;
  if (inside(uv) > 0.5) {
    vec4 im = texture2D(uImg, uv);
    vec3 straight = im.rgb / max(im.a, 0.001);
    float shade = clamp(mix(1.0, dot(straight, vec3(0.299, 0.587, 0.114)) / uMeanLum, 0.55), 0.5, 1.3);
    float b = simB(uv);
    vec2 e = 1.0 / uSim;
    vec2 g = vec2(simB(uv + vec2(e.x, 0.0)) - b, simB(uv + vec2(0.0, e.y)) - b);
    float v = smoothstep(0.05, 0.33, b);
    vec3 c = ramp(v) * shade;
    c *= 1.0 + dot(g, vec2(-1.0, 1.0)) * 0.9;
    col = col * (1.0 - im.a) + c * im.a;
  }
  gl_FragColor = vec4(col, 1.0); }`;

register("rd", (stage) => {
  const IDS = [["f-tee-ecru", "ecru tee"], ["f-cutwork", "cutwork shirt"], ["f-pant-tan", "wide-leg trouser"], ["f-polo-jacq", "jacquard polo"], ["f-coach", "coach jacket"]];
  const PRE = { coral: [0.0545, 0.062], spots: [0.0367, 0.0649] };
  const canvas = makeCanvas(stage, "A reaction-diffusion print in deep green, madder and marigold growing inside the outline of a garment");
  const cap = el("span", "ngl-cap", stage);
  const ctl = controls(stage, "Print controls");
  const bNext = btn(ctl, "Next garment"), bCoral = btn(ctl, "Coral", true), bSpots = btn(ctl, "Spots", false);
  hint(stage, "Drag to seed new growth");
  const cache = {}; const get = (id) => (cache[id] ||= loadImg(id));
  const S = { gi: 0, preset: "coral" };

  get(IDS[0][0]).then((img0) => {
    const st = glDemo(stage, canvas, "WebGL float textures unavailable: still image", () => fbImg(IDS[S.gi][0], `Garment: ${IDS[S.gi][1]}`), (gl, v2) => {
      // float render target: WebGL2 32F/16F, else WebGL1 float or half float
      const tryFmt = (ifmt, type) => {
        const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
        gl.texImage2D(gl.TEXTURE_2D, 0, ifmt, 4, 4, 0, gl.RGBA, type, null);
        const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
        const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
        gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(f); gl.deleteTexture(t); return ok;
      };
      let fmt = null;
      if (v2) {
        const e = gl.getExtension("EXT_color_buffer_float"); gl.getExtension("EXT_color_buffer_half_float");
        if (e && tryFmt(gl.RGBA32F, gl.FLOAT)) fmt = [gl.RGBA32F, gl.FLOAT]; else if (tryFmt(gl.RGBA16F, gl.HALF_FLOAT)) fmt = [gl.RGBA16F, gl.HALF_FLOAT];
      } else {
        const ef = gl.getExtension("OES_texture_float"); gl.getExtension("WEBGL_color_buffer_float");
        const eh = gl.getExtension("OES_texture_half_float"); gl.getExtension("EXT_color_buffer_half_float");
        if (ef && tryFmt(gl.RGBA, gl.FLOAT)) fmt = [gl.RGBA, gl.FLOAT]; else if (eh && tryFmt(gl.RGBA, eh.HALF_FLOAT_OES)) fmt = [gl.RGBA, eh.HALF_FLOAT_OES];
      }
      if (!fmt) throw new Error("no float render target");
      const qb = quad(gl);
      const pInit = program(gl, VS_QUAD, RD_INIT), pStep = program(gl, VS_QUAD, RD_STEP), pShow = program(gl, VS_QUAD, RD_SHOW);
      const ground = groundOf(stage);
      let sim = null, imgTex = null, meanLum = 0.5, rect = null, settled = false, since = 0, drawn = false, gen = 0;
      const STEPS = 14, SETTLE = 11000;
      const brushQ = []; let down = false, last = null;

      const makeTarget = (w, h) => {
        const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
        gl.texImage2D(gl.TEXTURE_2D, 0, fmt[0], w, h, 0, gl.RGBA, fmt[1], null);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null); return { t, f };
      };
      const free = () => { if (!sim) return; sim.rt.forEach((r) => { gl.deleteTexture(r.t); gl.deleteFramebuffer(r.f); }); gl.deleteTexture(imgTex); sim = null; };

      const layout = () => {
        fitCanvas(canvas);
        if (sim) rect = fitRect(canvas.width, canvas.height, sim.iw, sim.ih, DPR(), 0.92, 30, 64);
      };
      const setGarment = (img) => {
        free();
        const r = canvas.getBoundingClientRect();
        const iw = img.naturalWidth, ih = img.naturalHeight;
        const cssW = fitRect(r.width, r.height, iw, ih, 1, 0.92, 30, 64).w;
        const w = Math.round(Math.min(440, Math.max(200, cssW / 1.5))), h = Math.round(w * ih / iw);
        const m = sampleImage(img, w, h); meanLum = Math.max(0.15, m.lum);
        imgTex = texFrom(gl, potCanvas(img));
        sim = { w, h, iw, ih, rt: [makeTarget(w, h), makeTarget(w, h)], cur: 0, mask: m };
        layout(); seed(); drawn = false;
      };
      const seed = () => {
        const pts = insidePoints(sim.mask, 6, 11, mulberry(7 + S.gi * 31));
        const arr = new Float32Array(24); pts.forEach(([x, y], i) => { arr.set([x + 0.5, sim.h - y - 0.5, 3.2 + (i % 3)], i * 3); });
        gl.useProgram(pInit.p); bindQuad(gl, qb);
        gl.bindFramebuffer(gl.FRAMEBUFFER, sim.rt[0].f); gl.viewport(0, 0, sim.w, sim.h);
        gl.uniform2f(pInit.u.uSim, sim.w, sim.h); gl.uniform3fv(pInit.u.uSeeds, arr);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); sim.cur = 0; wake();
      };
      const wake = () => { settled = false; since = 0; drawn = false; };
      const step = (n) => {
        gl.useProgram(pStep.p); bindQuad(gl, qb); gl.viewport(0, 0, sim.w, sim.h);
        gl.uniform2f(pStep.u.uSim, sim.w, sim.h); gl.uniform1f(pStep.u.uF, PRE[S.preset][0]); gl.uniform1f(pStep.u.uK, PRE[S.preset][1]);
        gl.uniform1i(pStep.u.uS, 0); gl.uniform1i(pStep.u.uMask, 1);
        gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, imgTex); gl.activeTexture(gl.TEXTURE0);
        for (let i = 0; i < n; i++) {
          const b = brushQ.shift();
          gl.uniform3f(pStep.u.uBrush, b ? b[0] : 0, b ? b[1] : 0, b ? 4.5 : 0);
          const src = sim.rt[sim.cur], dst = sim.rt[1 - sim.cur];
          gl.bindFramebuffer(gl.FRAMEBUFFER, dst.f); gl.bindTexture(gl.TEXTURE_2D, src.t);
          gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); sim.cur = 1 - sim.cur;
        }
        since += n;
      };
      const show = () => {
        gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height);
        gl.useProgram(pShow.p); bindQuad(gl, qb);
        gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, imgTex); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, sim.rt[sim.cur].t);
        gl.uniform1i(pShow.u.uS, 0); gl.uniform1i(pShow.u.uImg, 1);
        gl.uniform2f(pShow.u.uSim, sim.w, sim.h); gl.uniform4f(pShow.u.uRect, rect.x, rect.y, rect.w, rect.h);
        gl.uniform3fv(pShow.u.uGround, ground); gl.uniform1f(pShow.u.uMeanLum, meanLum); gl.uniform1f(pShow.u.uDpr, DPR());
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); drawn = true;
        cap.textContent = `${S.preset === "coral" ? "Coral" : "Spots"}  f ${PRE[S.preset][0]}  k ${PRE[S.preset][1]}  ${settled ? "settled" : "growing"}`;
      };
      // pointer seeding, in sim pixels (y up); interpolated so a fast drag draws a line of seeds
      const toSim = (ev) => { const p = rel(ev, canvas), d = DPR(); return [((p.x * d - rect.x) / rect.w) * sim.w, ((p.h - p.y) * d - rect.y) / rect.h * sim.h]; };
      const push = (q) => {
        if (last) { const n = Math.min(10, Math.ceil(Math.hypot(q[0] - last[0], q[1] - last[1]) / 3)); for (let i = 1; i <= n; i++) brushQ.push([last[0] + (q[0] - last[0]) * i / n, last[1] + (q[1] - last[1]) * i / n]); }
        else brushQ.push(q);
        if (brushQ.length > 60) brushQ.splice(0, brushQ.length - 60);
        last = q; wake();
        if (REDUCED) { step(brushQ.length + 400); settled = true; show(); }
      };
      canvas.onpointerdown = (ev) => { if (!sim) return; down = true; last = null; try { canvas.setPointerCapture(ev.pointerId); } catch {} push(toSim(ev)); };
      canvas.onpointermove = (ev) => { if (down && sim) push(toSim(ev)); };
      canvas.onpointerup = canvas.onpointercancel = () => { down = false; last = null; };

      const still = () => { if (!sim) return; layout(); seed(); step(9000); settled = true; show(); };
      const api = {
        frame() {
          if (!sim) return;
          if (fitCanvas(canvas) || !rect) { layout(); drawn = false; }
          if (!settled) { step(STEPS); if (since > SETTLE && !down && !brushQ.length) settled = true; drawn = false; }
          if (!drawn) show();
        },
        still,
        resize() { layout(); drawn = false; },
        setGarment(img) { const g = ++gen; setGarment(img); if (REDUCED && g === gen) still(); },
        reseedOnly() { wake(); if (REDUCED) { step(6000); settled = true; show(); } },
      };
      setGarment(img0);
      return api;
    });
    loop(stage, (t) => st.api && st.api.frame(t));

    bNext.onclick = () => {
      S.gi = (S.gi + 1) % IDS.length; const [id] = IDS[S.gi];
      get(id).then((img) => { if (IDS[S.gi][0] !== id) return; if (st.api) st.api.setGarment(img); else { const f = stage.querySelector(".ngl-fb img"); if (f) f.src = W(id); } });
    };
    const setPreset = (p) => { S.preset = p; bCoral.setAttribute("aria-pressed", String(p === "coral")); bSpots.setAttribute("aria-pressed", String(p === "spots")); st.api && st.api.reseedOnly(); };
    bCoral.onclick = () => setPreset("coral"); bSpots.onclick = () => setPreset("spots");
  });
});

/* ============================================================ 2. lens: liquid glass */
const LENS_FS = `precision highp float;
uniform sampler2D uImg; uniform vec4 uRect; uniform vec3 uGround; uniform vec2 uLens, uDir; uniform float uR, uDpr, uStretch;
float inside(vec2 u){ return step(0.0, u.x) * step(u.x, 1.0) * step(0.0, u.y) * step(u.y, 1.0); }
vec3 bg(vec2 px){ vec2 uv = (px - uRect.xy) / uRect.zw; vec4 im = inside(uv) > 0.5 ? texture2D(uImg, uv) : vec4(0.0); return uGround * (1.0 - im.a) + im.rgb; }
vec2 toLens(vec2 p){ vec2 d = uDir, n = vec2(-d.y, d.x); vec2 q = vec2(dot(p, d), dot(p, n)); q.x /= 1.0 + uStretch; q.y /= 1.0 - 0.45 * uStretch; return q; }
float sq(vec2 p){ p = abs(toLens(p)) / uR; return (pow(pow(p.x, 4.0) + pow(p.y, 4.0), 0.25) - 1.0) * uR; }
float hgt(vec2 p){ float E = 0.46 * uR; float t = clamp(-sq(p) / E, 0.0, 1.0); return 1.0 - (1.0 - t) * (1.0 - t) * (1.0 - t); }
void main(){
  vec2 px = gl_FragCoord.xy, p = px - uLens;
  float d = sq(p), aa = 1.0;
  // soft shadow, offset down
  float ds = sq(p + vec2(0.0, 12.0 * uDpr));
  vec3 outside = bg(px) * (1.0 - 0.26 * (1.0 - smoothstep(-8.0 * uDpr, 34.0 * uDpr, ds)));
  if (d > aa) { gl_FragColor = vec4(outside, 1.0); return; }
  float e = 1.0 * uDpr, h = hgt(p);
  vec2 g = vec2(hgt(p + vec2(e, 0.0)) - hgt(p - vec2(e, 0.0)), hgt(p + vec2(0.0, e)) - hgt(p - vec2(0.0, e))) / (2.0 * e);
  vec2 off = g * 0.46 * uR * 0.9;
  vec2 base = uLens + p * 0.82;
  vec3 col;
  col.r = bg(base - off * 1.00).r;
  col.g = bg(base - off * 1.2).g;
  col.b = bg(base - off * 1.42).b;
  vec3 n = normalize(vec3(-g * 0.46 * uR * 1.3, 1.0));
  vec3 L = normalize(vec3(-0.55, 0.65, 0.55));
  float spec = pow(max(dot(reflect(-L, n), vec3(0.0, 0.0, 1.0)), 0.0), 36.0);
  float fres = pow(1.0 - n.z, 1.6);
  float edge = exp(-abs(d + 1.2 * uDpr) / (1.1 * uDpr));
  float lit = 0.5 + 0.5 * dot(normalize(p + 0.001), normalize(vec2(-0.7, 0.7)));
  col = col * 1.02 + 0.012;
  col += spec * 0.85 + fres * 0.22;
  col += edge * mix(0.18, 0.95, lit * lit);
  col = mix(col, vec3(1.0), 0.04 * (1.0 - h));
  gl_FragColor = vec4(mix(outside, col, smoothstep(aa, -aa, d)), 1.0); }`;

register("lens", (stage) => {
  const ID = "f-stripe-shirt";
  const canvas = makeCanvas(stage, "A green pinstripe camp-collar shirt under a moving glass lens that bends and splits the light");
  hint(stage, "Move the pointer over the shirt");
  loadImg(ID).then((img) => {
    const st = glDemo(stage, canvas, "WebGL unavailable: plain image", () => fbImg(ID, "Green pinstripe camp-collar shirt with patch pockets"), (gl) => {
      const qb = quad(gl), pr = program(gl, VS_QUAD, LENS_FS), tex = texFrom(gl, potCanvas(img));
      const ground = groundOf(stage);
      let rect = null, last = 0;
      const S = { x: 0, y: 0, tx: 0, ty: 0, vx: 0, vy: 0, has: false, lastMove: -1e9, init: false, stretch: 0, dir: [1, 0] };
      const layout = () => { fitCanvas(canvas); rect = fitRect(canvas.width, canvas.height, img.naturalWidth, img.naturalHeight, DPR(), 0.94, 18, 40); };
      layout();
      const draw = () => {
        const d = DPR();
        gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height);
        gl.useProgram(pr.p); bindQuad(gl, qb); gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.uniform1i(pr.u.uImg, 0); gl.uniform4f(pr.u.uRect, rect.x, rect.y, rect.w, rect.h); gl.uniform3fv(pr.u.uGround, ground);
        gl.uniform2f(pr.u.uLens, S.x * d, canvas.height - S.y * d); gl.uniform1f(pr.u.uR, 70 * d); gl.uniform1f(pr.u.uDpr, d);
        gl.uniform2f(pr.u.uDir, S.dir[0], -S.dir[1]); gl.uniform1f(pr.u.uStretch, S.stretch);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      };
      const idlePos = (t) => { const r = canvas.getBoundingClientRect(), d = DPR(); const cx = (rect.x + rect.w / 2) / d, cy = (canvas.height - rect.y - rect.h / 2) / d;
        return [cx + Math.cos(t * 0.00031) * rect.w / d * 0.33, cy + Math.sin(t * 0.00047) * Math.min(rect.h / d * 0.3, r.height * 0.3)]; };
      stage.addEventListener("pointermove", (ev) => { const p = rel(ev, canvas); S.tx = p.x; S.ty = p.y; S.has = true; S.lastMove = performance.now(); if (REDUCED) { S.x = p.x; S.y = p.y; draw(); } });
      stage.addEventListener("pointerdown", (ev) => { const p = rel(ev, canvas); S.tx = p.x; S.ty = p.y; S.has = true; S.lastMove = performance.now(); });
      stage.addEventListener("pointerleave", () => { S.has = false; });
      return {
        frame(t) {
          if (fitCanvas(canvas)) layout();
          const dt = Math.min(0.05, (t - last) / 1000 || 0.016); last = t;
          const idle = !S.has || performance.now() - S.lastMove > 2600;
          if (!S.init) { [S.x, S.y] = idlePos(t); S.init = true; }
          if (idle) [S.tx, S.ty] = idlePos(t);
          const k = 1 - Math.exp(-dt * (idle ? 2.2 : 13));
          const nx = S.x + (S.tx - S.x) * k, ny = S.y + (S.ty - S.y) * k;
          const vx = (nx - S.x) / dt, vy = (ny - S.y) / dt; S.x = nx; S.y = ny;
          S.vx += (vx - S.vx) * 0.25; S.vy += (vy - S.vy) * 0.25;
          const sp = Math.hypot(S.vx, S.vy);
          if (sp > 30) S.dir = [S.vx / sp, S.vy / sp];
          S.stretch += (Math.min(0.22, sp / 4200) - S.stretch) * 0.2;
          draw();
        },
        still() { layout(); S.x = (rect.x + rect.w * 0.3) / DPR(); S.y = (canvas.height - rect.y - rect.h * 0.55) / DPR(); S.stretch = 0; draw(); },
        resize() { layout(); },
      };
    });
    loop(stage, (t) => st.api && st.api.frame(t));
  });
});

/* ============================================================ 3. jelly: spring mesh */
const JELLY_VS = `attribute vec2 aPos; attribute vec2 aUv; attribute vec3 aSh;
uniform vec2 uRes, uOff; varying vec2 vUv; varying vec3 vSh;
void main(){ vUv = aUv; vSh = aSh; gl_Position = vec4(((aPos + uOff) / uRes) * 2.0 - 1.0, 0.0, 1.0); }`;
const JELLY_FS = `precision highp float; uniform sampler2D uImg; uniform float uMode; varying vec2 vUv; varying vec3 vSh;
void main(){
  if (uMode > 0.5) { float a = texture2D(uImg, vUv, 3.5).a * 0.16; gl_FragColor = vec4(0.0, 0.0, 0.0, a); return; }
  vec4 im = texture2D(uImg, vUv);
  vec3 n = normalize(vec3(vSh.xy, 1.0));
  vec3 L = normalize(vec3(-0.5, 0.6, 0.75));
  float diff = dot(n, L) / L.z;
  float spec = pow(max(dot(reflect(-L, n), vec3(0.0, 0.0, 1.0)), 0.0), 28.0);
  vec3 c = im.rgb * clamp(0.55 + 0.45 * diff, 0.6, 1.35) * (1.0 - clamp(vSh.z, -0.25, 0.25));
  c += spec * 0.38 * im.a * smoothstep(0.02, 0.2, length(vSh.xy));
  gl_FragColor = vec4(c, im.a); }`;

register("jelly", (stage) => {
  const ID = "f-polo-stripe";
  const canvas = makeCanvas(stage, "A green and cream striped knit polo that wobbles like jelly when poked");
  hint(stage, "Press or flick across the polo");
  loadImg(ID).then((img) => {
    const st = glDemo(stage, canvas, "WebGL unavailable: plain image", () => fbImg(ID, "Green and cream striped knit polo"), (gl) => {
      const NX = 40, NY = 30, N = NX * NY;
      const pr = program(gl, JELLY_VS, JELLY_FS, ["aPos", "aUv", "aSh"]);
      const tex = texFrom(gl, potCanvas(img));
      const ground = groundOf(stage);
      const mask = sampleImage(img, 96, Math.round(96 * img.naturalHeight / img.naturalWidth));
      // static uv + indices
      const uv = new Float32Array(N * 2), idx = new Uint16Array((NX - 1) * (NY - 1) * 6);
      for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const k = j * NX + i; uv[k * 2] = i / (NX - 1); uv[k * 2 + 1] = 1 - j / (NY - 1); }
      let q = 0; for (let j = 0; j < NY - 1; j++) for (let i = 0; i < NX - 1; i++) { const a = j * NX + i; idx.set([a, a + 1, a + NX, a + 1, a + NX + 1, a + NX], q); q += 6; }
      const bUv = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bUv); gl.bufferData(gl.ARRAY_BUFFER, uv, gl.STATIC_DRAW);
      const bIdx = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bIdx); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
      const dyn = new Float32Array(N * 5); const bDyn = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bDyn); gl.bufferData(gl.ARRAY_BUFFER, dyn.byteLength, gl.DYNAMIC_DRAW);
      // physics state, CSS px
      const ux = new Float32Array(N), uy = new Float32Array(N), uz = new Float32Array(N), vx = new Float32Array(N), vy = new Float32Array(N), vz = new Float32Array(N);
      const K = 70, C = 420, KZ = 55, CZ = 520, DAMP = 3.2;
      let R = null, last = 0, asleep = false, drawn = false, lastUser = -1e9, nextIdle = 0, cw = 1, ch = 1;
      const layout = () => { fitCanvas(canvas); const d = DPR(); const f = fitRect(canvas.width, canvas.height, img.naturalWidth, img.naturalHeight, d, 0.84, 26, 46); R = { x: f.x / d, y: (canvas.height - f.y - f.h) / d, w: f.w / d, h: f.h / d }; cw = R.w / (NX - 1); ch = R.h / (NY - 1); drawn = false; };
      layout();
      const restX = (i) => R.x + i * cw, restY = (j) => R.y + j * ch;
      const poke = (px, py, str, vxp = 0, vyp = 0) => {
        const sig = Math.max(34, R.w * 0.07), s2 = 2 * sig * sig;
        for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
          const k = j * NX + i, dx = restX(i) + ux[k] - px, dy = restY(j) + uy[k] - py, d2 = dx * dx + dy * dy; if (d2 > s2 * 4) continue;
          const f = Math.exp(-d2 / s2), dl = Math.sqrt(d2) + 1e-3;
          vx[k] += (dx / dl) * f * 260 * str + vxp * f * 0.55; vy[k] += (dy / dl) * f * 260 * str + vyp * f * 0.55;
          vz[k] -= f * 520 * str + Math.hypot(vxp, vyp) * f * 0.25;
        }
        asleep = false;
      };
      const sim = (dt) => {
        let e = 0;
        for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
          const k = j * NX + i;
          const l = i > 0 ? k - 1 : k, r = i < NX - 1 ? k + 1 : k, t = j > 0 ? k - NX : k, b = j < NY - 1 ? k + NX : k;
          const ax = -K * ux[k] + C * (ux[l] + ux[r] + ux[t] + ux[b] - 4 * ux[k]) - DAMP * vx[k];
          const ay = -K * uy[k] + C * (uy[l] + uy[r] + uy[t] + uy[b] - 4 * uy[k]) - DAMP * vy[k];
          const az = -KZ * uz[k] + CZ * (uz[l] + uz[r] + uz[t] + uz[b] - 4 * uz[k]) - DAMP * vz[k];
          vx[k] += ax * dt; vy[k] += ay * dt; vz[k] += az * dt;
          e += vx[k] * vx[k] + vy[k] * vy[k] + 0.2 * vz[k] * vz[k];
        }
        for (let k = 0; k < N; k++) { ux[k] += vx[k] * dt; uy[k] += vy[k] * dt; uz[k] += vz[k] * dt; e += K * (ux[k] * ux[k] + uy[k] * uy[k]); }
        return e / N;
      };
      const draw = () => {
        const d = DPR(), H = canvas.height;
        for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
          const k = j * NX + i, o = k * 5;
          const l = i > 0 ? k - 1 : k, r = i < NX - 1 ? k + 1 : k, t = j > 0 ? k - NX : k, b = j < NY - 1 ? k + NX : k;
          const spanX = (i > 0 && i < NX - 1 ? 2 : 1) * cw, spanY = (j > 0 && j < NY - 1 ? 2 : 1) * ch;
          dyn[o] = (restX(i) + ux[k]) * d; dyn[o + 1] = H - (restY(j) + uy[k]) * d;
          dyn[o + 2] = -(uz[r] - uz[l]) / spanX * 0.9; dyn[o + 3] = (uz[b] - uz[t]) / spanY * 0.9;
          dyn[o + 4] = ((ux[r] - ux[l]) / spanX + (uy[b] - uy[t]) / spanY) * 0.5;
        }
        gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, H);
        gl.clearColor(ground[0], ground[1], ground[2], 1); gl.clear(gl.COLOR_BUFFER_BIT);
        gl.useProgram(pr.p); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        gl.bindBuffer(gl.ARRAY_BUFFER, bDyn); gl.bufferSubData(gl.ARRAY_BUFFER, 0, dyn);
        gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 20, 0);
        gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 3, gl.FLOAT, false, 20, 8);
        gl.bindBuffer(gl.ARRAY_BUFFER, bUv); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 0, 0);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bIdx); gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.uniform1i(pr.u.uImg, 0); gl.uniform2f(pr.u.uRes, canvas.width, H);
        gl.uniform1f(pr.u.uMode, 1); gl.uniform2f(pr.u.uOff, 4 * d, -14 * d); gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0);
        gl.uniform1f(pr.u.uMode, 0); gl.uniform2f(pr.u.uOff, 0, 0); gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0);
        gl.disable(gl.BLEND); drawn = true;
      };
      const randomInside = () => { const [p] = insidePoints(mask, 1, 4); return [R.x + (p[0] + 0.5) / mask.w * R.w, R.y + (p[1] + 0.5) / mask.h * R.h]; };
      const ripple = (cx, cy) => { // reduced motion: a frozen ripple ringing out from a poke
          layout(); vx.fill(0); vy.fill(0); vz.fill(0);
          for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const k = j * NX + i, dx = restX(i) - cx, dy = restY(j) - cy, d = Math.hypot(dx, dy) + 1e-3, w = Math.exp(-d / (R.w * 0.16)) * 14;
            ux[k] = dx / d * Math.sin(d / 26) * w; uy[k] = dy / d * Math.sin(d / 26) * w; uz[k] = -Math.cos(d / 26) * w * 2.4; }
          draw(); };
      let prev = null;
      stage.addEventListener("pointerdown", (ev) => { const p = rel(ev, canvas); lastUser = performance.now(); poke(p.x, p.y, 1); prev = null; if (REDUCED) ripple(p.x, p.y); });
      stage.addEventListener("pointermove", (ev) => {
        const p = rel(ev, canvas), now = performance.now();
        if (prev && !REDUCED) { const dt = Math.max(8, now - prev.t) / 1000; const vxp = (p.x - prev.x) / dt, vyp = (p.y - prev.y) / dt; if (Math.hypot(vxp, vyp) > 220) { poke(p.x, p.y, 0.06, Math.max(-2200, Math.min(2200, vxp)), Math.max(-2200, Math.min(2200, vyp))); lastUser = now; } }
        prev = { x: p.x, y: p.y, t: now };
      });
      stage.addEventListener("pointerleave", () => (prev = null));
      return {
        frame(t) {
          if (fitCanvas(canvas)) layout();
          const dt = Math.min(0.05, (t - last) / 1000 || 0.016); last = t;
          const now = performance.now();
          if (now - lastUser > 3500 && t > nextIdle) { if (nextIdle) { const [x, y] = randomInside(); poke(x, y, 0.42); } nextIdle = t + 3800 + Math.random() * 2200; }
          if (!asleep) { const n = Math.ceil(dt / (1 / 120)); let e = 0; for (let i = 0; i < n; i++) e = sim(dt / n); if (e < 0.004) { asleep = true; ux.fill(0); uy.fill(0); uz.fill(0); vx.fill(0); vy.fill(0); vz.fill(0); } drawn = false; }
          if (!drawn) draw();
        },
        still() { ripple(R.x + R.w * 0.27, R.y + R.h * 0.45); },
        resize() { layout(); },
      };
    });
    loop(stage, (t) => st.api && st.api.frame(t));
  });
});

/* ============================================================ 4. morph: SDF silhouette morph */
// Felzenszwalb and Huttenlocher squared distance transform
function edt1d(f, n, d, v, z) {
  let k = 0; v[0] = 0; z[0] = -1e20; z[1] = 1e20;
  for (let q = 1; q < n; q++) {
    let s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
    while (s <= z[k]) { k--; s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]); }
    k++; v[k] = q; z[k] = s; z[k + 1] = 1e20;
  }
  k = 0;
  for (let q = 0; q < n; q++) { while (z[k + 1] < q) k++; d[q] = (q - v[k]) * (q - v[k]) + f[v[k]]; }
}
function edt(g, w, h) {
  const m = Math.max(w, h), f = new Float64Array(m), d = new Float64Array(m), v = new Int32Array(m), z = new Float64Array(m + 1);
  for (let x = 0; x < w; x++) { for (let y = 0; y < h; y++) f[y] = g[y * w + x]; edt1d(f, h, d, v, z); for (let y = 0; y < h; y++) g[y * w + x] = d[y]; }
  for (let y = 0; y < h; y++) { for (let x = 0; x < w; x++) f[x] = g[y * w + x]; edt1d(f, w, d, v, z); for (let x = 0; x < w; x++) g[y * w + x] = d[x]; }
}
/** Signed distance (frame px, negative inside) from an alpha map; rows flipped so row 0 is the bottom (GL). */
function sdfFromAlpha(a, w, h) {
  const n = w * h, gi = new Float64Array(n), go = new Float64Array(n);
  for (let i = 0; i < n; i++) { const ins = a[i] >= 0.5; go[i] = ins ? 0 : 1e20; gi[i] = ins ? 1e20 : 0; }
  edt(go, w, h); edt(gi, w, h);
  const out = new Float32Array(n);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, o = (h - 1 - y) * w + x;
    out[o] = go[i] > 0 ? Math.sqrt(go[i]) - 0.5 : 0.5 - Math.sqrt(gi[i]);
  }
  return out;
}

const MORPH_FS = `precision highp float;
uniform sampler2D uSdf, uA, uB; uniform vec4 uMA, uMB, uRect; uniform vec2 uDec, uSdfSize; uniform float uP, uT;
uniform vec3 uGround;
${GLSL_NOISE}
float smin(float a, float b, float k){ float h = max(k - abs(a - b), 0.0) / k; return min(a, b) - h * h * k * 0.25; }
float inside(vec2 u){ return step(0.0, u.x) * step(u.x, 1.0) * step(0.0, u.y) * step(u.y, 1.0); }
float field(vec2 uv){
  if (inside(uv) < 0.5) return 90.0;
  vec4 s = texture2D(uSdf, uv) * uDec.x + uDec.y;
  float a = dot(s, uMA), b = dot(s, uMB), w = sin(3.14159 * uP);
  float lin = mix(a, b, uP);
  float goo = smin(a + uP * 44.0, b + (1.0 - uP) * 44.0, 1.0 + 30.0 * w);
  float d = smin(lin, goo, 1.0 + 16.0 * w) - 3.0 * w;
  return d + w * 3.0 * (noise(uv * vec2(7.0, 3.5) + vec2(uT * 0.5, -uT * 0.3)) - 0.5) * 2.0; }
float depthOf(vec2 uv, vec4 mk){ return -dot(texture2D(uSdf, uv) * uDec.x + uDec.y, mk); }
void main(){
  vec2 uv = (gl_FragCoord.xy - uRect.xy) / uRect.zw;
  vec2 e = 1.5 / uSdfSize;
  float d = field(uv);
  float aa = 0.8 * uSdfSize.x / uRect.z;
  float m = smoothstep(aa, -aa, d);
  vec3 col = uGround;
  float ds = field(uv + vec2(-0.6, 7.0) / uSdfSize);
  col *= 1.0 - 0.16 * smoothstep(12.0, -5.0, ds) * (1.0 - m);
  // liquid
  float L = smoothstep(0.0, 0.1, uP) * (1.0 - smoothstep(0.84, 0.99, uP));
  if (m * L > 0.001) {
    vec2 g = vec2(field(uv + vec2(e.x, 0.0)) - field(uv - vec2(e.x, 0.0)), field(uv + vec2(0.0, e.y)) - field(uv - vec2(0.0, e.y))) / 3.0;
    float bevel = 1.0 - smoothstep(0.0, 9.0, -d);
    vec3 n = normalize(vec3(g * bevel * 1.5, 1.0));
    vec3 Ld = normalize(vec3(-0.45, 0.6, 0.7));
    float diff = dot(n, Ld), spec = pow(max(dot(reflect(-Ld, n), vec3(0.0, 0.0, 1.0)), 0.0), 34.0);
    float sheen = noise(uv * vec2(5.0, 2.5) - uT * 0.25);
    vec3 liq = mix(${v3(PAL.green)}, ${v3(PAL.green.map((c, i) => c * 0.62 + [0.03, 0.02, 0.02][i]))}, sheen) * (0.72 + 0.5 * diff);
    liq += spec * 0.7 * ${v3(PAL.cream)} + exp(-abs(d) / 1.2) * 0.22;
    col = mix(col, liq, m * L);
  }
  vec4 ia = inside(uv) > 0.5 ? texture2D(uA, uv) : vec4(0.0);
  vec4 ib = inside(uv) > 0.5 ? texture2D(uB, uv) : vec4(0.0);
  // A floods from its edges inward; B surfaces from its deepest point outward
  float na = noise(uv * vec2(12.0, 6.0)), nb = noise(uv * vec2(12.0, 6.0) + 17.0);
  float fa = max(smoothstep(0.0, 7.0, depthOf(uv, uMA) - uP * 190.0 + na * 26.0), 1.0 - smoothstep(0.0, 0.05, uP));
  float fb = max(smoothstep(0.0, 7.0, depthOf(uv, uMB) - (1.0 - uP) * 190.0 + nb * 26.0), smoothstep(0.9, 1.0, uP));
  fb *= mix(m, 1.0, smoothstep(0.9, 1.0, uP));
  col = col * (1.0 - ia.a * fa) + ia.rgb * fa;
  col = col * (1.0 - ib.a * fb) + ib.rgb * fb;
  gl_FragColor = vec4(col, 1.0); }`;

register("morph", (stage) => {
  const G = [["f-core-camp", "Shirt"], ["f-pant-tan", "Trouser"], ["f-wool", "Jacket"], ["f-polo-stripe", "Polo"]];
  const canvas = makeCanvas(stage, "Garment silhouettes melting into one another: shirt, trouser, jacket and polo");
  const cap = el("span", "ngl-cap", stage, G[0][1]);
  const ctl = controls(stage, "Morph controls"); const bNext = btn(ctl, "Next");
  hint(stage, "Morphs on a timer");
  const S = { i: 0, p: 0, phaseStart: -1, morphing: false, hold: 2600, dur: 1900, want: false };
  const label = () => { cap.textContent = S.morphing ? `${G[S.i][1]} into ${G[(S.i + 1) % G.length][1].toLowerCase()}` : G[S.i][1]; };

  Promise.all(G.map(([id]) => loadImg(id))).then((imgs) => {
    const FW = 1024, FH = 512, SW = 320, SH = 160, PAD = 0.9;
    const frames = imgs.map((im) => potCanvas(im, FW, FH, PAD));
    const sdfs = imgs.map((im) => { const c = potCanvas(im, SW, SH, PAD); const d = c.getContext("2d").getImageData(0, 0, SW, SH).data; const a = new Float32Array(SW * SH); for (let i = 0; i < a.length; i++) a[i] = d[i * 4 + 3] / 255; return sdfFromAlpha(a, SW, SH); });

    // cross-fade fallback: two stacked images, driven by loop
    let fbImgs = null;
    const fbContent = () => { const w = document.createDocumentFragment(); fbImgs = G.map(([id, n], k) => { const i = fbImg(id, `${n}`); i.style.opacity = k === S.i ? "1" : "0"; w.appendChild(i); return i; }); return w; };

    const st = glDemo(stage, canvas, "WebGL unavailable: cross-fade", fbContent, (gl, v2) => {
      const qb = quad(gl), pr = program(gl, VS_QUAD, MORPH_FS);
      const texs = frames.map((f) => texFrom(gl, f));
      const ground = groundOf(stage);
      // pack the four SDFs into RGBA: half float on WebGL2 (filterable), 8-bit with a +-64px range on WebGL1
      const n = SW * SH, RANGE = 64; let dec;
      const sdfTex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, sdfTex);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      if (v2) {
        const data = new Float32Array(n * 4); for (let i = 0; i < n; i++) for (let c = 0; c < 4; c++) data[i * 4 + c] = sdfs[c][i];
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, SW, SH, 0, gl.RGBA, gl.FLOAT, data); dec = [1, 0];
      } else {
        const data = new Uint8Array(n * 4); for (let i = 0; i < n; i++) for (let c = 0; c < 4; c++) data[i * 4 + c] = Math.round(Math.max(0, Math.min(1, sdfs[c][i] / RANGE * 0.5 + 0.5)) * 255);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, SW, SH, 0, gl.RGBA, gl.UNSIGNED_BYTE, data); dec = [2 * RANGE, -RANGE];
      }
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      let rect = null, drawn = false;
      const layout = () => { fitCanvas(canvas); rect = fitRect(canvas.width, canvas.height, FW, FH, DPR(), 0.96, 20, 50); drawn = false; };
      layout();
      const mask = (k) => [0, 1, 2, 3].map((c) => (c === k ? 1 : 0));
      const draw = (p, t) => {
        const a = S.i, b = (S.i + 1) % G.length;
        gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height);
        gl.useProgram(pr.p); bindQuad(gl, qb);
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, sdfTex);
        gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, texs[a]);
        gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, texs[b]); gl.activeTexture(gl.TEXTURE0);
        gl.uniform1i(pr.u.uSdf, 0); gl.uniform1i(pr.u.uA, 1); gl.uniform1i(pr.u.uB, 2);
        gl.uniform4fv(pr.u.uMA, mask(a)); gl.uniform4fv(pr.u.uMB, mask(b));
        gl.uniform4f(pr.u.uRect, rect.x, rect.y, rect.w, rect.h); gl.uniform2f(pr.u.uDec, dec[0], dec[1]); gl.uniform2f(pr.u.uSdfSize, SW, SH);
        gl.uniform1f(pr.u.uP, p); gl.uniform1f(pr.u.uT, t / 1000); gl.uniform3fv(pr.u.uGround, ground);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); drawn = true;
      };
      const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
      return {
        frame(t) {
          if (fitCanvas(canvas)) layout();
          if (S.phaseStart < 0) S.phaseStart = t;
          const el2 = t - S.phaseStart;
          if (!S.morphing) {
            if (el2 > S.hold || S.want) { S.morphing = true; S.want = false; S.phaseStart = t; label(); }
            else { if (!drawn) draw(0, t); return; }
          }
          const x = Math.min(1, (t - S.phaseStart) / S.dur);
          draw(ease(x), t);
          if (x >= 1) { S.i = (S.i + 1) % G.length; S.morphing = false; S.phaseStart = t; label(); draw(0, t); }
        },
        still() { layout(); draw(S.stillP ?? 0.84, 0); },
        resize() { layout(); },
        next() { if (REDUCED) { S.i = (S.i + 1) % G.length; S.stillP = 0; label(); draw(0, 0); } else if (!S.morphing) S.want = true; },
      };
    });
    if (REDUCED && st.api) cap.textContent = `${G[0][1]} into ${G[1][1].toLowerCase()}`;
    loop(stage, (t) => {
      if (st.api) return st.api.frame(t);
      if (!fbImgs) return; // cross-fade fallback on the same timer
      if (S.phaseStart < 0) S.phaseStart = t;
      if (t - S.phaseStart > S.hold + S.dur || S.want) { S.want = false; S.phaseStart = t; S.i = (S.i + 1) % G.length; fbImgs.forEach((im, k) => (im.style.opacity = k === S.i ? "1" : "0")); label(); }
    });
    bNext.onclick = () => { if (st.api) st.api.next(); else { S.want = true; if (REDUCED && fbImgs) { S.i = (S.i + 1) % G.length; fbImgs.forEach((im, k) => (im.style.opacity = k === S.i ? "1" : "0")); label(); } } };
  });
});
