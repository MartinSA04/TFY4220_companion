/**
 * Elektronene i et felt, for TFY4220, modulen «Den frie elektrongassen».
 *
 * Drude-modellen: til venstre (øverst på smal scene) et stykke metall med ionene som svake ringer og
 * rundt 220 ledningselektroner som prikker. Hvert elektron har en tilfeldig fart i en tilfeldig retning.
 * Kollisjonene kommer tilfeldig, med middeltiden τ mellom to kollisjoner for hvert elektron, og etter en
 * kollisjon får elektronet en ny tilfeldig fart med middelverdi null. Mellom kollisjonene akselererer
 * feltet E (som peker mot høyre) hvert elektron mot venstre med eE/m. Boksen er periodisk: et elektron
 * som går ut på den ene siden, kommer inn på den andre. Ett elektron er tegnet i aksentfargen med sporet
 * sitt, og kollisjonene dets er merket med en ring.
 *
 * Til høyre (nederst) middelverdien ⟨v_x⟩ for alle elektronene mot tiden, og den stiplede linja
 * v_d = −eEτ/m. Leseren velger feltet (av, svakt, sterkt) og τ (kort, lang). Farten og driften er
 * overdrevet og ikke i skala.
 *
 * Laget for PC: fra 600 px bredde står metallet og grafen side om side i høyden fra <Simulation height>.
 * Smalere scener stabler dem og setter scenen til STACK_H.
 *
 * Kontrakt: default-eksporter init(api), api = { stage, controls, getSize, onResize, signal }.
 */
import { choiceRow } from "./_controls.js";

const HALO = "paint-order:stroke;stroke:var(--canvas-bg);stroke-width:4px;stroke-linejoin:round";
const P = (x) => x.toFixed(1);
const TXT = (size = "var(--text-xs)") => `font-family:var(--font-mono);font-size:${size};fill:var(--fg);${HALO}`;
const SUB = (s) => `<tspan baseline-shift="sub" font-size="75%">${s}</tspan>`;

const WIDE = 600;
const STACK_H = 560;
const N = 220; // tegnet
const NSIM = 1600; // regnet med i ⟨v_x⟩, så middelverdien ikke støyer mer enn den gjør i et virkelig metall med langt flere elektroner
const SIG = 70; // px/s, spredningen i hver fartskomponent
const ACC = { av: 0, svakt: 22, sterkt: 44 }; // eE/m i px/s²
const TAU = { kort: 0.55, lang: 1.1 }; // s
const WINDOW = 14; // s i grafen
const TRAIL = 3.5; // s med spor

function gauss() {
  let u = 0;
  let v = 0;
  while (u === 0) u = Math.random();
  while (v === 0) v = Math.random();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

export const usesMath = true;

export default function init({ stage, controls, getSize, onResize, signal, mathLabels, tex }) {
  const state = { field: "sterkt", tau: "kort" };
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let playing = !reduceMotion;
  let t = 0;
  // Posisjonene er brøker av boksen (0–1), så de overlever en ny størrelse.
  const el = [];
  for (let i = 0; i < NSIM; i++) el.push({ x: Math.random(), y: Math.random(), vx: SIG * gauss(), vy: SIG * gauss() });
  let box = { w: 400, h: 360 };
  const trail = []; // [t, x, y] i px innenfor boksen, null ved et hopp over kanten
  const flashes = []; // [t, x, y]
  const hist = []; // [t, glattet ⟨v_x⟩]
  let smooth = 0;

  // ── kontroller ──
  const field = choiceRow({
    ariaLabel: "Feltet E",
    label: "Feltet",
    items: [{ value: "av", label: "Av" }, { value: "svakt", label: "Svakt" }, { value: "sterkt", label: "Sterkt" }],
    onPick: (v) => {
      state.field = v;
      field.sync(v);
      render();
    },
    signal,
  });
  field.sync(state.field);
  field.el.style.flexBasis = "auto";
  const tau = choiceRow({
    ariaLabel: "Middeltiden τ mellom kollisjonene",
    labelHtml: tex("\\tau"),
    items: [{ value: "kort", label: "Kort" }, { value: "lang", label: "Lang" }],
    onPick: (v) => {
      state.tau = v;
      tau.sync(v);
      render();
    },
    signal,
  });
  tau.sync(state.tau);
  tau.el.style.flexBasis = "auto";
  const playBtn = document.createElement("button");
  playBtn.type = "button";
  playBtn.className = "sim-btn";
  const syncPlay = () => (playBtn.textContent = playing ? "Pause" : "Spill av");
  syncPlay();
  playBtn.addEventListener("click", () => {
    playing = !playing;
    syncPlay();
    start();
  }, { signal });
  controls.append(field.el, tau.el, playBtn);

  function step(dt) {
    const a = ACC[state.field];
    const tc = TAU[state.tau];
    const pc = 1 - Math.exp(-dt / tc);
    let sum = 0;
    for (let i = 0; i < NSIM; i++) {
      const e = el[i];
      if (Math.random() < pc) {
        e.vx = SIG * gauss();
        e.vy = SIG * gauss();
        if (i === 0) flashes.push([t, e.x * box.w, e.y * box.h]);
      } else {
        e.vx -= a * dt;
      }
      let nx = e.x + (e.vx * dt) / box.w;
      let ny = e.y + (e.vy * dt) / box.h;
      let wrap = false;
      if (nx < 0) { nx += 1; wrap = true; } else if (nx >= 1) { nx -= 1; wrap = true; }
      if (ny < 0) { ny += 1; wrap = true; } else if (ny >= 1) { ny -= 1; wrap = true; }
      e.x = nx;
      e.y = ny;
      if (i === 0) {
        if (wrap) trail.push(null);
        trail.push([t, nx * box.w, ny * box.h]);
      }
      sum += e.vx;
    }
    const mean = sum / NSIM;
    smooth += (mean - smooth) * (1 - Math.exp(-dt / 0.25));
    hist.push([t, smooth]);
    while (hist.length && hist[0][0] < t - WINDOW) hist.shift();
    while (trail.length && (trail[0] === null || trail[0][0] < t - TRAIL)) trail.shift();
    while (flashes.length && flashes[0][0] < t - 0.45) flashes.shift();
  }

  function render() {
    const w = getSize().w;
    const wide = w >= WIDE;
    const h = wide ? getSize().h : STACK_H;
    if (stage.style.height !== `${h}px`) stage.style.height = stage.style.minHeight = `${h}px`;
    if (w < 200 || h < 300) return;
    mathLabels.clear();
    // KaTeX-etiketter; y er grunnlinja til en SVG-tekst på samme sted, så midten ligger 4 px over.
    const math = (x, y, src, color = "var(--fg)", anchor = "middle", size = 12) => mathLabels.add(x, y - 4, src, { color, anchor, size, halo: true });
    let g = "";

    // ── oppsett ──
    let bx, by, bw, bh, gx0, gx1, gTop, gBot;
    if (wide) {
      bx = 10;
      by = 30;
      bw = Math.round(w * 0.5);
      bh = h - 44;
      gx0 = bx + bw + 58;
      gx1 = w - 16;
      gTop = 40;
      gBot = h - 40;
    } else {
      bx = 8;
      by = 30;
      bw = w - 16;
      bh = 270;
      gx0 = 40;
      gx1 = w - 12;
      gTop = by + bh + 44;
      gBot = h - 34;
    }
    if (Math.abs(box.w - bw) > 0.5 || Math.abs(box.h - bh) > 0.5) {
      trail.length = 0;
      flashes.length = 0;
      box = { w: bw, h: bh };
    }

    // ── metallet ──
    g += `<rect x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="4" style="fill:none;stroke:var(--border-strong);stroke-width:1"/>`;
    const sp = 46;
    for (let y = by + sp / 2; y < by + bh; y += sp) {
      for (let x = bx + sp / 2; x < bx + bw; x += sp) {
        g += `<circle cx="${P(x)}" cy="${P(y)}" r="7" style="fill:none;stroke:var(--border-strong);stroke-width:1"/>`;
        g += `<path d="M${P(x - 3.5)} ${P(y)}H${P(x + 3.5)}M${P(x)} ${P(y - 3.5)}V${P(y + 3.5)}" style="stroke:var(--border-strong);stroke-width:1"/>`;
      }
    }
    // Feltet.
    const a = ACC[state.field];
    if (a > 0) {
      const ax = bx + bw / 2;
      g += `<path d="M${P(ax - 34)} ${by - 13}H${P(ax + 30)}" style="stroke:var(--fg);stroke-width:${a > 30 ? 2.2 : 1.4}"/>`;
      g += `<path d="M${P(ax + 36)} ${by - 13}l-9 -4.5v9z" style="fill:var(--fg)"/>`;
      math(ax - 42, by - 9, "E", "var(--fg)", "end");
    } else {
      math(bx + bw / 2, by - 9, "E = 0", "var(--muted)");
    }
    // Sporet til det ene elektronet.
    let d = "";
    let pen = false;
    for (const p of trail) {
      if (!p) { pen = false; continue; }
      d += `${pen ? "L" : "M"}${P(bx + p[1])} ${P(by + p[2])}`;
      pen = true;
    }
    if (d) g += `<path d="${d}" style="fill:none;stroke:var(--accent);stroke-width:1.6;opacity:0.7"/>`;
    for (const [tf, x, y] of flashes) {
      const u = (t - tf) / 0.45;
      g += `<circle cx="${P(bx + x)}" cy="${P(by + y)}" r="${P(4 + 8 * u)}" style="fill:none;stroke:var(--orange);stroke-width:1.8;opacity:${(1 - u).toFixed(2)}"/>`;
    }
    for (let i = N - 1; i >= 1; i--) {
      g += `<circle cx="${P(bx + el[i].x * bw)}" cy="${P(by + el[i].y * bh)}" r="2.4" style="fill:var(--fg);opacity:0.55"/>`;
    }
    g += `<circle cx="${P(bx + el[0].x * bw)}" cy="${P(by + el[0].y * bh)}" r="4.6" style="fill:var(--accent);stroke:var(--canvas-bg);stroke-width:1.5"/>`;

    // ── ⟨v_x⟩ mot tiden ──
    const vMin = -1.35 * ACC.sterkt * TAU.lang;
    const vMax = 0.3 * ACC.sterkt * TAU.lang;
    const Y = (v) => gTop + ((vMax - v) / (vMax - vMin)) * (gBot - gTop);
    const X = (tt) => gx1 - ((t - tt) / WINDOW) * (gx1 - gx0);
    g += `<line x1="${P(gx0)}" y1="${P(gTop - 8)}" x2="${P(gx0)}" y2="${P(gBot)}" style="stroke:var(--border-strong);stroke-width:1"/>`;
    g += `<line x1="${P(gx0)}" y1="${P(gBot)}" x2="${P(gx1)}" y2="${P(gBot)}" style="stroke:var(--border-strong);stroke-width:1"/>`;
    g += `<line x1="${P(gx0)}" y1="${P(Y(0))}" x2="${P(gx1)}" y2="${P(Y(0))}" style="stroke:var(--muted);stroke-width:1"/>`;
    g += `<text x="${P(gx0 - 6)}" y="${P(Y(0) + 4)}" text-anchor="end" style="${TXT()};fill:var(--muted)">0</text>`;
    math(gx0, gTop - 14, "\\langle v_x\\rangle", "var(--fg)", "start");
    g += `<text x="${P(gx1)}" y="${P(gBot + 17)}" text-anchor="end" style="${TXT()};fill:var(--muted)">tid</text>`;
    const vd = -a * TAU[state.tau];
    if (a > 0) {
      g += `<line x1="${P(gx0)}" y1="${P(Y(vd))}" x2="${P(gx1)}" y2="${P(Y(vd))}" style="stroke:var(--fg);stroke-width:1.3;stroke-dasharray:6 4"/>`;
      math(gx1 - 4, Y(vd) + 18, "v_d = -eE\\tau/m", "var(--fg)", "end");
    }
    let pv = "";
    for (let i = 0; i < hist.length; i++) {
      const [tt, v] = hist[i];
      pv += `${i ? "L" : "M"}${P(X(tt))} ${P(Math.max(gTop - 6, Math.min(gBot, Y(v))))}`;
    }
    if (pv) g += `<path d="${pv}" style="fill:none;stroke:var(--accent);stroke-width:2"/>`;

    stage.innerHTML =
      `<svg width="100%" height="100%" viewBox="0 0 ${P(w)} ${P(h)}" role="img" ` +
      `aria-label="Elektroner i et metall med ${a > 0 ? `${state.field} felt mot høyre` : "feltet av"} og ${state.tau} tid mellom kollisjonene. Middelfarten langs feltet er ${a > 0 ? "negativ og stabil" : "null"}." ` +
      `style="display:block;user-select:none;-webkit-user-select:none">${g}</svg>`;
  }

  // ── animasjonen ──
  let raf = 0;
  let last = 0;
  let visible = false;
  function frame(now) {
    raf = 0;
    if (signal.aborted) return;
    const dt = Math.max(0, Math.min(0.05, (now - last) / 1000 || 0));
    last = now;
    t += dt;
    step(dt);
    render();
    if (visible && playing) raf = requestAnimationFrame(frame);
  }
  function start() {
    if (raf || !playing || !visible) return;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  }
  const io = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) start();
  }, { threshold: 0 });
  io.observe(stage);
  signal.addEventListener("abort", () => {
    io.disconnect();
    if (raf) cancelAnimationFrame(raf);
  }, { once: true });

  // Uten animasjon: kjør modellen et stykke fram så grafen har en historie å vise.
  if (!playing) for (let i = 0; i < 300; i++) { t += 0.03; step(0.03); }
  onResize(render);
  render();
  start();
}
