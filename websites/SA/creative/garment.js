// Garment demos for creative-elements.html:
// turn3d, turn360, pinned, sound, outfit, fold, swipe. See CONTRACT.md.
const { register, W, REDUCED, img, hint, loop, loadImg } = window.CE;

/* ---------- garment data (from src/shared/work.js: width, height, category, title, short name) ---------- */
const G = {
  "f-legacy": [480, 229, "Shirts", "Black pinstripe band-collar shirt, \"The Legacy Club\" back script", "Legacy shirt"],
  "f-stripe-shirt": [480, 246, "Shirts", "Green pinstripe camp-collar shirt with patch pockets", "Stripe camp shirt"],
  "f-oxford": [480, 253, "Shirts", "Burgundy short-sleeve shirt with embroidered storefront sketch", "Storefront shirt"],
  "f-cutwork": [480, 256, "Shirts", "Ecru camp-collar shirt with sunburst cutwork embroidery", "Cutwork shirt"],
  "f-openknit": [482, 227, "Shirts", "Open-knit camp-collar shirt in sky blue and olive", "Open knit shirt"],
  "f-popover-emb": [480, 248, "Shirts", "Sand popover shirt with tonal leaf embroidery and drawcord neck", "Leaf popover"],
  "f-core-camp": [554, 320, "Shirts", "Burgundy long-sleeve camp-collar shirt (core)", "Core camp shirt"],
  "f-core-popover": [560, 297, "Shirts", "Light-blue popover shirt with split neck (core)", "Core popover"],
  "f-pant-pin": [378, 360, "Pants", "Pinstripe pleated wide-leg trouser", "Pinstripe trouser"],
  "f-pant-black": [376, 373, "Pants", "Black pleated barrel-leg trouser", "Barrel trouser"],
  "f-pant-tan": [481, 375, "Pants", "Tan wide-leg trouser with pressed creases", "Tan wide leg"],
  "f-balloon": [464, 389, "Pants", "Dark-indigo pleated balloon jean", "Balloon jean"],
  "f-core-linen": [465, 340, "Pants", "Natural pleated wide-leg trouser (core)", "Linen trouser"],
  "f-core-twill": [382, 342, "Pants", "Ecru pleated straight trouser (core)", "Twill trouser"],
  "f-tee-ecru": [560, 255, "Tees", "Washed ecru boxy tee, \"Timeless Archive\" print", "Archive tee"],
  "f-tee-green": [560, 254, "Tees", "Washed green boxy tee, \"Members' Archive\" script", "Members tee"],
  "f-tee-monaco": [560, 255, "Tees", "Burgundy boxy tee, Monte Carlo sketch and \"The spirit of Monaco\" script", "Monaco tee"],
  "f-core-tee": [608, 308, "Tees", "Black boxy tee (core)", "Core tee"],
  "f-polo-crest": [478, 378, "Polos", "Cream knit polo with navy tipping and \"Legacy Club\" crest", "Crest polo"],
  "f-polo-jacq": [530, 262, "Polos", "Sand jacquard-knit polo with contrast placket", "Jacquard polo"],
  "f-polo-stripe": [392, 231, "Polos", "Green and cream striped knit polo", "Stripe polo"],
  "f-wool": [480, 289, "Jackets", "Cream wool-melton zip jacket with blue embroidery", "Melton jacket"],
  "f-coach": [560, 313, "Jackets", "Green coach jacket with \"Legacy Club\" chest crest", "Coach jacket"],
  "f-trucker": [505, 261, "Jackets", "Dark-indigo denim trucker jacket", "Trucker jacket"],
  "f-knitjacket": [478, 284, "Jackets", "Cream checkerboard-knit zip jacket", "Check knit jacket"],
  "f-halfzip-green": [576, 313, "Sweats", "Green half-zip sweatshirt with suede elbow patches", "Green half zip"],
  "f-halfzip-ecru": [559, 351, "Sweats", "Ecru half-zip with green raglan piping and tipped rib", "Ecru half zip"],
  "f-jorts": [527, 288, "Shorts", "Washed tan denim jorts", "Denim jorts"],
  "sh-azur": [691, 372, "Tees", "Sky-blue ringer tee, \"Nice Côte d'Azur Summer 90'\"", "Azur ringer"],
  "sh-fish": [708, 374, "Tees", "Brown ringer tee, \"Salt & Fish Bar\" back graphic", "Salt and Fish ringer"],
  "sh-green": [851, 383, "Tees", "Lime boxy tee, \"Surfers' Paradise\" chest graphic", "Surfers' Paradise"],
  "sh-stamp": [813, 369, "Tees", "White boxy tee with travel-stamp collage back", "Stamp collage"],
  "lg-navy": [781, 387, "Tees", "Navy boxy tee, \"Balanced\" back typography", "Balanced"],
  "lg-ringer": [696, 387, "Tees", "Black ringer tee, \"Sunday Basketball Club\"", "Basketball Club"],
  "lg-vest": [635, 378, "Tees", "Red mesh vest, \"Raw Energy 11\"", "Raw Energy vest"],
};
const ids = (...cats) => Object.keys(G).filter((k) => k.startsWith("f-") && cats.includes(G[k][2]));

/* ---------- small helpers ---------- */
const el = (tag, cls, attrs) => { const e = document.createElement(tag); if (cls) e.className = cls; if (attrs) for (const k in attrs) e.setAttribute(k, attrs[k]); return e; };
const btn = (text, cls = "gx-btn", attrs) => { const b = el("button", cls, attrs); b.type = "button"; b.textContent = text; return b; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lc = (s) => s[0].toLowerCase() + s.slice(1);
// front half of a two-view render, cropped (never stretched): aspect ratio = half width / height
function front(id, cls = "") {
  const [w, h, , title] = G[id];
  const d = el("div", "gx-front " + cls, { role: "img", "aria-label": title });
  d.style.aspectRatio = `${w / 2} / ${h}`;
  d.style.backgroundImage = `url("${W(id)}")`;
  return d;
}
// a step() for loop() that hands over dt in seconds (clamped so a resumed tab does not jump)
const timed = (fn) => { let last = 0; return (t) => { const dt = last ? Math.min(0.05, (t - last) / 1000) : 1 / 60; last = t; fn(dt, t); }; };
const offscreenReset = (stage, fn) => new IntersectionObserver(([e]) => { if (!e.isIntersecting) fn(); }).observe(stage);

/* ---------- scoped styles ---------- */
const NAMES = ["turn3d", "turn360", "pinned", "sound", "outfit", "fold", "swipe"];
const D = (n) => `.stage[data-demo="${n}"]`;
const ALL = `:is(${NAMES.map(D).join(", ")})`;
const css = `
${ALL} .gx-btn { font: 500 13px/1 var(--text); min-height: 36px; padding: 0 14px; border-radius: 999px; border: 1px solid var(--ink); background: var(--ground); color: var(--ink); cursor: pointer; display: inline-flex; align-items: center; gap: 8px; transition: background-color .18s, color .18s, transform .18s; }
${ALL} .gx-btn:active { transform: scale(.96); }
${ALL} .gx-btn[aria-pressed="true"], ${ALL} .gx-btn.is-primary { background: var(--ink); color: var(--ground); }
${ALL} :is(button, [tabindex]):focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
${ALL} .gx-front { background-size: 200% 100%; background-position: 0 0; background-repeat: no-repeat; }
${ALL} .gx-bar { position: absolute; left: 12px; top: 12px; right: 12px; display: flex; flex-wrap: wrap; gap: 6px; z-index: 6; pointer-events: none; }
${ALL} .gx-bar > * { pointer-events: auto; }
${ALL} .gx-mono { font: 500 12px/1 var(--mono); color: var(--ink-2); font-variant-numeric: tabular-nums; }

${D("turn3d")}, ${D("turn360")} { min-height: 440px; }
${D("turn3d")} { cursor: grab; }
${D("turn3d")}.is-grab { cursor: grabbing; }
.tt-scene { position: absolute; inset: 0; perspective: 1100px; perspective-origin: 50% 34%; }
.tt-scene:focus-visible { outline-offset: -6px !important; }
.tt-fade { position: absolute; inset: 0; transform-style: preserve-3d; }
.tt-rig { position: absolute; left: 50%; top: 47%; width: 0; height: 0; transform-style: preserve-3d; will-change: transform; }
.tt-face { position: absolute; left: 0; top: 0; backface-visibility: hidden; -webkit-backface-visibility: hidden; background-repeat: no-repeat; }
.tt-shade { position: absolute; inset: 0; filter: brightness(0); opacity: 0; background-repeat: no-repeat; }
.tt-floor { position: absolute; left: 50%; height: 30px; border-radius: 50%; background: radial-gradient(closest-side, rgba(21,20,18,.36), rgba(21,20,18,.12) 55%, rgba(21,20,18,0)); will-change: transform; }
.tt-read { position: absolute; right: 12px; top: 14px; display: grid; gap: 8px; justify-items: end; z-index: 6; }
.tt-track { width: 132px; height: 2px; background: var(--rule); overflow: hidden; }
.tt-fill { height: 100%; background: var(--ink); transform-origin: 0 50%; transform: scaleX(0); }

${D("pinned")} { min-height: 400px; }
.pn-scroll { position: absolute; inset: 0; overflow-y: auto; overflow-x: hidden; touch-action: pan-y; scrollbar-width: thin; scrollbar-color: #8f8a7e transparent; }
.pn-intro, .pn-outro { min-height: 82%; display: grid; align-content: center; justify-items: start; gap: 12px; padding: 32px 40px 48px; }
.pn-kick { font: 500 12px/1 var(--mono); color: var(--accent); text-transform: uppercase; letter-spacing: .08em; }
.pn-big { font: 700 clamp(30px, 5vw, 56px)/.95 var(--display); font-stretch: 70%; color: var(--ink); }
.pn-sub { max-width: 42ch; color: var(--ink-2); font-size: 14px; line-height: 1.45; }
.pn-arrow { display: inline-block; animation: pn-bob 1.6s ease-in-out infinite; }
@keyframes pn-bob { 50% { transform: translateY(5px); } }
@media (prefers-reduced-motion: reduce) { .pn-arrow { animation: none; } }
.pn-wrap { position: relative; }
.pn-sticky { position: sticky; top: 0; overflow: hidden; background: var(--stage); border-top: 1px solid var(--rule); border-bottom: 1px solid var(--rule); }
.pn-track { position: absolute; left: 0; top: 0; height: 100%; width: max-content; display: flex; align-items: center; gap: 48px; padding: 0 64px; will-change: transform; }
.pn-item { flex: none; display: grid; gap: 12px; justify-items: start; }
.pn-item .gx-front { height: calc(var(--h) * .46); filter: drop-shadow(0 10px 10px rgba(21,20,18,.14)); }
.pn-cap { font: 500 12px/1.2 var(--mono); color: var(--ink-2); }
.pn-cap b { color: var(--ink); font: 500 13px/1.2 var(--text); margin-left: 6px; }
.pn-count { position: absolute; right: 16px; top: 16px; }
.pn-label { position: absolute; left: 16px; top: 16px; }
.pn-prog { position: absolute; left: 64px; right: 64px; bottom: 46px; height: 2px; background: var(--rule); overflow: hidden; }
.pn-prog i { display: block; height: 100%; background: var(--ink); transform-origin: 0 50%; transform: scaleX(0); }

${D("sound")} { min-height: 380px; container-type: inline-size; }
.sd-meter { display: inline-flex; gap: 2px; align-items: flex-end; height: 14px; }
.sd-meter i { width: 2px; height: 100%; background: currentColor; transform: scaleY(.22); transform-origin: 50% 100%; }
.sd-row { position: absolute; inset: 56px 12px 64px; display: flex; flex-wrap: wrap; gap: clamp(6px, 2vw, 22px); align-items: flex-end; align-content: center; justify-content: center; }
.sd-item { appearance: none; border: 0; background: none; padding: 6px 4px; cursor: pointer; display: grid; gap: 10px; justify-items: center; border-radius: 6px; color: inherit; }
.sd-item .gx-front { height: clamp(56px, 14cqw, 118px); transition: transform .45s cubic-bezier(.2,.9,.25,1.25); filter: drop-shadow(0 8px 8px rgba(21,20,18,.13)); }
.sd-item:hover .gx-front, .sd-item:focus-visible .gx-front { transform: translateY(-9px) rotate(-1.5deg); }
.sd-item:active .gx-front { transform: translateY(-4px) scale(.95); transition-duration: .08s; }
.sd-item span { font: 500 11px/1.2 var(--mono); color: var(--ink-2); }
.sd-item[aria-pressed="true"] span { color: var(--ink); text-decoration: underline; text-underline-offset: 4px; }
.sd-flash { position: absolute; inset: 0; background: #fbfaf6; opacity: 0; pointer-events: none; z-index: 4; }
.sd-view { position: absolute; right: 14px; top: 24px; z-index: 6; }

${D("outfit")} { min-height: 500px; container-type: inline-size; touch-action: manipulation; }
.of-wrap { display: grid; grid-template-columns: minmax(0, 1fr); min-height: 500px; }
@container (min-width: 600px) { .of-wrap { grid-template-columns: minmax(0, 1fr) 252px; } .of-panel { border-left: 1px solid var(--rule); } }
.of-board { position: relative; min-height: 440px; }
.of-shift { position: absolute; inset: 0; transition: transform .7s cubic-bezier(.2,.8,.2,1); }
.of-board.no-layer .of-shift { transform: translateX(-14%); }
.of-slot { position: absolute; transform: translateX(-50%); }
.of-slot.layer { left: 27%; top: 6%; height: 47%; z-index: 1; transition: opacity .45s, transform .6s cubic-bezier(.2,.8,.2,1); }
.of-board.no-layer .of-slot.layer { opacity: 0; transform: translateX(-80%) rotate(-8deg) scale(.92); }
.of-slot.top { left: 64%; top: 4%; height: 41%; z-index: 3; }
.of-slot.bottom { left: 64%; top: 37%; height: 57%; z-index: 2; }
.of-frame { position: relative; height: 100%; filter: drop-shadow(0 8px 9px rgba(21,20,18,.16)); }
.of-frame.out { position: absolute; left: 50%; top: 0; }
.of-slot.layer .of-frame { rotate: -4deg; }
.of-slot.top .of-frame { rotate: 1.2deg; }
.of-frame .gx-front { height: 100%; }
.of-panel { padding: 20px 20px 52px; display: grid; align-content: center; gap: 16px; }
.of-row { display: grid; grid-template-columns: 36px minmax(0, 1fr) 36px; align-items: center; gap: 6px 8px; }
.of-lab { grid-column: 1 / -1; font: 500 11px/1 var(--mono); color: var(--ink-2); text-transform: uppercase; letter-spacing: .08em; }
.of-name { font: 500 13px/1.25 var(--text); color: var(--ink); text-align: center; min-height: 2.5em; display: grid; place-items: center; }
.of-arrow { width: 36px; height: 36px; border-radius: 50%; border: 1px solid var(--ink); background: var(--ground); color: var(--ink); cursor: pointer; display: grid; place-items: center; font: 500 16px/1 var(--text); transition: transform .15s; }
.of-arrow:active { transform: scale(.9); }
.of-arrow:disabled { opacity: .35; cursor: default; }
.of-actions { display: flex; gap: 10px; flex-wrap: wrap; align-items: center; }
.of-check { display: inline-flex; gap: 6px; align-items: center; font: 500 13px/1 var(--text); color: var(--ink); cursor: pointer; }
.of-check input { accent-color: var(--ink); width: 16px; height: 16px; }
.of-sum { font-size: 13px; line-height: 1.45; color: var(--ink-2); }
.of-sum b { color: var(--ink); font-weight: 500; }

${D("fold")} { min-height: 420px; }
.fd-scene { position: absolute; inset: 0; perspective: 1300px; perspective-origin: 50% 28%; }
.fd-shirt { position: absolute; left: 50%; top: 47%; transform-style: preserve-3d; transition: transform .6s cubic-bezier(.3,.7,.2,1); }
.fd-row { position: absolute; left: 0; transform-style: preserve-3d; transition-property: transform; transition-timing-function: cubic-bezier(.62,.02,.28,1); }
.fd-row.bot { transform-origin: 50% 0; }
.fd-p { position: absolute; top: 0; transform-style: preserve-3d; transition-property: transform; transition-timing-function: cubic-bezier(.62,.02,.28,1); }
.fd-p.l { transform-origin: 100% 50%; }
.fd-p.r { transform-origin: 0 50%; }
.fd-face { position: absolute; inset: 0; backface-visibility: hidden; -webkit-backface-visibility: hidden; background-repeat: no-repeat; }
.fd-face.b { transform: rotateY(180deg); }
.fd-sh { position: absolute; inset: 0; filter: brightness(0); background-repeat: no-repeat; transition-property: opacity; transition-timing-function: ease-in-out; }
.fd-shadow { position: absolute; left: 6%; right: 6%; height: 26px; border-radius: 50%; background: radial-gradient(closest-side, rgba(21,20,18,.3), rgba(21,20,18,0)); transition: transform .9s cubic-bezier(.62,.02,.28,1); }

${D("swipe")} { min-height: 460px; container-type: inline-size; }
@container (max-width: 520px) { ${D("swipe")} .sw-ctrls, ${D("sound")} button.ctl { bottom: 40px; } }
.sw-stack { position: absolute; left: 50%; top: 45%; width: 0; height: 0; }
.sw-stack:focus-visible { outline: none !important; }
.sw-stack:focus-visible .sw-card.is-top { outline: 2px solid var(--accent); outline-offset: 3px; }
.sw-card { position: absolute; left: 0; top: 0; background: #fff; border-radius: 10px; box-shadow: 0 1px 1px rgba(21,20,18,.06), 0 14px 32px -14px rgba(21,20,18,.42); display: grid; grid-template-rows: minmax(0, 1fr) auto; padding: 14px 16px 12px; will-change: transform; touch-action: none; }
.sw-card.is-top { cursor: grab; }
.sw-card.is-drag { cursor: grabbing; }
.sw-card img { width: 100%; height: 100%; object-fit: contain; min-height: 0; pointer-events: none; }
.sw-cap { display: flex; justify-content: space-between; align-items: baseline; gap: 10px; padding-top: 9px; border-top: 1px solid #ece9e1; }
.sw-cap b { color: var(--ink); font: 500 13px/1.2 var(--text); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.sw-ctrls { position: absolute; right: 12px; bottom: 12px; display: flex; gap: 8px; z-index: 6; }
.sw-count { position: absolute; left: 14px; top: 16px; }
`;
if (!document.getElementById("gx-garment-css")) { const s = el("style"); s.id = "gx-garment-css"; s.textContent = css; document.head.appendChild(s); }

/* =====================================================================
   Turntable rig, shared by turn3d and turn360.
   A closed body cross-section (ellipse) of N ribs. Rib i carries the
   i-th sliver of the front view on the front shell and the matching
   sliver of the back view on the back shell, so the back reads
   correctly at 180 degrees.
   ===================================================================== */
const N_SLICES = 28, LIGHT = -30;
function makeRig(stage, startId) {
  const scene = el("div", "tt-scene", { role: "img", tabindex: "0" });
  const fade = el("div", "tt-fade"), floor = el("div", "tt-floor"), rig = el("div", "tt-rig");
  fade.append(floor, rig); scene.appendChild(fade); stage.appendChild(scene);
  let cur = startId, faces = [], A = 100, B = 40, angle = 0, lastShade = "";

  function build() {
    const sw = stage.clientWidth, sh = stage.clientHeight; if (!sw || !sh) return;
    const [iw, ih] = G[cur];
    let H = sh * 0.64, a = (H * (iw / 2) / ih) / 2;
    const maxA = sw * 0.3; if (a > maxA) { H *= maxA / a; a = maxA; }
    A = a; B = a * 0.36;
    rig.textContent = ""; faces = [];
    const xs = []; // blend of linear and sine spacing: finer ribs toward the sides, none too thin
    for (let i = 0; i <= N_SLICES; i++) { const u = i / N_SLICES; xs.push(A * (0.5 * (u * 2 - 1) + 0.5 * Math.sin((u - 0.5) * Math.PI))); }
    const zf = (x) => B * Math.sqrt(Math.max(0, 1 - (x / A) ** 2));
    const url = `url("${W(cur)}")`, size = `${4 * A}px ${H}px`;
    const frag = document.createDocumentFragment();
    for (let i = 0; i < N_SLICES; i++) {
      const x0 = xs[i], x1 = xs[i + 1], z0 = zf(x0), z1 = zf(x1);
      const dx = x1 - x0, dz = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
      const phi = (Math.atan2(-dz, dx) * 180) / Math.PI, sc = Math.hypot(dx, dz) / dx;
      const OV = 1.3, w = dx + 2 * OV, ix0 = x0 + A, ix1 = x1 + A; // image coordinates, 0..2A; OV bleeds each rib into its neighbours to hide seams
      for (const back of [false, true]) {
        const f = el("div", "tt-face"), s = el("i", "tt-shade");
        const pos = back ? `${-(2 * A + (2 * A - ix1)) + OV}px 0` : `${-ix0 + OV}px 0`;
        for (const n of [f, s]) { n.style.backgroundImage = url; n.style.backgroundSize = size; n.style.backgroundPosition = pos; }
        f.style.width = w + "px"; f.style.height = H + "px"; f.style.left = -w / 2 + "px"; f.style.top = -H / 2 + "px";
        f.style.transform = back ? `translate3d(${cx}px,0,${-cz}px) rotateY(${180 - phi}deg) scaleX(${sc})` : `translate3d(${cx}px,0,${cz}px) rotateY(${phi}deg) scaleX(${sc})`;
        f.appendChild(s); frag.appendChild(f);
        faces.push({ s, a: back ? 180 - phi : phi, o: -1 });
      }
    }
    rig.appendChild(frag);
    floor.style.width = 2 * A * 1.08 + "px"; floor.style.marginLeft = -A * 1.08 + "px";
    floor.style.top = `calc(47% + ${H / 2 - 10}px)`;
    scene.setAttribute("aria-label", `Turntable: ${G[cur][3]}, front and back.`);
    render(angle, true);
  }
  function render(deg, force) {
    angle = deg;
    rig.style.transform = `rotateY(${deg}deg)`;
    const r = (deg * Math.PI) / 180, w = (A * Math.abs(Math.cos(r)) + B * Math.abs(Math.sin(r))) / A;
    floor.style.transform = `scaleX(${w.toFixed(4)}) scaleY(${(0.85 + 0.15 * w).toFixed(4)})`;
    const key = deg.toFixed(1); if (key === lastShade && !force) return; lastShade = key;
    for (const f of faces) {
      const facing = Math.cos(((f.a + deg) * Math.PI) / 180);
      if (facing < -0.15 && !force) continue; // hidden by backface culling: skip the write
      const l = Math.cos(((f.a + deg - LIGHT) * Math.PI) / 180);
      const o = Math.round(Math.min(0.5, 0.06 + 0.5 * (1 - Math.max(0, l)) ** 1.6) * 100) / 100;
      if (o !== f.o) { f.o = o; f.s.style.opacity = o; }
    }
  }
  async function setGarment(id) {
    if (id === cur) return;
    await loadImg(id);
    if (REDUCED) { cur = id; build(); return; }
    // animate the perspective container, not the 3D subtree, so opacity never flattens the rig
    const out = scene.animate([{ transform: "scale(1)", opacity: 1 }, { transform: "scale(.94)", opacity: 0 }], { duration: 180, easing: "ease-in", fill: "forwards" });
    await out.finished; cur = id; build();
    scene.animate([{ transform: "scale(.94)", opacity: 0 }, { transform: "scale(1)", opacity: 1 }], { duration: 380, easing: "cubic-bezier(.2,.8,.2,1)", fill: "forwards" });
  }
  new ResizeObserver(() => build()).observe(stage);
  build();
  return { scene, render, setGarment, get angle() { return angle; } };
}

/* ---------- 1. turn3d: drag with inertia, slow idle turn ---------- */
register("turn3d", (stage) => {
  const rig = makeRig(stage, "f-coach");
  const bar = el("div", "gx-bar", { role: "group", "aria-label": "Choose a garment" });
  const opts = [["f-coach", "Coach jacket"], ["f-wool", "Melton jacket"], ["f-halfzip-green", "Half zip"]];
  const bs = opts.map(([id, t], i) => { const b = btn(t, "gx-btn", { "aria-pressed": String(i === 0) }); b.addEventListener("click", () => { bs.forEach((x) => x.setAttribute("aria-pressed", String(x === b))); rig.setGarment(id); vel += idleDir * 260; last = performance.now() - 1200; }); return b; });
  bar.append(...bs); stage.appendChild(bar);
  hint(stage, "Drag to turn. Arrow keys work too");
  rig.scene.setAttribute("aria-description", "Use the left and right arrow keys to turn it.");

  let ang = REDUCED ? 34 : -22, vel = 0, idleDir = 1, last = -1e9, drag = null;
  const IDLE = 15; // degrees per second
  rig.render(ang);
  stage.addEventListener("pointerdown", (e) => {
    if (e.target.closest("button") || e.button > 0) return;
    drag = { x: e.clientX, s: [{ t: e.timeStamp, a: ang }] }; vel = 0;
    stage.setPointerCapture(e.pointerId); stage.classList.add("is-grab");
  });
  stage.addEventListener("pointermove", (e) => {
    if (!drag) return;
    ang += (e.clientX - drag.x) * 0.42; drag.x = e.clientX;
    drag.s.push({ t: e.timeStamp, a: ang }); while (drag.s.length > 2 && e.timeStamp - drag.s[0].t > 90) drag.s.shift();
    if (REDUCED) rig.render(ang);
  });
  const up = (e) => {
    if (!drag) return;
    const s = drag.s, a = s[0], b = s[s.length - 1], dt = (b.t - a.t) / 1000;
    vel = dt > 0.008 && e.timeStamp - b.t < 60 ? clamp((b.a - a.a) / dt, -900, 900) : 0;
    if (Math.abs(vel) > 5) idleDir = Math.sign(vel);
    drag = null; last = performance.now(); stage.classList.remove("is-grab");
  };
  stage.addEventListener("pointerup", up); stage.addEventListener("pointercancel", up);
  rig.scene.addEventListener("keydown", (e) => {
    const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0; if (!d) return;
    e.preventDefault(); last = performance.now(); idleDir = d;
    if (REDUCED) { ang += d * 20; rig.render(ang); } else vel = clamp(vel + d * 160, -600, 600);
  });
  loop(stage, timed((dt) => {
    if (!drag) {
      if (performance.now() - last > 1800) vel += (IDLE * idleDir - vel) * (1 - Math.exp(-dt * 0.9));
      else vel *= Math.exp(-dt * 1.7);
      ang += vel * dt;
    }
    rig.render(ang);
  }));
});

/* ---------- 2. turn360: angle from the stage's travel through the viewport ---------- */
register("turn360", (stage) => {
  const rig = makeRig(stage, "f-trucker");
  const read = el("div", "tt-read"), deg = el("span", "gx-mono"), track = el("div", "tt-track", { "aria-hidden": "true" }), fill = el("div", "tt-fill");
  track.appendChild(fill); read.append(deg, track); stage.appendChild(read);
  hint(stage, "Scroll the page to turn it");
  rig.scene.removeAttribute("tabindex");
  if (REDUCED) { rig.render(38); deg.textContent = "Three quarter view"; fill.style.transform = "scaleX(.1)"; return; }
  let cur = null;
  const progress = () => { const r = stage.getBoundingClientRect(), vh = innerHeight; return clamp((vh - r.top) / (vh + r.height), 0, 1); };
  const paint = (a) => { rig.render(a); deg.textContent = `${String(Math.round(a)).padStart(3, "0")}°  ${Math.round(a / 3.6)}%`; fill.style.transform = `scaleX(${(a / 360).toFixed(4)})`; };
  paint(progress() * 360);
  offscreenReset(stage, () => (cur = null));
  loop(stage, timed((dt) => {
    const target = progress() * 360;
    cur = cur === null ? target : cur + (target - cur) * (1 - Math.exp(-dt * 11));
    if (Math.abs(target - cur) < 0.02) cur = target;
    paint(cur);
  }));
});

/* ---------- 3. pinned: a sticky strip inside its own scroll container ---------- */
register("pinned", (stage) => {
  const LIST = ["f-coach", "f-tee-monaco", "f-pant-tan", "f-polo-crest", "f-wool", "f-stripe-shirt", "f-balloon", "f-halfzip-green", "f-oxford", "f-jorts"];
  const sc = el("div", "pn-scroll", { tabindex: "0", role: "region", "aria-label": "Pinned gallery demo. Scroll inside this frame." });
  const intro = el("div", "pn-intro");
  intro.innerHTML = `<p class="pn-kick">Contained demo of the pattern</p><p class="pn-big">Scroll inside<br>this frame <span class="pn-arrow" aria-hidden="true">↓</span></p><p class="pn-sub">The strip pins in place, carries ten pieces sideways as you scroll down, then lets go.</p>`;
  const wrap = el("div", "pn-wrap"), stick = el("div", "pn-sticky"), track = el("div", "pn-track");
  LIST.forEach((id, i) => {
    const it = el("figure", "pn-item"); const cap = el("figcaption", "pn-cap");
    cap.innerHTML = `${String(i + 1).padStart(2, "0")}<b></b>`; cap.querySelector("b").textContent = G[id][4];
    it.append(front(id), cap); track.appendChild(it);
  });
  const count = el("div", "pn-count gx-mono"), label = el("div", "pn-label gx-mono"), prog = el("div", "pn-prog", { "aria-hidden": "true" }), bar = el("i");
  label.textContent = "Pinned"; prog.appendChild(bar);
  stick.append(track, label, count, prog); wrap.appendChild(stick);
  const outro = el("div", "pn-outro");
  outro.innerHTML = `<p class="pn-kick">Released</p><p class="pn-big">Normal scroll<br>resumes</p><p class="pn-sub">On the real site a native swipe strip gives the same feel without hijacking the scroll.</p>`;
  sc.append(intro, wrap, outro); stage.appendChild(sc);
  hint(stage, "Contained demo: scroll inside this frame");
  let travel = 0, raf = 0, lastN = 0;
  function update() {
    const p = travel ? clamp((sc.scrollTop - wrap.offsetTop) / travel, 0, 1) : 0;
    track.style.transform = `translate3d(${(-p * travel).toFixed(1)}px,0,0)`;
    bar.style.transform = `scaleX(${p.toFixed(4)})`;
    const n = 1 + Math.round(p * (LIST.length - 1)); if (n !== lastN) { lastN = n; count.textContent = `${String(n).padStart(2, "0")} / ${LIST.length}`; }
    label.textContent = p <= 0 ? "Pinned, scroll on" : p >= 1 ? "Letting go" : "Pinned";
  }
  function measure() {
    const H = stage.clientHeight; sc.style.setProperty("--h", H + "px");
    stick.style.height = H + "px";
    travel = Math.max(0, track.scrollWidth - stage.clientWidth);
    wrap.style.height = H + travel + "px";
    update();
  }
  sc.addEventListener("scroll", () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; update(); }); }, { passive: true });
  new ResizeObserver(measure).observe(stage);
  measure();
});

/* ---------- 4. sound: Web Audio synthesis, off by default ---------- */
register("sound", (stage) => {
  const SETS = [
    { name: "Tops", list: ["f-tee-monaco", "f-polo-crest", "f-oxford", "f-tee-green", "f-polo-stripe"] },
    { name: "Layers and bottoms", list: ["f-wool", "f-pant-tan", "f-halfzip-ecru", "f-coach", "f-jorts"] },
  ];
  let ctx = null, master = null, noise = null, on = false, set = 0;
  const bar = el("div", "gx-bar");
  const tog = el("button", "gx-btn", { "aria-pressed": "false" }); tog.type = "button";
  const meter = el("span", "sd-meter", { "aria-hidden": "true" }); for (let i = 0; i < 4; i++) meter.appendChild(el("i"));
  const tl = el("span"); tl.textContent = "Sound off"; tog.append(meter, tl); bar.appendChild(tog);
  const view = el("div", "sd-view gx-mono");
  const row = el("div", "sd-row", { role: "group", "aria-label": "Garments" });
  const flash = el("div", "sd-flash");
  const change = btn("Change view", "ctl");
  stage.append(bar, view, row, flash, change);
  hint(stage, "Switch sound on, then hover or click");

  function init() {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ctx = new AC();
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -18; comp.ratio.value = 4;
    master = ctx.createGain(); master.gain.value = 0.55; master.connect(comp).connect(ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noise.getChannelData(0); let b = 0;
    for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; b = 0.86 * b + 0.14 * w; d[i] = 0.55 * w + 0.9 * b; } // slightly warm noise
  }
  function burst(t0, { type = "bandpass", f0, f1 = f0, q = 1, peak, attack = 0.01, dur }) {
    const src = ctx.createBufferSource(); src.buffer = noise;
    const f = ctx.createBiquadFilter(); f.type = type; f.Q.value = q;
    f.frequency.setValueAtTime(f0, t0); f.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(peak, t0 + attack); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(f).connect(g).connect(master); src.start(t0, Math.random() * 0.7, dur + 0.05);
  }
  function tone(t0, { type = "sine", f0, f1 = f0, peak, dur }) {
    const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t0); o.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(peak, t0 + 0.002); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g).connect(master); o.start(t0); o.stop(t0 + dur + 0.02);
  }
  const SFX = {
    rustle(i) { // fabric: two overlapping band-passed noise swishes, pitch set by the garment
      const t = ctx.currentTime, base = 1250 * Math.pow(1.22, i) * (0.94 + Math.random() * 0.12);
      burst(t, { f0: base * 0.8, f1: base * 1.3, q: 0.9, peak: 0.2, attack: 0.012, dur: 0.24 });
      burst(t + 0.045, { f0: base * 1.7, f1: base * 1.2, q: 1.3, peak: 0.08, attack: 0.01, dur: 0.17 });
    },
    tick() {
      const t = ctx.currentTime;
      tone(t, { type: "triangle", f0: 2900, f1: 1900, peak: 0.12, dur: 0.045 });
      burst(t, { type: "highpass", f0: 5200, q: 0.7, peak: 0.1, attack: 0.001, dur: 0.025 });
    },
    shutter() { // two clicks with filtered noise and a small body thump
      const t = ctx.currentTime;
      for (const [dt, p] of [[0, 1], [0.105, 0.75]]) {
        burst(t + dt, { type: "highpass", f0: 2600, q: 0.8, peak: 0.26 * p, attack: 0.0015, dur: 0.05 });
        burst(t + dt, { f0: 1100, f1: 700, q: 1.4, peak: 0.09 * p, attack: 0.002, dur: 0.07 });
        tone(t + dt, { f0: 170, f1: 70, peak: 0.16 * p, dur: 0.06 });
      }
      burst(t + 0.025, { f0: 3400, f1: 2400, q: 2, peak: 0.03, attack: 0.01, dur: 0.07 });
    },
  };
  function play(name, arg) {
    if (!on || !ctx) return;
    SFX[name](arg);
    if (!REDUCED) [...meter.children].forEach((b, i) => b.animate([{ transform: "scaleY(.22)" }, { transform: `scaleY(${[0.7, 1, 0.55, 0.85][i]})` }, { transform: "scaleY(.22)" }], { duration: 240 + i * 40, easing: "ease-out" }));
  }
  tog.addEventListener("click", () => {
    on = !on;
    if (on && !ctx) init();
    if (on && ctx && ctx.state === "suspended") ctx.resume();
    tog.setAttribute("aria-pressed", String(on)); tl.textContent = on ? "Sound on" : "Sound off";
    play("tick");
  });
  const lastPlay = new WeakMap();
  function fill(animate) {
    const s = SETS[set]; view.textContent = `View ${set + 1} of ${SETS.length}: ${s.name}`;
    row.textContent = "";
    s.list.forEach((id, i) => {
      const b = el("button", "sd-item", { "aria-pressed": "false" }); b.type = "button";
      const lab = el("span"); lab.textContent = G[id][4];
      b.append(front(id), lab); b.setAttribute("aria-label", G[id][3]);
      const rustle = () => { const n = performance.now(); if (n - (lastPlay.get(b) || 0) < 140) return; lastPlay.set(b, n); play("rustle", i); };
      b.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") rustle(); });
      b.addEventListener("focus", rustle);
      b.addEventListener("click", () => { row.querySelectorAll(".sd-item").forEach((x) => x.setAttribute("aria-pressed", String(x === b))); play("tick"); });
      row.appendChild(b);
      if (animate && !REDUCED) b.animate([{ transform: "translateY(16px)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 460, delay: 60 + i * 45, easing: "cubic-bezier(.2,.8,.2,1)", fill: "backwards" });
    });
  }
  change.addEventListener("click", () => {
    play("shutter");
    set = (set + 1) % SETS.length;
    if (REDUCED) return fill(false);
    flash.animate([{ opacity: 0 }, { opacity: 0.85, offset: 0.25 }, { opacity: 0 }], { duration: 360, easing: "ease-out" });
    setTimeout(() => fill(true), 90);
  });
  fill(false);
});

/* ---------- 5. outfit: layer, top, bottom slots as a flat lay ---------- */
register("outfit", (stage) => {
  const SLOTS = [
    { key: "layer", label: "Layer", list: ids("Jackets", "Sweats"), i: 1 },
    { key: "top", label: "Top", list: ids("Shirts", "Polos", "Tees"), i: 1 },
    { key: "bottom", label: "Bottom", list: ids("Pants", "Shorts"), i: 2 },
  ];
  const wrapEl = el("div", "of-wrap"), board = el("div", "of-board"), shift = el("div", "of-shift"), panel = el("div", "of-panel");
  board.setAttribute("aria-hidden", "true");
  const sum = el("p", "of-sum", { "aria-live": "polite" });
  SLOTS.forEach((s) => {
    s.el = el("div", "of-slot " + s.key);
    (s.key === "layer" ? board : shift).appendChild(s.el);
    const r = el("div", "of-row", { role: "group", "aria-label": s.label });
    const lab = el("span", "of-lab"); lab.textContent = s.label;
    const prev = btn("‹", "of-arrow", { "aria-label": `Previous ${s.label.toLowerCase()}` });
    const next = btn("›", "of-arrow", { "aria-label": `Next ${s.label.toLowerCase()}` });
    s.name = el("span", "of-name");
    prev.addEventListener("click", () => go(s, -1)); next.addEventListener("click", () => go(s, 1));
    r.append(lab, prev, s.name, next); panel.appendChild(r); s.btns = [prev, next];
  });
  board.appendChild(shift);
  const acts = el("div", "of-actions");
  const style = btn("Style me", "gx-btn is-primary");
  const chk = el("label", "of-check"), box = el("input", "", { type: "checkbox" }); box.checked = true;
  chk.append(box, document.createTextNode("Show layer"));
  acts.append(style, chk); panel.append(acts, sum);
  wrapEl.append(board, panel); stage.appendChild(wrapEl);
  hint(stage, "Cycle a slot or press Style me");

  function show(s, dir, delay = 0) {
    const id = s.list[s.i];
    const fr = el("div", "of-frame"); fr.appendChild(front(id));
    const old = s.el.querySelector(".of-frame:not(.out)");
    s.el.appendChild(fr); s.name.textContent = G[id][4];
    if (!old) return;
    if (REDUCED || !dir) { old.remove(); return; }
    old.classList.add("out");
    const ease = "cubic-bezier(.2,.8,.2,1)", dx = 26 * dir;
    old.animate([{ transform: "translateX(-50%)", opacity: 1 }, { transform: `translateX(calc(-50% - ${dx}px)) translateY(6px) scale(.96)`, opacity: 0 }], { duration: 280, delay, easing: "ease-in", fill: "both" }).finished.then(() => old.remove());
    fr.animate([{ transform: `translateX(${dx}px) translateY(-10px) scale(.96)`, opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 520, delay: delay + 120, easing: ease, fill: "backwards" });
  }
  function summary() {
    const [l, t, b] = SLOTS.map((s) => G[s.list[s.i]][3]);
    sum.innerHTML = "";
    const lead = el("b"); lead.textContent = "The look: ";
    sum.append(lead, document.createTextNode(box.checked ? `${l}, over the ${lc(t)}, with the ${lc(b)}.` : `${t}, with the ${lc(b)}. No layer.`));
  }
  function go(s, d, delay) { s.i = (s.i + d + s.list.length) % s.list.length; show(s, d, delay); summary(); }
  style.addEventListener("click", () => {
    SLOTS.forEach((s, k) => { let n; do n = Math.floor(Math.random() * s.list.length); while (n === s.i && s.list.length > 1); s.i = n; show(s, 1, k * 90); });
    summary();
  });
  box.addEventListener("change", () => {
    board.classList.toggle("no-layer", !box.checked);
    SLOTS[0].btns.forEach((b) => (b.disabled = !box.checked));
    summary();
  });
  SLOTS.forEach((s) => show(s, 0)); summary();
});

/* ---------- 6. fold: thirds, then the hem folds up ---------- */
register("fold", (stage) => {
  const ID = "f-stripe-shirt", [iw, ih] = G[ID];
  const scene = el("div", "fd-scene", { role: "img", "aria-label": `${G[ID][3]}, folding into thirds like on a shop table.` });
  const shirt = el("div", "fd-shirt"), shadow = el("div", "fd-shadow");
  const top = el("div", "fd-row top"), bot = el("div", "fd-row bot");
  shirt.append(shadow, top, bot); scene.appendChild(shirt); stage.appendChild(scene);
  const b = btn("Fold", "ctl"); stage.appendChild(b);
  hint(stage, "Folds like a shop table");
  const HEM = 0.56; // the bottom fold line, as a share of the height
  let folded = false, panels = [], sw = 0, sh = 0;
  const T = { side: 640, gap: 380, bottom: 760, settle: 620 };

  function build() {
    const W2 = stage.clientWidth, H2 = stage.clientHeight; if (!W2) return;
    sh = Math.min(H2 * 0.66, 300); sw = (sh * iw) / 2 / ih;
    if (sw > W2 * 0.7) { sw = W2 * 0.7; sh = (sw * 2 * ih) / iw; }
    shirt.style.width = sw + "px"; shirt.style.height = sh + "px"; shirt.style.marginLeft = -sw / 2 + "px"; shirt.style.marginTop = -sh / 2 + "px";
    const h0 = Math.round(sh * HEM);
    top.style.cssText = `top:0;width:${sw}px;height:${h0}px`; bot.style.cssText = `top:${h0}px;width:${sw}px;height:${sh - h0}px`;
    shadow.style.top = sh - 12 + "px";
    top.textContent = ""; bot.textContent = ""; panels = [];
    const url = `url("${W(ID)}")`, size = `${2 * sw}px ${sh}px`, third = sw / 3;
    for (const [row, y0, ph] of [[top, 0, h0], [bot, h0, sh - h0]]) {
      ["l", "m", "r"].forEach((side, k) => {
        const x0 = k * third, x1 = x0 + third;
        const p = el("div", "fd-p " + side); p.style.left = x0 + "px"; p.style.width = third + 0.6 + "px"; p.style.height = ph + 0.6 + "px";
        const ff = el("div", "fd-face f"), fb = el("div", "fd-face b"), sf = el("i", "fd-sh"), sb = el("i", "fd-sh");
        const fpos = `${-x0}px ${-y0}px`, bpos = `${-(sw + (sw - x1))}px ${-y0}px`; // back face: mirrored sliver of the back view
        for (const [n, pos] of [[ff, fpos], [sf, fpos], [fb, bpos], [sb, bpos]]) { n.style.backgroundImage = url; n.style.backgroundSize = size; n.style.backgroundPosition = pos; }
        ff.appendChild(sf); fb.appendChild(sb); p.append(ff, fb); row.appendChild(p);
        panels.push({ p, sf, sb, side, row: row === top ? "top" : "bot" });
      });
    }
    apply(true);
  }
  function apply(instant) {
    const f = folded, dur = (ms) => (instant || REDUCED ? 0 : ms) + "ms";
    // fold order: left, right, hem, settle; unfold runs it backwards
    const dl = f ? { l: 0, r: T.gap, bot: T.gap + T.side - 120, settle: T.gap + T.side + T.bottom - 260 }
                 : { settle: 0, bot: 160, r: 160 + T.bottom - 120, l: 160 + T.bottom - 120 + T.gap };
    const del = (ms) => (instant || REDUCED ? 0 : ms) + "ms";
    for (const q of panels) {
      let tr = "none", d = 0, sfo = 0, sbo = 0.6, ms = T.side;
      if (q.side === "l") { tr = f ? "translateZ(1px) rotateY(180deg)" : "translateZ(0) rotateY(0deg)"; d = dl.l; sfo = f ? 0.55 : 0; sbo = f ? 0.12 : 0.6; }
      else if (q.side === "r") { tr = f ? "translateZ(2px) rotateY(-180deg)" : "translateZ(0) rotateY(0deg)"; d = dl.r; sfo = f ? 0.55 : 0; sbo = f ? 0.16 : 0.6; }
      else if (q.row === "bot") { d = dl.bot; ms = T.bottom; sfo = f ? 0.55 : 0; sbo = f ? 0.1 : 0.6; }
      else { sfo = f ? 0.04 : 0; sbo = 0.6; d = dl.bot; ms = T.bottom; }
      q.p.style.transform = tr; q.p.style.transitionDuration = dur(ms); q.p.style.transitionDelay = del(d);
      for (const [s, o] of [[q.sf, sfo], [q.sb, sbo]]) { s.style.opacity = o; s.style.transitionDuration = dur(ms); s.style.transitionDelay = del(d); }
    }
    bot.style.transform = f ? "translateZ(5px) rotateX(180deg)" : "translateZ(0) rotateX(0deg)";
    bot.style.transitionDuration = dur(T.bottom); bot.style.transitionDelay = del(dl.bot);
    // the folded parcel spans 2*HEM-1 .. HEM of the height: settle it back to the centre
    const lift = (0.5 - (2 * HEM - 1 + HEM) / 2) * sh;
    shirt.style.transform = f ? `translateY(${lift.toFixed(1)}px) scale(1.12)` : "none";
    shirt.style.transitionDuration = dur(T.settle); shirt.style.transitionDelay = del(dl.settle);
    shadow.style.transform = f ? `translateY(${(-(1 - HEM) * sh + 8).toFixed(1)}px) scaleX(.42) scaleY(.75)` : "none";
    shadow.style.transitionDelay = del(f ? dl.bot : 0);
    b.textContent = f ? "Unfold" : "Fold";
  }
  const toggle = () => { folded = !folded; apply(false); };
  let demoT = 0, demoed = false;
  b.addEventListener("click", () => { clearTimeout(demoT); demoed = true; toggle(); });
  new ResizeObserver(() => build()).observe(stage);
  build();
  if (!REDUCED) new IntersectionObserver(([e], io) => {
    if (!e.isIntersecting || demoed) return;
    demoed = true; io.disconnect();
    demoT = setTimeout(() => { toggle(); demoT = setTimeout(() => { if (folded) toggle(); }, 3600); }, 450);
  }, { threshold: 0.6 }).observe(stage);
});

/* ---------- 7. swipe: a lookbook stack with velocity ---------- */
register("swipe", (stage) => {
  const LIST = ["sh-azur", "lg-navy", "sh-fish", "f-tee-monaco", "sh-green", "lg-ringer", "sh-stamp", "lg-vest"];
  const stack = el("div", "sw-stack", { tabindex: "0", role: "group", "aria-roledescription": "card stack", "aria-label": "Graphic tees. Left and right arrow keys move through the stack." });
  const count = el("div", "sw-count gx-mono", { "aria-live": "polite" });
  const ctr = el("div", "sw-ctrls"), prev = btn("Previous"), next = btn("Next", "gx-btn is-primary");
  ctr.append(prev, next); stage.append(stack, count, ctr);
  hint(stage, "Drag or flick the top card");
  const cards = LIST.map((id, i) => {
    const c = el("div", "sw-card");
    const cap = el("div", "sw-cap"), t = el("b"), n = el("span", "gx-mono");
    t.textContent = G[id][4]; n.textContent = `${String(i + 1).padStart(2, "0")} / ${LIST.length}`;
    cap.append(t, n); c.append(img(id, "", G[id][3]), cap); stack.appendChild(c);
    return { c, i, x: 0, y: 0, r: 0, s: 1, vx: 0, vy: 0, vr: 0, vs: 0, fly: false };
  });
  let order = cards.slice(), drag = null, cw = 300, chh = 220, pull = 0, active = true;
  function size() {
    const sw = stage.clientWidth, sh = stage.clientHeight;
    cw = Math.min(sw * 0.74, 460); chh = Math.min(cw * 0.6 + 52, sh * 0.66);
    for (const k of cards) { k.c.style.width = cw + "px"; k.c.style.height = chh + "px"; k.c.style.left = -cw / 2 + "px"; k.c.style.top = -chh / 2 + "px"; }
  }
  const target = (k) => {
    const d = Math.max(0, order.indexOf(k) - pull), dd = Math.min(d, 3);
    return { x: 0, y: dd * 13, r: dd ? (k.i % 2 ? 1.2 : -1.2) * Math.min(dd, 1) : 0, s: 1 - dd * 0.05 };
  };
  function paint() {
    order.forEach((k, d) => { if (!k.fly) k.c.style.zIndex = String(100 - d); k.c.classList.toggle("is-top", d === 0); k.c.setAttribute("aria-hidden", String(d !== 0)); });
    for (const k of cards) k.c.style.transform = `translate3d(${k.x.toFixed(2)}px,${k.y.toFixed(2)}px,0) rotate(${k.r.toFixed(3)}deg) scale(${k.s.toFixed(4)})`;
    count.textContent = `${String(order[0].i + 1).padStart(2, "0")} / ${String(LIST.length).padStart(2, "0")}`;
  }
  function settleAll() { for (const k of cards) if (!k.fly) Object.assign(k, target(k), { vx: 0, vy: 0, vr: 0, vs: 0 }); }
  function throwTop(dir, v = 1600) {
    const k = order.shift(); order.push(k);
    if (REDUCED) { settleAll(); paint(); return; }
    k.fly = true; k.c.style.zIndex = "200"; k.vx = dir * Math.max(Math.abs(v), 1400); k.vy = k.vy || -120; k.vr = dir * 260;
    active = true;
  }
  function bringBack() {
    const k = order.pop(); order.unshift(k);
    if (REDUCED) { settleAll(); paint(); return; }
    k.fly = false; k.x = -(stage.clientWidth / 2 + cw); k.y = -30; k.r = -18; k.s = 1; k.vx = k.vy = k.vr = k.vs = 0; active = true;
  }
  stack.addEventListener("pointerdown", (e) => {
    const top = order[0]; if (!top.c.contains(e.target) || e.button > 0) return;
    drag = { k: top, x0: e.clientX - top.x, y0: e.clientY - top.y, s: [{ t: e.timeStamp, x: top.x, y: top.y }], low: e.clientY > top.c.getBoundingClientRect().top + chh / 2 };
    stack.setPointerCapture(e.pointerId); top.c.classList.add("is-drag"); active = true;
  });
  stack.addEventListener("pointermove", (e) => {
    if (!drag) return; const k = drag.k;
    k.x = e.clientX - drag.x0; k.y = (e.clientY - drag.y0) * 0.45; k.r = k.x * 0.055 * (drag.low ? -1 : 1); k.s = 1.02;
    drag.s.push({ t: e.timeStamp, x: k.x, y: k.y }); while (drag.s.length > 2 && e.timeStamp - drag.s[0].t > 90) drag.s.shift();
    pull = Math.min(1, Math.abs(k.x) / (cw * 0.5));
    if (REDUCED) { order.slice(1).forEach((o) => Object.assign(o, target(o))); paint(); }
  });
  const up = (e) => {
    if (!drag) return; const k = drag.k, s = drag.s, a = s[0], z = s[s.length - 1], dt = (z.t - a.t) / 1000;
    const fresh = e.timeStamp - z.t < 70 && dt > 0.008;
    const vx = fresh ? (z.x - a.x) / dt : 0, vy = fresh ? (z.y - a.y) / dt : 0;
    k.c.classList.remove("is-drag"); drag = null; pull = 0;
    const far = Math.abs(k.x) > cw * 0.34, flick = Math.abs(vx) > 650 && Math.sign(vx) === Math.sign(k.x || vx);
    if (far || flick) { k.vy = vy; throwTop(Math.sign(flick ? vx : k.x), vx); }
    else { k.vx = vx; k.vy = vy; if (REDUCED) { settleAll(); paint(); } }
    active = true;
  };
  stack.addEventListener("pointerup", up); stack.addEventListener("pointercancel", up);
  next.addEventListener("click", () => throwTop(1));
  prev.addEventListener("click", () => bringBack());
  stack.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") { e.preventDefault(); throwTop(1); } else if (e.key === "ArrowLeft") { e.preventDefault(); bringBack(); }
  });
  const K = 230, C = 24;
  loop(stage, timed((dtAll) => {
    if (!active && !drag) return;
    let moving = false;
    for (let left = dtAll; left > 1e-6; left -= 1 / 120) {
      const dt = Math.min(1 / 120, left);
      for (const k of cards) {
        if (drag && k === drag.k) continue;
        if (k.fly) {
          k.x += k.vx * dt; k.y += k.vy * dt; k.vy += 900 * dt; k.r += k.vr * dt;
          if (Math.abs(k.x) > stage.clientWidth / 2 + cw * 0.9) { k.fly = false; Object.assign(k, target(k), { vx: 0, vy: 0, vr: 0, vs: 0 }); k.c.style.zIndex = "1"; }
          moving = true; continue;
        }
        const t = target(k);
        for (const [p, v] of [["x", "vx"], ["y", "vy"], ["r", "vr"], ["s", "vs"]]) {
          k[v] += (K * (t[p] - k[p]) - C * k[v]) * dt; k[p] += k[v] * dt;
          if (Math.abs(t[p] - k[p]) > 0.002 || Math.abs(k[v]) > 0.01) moving = true;
        }
      }
    }
    paint();
    if (!moving && !drag) active = false;
  }));
  new ResizeObserver(size).observe(stage);
  size(); settleAll(); paint();
});
