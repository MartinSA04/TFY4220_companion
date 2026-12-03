/**
 * Elektroner og hull i en ren halvleder, for TFY4220, modulen «Halvledere».
 *
 * Modellen (Kittel kap. 8), per cm³ og med energier i eV: toppen av valensbåndet er E_v = 0 og bunnen av
 * ledningsbåndet E_c = E_g(T). Tilstandstettheten er
 *   D_c(ε) = (1/2π²)(2m_e* /ħ²)^{3/2} (ε − E_c)^{1/2},  D_v(ε) = (1/2π²)(2m_h* /ħ²)^{3/2} (−ε)^{1/2},
 * og (1/2π²)(2m/ħ²)^{3/2} = 6,81·10²¹ cm⁻³ eV^{−3/2}. Elektronene i ledningsbåndet er D_c f og hullene i
 * valensbåndet D_v (1 − f), med Fermi-Dirac-fordelingen f. Med N_{c,v} = 2(m* k_BT/2πħ²)^{3/2}
 * = 2,51·10¹⁹ cm⁻³ · (m* / m)^{3/2} · (T/300 K)^{3/2} blir
 *   μ = E_g/2 + ¾ k_BT ln(m_h* / m_e*),  n = p = n_i = √(N_c N_v) e^{−E_g/2k_BT}.
 * E_g(T) går rett fram mellom Kittels verdier ved 0 K og 300 K:
 *   germanium 0,744 / 0,66 eV, m_e* = 0,55 m, m_h* = 0,35 m;
 *   silisium 1,17 / 1,11 eV, m_e* = 1,06 m, m_h* = 0,58 m;
 *   galliumarsenid 1,52 / 1,43 eV, m_e* = 0,066 m, m_h* = 0,50 m.
 * Det gir n_i(300 K) ≈ 2,1·10¹³ (Ge), 8,3·10⁹ (Si) og 1,9·10⁶ cm⁻³ (GaAs), og 8,5·10⁹ cm⁻³ for Ge ved 200 K.
 *
 * Til venstre (øverst på smal scene) båndbildet: energien loddrett, fast fra −0,5 til 2,0 eV for alle tre
 * stoffene, så gapet blir større fra germanium til galliumarsenid. D_v og D_c er tegnet vannrett mot høyre,
 * i samme skala for ett stoff ved alle T. Valensbåndet er fylt (D_v f). Elektronene i ledningsbåndet og
 * hullene i valensbåndet er forstørret med samme tierpotens, valgt slik at toppen av puklene blir 7–68 % av
 * bredden; bare forstørrelsen er ikke i skala. Fordi n = p, har de to puklene samme areal.
 * Til høyre (nederst) n_i(T) for alle tre stoffene på logaritmisk akse fra 10⁵ til 10¹⁸ cm⁻³; under 10⁵
 * viser en pil ved T-aksen hvor punktet er. Kurvenavnene står der de ikke krysser en kurve, med kjemiske
 * symboler på en smal graf.
 *
 * Laget for PC: fra 600 px bredde står båndbildet og grafen side om side i høyden fra <Simulation height>.
 * Smalere scener stabler dem og setter scenen til STACK_H.
 *
 * Kontrakt: default-eksporter init(api), api = { stage, controls, getSize, onResize, signal }.
 */
import { choiceRow } from "./_controls.js";

const KB = 8.617333e-5; // eV/K
const D0 = 6.81e21; // cm⁻³ eV^{−3/2}, (1/2π²)(2m/ħ²)^{3/2}
const NC300 = 2.509e19; // cm⁻³, 2(m k_B·300 K/2πħ²)^{3/2}
const MATS = {
  ge: { name: "Germanium", sym: "Ge", eg0: 0.744, eg300: 0.66, me: 0.55, mh: 0.35 },
  si: { name: "Silisium", sym: "Si", eg0: 1.17, eg300: 1.11, me: 1.06, mh: 0.58 },
  gaas: { name: "Galliumarsenid", sym: "GaAs", eg0: 1.52, eg300: 1.43, me: 0.066, mh: 0.5 },
};
const ORDER = ["ge", "si", "gaas"];
const E_LO = -0.5; // eV, bunnen av båndbildet
const E_HI = 2.0; // eV, toppen
const T_MIN = 100;
const T_MAX = 700;
const L_LO = 5; // log₁₀ n_i, grafens akse
const L_HI = 18;
const FRAC = 0.068; // toppen av en forstørret pukkel er FRAC … 10·FRAC av bredden
const WIDE = 600;
const STACK_H = 640;

const HALO = "paint-order:stroke;stroke:var(--canvas-bg);stroke-width:4px;stroke-linejoin:round";
const P = (x) => x.toFixed(1);
const TXT = (fill = "var(--fg)") => `font-family:var(--font-mono);font-size:var(--text-xs);fill:${fill};${HALO}`;
const SUB = (s) => `<tspan baseline-shift="sub" font-size="75%">${s}</tspan>`;
const CH = 7; // px per tegn i --text-xs (mono), for plassering av navn
const SUP = { "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹", "-": "⁻" };
const sup = (n) => String(n).split("").map((c) => SUP[c]).join("");
/** 2,1·10¹³ */
function sci(x) {
  let e = Math.floor(Math.log10(x));
  let m = x / 10 ** e;
  if (m >= 9.95) {
    m /= 10;
    e += 1;
  }
  return `${m.toFixed(1).replace(".", ",")}·10${sup(e)}`;
}

const egAt = (m, T) => m.eg0 - ((m.eg0 - m.eg300) * T) / 300;
const Nc = (ms, T) => NC300 * ms ** 1.5 * (T / 300) ** 1.5;
function physics(m, T) {
  const kT = KB * T;
  const eg = egAt(m, T);
  const mu = eg / 2 + 0.75 * kT * Math.log(m.mh / m.me);
  const ni = Math.sqrt(Nc(m.me, T) * Nc(m.mh, T)) * Math.exp(-eg / (2 * kT));
  return { kT, eg, mu, ni };
}
const fermi = (x) => 1 / (Math.exp(x) + 1); // x = (ε − μ)/k_BT
// Én D-skala per stoff: den største av D_c(E_HI) og D_v(E_LO) ved 700 K når 92 % av bredden.
for (const k of ORDER) {
  const m = MATS[k];
  m.dMax = Math.max(D0 * m.me ** 1.5 * Math.sqrt(E_HI - egAt(m, T_MAX)), D0 * m.mh ** 1.5 * Math.sqrt(-E_LO)) / 0.92;
}
// log₁₀ n_i(T) for grafen, hver kelvin.
const LOGN = {};
for (const k of ORDER) {
  LOGN[k] = [];
  for (let T = T_MIN; T <= T_MAX; T++) LOGN[k].push(Math.log10(physics(MATS[k], T).ni));
}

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
  const state = { T: 300, mat: "si" };

  // ── kontroller ──
  const label = document.createElement("label");
  // tekst og verdi i ett spenn, så «Temperatur 300 K» står på én linje over glideren
  const head = document.createElement("span");
  head.append("Temperatur ");
  const out = document.createElement("output");
  head.append(out);
  const input = document.createElement("input");
  input.type = "range";
  input.min = String(T_MIN);
  input.max = String(T_MAX);
  input.step = "5";
  input.value = String(state.T);
  input.setAttribute("aria-label", "Temperaturen T i kelvin");
  label.append(head, input);
  const syncT = () => (out.textContent = `${state.T} K`);
  syncT();
  input.addEventListener("input", () => {
    state.T = Number(input.value);
    syncT();
    render();
  }, { signal });
  const mat = choiceRow({
    ariaLabel: "Stoff",
    label: "Stoff",
    items: ORDER.map((k) => ({ value: k, label: MATS[k].name })),
    onPick: (v) => {
      state.mat = v;
      mat.sync(v);
      render();
    },
    signal,
  });
  mat.sync(state.mat);
  // choiceRow tar en hel rad; på en bred scene får den stå på raden med glideren.
  mat.el.style.flexBasis = "auto";
  controls.append(label, mat.el);

  function render() {
    const { w, h: hDesk } = getSize();
    const wide = w >= WIDE;
    const h = wide ? hDesk : STACK_H;
    if (stage.style.height !== `${h}px`) stage.style.height = stage.style.minHeight = `${h}px`;
    if (w < 200 || h < 300) return;
    const m = MATS[state.mat];
    const T = state.T;
    const { kT, eg, mu, ni } = physics(m, T);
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
        else g += `<text x="${P(xx)}" y="${P(y)}" style="${TXT(color)}">${p.t.replace(/ /g, " ")}</text>`;
        xx += wOf(p);
      }
    };
    g += `<defs><pattern id="eg-hull" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="6" style="stroke:var(--red);stroke-width:1.6"/></pattern></defs>`;

    // ── oppsett ──
    let bx0, bx1, bTop, bBot, gx0, gx1, gTop, gBot;
    if (wide) {
      const split = Math.round(w * 0.55);
      bx0 = 50;
      bx1 = split - 10;
      bTop = 30;
      bBot = h - 16;
      gx0 = split + 46;
      gx1 = w - 16;
      gTop = 30;
      gBot = h - 46;
    } else {
      bx0 = 46;
      bx1 = w - 10;
      bTop = 30;
      bBot = 340;
      gx0 = 46;
      gx1 = w - 16;
      gTop = 396;
      gBot = h - 44;
    }
    const W = bx1 - bx0;
    const EY = (e) => bBot - ((e - E_LO) / (E_HI - E_LO)) * (bBot - bTop);
    const DX = (d) => bx0 + (d / m.dMax) * W;
    const Ec = eg;
    const Dc = (e) => (e <= Ec ? 0 : D0 * m.me ** 1.5 * Math.sqrt(e - Ec));
    const Dv = (e) => (e >= 0 ? 0 : D0 * m.mh ** 1.5 * Math.sqrt(-e));

    // ── båndbildet ──
    // gapet
    g += `<rect x="${P(bx0)}" y="${P(EY(Ec))}" width="${P(W)}" height="${P(EY(0) - EY(Ec))}" style="fill:var(--orange);fill-opacity:0.15"/>`;
    // aksen
    g += `<line x1="${P(bx0)}" y1="${P(bTop - 6)}" x2="${P(bx0)}" y2="${P(bBot)}" style="stroke:var(--border-strong);stroke-width:1"/>`;
    for (let e = -0.5; e <= E_HI + 1e-9; e += 0.5) {
      const y = EY(e);
      g += `<line x1="${P(bx0 - 4)}" y1="${P(y)}" x2="${P(bx0)}" y2="${P(y)}" style="stroke:var(--border-strong);stroke-width:1"/>`;
      const tx = e === 0 ? "0" : e.toFixed(1).replace(".", ",").replace("-", "−");
      g += `<text x="${P(bx0 - 7)}" y="${P(Math.min(bBot, y + 4))}" text-anchor="end" style="${TXT("var(--muted)")}">${tx}</text>`;
    }
    math(4, bTop - 14, "\\varepsilon\\;(\\mathrm{eV})", "var(--muted)");

    // valensbåndet, fylt med elektroner (D_v f, i skala)
    const NV = 90;
    let pv = `M${P(bx0)} ${P(EY(E_LO))}`;
    for (let i = 0; i <= NV; i++) {
      const e = E_LO * (1 - i / NV) ** 2;
      pv += `L${P(DX(Dv(e) * fermi((e - mu) / kT)))} ${P(EY(e))}`;
    }
    pv += `L${P(bx0)} ${P(EY(0))}Z`;
    g += `<path d="${pv}" style="fill:var(--accent);fill-opacity:0.35"/>`;

    // puklene: elektroner D_c f over E_c og hull D_v (1 − f) under E_v, forstørret med samme 10ⁿ
    const NH = 160;
    const span = 16 * kT;
    const el = [];
    const ho = [];
    let peak = 0;
    for (let i = 0; i <= NH; i++) {
      const d = (span * i) / NH;
      const eC = Math.min(E_HI, Ec + d);
      const eV = Math.max(E_LO, -d);
      const n = Dc(eC) * fermi((eC - mu) / kT);
      const p = Dv(eV) * fermi((mu - eV) / kT);
      el.push([eC, n]);
      ho.push([eV, p]);
      peak = Math.max(peak, n, p);
    }
    const mag = Math.ceil(Math.log10((FRAC * m.dMax) / peak));
    const M = 10 ** mag;
    // halen etter toppen kuttes der pukkelen er under en halv piksel, så kanten ikke følger aksen
    const trim = (pts) => {
      const iPk = pts.reduce((best, p, i) => (p[1] > pts[best][1] ? i : best), 0);
      let j = pts.length - 1;
      while (j > iPk + 1 && ((pts[j][1] * M) / m.dMax) * W < 0.5) j--;
      return pts.slice(0, j + 1);
    };
    el.splice(0, el.length, ...trim(el));
    ho.splice(0, ho.length, ...trim(ho));
    // kurven langs pukkelen (åpen), og samme kurve lukket langs aksen for fyllet
    const edge = (pts) => pts.map(([e, v], i) => `${i ? "L" : "M"}${P(DX(v * M))} ${P(EY(e))}`).join("");
    const area = (pts) => `M${P(bx0)} ${P(EY(pts[0][0]))}${edge(pts).replace(/^M/, "L")}L${P(bx0)} ${P(EY(pts[pts.length - 1][0]))}Z`;
    // hullene: tomme tilstander i det fylte båndet, skravert
    const ph = area(ho);
    g += `<path d="${ph}" style="fill:var(--canvas-bg)"/>`;
    g += `<path d="${ph}" style="fill:url(#eg-hull)"/>`;
    g += `<path d="${edge(ho)}" style="fill:none;stroke:var(--red);stroke-width:1.6;stroke-linejoin:round"/>`;
    // elektronene
    g += `<path d="${area(el)}" style="fill:var(--accent)"/>`;
    g += `<path d="${edge(el)}" style="fill:none;stroke:var(--accent);stroke-width:1.2;stroke-linejoin:round"/>`;

    // tilstandstettheten som kurver
    const NC = 90;
    let pc = "";
    for (let i = 0; i <= NC; i++) {
      const e = Ec + (E_HI - Ec) * (i / NC) ** 2;
      pc += `${i ? "L" : "M"}${P(DX(Dc(e)))} ${P(EY(e))}`;
    }
    g += `<path d="${pc}" style="fill:none;stroke:var(--fg);stroke-width:1.8"/>`;
    let pd = "";
    for (let i = 0; i <= NV; i++) {
      const e = E_LO * (1 - i / NV) ** 2;
      pd += `${i ? "L" : "M"}${P(DX(Dv(e)))} ${P(EY(e))}`;
    }
    g += `<path d="${pd}" style="fill:none;stroke:var(--fg);stroke-width:1.8"/>`;

    // μ, stiplet over hele bredden
    const yMu = EY(mu);
    g += `<line x1="${P(bx0)}" y1="${P(yMu)}" x2="${P(bx1)}" y2="${P(yMu)}" style="stroke:var(--fg);stroke-width:1.2;stroke-dasharray:4 3"/>`;
    math(bx1 - 2, yMu - 5, "\\mu", "var(--fg)", "end");

    // E_g som dobbeltpil, med en strek midt i gapet
    const xg = bx0 + W * 0.74;
    const yc = EY(Ec);
    const yv = EY(0);
    g += `<path d="M${P(xg)} ${P(yc + 1)}V${P(yv - 1)}M${P(xg)} ${P(yc + 1)}l-4 7M${P(xg)} ${P(yc + 1)}l4 7M${P(xg)} ${P(yv - 1)}l-4 -7M${P(xg)} ${P(yv - 1)}l4 -7" style="fill:none;stroke:var(--fg);stroke-width:1.3"/>`;
    g += `<line x1="${P(xg - 5)}" y1="${P(EY(eg / 2))}" x2="${P(xg + 5)}" y2="${P(EY(eg / 2))}" style="stroke:var(--fg);stroke-width:1.3"/>`;
    math(xg - 7, yc + (yv - yc) * 0.3 + 4, "E_g", "var(--fg)", "end");
    math(bx1 - 2, yc + 14, "E_c", "var(--fg)", "end");
    math(bx1 - 2, yv - 6, "E_v", "var(--fg)", "end");

    // k_BT som en loddrett strek med endestreker, fra E_c og opp
    const yk = EY(Ec + kT);
    const xk = bx1 - 4;
    g += `<path d="M${P(xk - 6)} ${P(yc)}H${P(xk)}V${P(yk)}H${P(xk - 6)}" style="fill:none;stroke:var(--fg);stroke-width:1.3"/>`;
    // Navnet står over streken, så det går klar av E_c rett under.
    mathLabels.add(xk - 10, yk + 3, "k_BT", { color: "var(--fg)", anchor: "end", valign: "bottom", size: 12, halo: true });

    // navnene på puklene, i gapet like ved dem
    seq(bx0 + 6, yc + 14, [{ t: "elektroner " }, { m: `\\times 10^{${mag}}` }], "var(--accent)");
    seq(bx0 + 6, yv - 6, [{ t: "hull " }, { m: `\\times 10^{${mag}}` }], "var(--red)");

    // navnene på båndene
    // «ledningsbånd» til høyre for D_c når kurven er smal (galliumarsenid), ellers inne i båndet
    const xCb = DX(Dc(E_HI)) + 8;
    g += `<text x="${P(xCb + 12 * CH < bx1 ? xCb : bx0 + 6)}" y="${P(bTop + 12)}" style="${TXT("var(--muted)")}">ledningsbånd</text>`;
    g += `<text x="${P(bx0 + 6)}" y="${P(bBot - 8)}" style="${TXT("var(--muted)")}">valensbånd</text>`;
    // over og til høyre for D_v-kurven, der det ikke er tilstander
    math(DX(Dv(-0.3)) + 6, EY(-0.3) - 4, "D(\\varepsilon)");

    // ── grafen n_i(T) ──
    const TX = (t) => gx0 + ((t - T_MIN) / (T_MAX - T_MIN)) * (gx1 - gx0);
    const LY = (l) => gBot - ((l - L_LO) / (L_HI - L_LO)) * (gBot - gTop);
    g += `<clipPath id="eg-plot"><rect x="${P(gx0)}" y="${P(gTop)}" width="${P(gx1 - gx0)}" height="${P(gBot - gTop)}"/></clipPath>`;
    for (let l = L_LO; l <= L_HI; l++) {
      const y = LY(l);
      const major = (l - L_LO) % 3 === 0;
      if (major && l > L_LO) g += `<line x1="${P(gx0)}" y1="${P(y)}" x2="${P(gx1)}" y2="${P(y)}" style="stroke:var(--border);stroke-width:1"/>`;
      g += `<line x1="${P(gx0 - (major ? 5 : 3))}" y1="${P(y)}" x2="${P(gx0)}" y2="${P(y)}" style="stroke:var(--border-strong);stroke-width:1"/>`;
      if (major) math(gx0 - 8, y + 4, `10^{${l}}`, "var(--muted)", "end");
    }
    g += `<line x1="${P(gx0)}" y1="${P(gBot)}" x2="${P(gx1)}" y2="${P(gBot)}" style="stroke:var(--border-strong);stroke-width:1"/>`;
    g += `<line x1="${P(gx0)}" y1="${P(gTop - 6)}" x2="${P(gx0)}" y2="${P(gBot)}" style="stroke:var(--border-strong);stroke-width:1"/>`;
    const tStep = gx1 - gx0 > 260 ? 100 : 200;
    for (let t = T_MIN; t <= T_MAX; t += 100) {
      const x = TX(t);
      g += `<line x1="${P(x)}" y1="${P(gBot)}" x2="${P(x)}" y2="${P(gBot + 4)}" style="stroke:var(--border-strong);stroke-width:1"/>`;
      if ((t - T_MIN) % tStep === 0) g += `<text x="${P(x)}" y="${P(gBot + 17)}" text-anchor="middle" style="${TXT("var(--muted)")}">${t}</text>`;
    }
    math(gx1, gBot + 35, "T\\;(\\mathrm K)", "var(--muted)", "end");
    math(gx0 - 8, gTop - 14, "n_i\\;(\\mathrm{cm^{-3}})", "var(--muted)");

    // T nå
    const xT = TX(T);
    g += `<line x1="${P(xT)}" y1="${P(gTop)}" x2="${P(xT)}" y2="${P(gBot)}" style="stroke:var(--muted);stroke-width:1;stroke-dasharray:3 4"/>`;

    // kurvene; det valgte stoffet sist, så det ligger øverst
    const pts = {};
    for (const k of ORDER) pts[k] = LOGN[k].map((l, i) => [TX(T_MIN + i), LY(l)]);
    const drawOrder = ORDER.filter((k) => k !== state.mat).concat(state.mat);
    for (const k of drawOrder) {
      const on = k === state.mat;
      let pk = "";
      pts[k].forEach(([x, y], i) => {
        if (i % 2 === 0 || i === pts[k].length - 1) pk += `${pk ? "L" : "M"}${P(x)} ${P(Math.max(gTop - 40, Math.min(gBot + 40, y)))}`;
      });
      g += `<path d="${pk}" clip-path="url(#eg-plot)" style="fill:none;stroke:${on ? "var(--fg)" : "var(--muted)"};stroke-width:${on ? 2 : 1.2}"/>`;
    }
    // navnene, plassert der de ikke krysser noen kurve
    const placed = [];
    const box = { x0: gx0, x1: gx1, y0: gTop, y1: gBot };
    const free = (r) => {
      if (r.x0 < box.x0 + 3 || r.x1 > box.x1 - 2 || r.y0 < box.y0 + 1 || r.y1 > box.y1 - 2) return false;
      for (const k of ORDER) for (const [x, y] of pts[k]) if (x > r.x0 - 3 && x < r.x1 + 3 && y > r.y0 - 3 && y < r.y1 + 3) return false;
      for (const q of placed) if (!(r.x1 < q.x0 - 6 || r.x0 > q.x1 + 6 || r.y1 < q.y0 - 3 || r.y0 > q.y1 + 3)) return false;
      return true;
    };
    // En stigende kurve har ledig plass over til venstre og under til høyre for hvert punkt.
    const pref = { ge: ["ul", 300], si: ["lr", 420], gaas: ["lr", 520] };
    for (const k of ORDER) {
      // På en smal graf får ikke «Silisium» plass mellom nabokurvene; da står kjemiske symboler.
      const name = gx1 - gx0 >= 260 ? MATS[k].name : MATS[k].sym;
      const tw = name.length * CH;
      const [q0, t0] = pref[k];
      const cands = [];
      for (let t = T_MIN; t <= T_MAX; t += 5) {
        const [x, y] = pts[k][t - T_MIN];
        for (const q of ["ul", "lr"]) cands.push({ x, y, q, cost: Math.abs(t - t0) / 100 + (q === q0 ? 0 : 1.5) });
      }
      cands.sort((u, v) => u.cost - v.cost);
      for (const c of cands) {
        const r = c.q === "ul" ? { x0: c.x - 4 - tw, x1: c.x - 4, y0: c.y - 17, y1: c.y - 5 } : { x0: c.x + 6, x1: c.x + 6 + tw, y0: c.y + 5, y1: c.y + 17 };
        if (!free(r)) continue;
        placed.push(r);
        const on = k === state.mat;
        g += `<text x="${P(r.x0)}" y="${P(r.y1 - 2)}" style="${TXT(on ? "var(--fg)" : "var(--muted)")}">${name}</text>`;
        break;
      }
    }
    // punktet på den valgte kurven, eller en pil ned når n_i er under aksen
    const lNow = Math.log10(ni);
    if (lNow >= L_LO) {
      g += `<circle cx="${P(xT)}" cy="${P(LY(lNow))}" r="5.5" style="fill:var(--accent);stroke:var(--canvas-bg);stroke-width:2"/>`;
    } else {
      g += `<path d="M${P(xT - 6)} ${P(gBot - 11)}L${P(xT + 6)} ${P(gBot - 11)}L${P(xT)} ${P(gBot - 2)}Z" style="fill:var(--accent);stroke:var(--canvas-bg);stroke-width:1.5"/>`;
    }

    const shift = mu - eg / 2;
    const where = Math.abs(shift) < 0.03 * eg ? "nær midten av gapet" : shift > 0 ? "litt over midten av gapet" : "litt under midten av gapet";
    stage.innerHTML =
      `<svg width="100%" height="100%" viewBox="0 0 ${P(w)} ${P(h)}" role="img" ` +
      `aria-label="${m.name} ved ${T} K: gapet er ${eg.toFixed(2).replace(".", ",")} eV, og n_i = ${sci(ni)} cm⁻³, like mange elektroner i ledningsbåndet som hull i valensbåndet. μ ligger ${where}." ` +
      `style="display:block;user-select:none;-webkit-user-select:none">${g}</svg>`;
  }

  onResize(render);
  render();
}
