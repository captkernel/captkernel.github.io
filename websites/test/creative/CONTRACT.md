# Demo module contract for creative-elements.html

Each module in `public/creative/` is a plain ES module loaded by the page after its own demos. It registers demos by name:

```js
const { register, W, REDUCED, rel, img, loadImg, hint, loop, sizeCanvas } = window.CE;
register("fluid", (stage) => { /* build the demo inside stage */ });
```

- `stage`: the demo box, a `div.stage` (position relative, overflow hidden, min-height 340px, `touch-action: none`, background `var(--stage)` #e2ded3). The page mounts each stage whose `data-demo` matches once the demo is registered.
- `W(id)` returns the URL of a garment image, e.g. `W("f-wool")` gives `./work/f-wool.webp`. Ids, sizes, grounds and titles are in `src/shared/work.js` (read it; do not import it). `f-*` renders show the front on the left half and the back on the right half, on a transparent ground.
- `img(id, className, alt)` returns an `<img>`; `loadImg(id)` returns a Promise of a loaded Image (use for canvas/WebGL).
- `rel(event, el)` gives `{ x, y, w, h }` of the pointer relative to `el`.
- `hint(stage, text)` adds the small caption at the bottom left (and the reduced-motion note). Call it once per demo.
- `loop(stage, step)` runs `step(t)` on requestAnimationFrame only while the stage is on screen and motion is not reduced.
- `sizeCanvas(canvas)` sizes a canvas to its box at device pixel ratio (max 2) and returns `{ x: ctx2d, w, h }` in CSS pixels.
- `REDUCED` is true under `prefers-reduced-motion: reduce`: show a meaningful static state, no animation.
- Page styles you can use: `canvas.fill` (absolute, fills the stage), `button.ctl` (bottom-right control), CSS variables `--ink #151412`, `--ink-2`, `--ground #eeebe3`, `--stage`, `--rule`, `--accent #e8471c`, `--display` (Anybody variable: wdth 50 to 150, wght 100 to 900), `--text` (Geist), `--mono` (Geist Mono).
- Put any extra CSS in a `<style>` you inject once, scoped with `.stage[data-demo="name"]`. No other global styles.
- No external libraries or network requests other than the garment images. No dashes (em or en) in visible copy.
- Every control is a real `<button>` or input with a label; give canvases `role="img"` and an `aria-label`. Pointer and touch both work.
- Free GPU and timers you start only inside `loop`; never run work while off screen.
