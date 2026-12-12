import{a as e,i as t,t as n}from"./index-BFpbNolc.js";import{o as r,p as i,s as a}from"./work-GnkypuJZ.js";var o=e(t(),1),s=n(),c=[`Jan`,`Feb`,`Mar`,`Apr`,`May`,`Jun`,`Jul`,`Aug`,`Sep`,`Oct`,`Nov`,`Dec`],l=[`January`,`February`,`March`,`April`,`May`,`June`,`July`,`August`,`September`,`October`,`November`,`December`],u=2012,d=new Date,f=(d.getFullYear()-u)*12+d.getMonth(),p=(e,t)=>(e-u)*12+t,m=e=>{if(/present/i.test(e))return f;let[t,n]=e.split(` `);return p(Number(n),c.indexOf(t.slice(0,3)))},h=e=>`${l[(e%12+12)%12]} ${u+Math.floor(e/12)}`,g=[...i.map(e=>({id:e.id,kind:`role`,kindLabel:`Role`,title:e.title,place:e.employer,dates:`${e.from} to ${e.to}`,body:e.summary,start:m(e.from),end:m(e.to),byYear:!1})),...r.map(e=>({id:e.place,kind:`intern`,kindLabel:`Internship`,title:`Internship`,place:e.place,dates:e.year,body:e.note.replace(/^Internship\.\s*/,``),start:p(Number(e.year),0),end:p(Number(e.year),11),byYear:!0})),...a.map(e=>{let[t,n]=e.years.split(` to `).map(Number);return{id:e.school,kind:`edu`,kindLabel:`Education`,title:e.what,place:e.school,dates:e.years,body:``,start:p(t,0),end:p(n,11),byYear:!0}})],_={role:0,intern:1,edu:2},v=[{kind:`edu`,name:`Education`},{kind:`intern`,name:`Internships`},{kind:`role`,name:`Work`}],y=e=>`${Math.max(0,Math.min(f,e))/f*100}%`,b=g.filter(e=>e.start>=0&&e.start<=f).sort((e,t)=>e.start-t.start),x=Array.from({length:Math.floor(f/12)+1},(e,t)=>u+t);function S(e){return g.filter(t=>t.start<=e&&e<=t.end).sort((e,t)=>_[e.kind]-_[t.kind]||t.start-e.start)}var C=`
.cs { --cs-thumb: 28px; container-type: inline-size; color: var(--cs-ink, currentColor); }
.cs-control { display: grid; gap: var(--s-3, 12px); }
.cs-labelrow { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: baseline; gap: var(--s-2, 8px) var(--s-5, 24px); }
.cs-label { font-family: var(--cs-font-text, inherit); color: var(--cs-ink-2, inherit); max-width: 52ch; }
.cs-date { margin: 0; font-family: var(--cs-font-display, inherit); font-variant-numeric: tabular-nums lining-nums; line-height: 1; white-space: nowrap; }
.cs-tl { display: grid; grid-template-columns: auto minmax(0, 1fr); column-gap: var(--s-4, 16px); align-items: stretch; }
.cs-lanenames { display: grid; grid-template-rows: repeat(3, var(--cs-lane, 22px)) auto; row-gap: var(--cs-lane-gap, 8px); padding-top: var(--cs-top, 18px); }
.cs-lanenames span { display: flex; align-items: center; font-family: var(--cs-font-text, inherit); font-size: 0.8125rem; line-height: 1; color: var(--cs-ink-2, inherit); white-space: nowrap; }
.cs-track { position: relative; min-height: calc(var(--cs-top, 18px) + 3 * var(--cs-lane, 22px) + 2 * var(--cs-lane-gap, 8px) + 36px); touch-action: pan-y; }
.cs-in { position: absolute; top: 0; bottom: 0; left: calc(var(--cs-thumb) / 2); right: calc(var(--cs-thumb) / 2); }
.cs-lanes { position: absolute; left: 0; right: 0; top: var(--cs-top, 18px); display: grid; grid-template-rows: repeat(3, var(--cs-lane, 22px)); row-gap: var(--cs-lane-gap, 8px); }
.cs-lane { position: relative; border-bottom: 1px solid var(--cs-rule, color-mix(in srgb, currentColor 25%, transparent)); }
.cs-bar { position: absolute; top: 3px; bottom: 3px; min-width: 3px; transition: opacity 200ms ease; opacity: 0.55; }
.cs-bar.is-on { opacity: 1; }
.cs-bar--role { background: var(--cs-role, currentColor); }
.cs-bar--intern { background: var(--cs-intern, currentColor); }
.cs-bar--edu { background: var(--cs-edu, currentColor); }
.cs-tick { position: absolute; top: 0; width: 1px; height: var(--cs-top, 18px); background: var(--cs-ink, currentColor); }
.cs-tick.is-year { opacity: 0.5; }
.cs-axis { position: absolute; left: 0; right: 0; bottom: 0; height: 28px; border-top: 1px solid var(--cs-ink, currentColor); }
.cs-year { position: absolute; top: 8px; transform: translateX(-50%); font-family: var(--cs-font-text, inherit); font-size: 0.75rem; line-height: 1; color: var(--cs-ink-2, inherit); font-variant-numeric: tabular-nums; }
.cs-year::before { content: ""; position: absolute; left: 50%; top: -8px; width: 1px; height: 5px; background: currentColor; }
.cs-year:first-child { transform: none; }
.cs-year:first-child::before { left: 0; }
.cs-needle { position: absolute; top: 0; bottom: 28px; width: 2px; margin-left: -1px; background: var(--cs-accent, currentColor); pointer-events: none; }
.cs-needle::after { content: ""; position: absolute; left: 50%; bottom: -6px; width: 14px; height: 14px; margin-left: -7px; border-radius: 50%; background: var(--cs-accent, currentColor); box-shadow: 0 0 0 3px var(--cs-ground, transparent); }
.cs-range { position: absolute; inset: 0; width: 100%; height: 100%; margin: 0; background: transparent; -webkit-appearance: none; appearance: none; cursor: ew-resize; touch-action: pan-y; }
.cs-range::-webkit-slider-runnable-track { height: 100%; background: transparent; }
.cs-range::-moz-range-track { height: 100%; background: transparent; }
.cs-range::-webkit-slider-thumb { -webkit-appearance: none; width: var(--cs-thumb); height: 100%; min-height: 44px; background: transparent; border: 0; }
.cs-range::-moz-range-thumb { width: var(--cs-thumb); height: 100%; min-height: 44px; background: transparent; border: 0; }
.cs-range:focus { outline: none; }
.cs-range:focus-visible + .cs-in .cs-needle { width: 3px; margin-left: -1.5px; }
.cs-range:focus-visible + .cs-in .cs-needle::after { width: 18px; height: 18px; margin-left: -9px; bottom: -8px; box-shadow: 0 0 0 3px var(--cs-ground, transparent), 0 0 0 5px var(--cs-accent, currentColor); }
.cs-hint { font-family: var(--cs-font-text, inherit); font-size: 0.875rem; color: var(--cs-ink-2, inherit); }
.cs-card { margin-top: var(--s-5, 24px); display: grid; gap: var(--s-2, 8px); align-content: start; }
.cs-kind { font-family: var(--cs-font-text, inherit); font-size: 0.8125rem; line-height: 1.3; color: var(--cs-ink-2, inherit); }
.cs-title { margin: 0; font-family: var(--cs-font-display, inherit); line-height: 1.05; }
.cs-place { margin: 0; font-family: var(--cs-font-text, inherit); font-weight: 600; }
.cs-dates { margin: 0; font-family: var(--cs-font-text, inherit); color: var(--cs-ink-2, inherit); font-variant-numeric: tabular-nums; }
.cs-body { margin: 0; max-width: 60ch; }
.cs-also { margin-top: var(--s-3, 12px); padding-top: var(--s-3, 12px); border-top: 1px solid var(--cs-rule, color-mix(in srgb, currentColor 25%, transparent)); display: grid; gap: var(--s-1, 4px); font-size: 0.9375rem; }
.cs-also li { color: var(--cs-ink-2, inherit); }
.cs-also strong { color: var(--cs-ink, inherit); font-weight: 600; }
.cs-empty { margin: 0; color: var(--cs-ink-2, inherit); }
.cs-legend { display: none; flex-wrap: wrap; gap: var(--s-1, 4px) var(--s-4, 16px); font-family: var(--cs-font-text, inherit); font-size: 0.8125rem; color: var(--cs-ink-2, inherit); }
.cs-legend span { display: inline-flex; align-items: center; gap: var(--s-2, 8px); }
.cs-legend i { display: inline-block; width: 18px; height: 10px; }
@container (max-width: 560px) {
  .cs-tl { grid-template-columns: minmax(0, 1fr); }
  .cs-lanenames { display: none; }
  .cs-legend { display: flex; }
  .cs-year:not(:nth-child(4n + 1)) { color: transparent; }
}
@media (prefers-reduced-motion: no-preference) {
  .cs-needle { transition: left 90ms linear; }
}
`;function w({className:e=``,initial:t=f,heading:n=null}){let[r,i]=(0,o.useState)(Math.max(0,Math.min(f,t))),a=(0,o.useId)(),c=(0,o.useMemo)(()=>S(r),[r]),l=c[0],u=c.slice(1),d=h(r),m=l?`${d}: ${l.title}, ${l.place}`:`${d}: nothing recorded`;return(0,s.jsxs)(`div`,{className:`cs${e?` `+e:``}`,style:{"--cs-p":(r/f).toFixed(4)},children:[(0,s.jsx)(`style`,{children:C}),n,(0,s.jsxs)(`div`,{className:`cs-control`,children:[(0,s.jsxs)(`div`,{className:`cs-labelrow`,children:[(0,s.jsx)(`label`,{className:`cs-label`,htmlFor:`${a}-r`,children:`Drag along my years, or use the arrow keys, to see what I was doing each month.`}),(0,s.jsx)(`p`,{className:`cs-date`,"aria-hidden":`true`,children:d})]}),(0,s.jsx)(`div`,{className:`cs-legend`,"aria-hidden":`true`,children:v.map(e=>(0,s.jsxs)(`span`,{children:[(0,s.jsx)(`i`,{className:`cs-bar--${e.kind}`}),e.name]},e.kind))}),(0,s.jsxs)(`div`,{className:`cs-tl`,children:[(0,s.jsx)(`div`,{className:`cs-lanenames`,"aria-hidden":`true`,children:v.map(e=>(0,s.jsx)(`span`,{children:e.name},e.kind))}),(0,s.jsxs)(`div`,{className:`cs-track`,children:[(0,s.jsx)(`input`,{id:`${a}-r`,className:`cs-range`,type:`range`,min:0,max:f,step:1,value:r,"aria-valuetext":m,onChange:e=>i(Number(e.target.value)),onKeyDown:e=>{(e.key===`PageUp`||e.key===`PageDown`)&&(e.preventDefault(),i(t=>Math.max(0,Math.min(f,t+(e.key===`PageUp`?12:-12)))))}}),(0,s.jsxs)(`div`,{className:`cs-in`,"aria-hidden":`true`,children:[b.map(e=>(0,s.jsx)(`span`,{className:`cs-tick cs-tick--${e.kind}${e.byYear?` is-year`:``}`,style:{left:y(e.start)},title:`${e.place}, from ${e.dates}`},`t-${e.id}`)),(0,s.jsx)(`div`,{className:`cs-lanes`,children:v.map(e=>(0,s.jsx)(`div`,{className:`cs-lane`,children:g.filter(t=>t.kind===e.kind).map(e=>{let t=Math.max(0,e.start),n=Math.min(f,e.end+1);return n<=0?null:(0,s.jsx)(`span`,{className:`cs-bar cs-bar--${e.kind}${c.includes(e)?` is-on`:``}`,style:{left:y(t),width:`max(3px, calc(${y(n)} - ${y(t)} - 2px))`}},e.id)})},e.kind))}),(0,s.jsx)(`div`,{className:`cs-axis`,children:x.map(e=>(0,s.jsx)(`span`,{className:`cs-year`,style:{left:y(p(e,0))},children:e},e))}),(0,s.jsx)(`span`,{className:`cs-needle`,style:{left:y(r)}})]})]})]})]}),(0,s.jsx)(`div`,{className:`cs-card`,children:l?(0,s.jsxs)(s.Fragment,{children:[(0,s.jsxs)(`p`,{className:`cs-kind`,children:[l.kindLabel,l.byYear?`, dated by year`:``]}),(0,s.jsx)(`h3`,{className:`cs-title`,children:l.title}),(0,s.jsx)(`p`,{className:`cs-place`,children:l.place}),(0,s.jsx)(`p`,{className:`cs-dates`,children:l.dates}),l.body&&(0,s.jsx)(`p`,{className:`cs-body`,children:l.body}),u.length>0&&(0,s.jsx)(`ul`,{className:`cs-also`,"aria-label":`Also at this date`,children:u.map(e=>(0,s.jsxs)(`li`,{children:[(0,s.jsx)(`strong`,{children:e.title}),`, `,e.place,`, `,e.dates]},e.id))})]}):(0,s.jsxs)(`p`,{className:`cs-empty`,children:[`Nothing is recorded for `,d,`.`]})})]})}var T=`
:where(.twg) { container: twg / inline-size; color: var(--twg-ink, currentColor); font-family: var(--twg-font, inherit); }
:where(.twg__flow) {
  --twg-w-now: var(--twg-w, clamp(160px, 40%, 360px));
  --twg-gap-now: var(--twg-gap, 14px);
  --twg-min-now: var(--twg-min-col, 15ch);
  display: flow-root;
  font-size: var(--twg-size, inherit);
  line-height: var(--twg-leading, 1.5);
}
@container twg (max-width: 520px) {
  :where(.twg__flow) { --twg-w-now: var(--twg-w-sm, min(46%, 100% - var(--twg-min-now) - var(--twg-gap-now))); }
}
:where(.twg__gap) {
  float: left; height: 1px;
  width: max(0px, calc(var(--twg-k, 0) * min((100% - var(--twg-w-now)) / 2, 100% - var(--twg-w-now) - var(--twg-min-now) - var(--twg-gap-now))));
}
:where(.twg__fig) {
  /* The shape is clipped to the margin box, so the margin on the text side keeps lines off
     pixels that run to the very edge of the file (a flared hem, a sleeve tip). */
  float: left; display: block; padding: 0; border: 0;
  margin: 0 var(--twg-gap-now) var(--twg-gap-now) 0;
  width: var(--twg-w-now); height: auto; -webkit-user-drag: none;
  shape-image-threshold: var(--twg-threshold, 0.1);
  shape-margin: var(--twg-gap-now);
  cursor: grab; touch-action: pan-y; user-select: none; -webkit-user-select: none;
}
:where(.twg[data-side="right"]) :where(.twg__gap, .twg__fig) { float: right; }
:where(.twg[data-side="right"]) :where(.twg__fig) { margin: 0 0 var(--twg-gap-now) var(--twg-gap-now); }
:where(.twg.is-drag) :where(.twg__fig) { cursor: grabbing; }
:where(.twg__text) > :where(*) { margin: 0; }
:where(.twg__text) > :where(* + *) { margin-top: 0.75em; }
:where(.twg__rail) {
  display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 8px 24px;
  margin-bottom: 24px; font-family: var(--twg-ui-font, inherit);
}
:where(.twg__cap) { margin: 0; color: var(--twg-muted, inherit); }
:where(.twg__ctl) { display: flex; align-items: center; gap: 12px; flex: 1 1 220px; max-width: 420px; }
:where(.twg__label) { white-space: nowrap; color: var(--twg-muted, inherit); }
:where(.twg__range) {
  flex: 1; min-width: 120px; height: 44px; margin: 0; background: transparent; cursor: pointer;
  -webkit-appearance: none; appearance: none; accent-color: var(--twg-accent, currentColor);
}
:where(.twg__range)::-webkit-slider-runnable-track { height: 2px; background: var(--twg-rule, currentColor); }
:where(.twg__range)::-moz-range-track { height: 2px; background: var(--twg-rule, currentColor); }
:where(.twg__range)::-webkit-slider-thumb {
  -webkit-appearance: none; appearance: none; width: 22px; height: 22px; margin-top: -10px;
  border: 0; border-radius: 50%; background: var(--twg-accent, currentColor);
}
:where(.twg__range)::-moz-range-thumb { width: 22px; height: 22px; border: 0; border-radius: 50%; background: var(--twg-accent, currentColor); }
@media (prefers-reduced-motion: no-preference) {
  :where(.twg:not(.is-drag)) :where(.twg__gap) { transition: width 240ms cubic-bezier(0.16, 1, 0.3, 1); }
}
`,E=(e,t,n)=>Math.min(n,Math.max(t,e)),D=e=>e<=.5?e*2:(1-e)*2,O=e=>e<=.5?`left`:`right`;function k(e){return e<=0?`At the left edge of the text`:e>=1?`At the right edge of the text`:`${Math.round(e*100)}% of the way across the text`}function A({garment:e,children:t,className:n=``}){let[r,i]=(0,o.useState)(0),[a,c]=(0,o.useState)(!1),l=(0,o.useRef)(null),u=(0,o.useRef)(null),d=(0,o.useRef)(null),f=(0,o.useRef)(null),p=(0,o.useRef)(0),m=(0,o.useRef)(null),h=(0,o.useId)();p.current=r;let g=e=>{let t=l.current;t.dataset.side=O(e),t.style.setProperty(`--twg-k`,String(D(e)))},_=(0,o.useCallback)(()=>{let e=u.current;if(!e||!l.current)return;l.current.classList.add(`is-drag`),e.style.minHeight=``;let t=0;for(let n of[0,.25,.5,.5001,.75,1])g(n),t=Math.max(t,e.offsetHeight);g(p.current),e.style.minHeight=t+`px`,m.current||l.current.classList.remove(`is-drag`)},[]);(0,o.useLayoutEffect)(()=>{_()},[_]),(0,o.useEffect)(()=>{let e=0,t=new ResizeObserver(t=>{let n=Math.round(t[0].contentRect.width);n!==e&&(e=n,_())});t.observe(l.current);let n=d.current;return n.complete||n.addEventListener(`load`,_,{once:!0}),document.fonts&&document.fonts.ready.then(_),()=>t.disconnect()},[_]);let v=e=>{if(e.button!==0&&e.pointerType===`mouse`)return;let t=u.current,n=d.current,r=t.clientWidth,i=n.offsetWidth,a=l.current,o=a.style.getPropertyValue(`--twg-k`);a.classList.add(`is-drag`),a.style.setProperty(`--twg-k`,`1`);let s=Math.max(1,f.current.offsetWidth);a.style.setProperty(`--twg-k`,o),m.current={grab:e.clientX-n.getBoundingClientRect().left,left:t.getBoundingClientRect().left,C:r,w:i,maxT:s},n.setPointerCapture(e.pointerId),c(!0)},y=e=>{let t=m.current;if(!t)return;let n=e.clientX-t.left-t.grab,r=t.C-t.w,a=n<=r/2?E(n/t.maxT,0,1)/2:1-E((r-n)/t.maxT,0,1)/2;i(a)},b=()=>{m.current=null,c(!1)};return(0,s.jsxs)(`div`,{ref:l,className:`twg${a?` is-drag`:``}${n?` `+n:``}`,"data-side":O(r),style:{"--twg-k":D(r)},children:[(0,s.jsx)(`style`,{href:`twg-base`,precedence:`low`,children:T}),(0,s.jsxs)(`div`,{className:`twg__rail`,children:[(0,s.jsx)(`p`,{className:`twg__cap`,children:e.title}),(0,s.jsxs)(`div`,{className:`twg__ctl`,children:[(0,s.jsx)(`label`,{className:`twg__label`,htmlFor:h,children:`Move the garment`}),(0,s.jsx)(`input`,{id:h,className:`twg__range`,type:`range`,min:`0`,max:`100`,step:`1`,value:Math.round(r*100),"aria-valuetext":k(r),onChange:e=>i(Number(e.target.value)/100),onKeyDown:e=>{let t=e.shiftKey||e.key===`PageUp`||e.key===`PageDown`?.15:.05,n=p.current;if(e.key===`ArrowLeft`||e.key===`ArrowDown`||e.key===`PageDown`)n-=t;else if(e.key===`ArrowRight`||e.key===`ArrowUp`||e.key===`PageUp`)n+=t;else if(e.key===`Home`)n=0;else if(e.key===`End`)n=1;else return;e.preventDefault(),i(E(Math.round(n*100)/100,0,1))}})]})]}),(0,s.jsxs)(`div`,{className:`twg__flow`,ref:u,children:[(0,s.jsx)(`span`,{className:`twg__gap`,ref:f,"aria-hidden":`true`}),(0,s.jsx)(`img`,{className:`twg__fig`,ref:d,src:e.file,alt:e.title,width:e.width,height:e.height,draggable:!1,decoding:`async`,style:{shapeOutside:`url("${e.file}")`},onPointerDown:v,onPointerMove:y,onPointerUp:b,onPointerCancel:b}),(0,s.jsx)(`div`,{className:`twg__text`,children:t})]})]})}export{w as n,A as t};