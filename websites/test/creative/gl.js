// gl demos: fluid, shaderpt, particles, depth (see CONTRACT.md)
const { register, W, REDUCED, rel, loadImg, hint, loop, sizeCanvas } = window.CE;

/* ------------------------------------------------------------------ shared */
const HEX = { green: "#1f4a3a", madder: "#8a2a1c", indigo: "#1f2a6b", marigold: "#f2a516", sky: "#9fd3ea" };
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const DYES = [HEX.green, HEX.madder, HEX.indigo, HEX.marigold, HEX.sky].map(rgb);
const DPR = (cap) => Math.min(window.devicePixelRatio || 1, cap);

(function injectCSS() {
  const S = ["fluid", "shaderpt", "particles", "depth"].map((n) => `.stage[data-demo="${n}"]`);
  const st = document.createElement("style");
  st.textContent = `
${S.map((s) => `${s} canvas.fill`).join(",")} { display: block; width: 100%; height: 100%; }
${S.map((s) => `${s} .glfb`).join(",")} { position: absolute; inset: 0; display: grid; place-items: center; }
${S.map((s) => `${s} .glfb img`).join(",")} { max-width: 86%; max-height: 80%; object-fit: contain; }
${S.map((s) => `${s} .glfb__note`).join(",")} { position: absolute; top: 12px; left: 14px; font: 12px/1.3 var(--mono); color: var(--ink); background: color-mix(in srgb, var(--ground) 82%, transparent); padding: 4px 8px; }
${S[0]} .glfb { background:
  radial-gradient(42% 60% at 22% 38%, rgba(31,74,58,.9), transparent 70%),
  radial-gradient(38% 55% at 72% 42%, rgba(138,42,28,.8), transparent 70%),
  radial-gradient(45% 50% at 50% 88%, rgba(31,42,107,.85), transparent 70%),
  radial-gradient(28% 40% at 58% 18%, rgba(242,165,22,.8), transparent 70%),
  radial-gradient(30% 40% at 90% 80%, rgba(159,211,234,.9), transparent 70%), var(--stage); }
${S[1]} .ctl, ${S[3]} .ctl { z-index: 2; }
`;
  document.head.appendChild(st);
})();

function groundOf(stage) {
  const m = getComputedStyle(stage).backgroundColor.match(/[\d.]+/g);
  return m && m.length >= 3 ? [m[0] / 255, m[1] / 255, m[2] / 255] : rgb("#e2ded3");
}

function makeCanvas(stage, label) {
  const c = document.createElement("canvas");
  c.className = "fill"; c.setAttribute("role", "img"); c.setAttribute("aria-label", label);
  stage.appendChild(c); return c;
}

function button(stage, text) {
  const b = document.createElement("button"); b.className = "ctl"; b.type = "button"; b.textContent = text;
  stage.appendChild(b); return b;
}

function fallback(stage, canvas, note, content) {
  canvas.style.visibility = "hidden";
  if (stage.querySelector(".glfb")) return;
  const d = document.createElement("div"); d.className = "glfb";
  if (content) d.appendChild(content);
  const n = document.createElement("span"); n.className = "glfb__note"; n.textContent = note; d.appendChild(n);
  canvas.after(d);
}
function unfallback(stage, canvas) { canvas.style.visibility = ""; stage.querySelector(".glfb")?.remove(); }

function getGL(canvas) {
  const o = { alpha: false, antialias: false, depth: false, stencil: false, premultipliedAlpha: false, preserveDrawingBuffer: false, powerPreference: "high-performance" };
  let gl = null, v2 = false;
  try {
    gl = canvas.getContext("webgl2", o); v2 = !!gl;
    if (!gl) gl = canvas.getContext("webgl", o) || canvas.getContext("experimental-webgl", o);
  } catch { gl = null; }
  return gl ? { gl, v2 } : null;
}

function program(gl, vs, fs, defines = "") {
  const sh = (type, src) => {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s));
    return s;
  };
  const p = gl.createProgram();
  gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, defines + fs));
  gl.bindAttribLocation(p, 0, "aPos"); gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(p));
  const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < n; i++) { const nm = gl.getActiveUniform(p, i).name; u[nm] = gl.getUniformLocation(p, nm); }
  return { p, u };
}

function quad(gl) {
  const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
}

function texImage(gl, src, w, h) {
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, !w);
  if (w) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, src);
  else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return t;
}

/** Runs a WebGL demo: init(gl, v2) returns { frame(t), resize() }. Context loss shows the fallback; restore rebuilds. */
function glDemo(stage, canvas, note, content, init) {
  const st = { api: null };
  const fail = (err) => { if (err) console.warn("gl demo", stage.dataset.demo, err); st.api = null; fallback(stage, canvas, note, content && content()); };
  const start = () => {
    const c = getGL(canvas); if (!c || c.gl.isContextLost()) return fail("no webgl");
    try { st.api = init(c.gl, c.v2); unfallback(stage, canvas); } catch (e) { fail(e); }
  };
  canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); fail(); });
  canvas.addEventListener("webglcontextrestored", start);
  new ResizeObserver(() => st.api && st.api.resize()).observe(stage);
  start();
  return st;
}

function fitCanvas(canvas, cap) {
  const r = canvas.getBoundingClientRect(), d = DPR(cap);
  const w = Math.max(1, Math.round(r.width * d)), h = Math.max(1, Math.round(r.height * d));
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; return true; }
  return false;
}

const VS_PLAIN = `precision highp float;
attribute vec2 aPos; varying vec2 vUv;
void main(){ vUv = aPos * 0.5 + 0.5; gl_Position = vec4(aPos, 0.0, 1.0); }`;

const GLSL_NOISE = `
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y); }
float fbm(vec2 p){ float v = 0.0, a = 0.5; for (int i = 0; i < 5; i++){ v += a * noise(p); p = p * 2.03 + vec2(1.7, 9.2); a *= 0.5; } return v; }
`;

// contain-fit: stage uv to image uv (image occupies `pad` of the stage in its limiting dimension)
const GLSL_FIT = `
vec2 fit(vec2 uv, float sa, float ia, float pad){
  vec2 s = sa > ia ? vec2(sa / ia, 1.0) : vec2(1.0, ia / sa);
  return (uv - 0.5) * s / pad + 0.5; }
float inside(vec2 u){ return step(0.0, u.x) * step(u.x, 1.0) * step(0.0, u.y) * step(u.y, 1.0); }
`;

/* ------------------------------------------------------------------ 1. fluid */
const F_VS = `precision highp float;
attribute vec2 aPos; uniform vec2 texel;
varying vec2 vUv, vL, vR, vT, vB;
void main(){ vUv = aPos * 0.5 + 0.5; vL = vUv - vec2(texel.x, 0.0); vR = vUv + vec2(texel.x, 0.0);
  vT = vUv + vec2(0.0, texel.y); vB = vUv - vec2(0.0, texel.y); gl_Position = vec4(aPos, 0.0, 1.0); }`;
const F_HEAD = `precision highp float; varying vec2 vUv, vL, vR, vT, vB; uniform vec2 texel;\n`;
const F_CLEAR = F_HEAD + `uniform sampler2D uT; uniform float value; void main(){ gl_FragColor = value * texture2D(uT, vUv); }`;
const F_SPLAT = F_HEAD + `uniform sampler2D uT; uniform float aspect, radius, alphaV; uniform vec3 color; uniform vec2 point;
void main(){ vec2 p = vUv - point; p.x *= aspect; float s = exp(-dot(p, p) / radius);
  gl_FragColor = texture2D(uT, vUv) + s * vec4(color, alphaV); }`;
const F_ADVECT = F_HEAD + `uniform sampler2D uVel, uSrc; uniform vec2 srcTexel; uniform float dt, diss;
vec4 bilerp(sampler2D s, vec2 uv, vec2 ts){ vec2 st = uv / ts - 0.5; vec2 i = floor(st), f = fract(st);
  vec4 a = texture2D(s, (i + vec2(0.5, 0.5)) * ts), b = texture2D(s, (i + vec2(1.5, 0.5)) * ts);
  vec4 c = texture2D(s, (i + vec2(0.5, 1.5)) * ts), d = texture2D(s, (i + vec2(1.5, 1.5)) * ts);
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y); }
void main(){
#ifdef MANUAL
  vec2 coord = vUv - dt * bilerp(uVel, vUv, texel).xy * texel; vec4 r = bilerp(uSrc, coord, srcTexel);
#else
  vec2 coord = vUv - dt * texture2D(uVel, vUv).xy * texel; vec4 r = texture2D(uSrc, coord);
#endif
  gl_FragColor = r / (1.0 + diss * dt); }`;
const F_DIV = F_HEAD + `uniform sampler2D uVel;
void main(){ float L = texture2D(uVel, vL).x, R = texture2D(uVel, vR).x, T = texture2D(uVel, vT).y, B = texture2D(uVel, vB).y;
  vec2 C = texture2D(uVel, vUv).xy;
  if (vL.x < 0.0) L = -C.x; if (vR.x > 1.0) R = -C.x; if (vT.y > 1.0) T = -C.y; if (vB.y < 0.0) B = -C.y;
  gl_FragColor = vec4(0.5 * (R - L + T - B), 0.0, 0.0, 1.0); }`;
const F_CURL = F_HEAD + `uniform sampler2D uVel;
void main(){ float L = texture2D(uVel, vL).y, R = texture2D(uVel, vR).y, T = texture2D(uVel, vT).x, B = texture2D(uVel, vB).x;
  gl_FragColor = vec4(0.5 * (R - L - T + B), 0.0, 0.0, 1.0); }`;
const F_VORT = F_HEAD + `uniform sampler2D uVel, uCurl; uniform float curl, dt;
void main(){ float L = texture2D(uCurl, vL).x, R = texture2D(uCurl, vR).x, T = texture2D(uCurl, vT).x, B = texture2D(uCurl, vB).x;
  float C = texture2D(uCurl, vUv).x;
  vec2 f = 0.5 * vec2(abs(T) - abs(B), abs(R) - abs(L)); f /= length(f) + 0.0001; f *= curl * C; f.y *= -1.0;
  vec2 v = texture2D(uVel, vUv).xy + f * dt; gl_FragColor = vec4(clamp(v, -1000.0, 1000.0), 0.0, 1.0); }`;
const F_PRESS = F_HEAD + `uniform sampler2D uP, uDiv;
void main(){ float L = texture2D(uP, vL).x, R = texture2D(uP, vR).x, T = texture2D(uP, vT).x, B = texture2D(uP, vB).x;
  gl_FragColor = vec4((L + R + B + T - texture2D(uDiv, vUv).x) * 0.25, 0.0, 0.0, 1.0); }`;
const F_GRAD = F_HEAD + `uniform sampler2D uP, uVel;
void main(){ float L = texture2D(uP, vL).x, R = texture2D(uP, vR).x, T = texture2D(uP, vT).x, B = texture2D(uP, vB).x;
  gl_FragColor = vec4(texture2D(uVel, vUv).xy - vec2(R - L, T - B), 0.0, 1.0); }`;
// dye stores premultiplied pigment colour in rgb and pigment amount in a: inked onto the stage ground
const F_DISPLAY = F_HEAD + `uniform sampler2D uDye; uniform vec3 ground;
void main(){ vec4 d = texture2D(uDye, vUv); float amt = max(d.a, 0.0);
  vec3 col = clamp(d.rgb / max(amt, 0.002), 0.0, 1.0);
  float cover = clamp(1.0 - exp(-amt * 3.6), 0.0, 1.0);
  float aL = texture2D(uDye, vL).a, aR = texture2D(uDye, vR).a, aT = texture2D(uDye, vT).a, aB = texture2D(uDye, vB).a;
  vec3 n = normalize(vec3((aL - aR) * 3.0, (aB - aT) * 3.0, 1.0));
  float light = dot(n, normalize(vec3(-0.45, 0.6, 1.0)));
  vec3 c = mix(ground, col, cover);
  c *= mix(1.0, 0.86 + 0.18 * light, cover);
  c += pow(max(light, 0.0), 24.0) * 0.08 * cover;
  gl_FragColor = vec4(c, 1.0); }`;

register("fluid", (stage) => {
  const canvas = makeCanvas(stage, "Coloured dye in her palette swirling through a liquid, stirred by the pointer");
  hint(stage, "Move or drag across the stage to stir the dye");
  const ground = groundOf(stage);
  const SIM = 128, VEL_DISS = 0.25, DEN_DISS = 0.45, PRESSURE = 0.8, CURL = 24, ITER = 20, SPLAT_FORCE = 6000;
  // splat ring buffer: x, y, dx, dy, r, g, b, amt, radius
  const Q = new Float32Array(64 * 9); let qn = 0;
  const push = (x, y, dx, dy, c, amt, rad) => { if (qn >= 64) return; const o = qn++ * 9;
    Q[o] = x; Q[o + 1] = y; Q[o + 2] = dx; Q[o + 3] = dy; Q[o + 4] = c[0]; Q[o + 5] = c[1]; Q[o + 6] = c[2]; Q[o + 7] = amt; Q[o + 8] = rad; };
  const col = [0, 0, 0];
  const dyeAt = (s) => { const n = DYES.length, k = Math.floor(s) % n, f = s - Math.floor(s), a = DYES[k], b = DYES[(k + 1) % n];
    const e = f * f * (3 - 2 * f); col[0] = a[0] + (b[0] - a[0]) * e; col[1] = a[1] + (b[1] - a[1]) * e; col[2] = a[2] + (b[2] - a[2]) * e; return col; };
  const randomSplat = (amt) => { const c = DYES[(Math.random() * DYES.length) | 0], a = Math.random() * 6.283, sp = 350 + Math.random() * 450;
    push(0.12 + Math.random() * 0.76, 0.15 + Math.random() * 0.7, Math.cos(a) * sp, Math.sin(a) * sp, c, amt, 0.5); };
  const burst = () => { for (let i = 0; i < 6; i++) randomSplat(1.1); };

  let px = 0, py = 0, has = false, lastMove = -1e9, hue = Math.random() * 5;
  stage.addEventListener("pointermove", (e) => {
    const p = rel(e, stage), x = p.x / p.w, y = 1 - p.y / p.h;
    if (has) { let dx = x - px, dy = y - py; const asp = p.w / p.h; if (asp < 1) dx *= asp; if (asp > 1) dy /= asp;
      hue += Math.hypot(dx, dy) * 1.6; push(x, y, dx * SPLAT_FORCE, dy * SPLAT_FORCE, dyeAt(hue), 0.14, 1); }
    px = x; py = y; has = true; lastMove = performance.now();
  });
  stage.addEventListener("pointerleave", () => { has = false; });
  stage.addEventListener("pointerdown", (e) => { const p = rel(e, stage); const a = Math.random() * 6.283;
    push(p.x / p.w, 1 - p.y / p.h, Math.cos(a) * 900, Math.sin(a) * 900, DYES[(Math.random() * 5) | 0], 1.4, 0.9); });

  const st = glDemo(stage, canvas, "WebGL unavailable: static gradient shown", null, (gl, v2) => {
    let internal, fmt, type, linear;
    if (v2) { gl.getExtension("EXT_color_buffer_float"); gl.getExtension("EXT_color_buffer_half_float");
      internal = gl.RGBA16F; fmt = gl.RGBA; type = gl.HALF_FLOAT; linear = true; }
    else { const h = gl.getExtension("OES_texture_half_float"); if (!h) throw new Error("no half float textures");
      linear = !!gl.getExtension("OES_texture_half_float_linear"); gl.getExtension("EXT_color_buffer_half_float");
      internal = gl.RGBA; fmt = gl.RGBA; type = h.HALF_FLOAT_OES; }
    const fbo = (w, h, filter) => {
      const tex = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D, 0, internal, w, h, 0, fmt, type, null);
      const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error("half float not renderable");
      gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      return { tex, fb, w, h, tx: 1 / w, ty: 1 / h, free() { gl.deleteTexture(tex); gl.deleteFramebuffer(fb); },
        attach(i) { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, tex); return i; } };
    };
    const dbl = (w, h, f) => { let a = fbo(w, h, f), b = fbo(w, h, f);
      return { w, h, tx: 1 / w, ty: 1 / h, get read() { return a; }, get write() { return b; }, swap() { const t = a; a = b; b = t; }, free() { a.free(); b.free(); } }; };

    const filt = linear ? gl.LINEAR : gl.NEAREST;
    const P = {
      clear: program(gl, F_VS, F_CLEAR), splat: program(gl, F_VS, F_SPLAT), advect: program(gl, F_VS, F_ADVECT, linear ? "" : "#define MANUAL\n"),
      div: program(gl, F_VS, F_DIV), curl: program(gl, F_VS, F_CURL), vort: program(gl, F_VS, F_VORT),
      press: program(gl, F_VS, F_PRESS), grad: program(gl, F_VS, F_GRAD), disp: program(gl, F_VS, F_DISPLAY),
    };
    quad(gl);
    const use = (p, tx, ty) => { gl.useProgram(p.p); gl.uniform2f(p.u.texel, tx, ty); return p.u; };
    const blit = (t) => { if (t) { gl.bindFramebuffer(gl.FRAMEBUFFER, t.fb); gl.viewport(0, 0, t.w, t.h); }
      else { gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height); }
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
    const res = (r) => { const a = canvas.width / canvas.height, big = Math.round(r * (a < 1 ? 1 / a : a)), small = Math.round(r);
      return a >= 1 ? [big, small] : [small, big]; };

    let vel, dye, pressure, divF, curlF, key = "";
    const build = () => {
      fitCanvas(canvas, 1.5);
      const narrow = canvas.clientWidth < 600;
      const [sw, sh] = res(SIM), [dw, dh] = res(narrow ? 384 : 512);
      const k = `${sw}x${sh}/${dw}x${dh}`; if (k === key) return false; key = k;
      [vel, dye, pressure, divF, curlF].forEach((f) => f && f.free());
      vel = dbl(sw, sh, filt); dye = dbl(dw, dh, filt); pressure = dbl(sw, sh, gl.NEAREST);
      divF = fbo(sw, sh, gl.NEAREST); curlF = fbo(sw, sh, gl.NEAREST);
      return true;
    };

    const splat = (o) => {
      const asp = canvas.width / canvas.height; let r = (0.22 * Q[o + 8]) / 100; if (asp > 1) r *= asp;
      let u = use(P.splat, vel.tx, vel.ty);
      gl.uniform1i(u.uT, vel.read.attach(0)); gl.uniform1f(u.aspect, asp); gl.uniform2f(u.point, Q[o], Q[o + 1]);
      gl.uniform1f(u.radius, r); gl.uniform3f(u.color, Q[o + 2], Q[o + 3], 0); gl.uniform1f(u.alphaV, 0);
      blit(vel.write); vel.swap();
      const a = Q[o + 7];
      gl.uniform1i(u.uT, dye.read.attach(0)); gl.uniform3f(u.color, Q[o + 4] * a, Q[o + 5] * a, Q[o + 6] * a); gl.uniform1f(u.alphaV, a);
      blit(dye.write); dye.swap();
    };

    const step = (dt) => {
      gl.disable(gl.BLEND);
      let u = use(P.curl, vel.tx, vel.ty); gl.uniform1i(u.uVel, vel.read.attach(0)); blit(curlF);
      u = use(P.vort, vel.tx, vel.ty); gl.uniform1i(u.uVel, vel.read.attach(0)); gl.uniform1i(u.uCurl, curlF.attach(1));
      gl.uniform1f(u.curl, CURL); gl.uniform1f(u.dt, dt); blit(vel.write); vel.swap();
      u = use(P.div, vel.tx, vel.ty); gl.uniform1i(u.uVel, vel.read.attach(0)); blit(divF);
      u = use(P.clear, vel.tx, vel.ty); gl.uniform1i(u.uT, pressure.read.attach(0)); gl.uniform1f(u.value, PRESSURE); blit(pressure.write); pressure.swap();
      u = use(P.press, vel.tx, vel.ty); gl.uniform1i(u.uDiv, divF.attach(1));
      for (let i = 0; i < ITER; i++) { gl.uniform1i(u.uP, pressure.read.attach(0)); blit(pressure.write); pressure.swap(); }
      u = use(P.grad, vel.tx, vel.ty); gl.uniform1i(u.uP, pressure.read.attach(0)); gl.uniform1i(u.uVel, vel.read.attach(1)); blit(vel.write); vel.swap();
      u = use(P.advect, vel.tx, vel.ty); gl.uniform2f(u.srcTexel, vel.tx, vel.ty); gl.uniform1f(u.dt, dt); gl.uniform1f(u.diss, VEL_DISS);
      gl.uniform1i(u.uVel, vel.read.attach(0)); gl.uniform1i(u.uSrc, vel.read.attach(0)); blit(vel.write); vel.swap();
      gl.uniform2f(u.srcTexel, dye.tx, dye.ty); gl.uniform1f(u.diss, DEN_DISS);
      gl.uniform1i(u.uVel, vel.read.attach(0)); gl.uniform1i(u.uSrc, dye.read.attach(1)); blit(dye.write); dye.swap();
    };
    const display = () => { const u = use(P.disp, dye.tx, dye.ty); gl.uniform1i(u.uDye, dye.read.attach(0));
      gl.uniform3f(u.ground, ground[0], ground[1], ground[2]); blit(null); };
    const drain = () => { for (let i = 0; i < qn; i++) splat(i * 9); qn = 0; };
    const still = () => { burst(); drain(); for (let i = 0; i < 70; i++) step(1 / 60); display(); };

    build(); burst();
    if (REDUCED) still();
    let last = 0, nextAuto = 0;
    return {
      resize() { if (build()) { burst(); if (REDUCED) still(); } else if (REDUCED) display(); },
      frame(t) {
        let dt = last ? (t - last) / 1000 : 1 / 60; last = t; if (dt > 1 / 60 || dt <= 0) dt = 1 / 60;
        const idle = performance.now() - lastMove > 1600;
        if (idle) {
          // an invisible stirrer traces a slow lissajous so the stage is never empty
          const s = t / 1000, x = 0.5 + 0.34 * Math.sin(s * 0.53), y = 0.5 + 0.3 * Math.sin(s * 0.71 + 1.3);
          const vx = 0.34 * 0.53 * Math.cos(s * 0.53), vy = 0.3 * 0.71 * Math.cos(s * 0.71 + 1.3);
          push(x, y, vx * 260, vy * 260, dyeAt(s * 0.18), 0.045, 0.8);
          if (t > nextAuto) { randomSplat(0.9); nextAuto = t + 2200 + Math.random() * 1800; }
        }
        drain(); step(dt); display();
      },
    };
  });
  loop(stage, (t) => st.api && st.api.frame(t));
});

/* ------------------------------------------------------------------ 2. shaderpt */
const PT_FS = `precision highp float; varying vec2 vUv;
uniform sampler2D uA, uB; uniform float aA, aB, sa, prog, time; uniform vec3 ground, tint1, tint2;
${GLSL_NOISE}${GLSL_FIT}
void main(){
  vec2 p = vUv; vec2 q = vec2(p.x * sa, p.y);
  float n = fbm(q * 2.6 + vec2(time * 0.04, 0.0));
  n = smoothstep(0.18, 0.82, n) * 0.78 + 0.22 * (0.55 * p.x + 0.45 * (1.0 - p.y));
  float bw = 0.13;
  float e = prog * (1.0 + 2.0 * bw) - bw;
  float d = n - e;
  float near = 1.0 - smoothstep(0.0, bw * 1.6, abs(d));
  vec2 warp = (vec2(fbm(q * 6.0 + 3.1), fbm(q * 6.0 + 7.7)) - 0.5) * 0.05 * near;
  vec2 ua = fit(p + warp, sa, aA, 0.86), ub = fit(p - warp * 0.6, sa, aB, 0.86);
  vec4 a = texture2D(uA, ua) * inside(ua), b = texture2D(uB, ub) * inside(ub);
  vec3 ca = ground * (1.0 - a.a) + a.rgb, cb = ground * (1.0 - b.a) + b.rgb;
  float m = smoothstep(-0.006, 0.006, d);
  vec3 col = mix(cb, ca, m);
  float band = (1.0 - smoothstep(0.0, bw, d)) * smoothstep(-0.01, 0.0, d);
  float cover = max(a.a, b.a);
  float k = band * (0.12 + 0.88 * cover);
  vec3 dye = mix(tint1, tint2, pow(band, 3.0));
  col = mix(col, col * dye * 1.3 + dye * 0.2, k * 0.85);
  col += tint2 * pow(band, 8.0) * 0.3 * (0.2 + 0.8 * cover);
  gl_FragColor = vec4(col, 1.0); }`;

register("shaderpt", (stage) => {
  const IDS = ["f-wool", "f-coach", "f-trucker", "f-halfzip-ecru"];
  const NAMES = ["Cream wool zip jacket", "Green coach jacket", "Indigo denim trucker", "Ecru half zip"];
  const canvas = makeCanvas(stage, "One garment dissolving into the next through a glowing dye front");
  const btn = button(stage, "Next garment");
  hint(stage, "Press Next garment, or wait: a dye front dissolves one garment into the next");
  const ground = groundOf(stage);
  const tint1 = rgb(HEX.madder), tint2 = rgb(HEX.marigold);
  let cur = 0, prog = -1, t0 = 0, idle = 0, last = 0, dirty = true, st = null;
  const DUR = 1700, WAIT = 4200;
  const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
  canvas.setAttribute("aria-label", `Garment dissolve transition, showing ${NAMES[cur]}`);

  const advance = (now) => {
    if (prog >= 0) { cur = (cur + 1) % IDS.length; prog = -1; }
    if (REDUCED) { cur = (cur + 1) % IDS.length; st && st.api && st.api.draw(0.5, 0); return; }
    prog = 0; t0 = now; dirty = true;
  };
  btn.addEventListener("click", () => advance(performance.now()));

  Promise.all(IDS.map(loadImg)).then((ims) => {
    const fb = () => { const i = new Image(); i.src = W(IDS[cur]); i.alt = ""; return i; };
    st = glDemo(stage, canvas, "WebGL unavailable: still image shown", fb, (gl) => {
      const P = program(gl, VS_PLAIN, PT_FS); quad(gl);
      const tex = ims.map((im) => texImage(gl, im));
      const asp = ims.map((im) => im.naturalWidth / im.naturalHeight);
      gl.useProgram(P.p); const u = P.u;
      gl.uniform1i(u.uA, 0); gl.uniform1i(u.uB, 1);
      gl.uniform3f(u.ground, ground[0], ground[1], ground[2]); gl.uniform3fv(u.tint1, tint1); gl.uniform3fv(u.tint2, tint2);
      const draw = (p, time) => {
        const nx = (cur + 1) % IDS.length;
        gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height); gl.useProgram(P.p);
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex[cur]);
        gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tex[nx]);
        gl.uniform1f(u.aA, asp[cur]); gl.uniform1f(u.aB, asp[nx]); gl.uniform1f(u.sa, canvas.width / canvas.height);
        gl.uniform1f(u.prog, p); gl.uniform1f(u.time, time);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      };
      fitCanvas(canvas, 2);
      if (REDUCED) draw(0.5, 0);
      return { draw, resize() { fitCanvas(canvas, 2); dirty = true; if (REDUCED) draw(0.5, 0); } };
    });
    dirty = true;
  });

  loop(stage, (t) => {
    const dt = last ? Math.min(t - last, 100) : 16; last = t;
    if (!st || !st.api) return;
    if (prog < 0) { idle += dt; if (idle > WAIT) { idle = 0; advance(t); } }
    if (prog >= 0) {
      const x = Math.min(1, (t - t0) / DUR); st.api.draw(ease(x), t / 1000);
      if (x >= 1) { cur = (cur + 1) % IDS.length; prog = -1; idle = 0; dirty = true;
        canvas.setAttribute("aria-label", `Garment dissolve transition, showing ${NAMES[cur]}`); }
    } else if (dirty) { st.api.draw(0, 0); dirty = false; }
  });
});

/* ------------------------------------------------------------------ 3. particles */
register("particles", (stage) => {
  const canvas = makeCanvas(stage, "Particles in her garment colours forming the name Anonymous Designer");
  hint(stage, "Move through the name; press to scatter it");
  const MAX = 3400;
  const X = new Float32Array(MAX), Y = new Float32Array(MAX), VX = new Float32Array(MAX), VY = new Float32Array(MAX);
  const TX = new Float32Array(MAX), TY = new Float32Array(MAX), PH = new Float32Array(MAX);
  const ORDER = new Uint16Array(MAX); let buckets = []; // [{ style, start, end }]
  let N = 0, ctx = null, w = 0, h = 0, size = 2, ready = false, seeded = false;
  let mx = -1e4, my = -1e4, blast = 0, bx = 0, by = 0, last = 0;
  const COLOUR_IDS = ["f-trucker", "f-coach", "f-balloon", "f-halfzip-green"];
  let sources = null; // [{ data, w, h, avg }]

  stage.addEventListener("pointermove", (e) => { const p = rel(e, stage); mx = p.x; my = p.y; });
  stage.addEventListener("pointerleave", () => { mx = my = -1e4; });
  stage.addEventListener("pointerdown", (e) => { const p = rel(e, stage); bx = p.x; by = p.y; blast = 1; mx = p.x; my = p.y; });

  const family = (getComputedStyle(document.documentElement).getPropertyValue("--display").trim() || "sans-serif");

  async function loadSources() {
    const ims = await Promise.all(COLOUR_IDS.map(loadImg));
    return ims.map((im) => {
      // front half only, small
      const sw = im.naturalWidth / 2, sh = im.naturalHeight, k = 140 / sh;
      const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(sw * k)); c.height = 140;
      const x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(im, 0, 0, sw, sh, 0, 0, c.width, c.height);
      const data = x.getImageData(0, 0, c.width, c.height).data;
      let r = 0, g = 0, b = 0, n = 0;
      for (let i = 0; i < data.length; i += 16) if (data[i + 3] > 200) { r += data[i]; g += data[i + 1]; b += data[i + 2]; n++; }
      return { data, w: c.width, h: c.height, avg: n ? [r / n, g / n, b / n] : [31, 42, 107] };
    });
  }

  function build() {
    const s = sizeCanvas(canvas); ctx = s.x; w = s.w; h = s.h;
    if (w < 10 || h < 10) return;
    N = Math.min(MAX, Math.max(1600, Math.round((w * h) / 95)));
    // draw the name offscreen and sample it
    const off = document.createElement("canvas"); off.width = Math.ceil(w); off.height = Math.ceil(h);
    const o = off.getContext("2d", { willReadFrequently: true });
    const two = w < 560;
    const lines = two ? ["ANONYMOUS", "DESIGNER"] : ["ANONYMOUS DESIGNER"];
    o.font = `800 100px ${family}`;
    const mw = Math.max(...lines.map((l) => o.measureText(l).width));
    const fs = Math.min((100 * w * (two ? 0.84 : 0.9)) / mw, h * (two ? 0.34 : 0.46));
    o.font = `800 ${fs}px ${family}`; o.textAlign = "center"; o.textBaseline = "middle"; o.fillStyle = "#000";
    const lh = fs * 0.98, y0 = h / 2 - ((lines.length - 1) * lh) / 2 - fs * 0.04;
    lines.forEach((l, i) => o.fillText(l, w / 2, y0 + i * lh));
    const A = o.getImageData(0, 0, off.width, off.height).data, ow = off.width;
    let M = 0; for (let i = 3; i < A.length; i += 4) if (A[i] > 128) M++;
    const stepPx = Math.max(1, Math.sqrt(M / N));
    const pts = [];
    for (let y = stepPx / 2; y < off.height; y += stepPx)
      for (let x = stepPx / 2; x < ow; x += stepPx) {
        const jx = x + (Math.random() - 0.5) * stepPx * 0.6, jy = y + (Math.random() - 0.5) * stepPx * 0.6;
        const ix = Math.min(ow - 1, Math.max(0, jx | 0)), iy = Math.min(off.height - 1, Math.max(0, jy | 0));
        if (A[(iy * ow + ix) * 4 + 3] > 128) pts.push(jx, jy);
      }
    // fit count to N: drop randomly or duplicate with jitter
    const count = pts.length / 2;
    const idx = new Uint32Array(count); for (let i = 0; i < count; i++) idx[i] = i;
    for (let i = count - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; const t = idx[i]; idx[i] = idx[j]; idx[j] = t; }
    let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
    for (let i = 0; i < N; i++) {
      const k = count ? idx[i % count] : 0;
      TX[i] = (pts[k * 2] ?? w / 2) + (i >= count ? (Math.random() - 0.5) * stepPx : 0);
      TY[i] = (pts[k * 2 + 1] ?? h / 2) + (i >= count ? (Math.random() - 0.5) * stepPx : 0);
      PH[i] = Math.random() * 6.283;
      if (TX[i] < minX) minX = TX[i]; if (TX[i] > maxX) maxX = TX[i]; if (TY[i] < minY) minY = TY[i]; if (TY[i] > maxY) maxY = TY[i];
      if (!seeded) { const a = Math.random() * 6.283, r = Math.max(w, h) * (0.35 + Math.random() * 0.4);
        X[i] = w / 2 + Math.cos(a) * r; Y[i] = h / 2 + Math.sin(a) * r * 0.6; VX[i] = VY[i] = 0; }
    }
    seeded = true;
    size = Math.max(1.5, Math.min(3.2, stepPx * 0.95));
    // colour each particle from her garments: the name is cut from four fabrics, side by side
    const groups = new Map(), bandW = (maxX - minX) / sources.length || 1, bh = maxY - minY || 1;
    const qz = (v) => Math.min(255, Math.round(v / 12) * 12);
    for (let i = 0; i < N; i++) {
      let r, g, b;
      if (Math.random() < 0.07) { const c = DYES[1 + ((Math.random() * 3) | 0) % 3]; r = c[0] * 255; g = c[1] * 255; b = c[2] * 255; }
      else {
        const bi = Math.min(sources.length - 1, Math.floor((TX[i] - minX) / bandW)), S = sources[bi];
        const u = (TX[i] - minX - bi * bandW) / bandW, v = (TY[i] - minY) / bh;
        // cover-fit band (aspect bandW:bh) into the source
        const sa = S.w / S.h, ba = bandW / bh;
        let sx, sy; if (ba > sa) { sx = u * S.w; sy = ((v - 0.5) * (sa / ba) + 0.5) * S.h; } else { sy = v * S.h; sx = ((u - 0.5) * (ba / sa) + 0.5) * S.w; }
        const o4 = ((Math.min(S.h - 1, Math.max(0, sy | 0)) * S.w) + Math.min(S.w - 1, Math.max(0, sx | 0))) * 4;
        if (S.data[o4 + 3] > 160) { r = S.data[o4]; g = S.data[o4 + 1]; b = S.data[o4 + 2]; } else { [r, g, b] = S.avg; }
        const L = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
        if (L > 0.62) { const k = 0.62 / L; r *= k; g *= k; b *= k; } // keep light fabric readable on the stage
      }
      const key = `rgb(${qz(r)},${qz(g)},${qz(b)})`;
      let arr = groups.get(key); if (!arr) groups.set(key, (arr = [])); arr.push(i);
    }
    buckets = []; let pos = 0;
    for (const [style, arr] of groups) { const start = pos; for (const i of arr) ORDER[pos++] = i; buckets.push({ style, start, end: pos }); }
    ready = true;
    if (REDUCED) { for (let i = 0; i < N; i++) { X[i] = TX[i]; Y[i] = TY[i]; } draw(); }
  }

  function draw() {
    ctx.clearRect(0, 0, w, h);
    const s = size, hs = s / 2;
    for (let b = 0; b < buckets.length; b++) {
      const B = buckets[b]; ctx.fillStyle = B.style;
      for (let j = B.start; j < B.end; j++) { const i = ORDER[j]; ctx.fillRect(X[i] - hs, Y[i] - hs, s, s); }
    }
  }

  function step(t) {
    if (!ready) return;
    const dt = last ? Math.min((t - last) / 16.667, 2.5) : 1; last = t;
    const R = Math.max(60, Math.min(w, h) * 0.16), R2 = R * R, ts = t * 0.001;
    const spring = 0.042 * dt, damp = Math.pow(0.86, dt);
    if (blast) { for (let i = 0; i < N; i++) { const dx = X[i] - bx, dy = Y[i] - by, d = Math.sqrt(dx * dx + dy * dy) + 1, f = (Math.min(w, h) * 0.7) / (d + 30);
      VX[i] += (dx / d) * f * (0.6 + Math.random()); VY[i] += (dy / d) * f * (0.6 + Math.random()); } blast = 0; }
    for (let i = 0; i < N; i++) {
      const tx = TX[i] + Math.sin(ts * 1.1 + PH[i]) * 1.3, ty = TY[i] + Math.cos(ts * 1.3 + PH[i] * 1.7) * 1.3;
      let vx = VX[i] + (tx - X[i]) * spring, vy = VY[i] + (ty - Y[i]) * spring;
      const dx = X[i] - mx, dy = Y[i] - my, d2 = dx * dx + dy * dy;
      if (d2 < R2) { const d = Math.sqrt(d2) + 0.001, f = (1 - d / R); const k = f * f * 7 * dt; vx += (dx / d) * k; vy += (dy / d) * k; }
      vx *= damp; vy *= damp; VX[i] = vx; VY[i] = vy; X[i] += vx * dt; Y[i] += vy * dt;
    }
    draw();
  }

  let rt = 0;
  (async () => {
    try { await document.fonts.load(`800 80px ${family}`, "ANONYMOUS DESIGNER"); } catch {}
    try { sources = await loadSources(); } catch { sources = [{ data: new Uint8ClampedArray(4), w: 1, h: 1, avg: [31, 42, 107] }]; }
    build();
    new ResizeObserver(() => { clearTimeout(rt); rt = setTimeout(() => { if (Math.abs(canvas.getBoundingClientRect().width - w) > 1 || Math.abs(canvas.getBoundingClientRect().height - h) > 1) build(); }, 150); }).observe(stage);
  })();
  loop(stage, step);
});

/* ------------------------------------------------------------------ 4. depth */
const DEPTH_FS = `precision highp float; varying vec2 vUv;
uniform sampler2D uC, uD; uniform float ia, sa; uniform vec2 off, dtex; uniform vec3 ground;
${GLSL_FIT}
void main(){
  vec2 uv = fit(vUv, sa, ia, 0.84);
  vec2 o = off * 0.05;
  vec2 u = uv;
  for (int i = 0; i < 6; i++){ float d = texture2D(uD, u).r; u = uv + o * (d - 0.3); }
  float ins = inside(u);
  vec4 c = texture2D(uC, u) * ins;
  vec4 D = texture2D(uD, u);
  float dx = texture2D(uD, u + vec2(dtex.x, 0.0)).r - texture2D(uD, u - vec2(dtex.x, 0.0)).r;
  float dy = texture2D(uD, u + vec2(0.0, dtex.y)).r - texture2D(uD, u - vec2(0.0, dtex.y)).r;
  vec3 n = normalize(vec3(-dx * 10.0, -dy * 10.0, 1.0));
  vec3 L = normalize(vec3(-0.35 - off.x * 0.5, 0.55 - off.y * 0.5, 0.9));
  float diff = dot(n, L);
  float spec = pow(max(dot(reflect(-L, n), vec3(0.0, 0.0, 1.0)), 0.0), 20.0) * 0.1;
  vec3 g = c.rgb / max(c.a, 0.001);
  g = g * (0.72 + 0.42 * diff) + spec * D.r;
  vec2 su = uv - o * 0.8 + vec2(0.012, 0.028);
  vec2 fe = smoothstep(0.0, 0.06, su) * smoothstep(1.0, 0.94, su);
  float sh = texture2D(uD, su).g * inside(su) * fe.x * fe.y;
  vec3 bg = ground * (1.0 - 0.2 * sh);
  gl_FragColor = vec4(mix(bg, g, c.a), 1.0); }`;

function boxBlur(src, w, h, r, passes) {
  const tmp = new Float32Array(src.length); let a = src, b = tmp;
  for (let p = 0; p < passes; p++) {
    for (let y = 0; y < h; y++) { const row = y * w; let s = 0;
      for (let x = -r; x <= r; x++) s += a[row + Math.min(w - 1, Math.max(0, x))];
      for (let x = 0; x < w; x++) { b[row + x] = s / (2 * r + 1); s += a[row + Math.min(w - 1, x + r + 1)] - a[row + Math.max(0, x - r)]; } }
    for (let x = 0; x < w; x++) { let s = 0;
      for (let y = -r; y <= r; y++) s += b[Math.min(h - 1, Math.max(0, y)) * w + x];
      for (let y = 0; y < h; y++) { a[y * w + x] = s / (2 * r + 1); s += b[Math.min(h - 1, y + r + 1) * w + x] - b[Math.max(0, y - r) * w + x]; } }
  }
  return a;
}

function depthMap(im) {
  const k = 256 / Math.max(im.naturalWidth, im.naturalHeight);
  const w = Math.round(im.naturalWidth * k), h = Math.round(im.naturalHeight * k);
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  const x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(im, 0, 0, w, h);
  const px = x.getImageData(0, 0, w, h).data, n = w * h;
  const A = new Float32Array(n); for (let i = 0; i < n; i++) A[i] = px[i * 4 + 3] / 255;
  const small = boxBlur(Float32Array.from(A), w, h, 2, 1);
  const pillow = boxBlur(Float32Array.from(A), w, h, Math.round(w * 0.035), 3);
  const dome = boxBlur(Float32Array.from(A), w, h, Math.round(w * 0.08), 3);
  const shadow = boxBlur(Float32Array.from(A), w, h, Math.round(w * 0.03), 2);
  let mx = 0; const D = new Float32Array(n);
  for (let i = 0; i < n; i++) { D[i] = (0.6 * pillow[i] + 0.4 * dome[i]) * small[i]; if (D[i] > mx) mx = D[i]; }
  let smx = 0; for (let i = 0; i < n; i++) if (shadow[i] > smx) smx = shadow[i];
  const out = new Uint8Array(n * 4);
  for (let i = 0; i < n; i++) { const d = Math.pow(D[i] / (mx || 1), 0.75);
    out[i * 4] = d * 255; out[i * 4 + 1] = (shadow[i] / (smx || 1)) * 255; out[i * 4 + 2] = 0; out[i * 4 + 3] = 255; }
  return { data: out, w, h };
}

register("depth", (stage) => {
  const IDS = ["f-halfzip-green", "f-knitjacket", "f-polo-crest", "f-balloon"];
  const canvas = makeCanvas(stage, "A garment render that bulges toward the viewer and shifts with the pointer");
  const btn = button(stage, "Next garment");
  hint(stage, "Move the pointer: the garment inflates and shifts against its edges");
  const ground = groundOf(stage);
  let cur = 0, st = null, tx = 0, ty = 0, ox = 0, oy = 0, lastMove = -1e9, last = 0;
  const maps = [];
  stage.addEventListener("pointermove", (e) => { const p = rel(e, stage); tx = (p.x / p.w) * 2 - 1; ty = -((p.y / p.h) * 2 - 1); lastMove = performance.now(); });
  stage.addEventListener("pointerleave", () => { lastMove = -1e9; });
  btn.addEventListener("click", () => { cur = (cur + 1) % IDS.length; if (REDUCED && st && st.api) st.api.draw(0.55, -0.35); });

  Promise.all(IDS.map(loadImg)).then((ims) => {
    const fb = () => { const i = new Image(); i.src = W(IDS[cur]); i.alt = ""; return i; };
    st = glDemo(stage, canvas, "WebGL unavailable: flat image shown", fb, (gl) => {
      const P = program(gl, VS_PLAIN, DEPTH_FS); quad(gl);
      const col = [], dep = [];
      const ensure = (i) => {
        if (!col[i]) { col[i] = texImage(gl, ims[i]); maps[i] = maps[i] || depthMap(ims[i]); dep[i] = texImage(gl, maps[i].data, maps[i].w, maps[i].h); }
      };
      gl.useProgram(P.p); gl.uniform1i(P.u.uC, 0); gl.uniform1i(P.u.uD, 1); gl.uniform3f(P.u.ground, ground[0], ground[1], ground[2]);
      const draw = (x, y) => {
        ensure(cur); const u = P.u;
        gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height); gl.useProgram(P.p);
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, col[cur]);
        gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, dep[cur]);
        gl.uniform1f(u.ia, ims[cur].naturalWidth / ims[cur].naturalHeight); gl.uniform1f(u.sa, canvas.width / canvas.height);
        gl.uniform2f(u.off, x, y); gl.uniform2f(u.dtex, 1.5 / maps[cur].w, 1.5 / maps[cur].h);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      };
      fitCanvas(canvas, 2);
      if (REDUCED) draw(0.55, -0.35);
      return { draw, resize() { fitCanvas(canvas, 2); if (REDUCED) draw(0.55, -0.35); } };
    });
  });

  loop(stage, (t) => {
    const dt = last ? Math.min((t - last) / 16.667, 3) : 1; last = t;
    if (!st || !st.api) return;
    let gx = tx, gy = ty;
    if (performance.now() - lastMove > 2500) { const s = t / 1000; gx = Math.sin(s * 0.55) * 0.75; gy = Math.sin(s * 0.37 + 0.8) * 0.4; }
    const k = 1 - Math.pow(1 - 0.08, dt); ox += (gx - ox) * k; oy += (gy - oy) * k;
    st.api.draw(ox, oy);
  });
});
