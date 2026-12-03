/**
 * Fulle og halvfulle bånd, for TFY4220, modulen «Energibånd».
 *
 * En endimensjonal krystall med N = 10 celler og periodiske grensebetingelser, så hvert bånd har ti
 * tillatte k i første Brillouin-sone. Båndene er de to laveste fra sentralligningen med U(x) = 2U₁ cos(gx) + 2U₂ cos(2gx),
 * U₁ = −1,0 eV og U₂ = −0,6 eV, a = 3 Å (samme modell som «Elektronbølgen i gitteret»). Hver prikk er én k med to
 * elektroner, ett med hver spinnretning, og pilen over prikken er farten v = (1/ħ) dε/dk.
 *
 * Til venstre (øverst på smal scene): båndene i redusert soneskjema med de ti tillatte k som ringer.
 * Til høyre (nederst): krystallen, ti ioner med en pil for de periodiske grensebetingelsene, feltet E
 * og strømmen j, med lengde etter summen av farten til elektronene.
 *
 * Med feltet på flytter alle elektronene seg mot −k like fort (ħ dk/dt = −eE). Et elektron som går ut av
 * sonen ved −π/a, kommer inn ved π/a, som er samme tilstand. I et delvis fylt bånd følger de fylte
 * tilstandene en bue med midtpunkt c, som slapper av mot likevekt med tiden τ: dc/dt = −A − (c − c₀)/τ.
 * Elektroner som havner utenfor buen, kolliderer og hopper til den tomme enden (et blink). I et fullt bånd
 * er det ingen tomme tilstander å hoppe til.
 *
 * Laget for PC: fra 600 px bredde står båndene og krystallen side om side i høyden fra
 * <Simulation height>. Smalere scener stabler dem og setter scenen til STACK_H.
 *
 * Kontrakt: default-eksporter init(api), api = { stage, controls, getSize, onResize, signal }.
 */
import { choiceRow } from "./_controls.js";

const HB2M = 3.81; // ħ²/2m i eV Å²
const A_LAT = 3; // Å
const G1 = (2 * Math.PI) / A_LAT;
const KB = Math.PI / A_LAT;
const U = -1.0; // eV, U₁
const U2 = -0.6; // eV, U₂, runder av toppen av bånd 2 ved k = 0
const N = 10; // et partall der N/2 er odde, så et halvfullt bånd kan fylles symmetrisk om likevekten
const DK = (2 * KB) / N; // avstanden mellom de tillatte k
const RATE = 0.35 * KB; // |dk/dt| med feltet på, per sekund
const TAU = 0.8; // s
const E_HI = 18.5;
const E_LO = -1.2;
const WIDE = 600;
const STACK_H = 560;

const HALO = "paint-order:stroke;stroke:var(--canvas-bg);stroke-width:4px;stroke-linejoin:round";
const P = (x) => x.toFixed(1);
const TXT = (fill = "var(--fg)") => `font-family:var(--font-mono);font-size:var(--text-xs);fill:${fill};${HALO}`;

/** De to laveste båndene ved k, fra sentralligningen med elleve planbølger. */
function bandsAt(k) {
  const M = 5;
  const n = 2 * M + 1;
  const H = Array.from({ length: n }, () => new Array(n).fill(0));
  for (let i = 0; i < n; i++) {
    const q = k + (i - M) * G1;
    H[i][i] = HB2M * q * q;
    if (i + 1 < n) H[i][i + 1] = H[i + 1][i] = U;
    if (i + 2 < n) H[i][i + 2] = H[i + 2][i] = U2;
  }
  // syklisk Jacobi, bare egenverdiene
  const a = H;
  for (let sweep = 0; sweep < 60; sweep++) {
    let off = 0;
    for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) off += a[p][q] * a[p][q];
    if (off < 1e-22) break;
    for (let p = 0; p < n; p++) {
      for (let q = p + 1; q < n; q++) {
        if (Math.abs(a[p][q]) < 1e-14) continue;
        const th = (a[q][q] - a[p][p]) / (2 * a[p][q]);
        const t = Math.sign(th || 1) / (Math.abs(th) + Math.sqrt(th * th + 1));
        const c = 1 / Math.sqrt(t * t + 1);
        const s = t * c;
        for (let r = 0; r < n; r++) {
          const arp = a[r][p];
          const arq = a[r][q];
          a[r][p] = c * arp - s * arq;
          a[r][q] = s * arp + c * arq;
        }
        for (let r = 0; r < n; r++) {
          const apr = a[p][r];
          const aqr = a[q][r];
          a[p][r] = c * apr - s * aqr;
          a[q][r] = s * apr + c * aqr;
        }
      }
    }
  }
  const vals = a.map((r, i) => r[i]).sort((x, y) => x - y);
  return [vals[0], vals[1]];
}
// tabell over båndene i første sone, for tegning og fart
const NT = 400;
const TAB = [];
for (let i = 0; i <= NT; i++) {
  const k = -KB + (2 * KB * i) / NT;
  TAB.push(bandsAt(Math.max(-KB + 1e-7, Math.min(KB - 1e-7, k))));
}
const wrap = (k) => {
  let q = (k + KB) % (2 * KB);
  if (q < 0) q += 2 * KB;
  return q - KB;
};
function eps(k, b) {
  const u = ((wrap(k) + KB) / (2 * KB)) * NT;
  const i = Math.max(0, Math.min(NT - 1, Math.floor(u)));
  const t = u - i;
  return TAB[i][b] * (1 - t) + TAB[i + 1][b] * t;
}
/** Farten (1/ħ) dε/dk i vilkårlige enheter (bare fortegn og forhold brukes). */
const vel = (k, b) => (eps(k + 1e-3 * KB, b) - eps(k - 1e-3 * KB, b)) / (2e-3 * KB);
const VMAX = (() => {
  let m = 0;
  for (let i = 0; i <= 200; i++) {
    const k = -KB + (2 * KB * i) / 200;
    m = Math.max(m, Math.abs(vel(k, 0)), Math.abs(vel(k, 1)));
  }
  return m;
})();

let measureCtx = null;
/** Bredden av ord i SVG-teksten (--font-mono i --text-xs), målt med et lerret. */
function wordWidth(t) {
  const cs = getComputedStyle(document.documentElement);
  measureCtx ??= document.createElement("canvas").getContext("2d");
  measureCtx.font = `${0.72 * (parseFloat(cs.fontSize) || 16)}px ${cs.getPropertyValue("--font-mono").trim() || "monospace"}`;
  return measureCtx.measureText(t).width;
}

export const usesMath = true;

export default function init({ stage, controls, getSize, onResize, signal, mathLabels }) {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const state = { per: "1", field: "paa" };
  let playing = !reduceMotion;
  let t = 0;
  // bands[b] = { full, c, c0, w, ks: [k …] } for elektronene i bånd b
  let bands = [];
  const flashes = []; // [tid, k, bånd]

  function setup() {
    const nE = Number(state.per) * N; // elektroner
    const nK = nE / 2; // fylte k
    bands = [];
    for (let b = 0; b < 2; b++) {
      const here = Math.max(0, Math.min(N, nK - b * N));
      if (here === 0) continue;
      const full = here === N;
      const c0 = b === 0 ? 0 : KB; // laveste energi: midt i sonen for bånd 1, ved kanten for bånd 2
      const w = (here * DK) / 2;
      const ks = [];
      if (full) for (let i = 0; i < N; i++) ks.push(-KB + DK * (i + 1));
      else for (let j = -(here - 1) / 2; j <= (here - 1) / 2; j++) ks.push(c0 + DK * j);
      bands.push({ b, full, c: c0, c0, w, ks: ks.map(wrap) });
    }
    flashes.length = 0;
  }
  setup();

  // ── kontroller ──
  const per = choiceRow({
    ariaLabel: "Valenselektroner per primitiv celle",
    label: "Elektroner per celle",
    items: [{ value: "1", label: "1" }, { value: "2", label: "2" }, { value: "3", label: "3" }],
    onPick: (v) => {
      state.per = v;
      per.sync(v);
      setup();
      render();
    },
    signal,
  });
  per.sync(state.per);
  per.el.style.flexBasis = "auto";
  const field = choiceRow({
    ariaLabel: "Det elektriske feltet",
    label: "Feltet",
    items: [{ value: "av", label: "Av" }, { value: "paa", label: "På" }],
    onPick: (v) => {
      state.field = v;
      field.sync(v);
      render();
    },
    signal,
  });
  field.sync(state.field);
  field.el.style.flexBasis = "auto";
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
  controls.append(per.el, field.el, playBtn);

  function step(dt) {
    const a = state.field === "paa" ? RATE : 0;
    for (const B of bands) {
      B.ks = B.ks.map((k) => wrap(k - a * dt));
      if (B.full) continue;
      // midtpunktet slapper av mot c₀ (målt langs kortest vei rundt sonen)
      const d = wrap(B.c - B.c0);
      const cInf = -a * TAU;
      const dNew = cInf + (d - cInf) * Math.exp(-dt / TAU);
      B.c = wrap(B.c0 + dNew);
      // elektroner utenfor buen kolliderer og hopper til den tomme enden
      B.ks = B.ks.map((k) => {
        const r = wrap(k - B.c);
        if (r < -B.w - 1e-9) {
          flashes.push([t, k, B.b], [t, wrap(k + 2 * B.w), B.b]);
          return wrap(k + 2 * B.w);
        }
        if (r >= B.w + 1e-9) {
          flashes.push([t, k, B.b], [t, wrap(k - 2 * B.w), B.b]);
          return wrap(k - 2 * B.w);
        }
        return k;
      });
    }
    while (flashes.length && t - flashes[0][0] > 0.35) flashes.shift();
  }

  function render() {
    const { w, h: hDesk } = getSize();
    const wide = w >= WIDE;
    const h = wide ? hDesk : STACK_H;
    if (stage.style.height !== `${h}px`) stage.style.height = stage.style.minHeight = `${h}px`;
    if (w < 200 || h < 300) return;
    let g = "";
    mathLabels.clear();
    // KaTeX-etiketter; y er grunnlinjen en SVG-tekst ville hatt, midten av etiketten ligger 4 px over.
    const math = (x, y, src, color = "var(--fg)", anchor = "start", size = 12) =>
      mathLabels.add(x, y - 4, src, { color, anchor, size, halo: true });
    // Ord i SVG og symboler i KaTeX etter hverandre.
    const seq = (x, y, parts, color = "var(--fg)", anchor = "start") => {
      const wOf = (p) => (p.m ? mathLabels.width(p.m, 12) : wordWidth(p.t));
      const total = parts.reduce((s, p) => s + wOf(p), 0);
      let xx = anchor === "middle" ? x - total / 2 : anchor === "end" ? x - total : x;
      for (const p of parts) {
        if (p.m) math(xx, y, p.m, color);
        else g += `<text x="${P(xx)}" y="${P(y)}" style="${TXT(color)}">${p.t.replace(/ /g, "\u00a0")}</text>`;
        xx += wOf(p);
      }
    };

    // ── oppsett ──
    let bx0, bx1, bTop, bBot, cx0, cx1, cTop, cBot;
    if (wide) {
      bx0 = 50;
      bx1 = Math.round(w * 0.6);
      bTop = 24;
      bBot = h - 42;
      cx0 = bx1 + 40;
      cx1 = w - 14;
      cTop = 30;
      cBot = h - 30;
    } else {
      bx0 = 46;
      bx1 = w - 12;
      bTop = 24;
      bBot = 330;
      cx0 = 12;
      cx1 = w - 12;
      cTop = 380;
      cBot = h - 12;
    }
    const KX = (k) => bx0 + ((k + KB) / (2 * KB)) * (bx1 - bx0);
    const EY = (e) => bBot - ((e - E_LO) / (E_HI - E_LO)) * (bBot - bTop);

    // ── båndene ──
    g += `<rect x="${P(bx0)}" y="${P(EY(TAB[NT][1]) - 0)}" width="${P(bx1 - bx0)}" height="${P(EY(TAB[NT][0]) - EY(TAB[NT][1]))}" style="fill:var(--orange);fill-opacity:0.18"/>`;
    g += `<line x1="${P(bx0)}" y1="${P(bBot)}" x2="${P(bx1)}" y2="${P(bBot)}" style="stroke:var(--border-strong);stroke-width:1"/>`;
    g += `<line x1="${P(bx0)}" y1="${P(bTop)}" x2="${P(bx0)}" y2="${P(bBot)}" style="stroke:var(--border-strong);stroke-width:1"/>`;
    for (const [q, tx] of [[-1, "-\\pi/a"], [0, "0"], [1, "\\pi/a"]]) {
      const x = KX(q * KB);
      g += `<line x1="${P(x)}" y1="${P(bBot)}" x2="${P(x)}" y2="${P(bBot + 4)}" style="stroke:var(--border-strong);stroke-width:1"/>`;
      if (q !== 0) g += `<line x1="${P(x)}" y1="${P(bTop)}" x2="${P(x)}" y2="${P(bBot)}" style="stroke:var(--border);stroke-width:1;stroke-dasharray:3 4"/>`;
      math(Math.min(w - 2 - mathLabels.width(tx, 12) / 2, x), bBot + 18, tx, "var(--muted)", "middle");
    }
    math(bx1, bBot + 35, "k", "var(--muted)", "end");
    for (let e = 0; e <= 15; e += 5) {
      g += `<line x1="${P(bx0 - 4)}" y1="${P(EY(e))}" x2="${P(bx0)}" y2="${P(EY(e))}" style="stroke:var(--border-strong);stroke-width:1"/>`;
      g += `<text x="${P(bx0 - 7)}" y="${P(EY(e) + 4)}" text-anchor="end" style="${TXT("var(--muted)")}">${e}</text>`;
    }
    math(4, bTop - 10, "\\varepsilon\\;(\\mathrm{eV})", "var(--muted)");
    for (let b = 0; b < 2; b++) {
      let pb = "";
      for (let i = 0; i <= NT; i++) pb += `${i ? "L" : "M"}${P(KX(-KB + (2 * KB * i) / NT))} ${P(EY(TAB[i][b]))}`;
      g += `<path d="${pb}" style="fill:none;stroke:var(--fg);stroke-width:1.8"/>`;
      g += `<text x="${P(KX(-0.62 * KB))}" y="${P(EY(eps(-0.62 * KB, b)) + (b ? -12 : 22))}" text-anchor="middle" style="${TXT()}">bånd ${b + 1}</text>`;
    }
    // de tillatte k som ringer
    const rS = 4.5;
    for (let b = 0; b < 2; b++) {
      for (let i = 0; i < N; i++) {
        const k = -KB + DK * (i + 1);
        g += `<circle cx="${P(KX(k))}" cy="${P(EY(eps(k, b)))}" r="${rS}" style="fill:none;stroke:var(--muted);stroke-width:1;stroke-opacity:0.7"/>`;
      }
    }
    // blinkene
    for (const [tf, k, b] of flashes) {
      const age = (t - tf) / 0.35;
      g += `<circle cx="${P(KX(k))}" cy="${P(EY(eps(k, b)))}" r="${P(6 + 10 * age)}" style="fill:none;stroke:var(--orange);stroke-width:2;stroke-opacity:${(1 - age).toFixed(2)}"/>`;
    }
    // elektronene med fart
    let vSum = 0;
    const arrowPx = (bx1 - bx0) * 0.09;
    for (const B of bands) {
      for (const k of B.ks) {
        const x = KX(k);
        const y = EY(eps(k, B.b));
        const v = vel(k, B.b) / VMAX;
        vSum += v;
        g += `<circle cx="${P(x)}" cy="${P(y)}" r="${rS + 1}" style="fill:var(--accent);stroke:var(--canvas-bg);stroke-width:1.2"/>`;
        const L = v * arrowPx;
        if (Math.abs(L) > 1.5) {
          const ya = y - 11;
          const s = Math.sign(L);
          g += `<path d="M${P(x)} ${P(ya)}H${P(x + L)}M${P(x + L)} ${P(ya)}l${P(-4 * s)} -3M${P(x + L)} ${P(ya)}l${P(-4 * s)} 3" style="fill:none;stroke:var(--accent);stroke-width:1.5;stroke-linecap:round"/>`;
        }
      }
    }

    // ── krystallen ──
    const cw = (cx1 - cx0) / (N + 0.5);
    const yI = (cTop + cBot) / 2;
    g += `<line x1="${P(cx0)}" y1="${P(yI)}" x2="${P(cx1)}" y2="${P(yI)}" style="stroke:var(--border-strong);stroke-width:1"/>`;
    for (let i = 0; i < N; i++) {
      const x = cx0 + cw * (i + 0.75);
      g += `<circle cx="${P(x)}" cy="${P(yI)}" r="${P(Math.min(6, cw * 0.32))}" style="fill:var(--fg);fill-opacity:0.85"/>`;
    }
    // periodisk: en bue fra høyre ende tilbake til venstre
    const yL = yI + 26;
    g += `<path d="M${P(cx1 - 4)} ${P(yI + 8)}Q${P(cx1)} ${P(yL)} ${P(cx1 - 20)} ${P(yL)}H${P(cx0 + 20)}Q${P(cx0)} ${P(yL)} ${P(cx0 + 4)} ${P(yI + 8)}" style="fill:none;stroke:var(--muted);stroke-width:1;stroke-dasharray:3 3"/>`;
    g += `<path d="M${P(cx0 + 4)} ${P(yI + 8)}l-2 7M${P(cx0 + 4)} ${P(yI + 8)}l6 4" style="fill:none;stroke:var(--muted);stroke-width:1"/>`;
    seq((cx0 + cx1) / 2, yL + 15, [{ m: `N = ${N}` }, { t: " celler, periodisk" }], "var(--muted)", "middle");
    // feltet
    const xm = (cx0 + cx1) / 2;
    const yE = yI - 50;
    if (state.field === "paa") {
      g += `<path d="M${P(xm - 50)} ${P(yE)}H${P(xm + 50)}M${P(xm + 50)} ${P(yE)}l-8 -5M${P(xm + 50)} ${P(yE)}l-8 5" style="fill:none;stroke:var(--fg);stroke-width:2"/>`;
      seq(xm, yE - 9, [{ t: "feltet " }, { m: "\\vec E" }], "var(--fg)", "middle");
    } else {
      g += `<text x="${P(xm)}" y="${P(yE + 4)}" text-anchor="middle" style="${TXT("var(--muted)")}">ikke noe felt</text>`;
    }
    // strømmen: j = −e Σ v, så den peker mot summen av farten med motsatt fortegn
    const jRel = -vSum / N; // per celle
    const yJ = yI + 70;
    const Lj = Math.max(-1, Math.min(1, jRel / 0.3)) * (cx1 - cx0) * 0.45;
    if (Math.abs(Lj) > 3) {
      const s = Math.sign(Lj);
      g += `<path d="M${P(xm - Lj / 2)} ${P(yJ)}H${P(xm + Lj / 2)}M${P(xm + Lj / 2)} ${P(yJ)}l${P(-9 * s)} -6M${P(xm + Lj / 2)} ${P(yJ)}l${P(-9 * s)} 6" style="fill:none;stroke:var(--fg);stroke-width:3;stroke-linecap:round"/>`;
      seq(xm, yJ + 20, [{ t: "strømmen " }, { m: "j" }], "var(--fg)", "middle");
    } else {
      g += `<text x="${P(xm)}" y="${P(yJ + 4)}" text-anchor="middle" style="${TXT("var(--muted)")}">ingen strøm</text>`;
    }

    const nE = Number(state.per);
    stage.innerHTML =
      `<svg width="100%" height="100%" viewBox="0 0 ${P(w)} ${P(h)}" role="img" ` +
      `aria-label="${nE} valenselektron${nE > 1 ? "er" : ""} per celle i en krystall med ${N} celler. ${bands.map((B) => `Bånd ${B.b + 1} er ${B.full ? "fullt" : "halvfullt"}.`).join(" ")} ${Math.abs(Lj) > 3 ? "Det går en strøm." : "Det går ingen strøm."}" ` +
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

  if (!playing) for (let i = 0; i < 200; i++) { t += 0.03; step(0.03); }
  onResize(render);
  render();
  start();
}
