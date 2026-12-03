/**
 * Strøm i Fermi-kula, for TFY4220, modulen «Den frie elektrongassen».
 *
 * Til venstre (øverst på smal scene) et snitt gjennom k-rommet med de besatte tilstandene som prikker i
 * rader. Den stiplede sirkelen er Fermi-kula uten felt. Feltet E peker mot høyre, så kraften −eE flytter
 * k for hvert elektron mot venstre, alle like fort: ħ dk/dt = −eE. Kollisjonene flytter elektroner fra den
 * fremre kanten av kula til de tomme tilstandene bak, og kula som helhet følger ħ(d/dt + 1/τ)δk = −eE,
 * så den stopper ved forskyvningen δk = −eEτ/ħ. Elektronene utenfor den stiplede sirkelen er oransje, og
 * de tomme tilstandene innenfor den er skravert. En kollisjon er merket med en oransje ring der elektronet
 * forlater kula og en ring i aksentfargen der det kommer inn igjen.
 *
 * Til høyre (nederst) forskyvningen δk_x mot tiden, og den stiplede linja −eEτ/ħ. Leseren velger feltet
 * (av, svakt, sterkt) og τ (kort, lang), som i simuleringen «Elektronene i et felt». Forskyvningen er
 * overdrevet: i kobber er den rundt en milliarddel av k_F.
 *
 * Laget for PC: fra 600 px bredde står k-rommet og grafen side om side i høyden fra <Simulation height>.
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
const STACK_H = 580;
const R = 10.5; // radien i Fermi-kula, i radavstander
const ACC = { av: 0, svakt: 1.7, sterkt: 3.4 }; // eE/ħ i radavstander per sekund
const TAU = { kort: 0.55, lang: 1.1 }; // s
const WINDOW = 14; // s i grafen
const FLASH = 0.4; // s

export const usesMath = true;

export default function init({ stage, controls, getSize, onResize, signal, mathLabels, tex }) {
  const state = { field: "sterkt", tau: "kort" };
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let playing = !reduceMotion;
  let t = 0;
  let c = 0; // forskyvningen δk_x av kula, i radavstander
  // Radene: k_y = j, halvbredden w og elektronene med k_x i [c − w, c + w).
  const rows = [];
  for (let j = -Math.floor(R); j <= Math.floor(R); j++) {
    const w = Math.sqrt(R * R - j * j);
    const m = Math.max(1, Math.round(2 * w));
    const sp = (2 * w) / m;
    const xs = [];
    for (let i = 0; i < m; i++) xs.push(-w + sp * (i + 0.5));
    rows.push({ j, w, xs });
  }
  const flashes = []; // [t, x, y, ut]
  const hist = [];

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
    // Kula som helhet: dc/dt = −a − c/τ, løst eksakt over steget.
    const cInf = -a * tc;
    c = cInf + (c - cInf) * Math.exp(-dt / tc);
    for (const r of rows) {
      for (let i = 0; i < r.xs.length; i++) {
        let x = r.xs[i] - a * dt; // feltet flytter alle like fort
        if (x < c - r.w) {
          // Elektronet har passert fremre kant: en kollisjon flytter det til den tomme tilstanden bak.
          flashes.push([t, x, r.j, "ut"]);
          x += 2 * r.w;
          flashes.push([t, x, r.j, "inn"]);
        } else if (x >= c + r.w) {
          flashes.push([t, x, r.j, "ut"]);
          x -= 2 * r.w;
          flashes.push([t, x, r.j, "inn"]);
        }
        r.xs[i] = x;
      }
    }
    hist.push([t, c]);
    while (hist.length && hist[0][0] < t - WINDOW) hist.shift();
    while (flashes.length && flashes[0][0] < t - FLASH) flashes.shift();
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
    let cx, cy, u, gx0, gx1, gTop, gBot;
    if (wide) {
      const side = Math.min(h - 40, w * 0.5);
      u = side / (2 * R * 1.42); // px per radavstand
      cx = 14 + side / 2 + R * 0.35 * u;
      cy = 26 + side / 2;
      gx0 = 14 + side + 74;
      gx1 = w - 16;
      gTop = 40;
      gBot = h - 40;
    } else {
      const side = Math.min(w - 16, 300);
      u = side / (2 * R * 1.42);
      cx = w / 2 + R * 0.14 * u;
      cy = 30 + side / 2;
      gx0 = 40;
      gx1 = w - 12;
      gTop = 30 + side + 44;
      gBot = h - 34;
    }
    const a = ACC[state.field];
    const KX = (x) => cx + x * u;
    const KY = (j) => cy - j * u;
    const rDot = Math.max(1.8, u * 0.3);

    // Tomme tilstander: innenfor den stiplede sirkelen, utenfor kula slik den står nå.
    const id = `fs${Math.round(w)}`;
    g += `<defs><pattern id="${id}-h" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="6" style="stroke:var(--orange);stroke-width:2"/></pattern>`;
    g += `<mask id="${id}-m"><circle cx="${P(KX(0))}" cy="${P(cy)}" r="${P(R * u)}" fill="white"/><circle cx="${P(KX(c))}" cy="${P(cy)}" r="${P(R * u)}" fill="black"/></mask></defs>`;
    g += `<rect x="${P(KX(-R) - 2)}" y="${P(cy - R * u - 2)}" width="${P(2 * R * u + 4)}" height="${P(2 * R * u + 4)}" mask="url(#${id}-m)" style="fill:url(#${id}-h)"/>`;
    // Akser.
    const ext = Math.min(R * 1.32 * u, w - KX(0) - 6, KX(0) - 6);
    g += `<line x1="${P(KX(0) - ext)}" y1="${P(cy)}" x2="${P(KX(0) + ext)}" y2="${P(cy)}" style="stroke:var(--muted);stroke-width:0.8;opacity:0.5"/>`;
    g += `<line x1="${P(KX(0))}" y1="${P(cy - ext)}" x2="${P(KX(0))}" y2="${P(cy + ext)}" style="stroke:var(--muted);stroke-width:0.8;opacity:0.5"/>`;
    math(KX(0) + ext, cy - 6, "k_x", "var(--muted)", "end");
    math(KX(0) + 6, cy - ext + 8, "k_y", "var(--muted)", "start");
    // Elektronene.
    for (const r of rows) {
      for (const x of r.xs) {
        const out = Math.hypot(x, r.j) > R + 0.02;
        g += `<circle cx="${P(KX(x))}" cy="${P(KY(r.j))}" r="${P(rDot)}" style="fill:${out ? "var(--orange)" : "var(--accent)"}"/>`;
      }
    }
    for (const [tf, x, j, kind] of flashes) {
      const q = (t - tf) / FLASH;
      g += `<circle cx="${P(KX(x))}" cy="${P(KY(j))}" r="${P(rDot + 2 + 5 * q)}" style="fill:none;stroke:${kind === "ut" ? "var(--orange)" : "var(--accent)"};stroke-width:1.6;opacity:${(1 - q).toFixed(2)}"/>`;
    }
    // Kula uten felt.
    g += `<circle cx="${P(KX(0))}" cy="${P(cy)}" r="${P(R * u)}" style="fill:none;stroke:var(--fg);stroke-width:1.4;stroke-dasharray:5 4"/>`;
    const an = -Math.PI / 4;
    math(KX(0) + R * u * Math.cos(an) + 6, cy + R * u * Math.sin(an) - 6, "k_F", "var(--fg)", "start");
    // Forskyvningen.
    if (Math.abs(c) * u > 10) {
      const x1 = KX(c);
      const y0 = cy + R * u + 14;
      g += `<path d="M${P(KX(0))} ${P(y0)}H${P(x1 + (c < 0 ? 6 : -6))}" style="stroke:var(--fg);stroke-width:1.5"/>`;
      g += `<path d="M${P(x1)} ${P(y0)}l${c < 0 ? 8 : -8} -4v8z" style="fill:var(--fg)"/>`;
      g += `<line x1="${P(KX(0))}" y1="${P(y0 - 5)}" x2="${P(KX(0))}" y2="${P(y0 + 5)}" style="stroke:var(--fg);stroke-width:1.2"/>`;
      math((KX(0) + x1) / 2, y0 + 17, "\\delta k");
    }
    // Feltet.
    if (a > 0) {
      const ax = KX(0) - R * u * 0.55;
      const ay = cy - R * u - 18;
      g += `<path d="M${P(ax - 30)} ${P(ay)}H${P(ax + 26)}" style="stroke:var(--fg);stroke-width:${a > 2 ? 2.2 : 1.4}"/>`;
      g += `<path d="M${P(ax + 32)} ${P(ay)}l-9 -4.5v9z" style="fill:var(--fg)"/>`;
      math(ax - 38, ay + 4, "E", "var(--fg)", "end");
    }

    // ── δk_x mot tiden ──
    const vMin = -1.35 * ACC.sterkt * TAU.lang;
    const vMax = 0.3 * ACC.sterkt * TAU.lang;
    const Y = (v) => gTop + ((vMax - v) / (vMax - vMin)) * (gBot - gTop);
    const X = (tt) => gx1 - ((t - tt) / WINDOW) * (gx1 - gx0);
    g += `<line x1="${P(gx0)}" y1="${P(gTop - 8)}" x2="${P(gx0)}" y2="${P(gBot)}" style="stroke:var(--border-strong);stroke-width:1"/>`;
    g += `<line x1="${P(gx0)}" y1="${P(gBot)}" x2="${P(gx1)}" y2="${P(gBot)}" style="stroke:var(--border-strong);stroke-width:1"/>`;
    g += `<line x1="${P(gx0)}" y1="${P(Y(0))}" x2="${P(gx1)}" y2="${P(Y(0))}" style="stroke:var(--muted);stroke-width:1"/>`;
    g += `<text x="${P(gx0 - 6)}" y="${P(Y(0) + 4)}" text-anchor="end" style="${TXT()};fill:var(--muted)">0</text>`;
    math(gx0, gTop - 14, "\\delta k_x", "var(--fg)", "start");
    g += `<text x="${P(gx1)}" y="${P(gBot + 17)}" text-anchor="end" style="${TXT()};fill:var(--muted)">tid</text>`;
    const cInf = -a * TAU[state.tau];
    if (a > 0) {
      g += `<line x1="${P(gx0)}" y1="${P(Y(cInf))}" x2="${P(gx1)}" y2="${P(Y(cInf))}" style="stroke:var(--fg);stroke-width:1.3;stroke-dasharray:6 4"/>`;
      math(gx1 - 4, Y(cInf) + 18, "-eE\\tau/\\hbar", "var(--fg)", "end");
    }
    let pv = "";
    for (let i = 0; i < hist.length; i++) pv += `${i ? "L" : "M"}${P(X(hist[i][0]))} ${P(Y(hist[i][1]))}`;
    if (pv) g += `<path d="${pv}" style="fill:none;stroke:var(--accent);stroke-width:2"/>`;

    stage.innerHTML =
      `<svg width="100%" height="100%" viewBox="0 0 ${P(w)} ${P(h)}" role="img" ` +
      `aria-label="Fermi-kula i et felt: ${a > 0 ? `${state.field} felt mot høyre, og kula er forskjøvet mot venstre` : "feltet er av, og kula ligger midt i"}. Kollisjonene skjer i kanten av kula." ` +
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

  if (!playing) for (let i = 0; i < 300; i++) { t += 0.03; step(0.03); }
  onResize(render);
  render();
  start();
}
