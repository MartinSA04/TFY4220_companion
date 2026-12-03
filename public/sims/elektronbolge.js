/**
 * Elektronbølgen i gitteret, for TFY4220, modulen «Energibånd».
 *
 * Et elektron i en endimensjonal krystall med gitterkonstant a = 3 Å og potensialet
 * U(x) = 2U₁ cos(gx) + 2U₂ cos(2gx), g = 2π/a, med U₁, U₂ ≤ 0 så brønnene ligger ved ionene i x = na.
 * Tilstandene finnes ved å løse sentralligningen eksakt i en basis av elleve planbølger
 * e^{i(k + mg)x}, m = −5 … 5:
 *
 *   ε C_m = λ_{k+mg} C_m + U₁ (C_{m−1} + C_{m+1}) + U₂ (C_{m−2} + C_{m+2}),   λ_k = ħ²k²/2m.
 *
 * Krystallen (til venstre, øverst på smal scene): bølgen Re[ψ(x) e^{−iφ(t)}] som en linje inne i
 * omhyllingskurven ±|ψ(x)|, normert så en planbølge har |ψ| = 1; ionene på aksen; U(x) under, med
 * middelverdien ⟨U⟩ av potensialet der elektronet er (stiplet) og middelverdien av U (null, tynn linje).
 * Fasen φ går rundt med fast fart, så en løpende bølge vandrer og en stående bølge svinger på stedet.
 *
 * Båndene (til høyre, nederst): ε(k) i utvidet soneskjema fra −2,25π/a til 2,25π/a, i redusert
 * soneskjema i første Brillouin-sone, eller i periodisk soneskjema, der den samme tilstanden også merkes
 * med åpne ringer ved k + G. Den frie parabelen er stiplet, gapene er oransje striper merket
 * med bredden. Den valgte tilstanden er en fylt prikk som kan dras langs båndene.
 *
 * Glidebryteren for k går over utvidet k fra −2π/a til 2π/a og har to stopp ved hver sonegrense, ett
 * på hver side av gapet, så toppen av bånd 1 og bunnen av bånd 2 kan velges hver for seg.
 *
 * Laget for PC: fra 600 px bredde står krystallen og båndene side om side i høyden fra
 * <Simulation height>. Smalere scener stabler dem og setter scenen til STACK_H.
 *
 * Kontrakt: default-eksporter init(api), api = { stage, controls, getSize, onResize, signal }.
 */
import { choiceRow, fmt } from "./_controls.js";

const HB2M = 3.81; // ħ²/2m i eV Å²
const A = 3; // Å
const G1 = (2 * Math.PI) / A;
const KB = Math.PI / A; // sonegrensen
const lam = (k) => HB2M * k * k;
const M = 5;
const NB = 2 * M + 1;
const DELTA = 1e-6 * KB;
const U_MAX = 1.5;
const E_LO = -2.5;
const E_HI = 21.5;
const WIDE = 600;
const STACK_H = 640;
const CELLS = 2.5; // halvbredden av krystallen, i gitterkonstanter
const K_EXT = 2.25; // utvidet soneskjema går fra −K_EXT til K_EXT, i π/a

const HALO = "paint-order:stroke;stroke:var(--canvas-bg);stroke-width:4px;stroke-linejoin:round";
const P = (x) => x.toFixed(1);
const TXT = (fill = "var(--fg)") => `font-family:var(--font-mono);font-size:var(--text-xs);fill:${fill};${HALO}`;
const SUB = (s) => `<tspan baseline-shift="sub" font-size="75%">${s}</tspan>`;

/** Egenverdier (stigende) og egenvektorer (kolonner) til en symmetrisk matrise, syklisk Jacobi. */
function eigen(H) {
  const n = H.length;
  const a = H.map((r) => r.slice());
  const v = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)));
  for (let sweep = 0; sweep < 60; sweep++) {
    let off = 0;
    for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) off += a[p][q] * a[p][q];
    if (off < 1e-24) break;
    for (let p = 0; p < n; p++) {
      for (let q = p + 1; q < n; q++) {
        if (Math.abs(a[p][q]) < 1e-15) continue;
        const theta = (a[q][q] - a[p][p]) / (2 * a[p][q]);
        const t = Math.sign(theta || 1) / (Math.abs(theta) + Math.sqrt(theta * theta + 1));
        const c = 1 / Math.sqrt(t * t + 1);
        const s = t * c;
        for (let k = 0; k < n; k++) {
          const akp = a[k][p];
          const akq = a[k][q];
          a[k][p] = c * akp - s * akq;
          a[k][q] = s * akp + c * akq;
        }
        for (let k = 0; k < n; k++) {
          const apk = a[p][k];
          const aqk = a[q][k];
          a[p][k] = c * apk - s * aqk;
          a[q][k] = s * apk + c * aqk;
        }
        for (let k = 0; k < n; k++) {
          const vkp = v[k][p];
          const vkq = v[k][q];
          v[k][p] = c * vkp - s * vkq;
          v[k][q] = s * vkp + c * vkq;
        }
      }
    }
  }
  const idx = Array.from({ length: n }, (_, i) => i).sort((i, j) => a[i][i] - a[j][j]);
  return { vals: idx.map((i) => a[i][i]), vecs: idx.map((i) => v.map((r) => r[i])) };
}

/** Bånd og tilstander ved redusert k for potensialet (U₁, U₂), begge ≤ 0. */
function solve(k, u1, u2) {
  const H = Array.from({ length: NB }, () => new Array(NB).fill(0));
  for (let i = 0; i < NB; i++) {
    H[i][i] = lam(k + (i - M) * G1);
    if (i + 1 < NB) H[i][i + 1] = H[i + 1][i] = u1;
    if (i + 2 < NB) H[i][i + 2] = H[i + 2][i] = u2;
  }
  return eigen(H);
}

/** Utvidet k → (bånd n, redusert k). Stoppene ligger DELTA innenfor sonen de hører til. */
function fold(kx) {
  const n = Math.max(1, Math.ceil(Math.abs(kx) / KB - 1e-9));
  const G = Math.round(kx / G1) * G1;
  let kr = kx - G;
  if (kr > KB) kr -= G1;
  if (kr < -KB) kr += G1;
  return { n, kr };
}

export const usesMath = true;

export default function init({ stage, controls, getSize, onResize, signal, mathLabels, tex }) {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const state = { kx: 0.55 * KB, u1: 0.8, u2: 0, view: "utvidet" };
  let playing = !reduceMotion;
  let phi = 0;
  let dragged = false;

  // ── glidebryteren for k: posisjonene og stoppene ──
  // Bitene mellom sonegrensene, i π/a. Hver bit har et stopp DELTA inne på begge ender.
  const PER = 100; // posisjoner per π/a
  const KPOS = [];
  for (const [lo, hi] of [[-K_EXT, -2], [-2, -1], [-1, 1], [1, 2], [2, K_EXT]]) {
    const n = Math.round((hi - lo) * PER);
    for (let i = 0; i <= n; i++) {
      let kx = (lo + ((hi - lo) * i) / n) * KB;
      if (i === 0 && lo !== -K_EXT) kx += DELTA;
      if (i === n && hi !== K_EXT) kx -= DELTA;
      KPOS.push(kx);
    }
  }
  const nearestPos = (kx) => {
    let best = 0;
    for (let i = 1; i < KPOS.length; i++) if (Math.abs(KPOS[i] - kx) < Math.abs(KPOS[best] - kx)) best = i;
    return best;
  };

  const slider = (nameTex, aria, min, max, step, value, onInput, basis = 90) => {
    const label = document.createElement("label");
    label.style.flex = `1 1 ${basis}px`;
    label.style.minWidth = `${basis}px`;
    const name = document.createElement("span");
    name.innerHTML = tex(nameTex);
    label.append(name, " ");
    const out = document.createElement("output");
    const input = document.createElement("input");
    input.type = "range";
    input.min = String(min);
    input.max = String(max);
    input.step = String(step);
    input.value = String(value);
    input.setAttribute("aria-label", aria);
    input.style.width = "100%";
    input.addEventListener("input", () => onInput(Number(input.value)), { signal });
    label.append(out, input);
    return { label, out, input };
  };

  const kS = slider("k", "Bølgevektoren k i utvidet soneskjema", 0, KPOS.length - 1, 1, nearestPos(state.kx), (v) => {
    state.kx = KPOS[v];
    dragged = true;
    syncK();
    render();
  }, 100);
  const kText = (kx) => {
    const q = kx / KB;
    const r = Math.round(q * 100) / 100;
    return `${fmt(Math.abs(r) < 0.005 ? 0 : r, 2)} π/a`;
  };
  const kTex = (kx) => {
    const q = kx / KB;
    const r = Math.round(q * 100) / 100;
    return `${fmt(Math.abs(r) < 0.005 ? 0 : r, 2).replace(",", "{,}").replace("−", "-")}\\,\\pi/a`;
  };
  const syncK = () => {
    kS.out.innerHTML = tex(kTex(state.kx));
    kS.input.value = String(nearestPos(state.kx));
  };
  const u1S = slider("|U_1|", "Fourier-komponenten |U₁| av potensialet i eV", 0, U_MAX, 0.05, state.u1, (v) => {
    state.u1 = v;
    syncU();
    recompute();
    render();
  });
  const u2S = slider("|U_2|", "Fourier-komponenten |U₂| av potensialet i eV", 0, U_MAX, 0.05, state.u2, (v) => {
    state.u2 = v;
    syncU();
    recompute();
    render();
  });
  const syncU = () => {
    u1S.out.textContent = `${fmt(state.u1, 2)} eV`;
    u2S.out.textContent = `${fmt(state.u2, 2)} eV`;
  };
  const view = choiceRow({
    ariaLabel: "Soneskjema",
    items: [{ value: "utvidet", label: "Utvidet" }, { value: "redusert", label: "Redusert" }, { value: "periodisk", label: "Periodisk" }],
    onPick: (v) => {
      state.view = v;
      view.sync(v);
      render();
    },
    signal,
  });
  view.sync(state.view);
  view.el.style.flexBasis = "auto";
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
  controls.append(kS.label, u1S.label, u2S.label, view.el, playBtn);
  syncK();
  syncU();

  // ── båndene på et gitter i redusert k ──
  const NK = 240;
  let bands = []; // bands[i] = { k, vals }
  function recompute() {
    bands = [];
    for (let i = 0; i <= NK; i++) {
      let k = -KB + (2 * KB * i) / NK;
      if (i === 0) k += DELTA;
      if (i === NK) k -= DELTA;
      const { vals } = solve(k, -state.u1, -state.u2);
      bands.push({ k, vals });
    }
  }
  recompute();
  const bandAt = (kr, n) => solve(kr, -state.u1, -state.u2).vals[n - 1];

  /** Tilstanden for valgt utvidet k: energi, koeffisienter og redusert k. */
  function current() {
    const { n, kr } = fold(state.kx);
    if (state.u1 < 1e-9 && state.u2 < 1e-9) {
      // Uten potensial: planbølgen e^{ikx} med den utvidede k-en.
      const C = new Array(NB).fill(0);
      const m = Math.round((state.kx - kr) / G1);
      C[m + M] = 1;
      return { n, kr, e: lam(state.kx), C };
    }
    const { vals, vecs } = solve(kr, -state.u1, -state.u2);
    let C = vecs[n - 1];
    // Fortegnet: den største komponenten positiv, så bildet ikke hopper.
    let big = 0;
    for (let i = 1; i < NB; i++) if (Math.abs(C[i]) > Math.abs(C[big])) big = i;
    if (C[big] < 0) C = C.map((c) => -c);
    return { n, kr, e: vals[n - 1], C };
  }

  const gapAt = (kr, lower) => {
    const s = solve(kr, -state.u1, -state.u2).vals;
    return [s[lower - 1], s[lower]];
  };

  // ── tegningen ──
  let geo = null;
  function render() {
    const { w, h: hDesk } = getSize();
    const wide = w >= WIDE;
    const h = wide ? hDesk : STACK_H;
    if (stage.style.height !== `${h}px`) stage.style.height = stage.style.minHeight = `${h}px`;
    if (w < 200 || h < 300) return;
    mathLabels.clear();
    // KaTeX-etiketter; y er grunnlinjen en SVG-tekst ville hatt, midten av etiketten ligger 4 px over.
    const math = (x, y, src, color = "var(--fg)", anchor = "start", size = 12) =>
      mathLabels.add(x, y - 4, src, { color, anchor, size, halo: true });
    const st = current();
    let g = "";

    // oppsett
    let cx0, cx1, cTop, cBot, bx0, bx1, bTop, bBot;
    if (wide) {
      cx0 = 12;
      cx1 = Math.round(w * 0.5) - 14;
      cTop = 14;
      cBot = h - 14;
      bx0 = Math.round(w * 0.5) + 44;
      bx1 = w - 14;
      bTop = 22;
      bBot = h - 42;
    } else {
      cx0 = 10;
      cx1 = w - 10;
      cTop = 10;
      cBot = 300;
      bx0 = 46;
      bx1 = w - 12;
      bTop = 330;
      bBot = h - 40;
    }

    // ── krystallen ──
    const xs0 = -CELLS * A;
    const X = (x) => cx0 + ((x - xs0) / (2 * CELLS * A)) * (cx1 - cx0);
    const cH = cBot - cTop;
    const yWave = cTop + cH * 0.25;
    const ampPx = cH * 0.1;
    const yAxis = cTop + cH * 0.56;
    const yU0 = cTop + cH * 0.84;
    const uPx = (cH * 0.15) / (2 * U_MAX + 2 * U_MAX); // px per eV
    const NX = 360;
    const env = [];
    const re = [];
    let num = 0;
    let den = 0;
    const cosP = Math.cos(phi);
    const sinP = Math.sin(phi);
    for (let i = 0; i <= NX; i++) {
      const x = xs0 + (2 * CELLS * A * i) / NX;
      let pr = 0;
      let pi = 0;
      for (let m = 0; m < NB; m++) {
        const c = st.C[m];
        if (c === 0) continue;
        const kk = st.kr + (m - M) * G1;
        pr += c * Math.cos(kk * x);
        pi += c * Math.sin(kk * x);
      }
      env.push(Math.hypot(pr, pi));
      re.push(pr * cosP + pi * sinP); // Re[ψ e^{−iφ}]
      const U = -2 * state.u1 * Math.cos(G1 * x) - 2 * state.u2 * Math.cos(2 * G1 * x);
      num += (pr * pr + pi * pi) * U;
      den += pr * pr + pi * pi;
    }
    const meanU = num / den;
    // omhyllingskurven og bølgen
    let pe = "";
    for (let i = 0; i <= NX; i++) pe += `${i ? "L" : "M"}${P(X(xs0 + (2 * CELLS * A * i) / NX))} ${P(yWave - Math.min(2.4, env[i]) * ampPx)}`;
    for (let i = NX; i >= 0; i--) pe += `L${P(X(xs0 + (2 * CELLS * A * i) / NX))} ${P(yWave + Math.min(2.4, env[i]) * ampPx)}`;
    g += `<path d="${pe}Z" style="fill:var(--accent);fill-opacity:0.16;stroke:var(--accent);stroke-opacity:0.45;stroke-width:1"/>`;
    g += `<line x1="${P(cx0)}" y1="${P(yWave)}" x2="${P(cx1)}" y2="${P(yWave)}" style="stroke:var(--border-strong);stroke-width:0.8"/>`;
    let pw = "";
    for (let i = 0; i <= NX; i++) pw += `${i ? "L" : "M"}${P(X(xs0 + (2 * CELLS * A * i) / NX))} ${P(yWave - Math.max(-2.4, Math.min(2.4, re[i])) * ampPx)}`;
    g += `<path d="${pw}" style="fill:none;stroke:var(--accent);stroke-width:2"/>`;
    math(cx0 + 2, cTop + 10, "\\psi");

    // ionene og avstanden a
    for (let n = -2; n <= 2; n++) {
      g += `<line x1="${P(X(n * A))}" y1="${P(cTop + 14)}" x2="${P(X(n * A))}" y2="${P(cBot)}" style="stroke:var(--border);stroke-width:1;stroke-dasharray:2 4"/>`;
    }
    g += `<line x1="${P(cx0)}" y1="${P(yAxis)}" x2="${P(cx1)}" y2="${P(yAxis)}" style="stroke:var(--border-strong);stroke-width:1"/>`;
    for (let n = -2; n <= 2; n++) {
      g += `<circle cx="${P(X(n * A))}" cy="${P(yAxis)}" r="8" style="fill:var(--fg);fill-opacity:0.85"/>`;
      g += `<text x="${P(X(n * A))}" y="${P(yAxis + 4)}" text-anchor="middle" style="font-family:var(--font-mono);font-size:12px;font-weight:700;fill:var(--canvas-bg)">+</text>`;
    }
    const ya = yAxis + 22;
    g += `<path d="M${P(X(0))} ${P(ya - 4)}V${P(ya + 4)}M${P(X(0))} ${P(ya)}H${P(X(A))}M${P(X(A))} ${P(ya - 4)}V${P(ya + 4)}" style="fill:none;stroke:var(--muted);stroke-width:1"/>`;
    math(X(A / 2), ya - 5, "a", "var(--muted)", "middle");

    // potensialet
    let pu = "";
    for (let i = 0; i <= NX; i++) {
      const x = xs0 + (2 * CELLS * A * i) / NX;
      const U = -2 * state.u1 * Math.cos(G1 * x) - 2 * state.u2 * Math.cos(2 * G1 * x);
      pu += `${i ? "L" : "M"}${P(X(x))} ${P(yU0 - U * uPx)}`;
    }
    g += `<line x1="${P(cx0)}" y1="${P(yU0)}" x2="${P(cx1)}" y2="${P(yU0)}" style="stroke:var(--border-strong);stroke-width:0.8"/>`;
    g += `<path d="${pu}" style="fill:none;stroke:var(--fg);stroke-width:1.6"/>`;
    const yMean = yU0 - meanU * uPx;
    g += `<line x1="${P(cx0)}" y1="${P(yMean)}" x2="${P(cx1)}" y2="${P(yMean)}" style="stroke:var(--accent);stroke-width:1.6;stroke-dasharray:6 4"/>`;
    math(cx1 - 2, yMean + (meanU <= 0 ? 15 : -6), "\\langle U\\rangle", "var(--accent)", "end");
    math(cx0 + 2, yU0 - 2 * U_MAX * uPx - 2, "U(x)");

    // ── båndene ──
    const red = state.view === "redusert";
    const per = state.view === "periodisk";
    const kLo = red ? -KB : -K_EXT * KB;
    const kHi = red ? KB : K_EXT * KB;
    const KX = (k) => bx0 + ((k - kLo) / (kHi - kLo)) * (bx1 - bx0);
    const EY = (e) => bBot - ((e - E_LO) / (E_HI - E_LO)) * (bBot - bTop);
    g += `<defs><clipPath id="eb-clip"><rect x="${P(bx0)}" y="${P(bTop)}" width="${P(bx1 - bx0)}" height="${P(bBot - bTop)}"/></clipPath></defs>`;
    // første Brillouin-sone
    g += `<rect x="${P(KX(-KB))}" y="${P(bTop)}" width="${P(KX(KB) - KX(-KB))}" height="${P(bBot - bTop)}" style="fill:var(--accent);fill-opacity:0.06"/>`;
    // gapene
    const gaps = [];
    const g1 = gapAt(KB - DELTA, 1);
    const g2 = gapAt(DELTA, 2);
    gaps.push(g1, g2);
    for (const [lo, hi] of gaps) {
      if (hi - lo < 0.02) continue;
      g += `<rect x="${P(bx0)}" y="${P(EY(hi))}" width="${P(bx1 - bx0)}" height="${P(EY(lo) - EY(hi))}" style="fill:var(--orange);fill-opacity:0.22"/>`;
    }
    // frie parabler, stiplet
    let pf = "";
    const freeCenters = red || per ? [-3, -2, -1, 0, 1, 2, 3] : [0];
    for (const c of freeCenters) {
      for (let i = 0; i <= 200; i++) {
        const k = kLo + ((kHi - kLo) * i) / 200;
        pf += `${i ? "L" : "M"}${P(KX(k))} ${P(EY(lam(k - c * G1)))}`;
      }
    }
    g += `<g clip-path="url(#eb-clip)"><path d="${pf}" style="fill:none;stroke:var(--muted);stroke-width:1.2;stroke-dasharray:4 4"/>`;
    // båndene
    let pb = "";
    if (red || per) {
      const shifts = per ? [-2, -1, 0, 1, 2] : [0];
      for (const m of shifts) {
        for (let n = 1; n <= 3; n++) {
          for (let i = 0; i <= NK; i++) pb += `${i ? "L" : "M"}${P(KX(bands[i].k + m * G1))} ${P(EY(bands[i].vals[n - 1]))}`;
        }
      }
    } else {
      // utvidet: bånd n i sone n, på begge sider
      for (const sgn of [-1, 1]) {
        for (let n = 1; n <= 3; n++) {
          let first = true;
          for (let i = 0; i <= NK; i++) {
            const kr = bands[i].k;
            // utvidet k for (n, kr): velg G slik at (n−1)π/a ≤ |k| ≤ nπ/a og fortegnet sgn
            const cand = [kr - 2 * G1, kr - G1, kr, kr + G1, kr + 2 * G1];
            const kx = cand.find((q) => Math.sign(q || sgn) === sgn && Math.abs(q) >= (n - 1) * KB - 1e-9 && Math.abs(q) <= n * KB + 1e-9);
            if (kx === undefined || kx < kLo - 1e-9 || kx > kHi + 1e-9) {
              first = true;
              continue;
            }
            pb += `${first ? "M" : "L"}${P(KX(kx))} ${P(EY(bands[i].vals[n - 1]))}`;
            first = false;
          }
        }
      }
    }
    g += `<path d="${pb}" style="fill:none;stroke:var(--fg);stroke-width:2;stroke-linejoin:round"/></g>`;
    // gapmerker
    const gapLabel = (lo, hi, kAt) => {
      if (hi - lo < 0.02) return;
      const y = (EY(lo) + EY(hi)) / 2 + 4;
      math(KX(kAt), y, `E_g = ${fmt(hi - lo, 2).replace(",", "{,}")}\\,\\mathrm{eV}`, "var(--fg)", "middle");
    };
    gapLabel(...g1, 0);
    gapLabel(...g2, red || per ? 0.5 * KB : 0);
    // aksene
    g += `<line x1="${P(bx0)}" y1="${P(bBot)}" x2="${P(bx1)}" y2="${P(bBot)}" style="stroke:var(--border-strong);stroke-width:1"/>`;
    g += `<line x1="${P(bx0)}" y1="${P(bTop)}" x2="${P(bx0)}" y2="${P(bBot)}" style="stroke:var(--border-strong);stroke-width:1"/>`;
    const ticks = red ? [[-1, "-\\pi/a"], [0, "0"], [1, "\\pi/a"]] : [[-2, "-2\\pi/a"], [-1, "-\\pi/a"], [0, "0"], [1, "\\pi/a"], [2, "2\\pi/a"]];
    for (const [q, t] of ticks) {
      const x = KX(q * KB);
      g += `<line x1="${P(x)}" y1="${P(bBot)}" x2="${P(x)}" y2="${P(bBot + 4)}" style="stroke:var(--border-strong);stroke-width:1"/>`;
      if (q !== 0) g += `<line x1="${P(x)}" y1="${P(bTop)}" x2="${P(x)}" y2="${P(bBot)}" style="stroke:var(--border);stroke-width:1;stroke-dasharray:3 4"/>`;
      math(Math.min(w - 2 - mathLabels.width(t, 12) / 2, x), bBot + 18, t, "var(--muted)", "middle");
    }
    math(bx1, bBot + 35, "k", "var(--muted)", "end");
    for (let e = 0; e <= 20; e += 5) {
      g += `<line x1="${P(bx0 - 4)}" y1="${P(EY(e))}" x2="${P(bx0)}" y2="${P(EY(e))}" style="stroke:var(--border-strong);stroke-width:1"/>`;
      g += `<text x="${P(bx0 - 7)}" y="${P(EY(e) + 4)}" text-anchor="end" style="${TXT("var(--muted)")}">${e}</text>`;
    }
    math(wide ? bx0 - 7 : 4, bTop - 8, "\\varepsilon\\;(\\mathrm{eV})", "var(--muted)", wide ? "end" : "start");
    // båndnumrene
    const bandLabels = red || per
      ? [[1, -0.5 * KB], [2, -0.5 * KB], [3, -0.35 * KB]]
      : [[1, -0.5 * KB], [2, 1.5 * KB], [2, -1.5 * KB]];
    for (const [n, kx] of bandLabels) {
      const kr = red || per ? kx : fold(kx).kr;
      const e = bandAt(kr, n);
      if (e > E_HI - 1) continue;
      const right = kx > 0;
      g += `<text x="${P(KX(kx) + (right ? 8 : -8))}" y="${P(EY(e) + (n === 2 && (red || per) ? 16 : -6))}" text-anchor="${right ? "start" : "end"}" style="${TXT()}">${n}</text>`;
    }
    // den valgte tilstanden
    const kDot = red || per ? st.kr : state.kx;
    const xd = KX(kDot);
    const yd = EY(st.e);
    if (per) {
      // samme tilstand ved k + G: åpne ringer
      for (const m of [-2, -1, 1, 2]) {
        const kc = st.kr + m * G1;
        if (kc < kLo - 1e-9 || kc > kHi + 1e-9) continue;
        g += `<circle cx="${P(KX(kc))}" cy="${P(yd)}" r="6" style="fill:var(--canvas-bg);stroke:var(--accent);stroke-width:2"/>`;
      }
    }
    g += `<circle cx="${P(xd)}" cy="${P(yd)}" r="11" style="fill:var(--accent);fill-opacity:0.18"/>`;
    g += `<circle cx="${P(xd)}" cy="${P(yd)}" r="6.5" style="fill:var(--accent);stroke:var(--canvas-bg);stroke-width:2;cursor:grab"/>`;
    if (!dragged) {
      g += `<text x="${P(xd)}" y="${P(yd + 26)}" text-anchor="middle" style="${TXT("var(--accent)")}">dra</text>`;
    }

    geo = { red: red || per, KX, EY, kLo, kHi, bx0, bx1, bTop, bBot };
    const above = st.n === 1 ? "bånd 1" : st.n === 2 ? "bånd 2" : `bånd ${st.n}`;
    stage.innerHTML =
      `<svg width="100%" height="100%" viewBox="0 0 ${P(w)} ${P(h)}" role="img" ` +
      `aria-label="Elektronbølgen i en endimensjonal krystall, ${above} ved k = ${kText(state.kx)}. Middelverdien av potensialet der elektronet er, er ${fmt(meanU, 2)} eV." ` +
      `style="display:block;user-select:none;-webkit-user-select:none;touch-action:none">${g}</svg>`;
  }

  // ── dra prikken langs båndene ──
  let dragging = false;
  function pick(ev) {
    if (!geo) return;
    const r = stage.getBoundingClientRect();
    const px = ev.clientX - r.left;
    const py = ev.clientY - r.top;
    const { red, kLo, kHi, bx0, bx1, bTop, bBot } = geo;
    const k = kLo + ((Math.max(bx0, Math.min(bx1, px)) - bx0) / (bx1 - bx0)) * (kHi - kLo);
    const e = E_LO + ((bBot - Math.max(bTop, Math.min(bBot, py))) / (bBot - bTop)) * (E_HI - E_LO);
    if (red) {
      let kr = k - Math.round(k / G1) * G1;
      kr = Math.max(-KB + DELTA, Math.min(KB - DELTA, kr));
      const vals = solve(kr, -state.u1, -state.u2).vals;
      let n = 1;
      for (let i = 2; i <= 3; i++) if (Math.abs(vals[i - 1] - e) < Math.abs(vals[n - 1] - e)) n = i;
      // Bånd 3 finnes bare nær k = 0 innenfor det utvidede området.
      if (n === 3) kr = Math.sign(kr || 1) * Math.max(DELTA, Math.min((K_EXT - 2) * KB, Math.abs(kr)));
      // tilbake til utvidet k for (n, kr)
      const s = kr >= 0 ? 1 : -1;
      const kx = n === 1 ? kr : n === 2 ? kr - s * G1 : kr + s * G1;
      state.kx = kx;
    } else {
      let kx = Math.max(-K_EXT * KB, Math.min(K_EXT * KB, k));
      // nær en sonegrense velger høyden siden av gapet
      for (const b of [-2 * KB, -KB, KB, 2 * KB]) {
        if (Math.abs(kx - b) < 0.03 * KB) {
          const nIn = Math.ceil(Math.abs(b) / KB - 1e-9);
          const lo = bandAt(fold(Math.sign(b) * (Math.abs(b) - DELTA)).kr, nIn);
          const hi = bandAt(fold(Math.sign(b) * (Math.abs(b) + DELTA)).kr, nIn + 1);
          kx = e > (lo + hi) / 2 ? Math.sign(b) * (Math.abs(b) + DELTA) : Math.sign(b) * (Math.abs(b) - DELTA);
        }
      }
      state.kx = kx;
    }
    dragged = true;
    syncK();
    render();
  }
  stage.addEventListener("pointerdown", (ev) => {
    if (!geo) return;
    const r = stage.getBoundingClientRect();
    const px = ev.clientX - r.left;
    const py = ev.clientY - r.top;
    if (px < geo.bx0 - 10 || px > geo.bx1 + 10 || py < geo.bTop - 10 || py > geo.bBot + 10) return;
    dragging = true;
    stage.setPointerCapture(ev.pointerId);
    pick(ev);
  }, { signal });
  stage.addEventListener("pointermove", (ev) => {
    if (dragging) pick(ev);
  }, { signal });
  const stop = () => (dragging = false);
  stage.addEventListener("pointerup", stop, { signal });
  stage.addEventListener("pointercancel", stop, { signal });

  // ── animasjonen ──
  let raf = 0;
  let last = 0;
  let visible = false;
  function frame(now) {
    raf = 0;
    if (signal.aborted) return;
    const dt = Math.max(0, Math.min(0.05, (now - last) / 1000 || 0));
    last = now;
    phi = (phi + (2 * Math.PI * dt) / 2.2) % (2 * Math.PI);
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

  onResize(render);
  render();
  start();
}
