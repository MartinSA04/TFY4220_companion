/**
 * Donorer i germanium, for TFY4220, modulen «Halvledere».
 *
 * Germanium dopet med arsen, en donor med ioniseringsenergi E_ion = 12,7 meV under ledningsbåndet (Kittel tabell 5,
 * forelesningens eksempel). Per cm³, energier i eV, E_v = 0 og E_c = E_g(T):
 *  - E_g(T) = 0,744 − 0,084·T/300 eV, rett linje mellom Kittels verdier ved 0 K og 300 K.
 *  - m_e* = 0,55 m, m_h* = 0,35 m; N_c = 2(m_e* k_BT/2πħ²)^{3/2} = 2,51·10¹⁹ cm⁻³ (m_e* / m)^{3/2}(T/300)^{3/2},
 *    N_v likedan med m_h*.
 *  - n = N_c e^{−(E_c−μ)/k_BT}, p = N_v e^{−(μ−E_v)/k_BT}, ioniserte donorer n_d = N_d/(1 + 2e^{(μ−E_d)/k_BT}),
 *    E_d = E_c − E_ion. Faktoren 2 kommer av de to spinnretningene et bundet elektron kan ha (forelesningens
 *    n_d/N_d = 1 − 1/(1 + ½e^{(E_d−μ)/k_BT}) er det samme).
 *  - Nøytralitet n = p + n_d gir μ ved halvering. Alt regnes med logaritmer, så e^{−800} ved 10 K ikke blir null.
 *    T klemmes til 10 K og over.
 * Kontrolltall for N_d = 10¹⁵ cm⁻³: ionisert andel 21 % ved 20 K, 99,0 % ved 77 K og 99,97 % ved 300 K;
 * n = 2N_d ved 407 K; μ − E_v = 0,727 eV ved 20 K, 0,421 eV ved 300 K og 0,271 eV ved 600 K.
 *
 * Til venstre (øverst på smal scene): nivåbildet, energi oppover uten tallakse. Ledningsbåndet over E_c, valensbåndet
 * under E_v, gapet tonet. Avstanden fra E_d til E_c er IKKE i skala: 12,7 meV ville vært rundt 4 px av gapet, så den
 * er tegnet mange ganger større. μ plasseres lineært innenfor hvert av stykkene [E_v, E_g/2], [E_g/2, E_d] og
 * [E_d, E_c], så midten av gapet står midt i det tegnede gapet. Gapet tegnes like høyt ved alle T. Tjue donorer som korte streker på E_d: en nøytral donor bærer et elektron, en
 * ionisert donor et «+»; antallet ioniserte er round(20 n_d/N_d). Hullene i valensbåndet er round(20 p/N_d), og
 * elektronene i ledningsbåndet er ioniserte donorer + hull, så bildet teller nøytraliteten n = p + n_d eksakt
 * (det er round(20 n/N_d) på ±1 nær). Over 40 prikker vises 40 og «+ flere». Plassene er faste (sådd tilfeldighet),
 * så prikkene ikke hopper når T endres; nye kommer til og forsvinner fra slutten av en fast liste.
 *
 * Til høyre (nederst): n(T) på logaritmisk akse fra 10¹¹ til 10¹⁸ cm⁻³ mot T fra 0 til 700 K, med p(T) stiplet
 * rødt, n_i(T) tynt og dempet og N_d som stiplet hjelpelinje. Ordene for de tre områdene står ved kurven: utfrysing
 * ved den bratte stigningen (under n_d/N_d = 0,9), ekstrinsikk under platået, intrinsikk ved stigningen der
 * n > 2N_d. Prikken og den loddrette linjen viser T.
 *
 * Laget for PC: fra 600 px bredde står nivåbildet og grafen side om side i høyden fra <Simulation height>.
 * Smalere scener stabler dem og setter scenen til STACK_H.
 *
 * Kontrakt: default-eksporter init(api), api = { stage, controls, getSize, onResize, signal }.
 */
import { choiceRow, fmt } from "./_controls.js";

const KB = 8.617333e-5; // eV/K
const E_ION = 0.0127; // eV, As i Ge
const ME = 0.55;
const MH = 0.35;
const NEFF300 = 2.51e19; // cm⁻³, 2(m k_BT/2πħ²)^{3/2} ved 300 K
const TMIN = 10;
const TMAX = 700;
const LG_LO = 11; // 10¹¹ cm⁻³
const LG_HI = 18; // 10¹⁸ cm⁻³
const NDON = 20; // donorer i bildet
const CAP = 40; // flest prikker per bånd
const WIDE = 600;
const STACK_H = 640;
const DOPS = [
  { value: "14", label: "10¹⁴ cm⁻³", tex: "10^{14}\\,\\mathrm{cm^{-3}}" },
  { value: "15", label: "10¹⁵ cm⁻³", tex: "10^{15}\\,\\mathrm{cm^{-3}}" },
  { value: "16", label: "10¹⁶ cm⁻³", tex: "10^{16}\\,\\mathrm{cm^{-3}}" },
  { value: "16.6435", label: "4,4·10¹⁶ cm⁻³", tex: "4{,}4\\cdot 10^{16}\\,\\mathrm{cm^{-3}}" },
];

const HALO = "paint-order:stroke;stroke:var(--canvas-bg);stroke-width:4px;stroke-linejoin:round";
const P = (x) => x.toFixed(1);
const TXT = (fill = "var(--fg)") => `font-family:var(--font-mono);font-size:var(--text-xs);fill:${fill};${HALO}`;
const SUP = { "-": "⁻", 0: "⁰", 1: "¹", 2: "²", 3: "³", 4: "⁴", 5: "⁵", 6: "⁶", 7: "⁷", 8: "⁸", 9: "⁹" };
const sup = (k) => String(k).split("").map((c) => SUP[c]).join("");
const sci = (x) => {
  const e = Math.floor(Math.log10(x));
  const m = x / 10 ** e;
  return `${fmt(m, 1)}·10${sup(e)}`;
};

const Eg = (T) => 0.744 - (0.084 * T) / 300;
const lnNeff = (m, T) => Math.log(NEFF300 * m ** 1.5 * (T / 300) ** 1.5);
const softplus = (x) => (x > 35 ? x : Math.log1p(Math.exp(x)));
const lse = (a, b) => {
  const m = Math.max(a, b);
  return m + Math.log(Math.exp(a - m) + Math.exp(b - m));
};

/** μ fra nøytraliteten n = p + n_d, og n, p, n_d, n_i som naturlige logaritmer. */
function solve(Tin, Nd) {
  const T = Math.max(TMIN, Tin);
  const kT = KB * T;
  const Ec = Eg(T);
  const Ed = Ec - E_ION;
  const lnNc = lnNeff(ME, T);
  const lnNv = lnNeff(MH, T);
  const lnNd = Math.log(Nd);
  const parts = (mu) => [lnNc - (Ec - mu) / kT, lnNv - mu / kT, lnNd - softplus(Math.LN2 + (mu - Ed) / kT)];
  let lo = -0.3;
  let hi = Ec + 0.3;
  for (let i = 0; i < 80; i++) {
    const mid = (lo + hi) / 2;
    const [a, b, c] = parts(mid);
    if (a > lse(b, c)) hi = mid;
    else lo = mid;
  }
  const mu = (lo + hi) / 2;
  const [ln, lp, lnd] = parts(mu);
  return { T, mu, Ec, Ed, ln, lp, lnd, lni: (lnNc + lnNv) / 2 - Ec / (2 * kT), lnNd };
}

/** Kurvene og områdegrensene for én dopingtetthet (logaritmer med grunntall 10). */
const CACHE = new Map();
function curvesFor(dop) {
  if (CACHE.has(dop)) return CACHE.get(dop);
  const Nd = 10 ** Number(dop);
  const pts = [];
  for (let T = TMIN; T <= TMAX + 1e-9; T += 2.5) {
    const s = solve(T, Nd);
    pts.push({ T, n: s.ln * Math.LOG10E, p: s.lp * Math.LOG10E, i: s.lni * Math.LOG10E });
  }
  let T90 = TMAX;
  let T2 = TMAX;
  for (let T = TMIN; T <= TMAX; T += 0.5) {
    const s = solve(T, Nd);
    if (T90 === TMAX && Math.exp(s.lnd - s.lnNd) >= 0.9) T90 = T;
    if (s.ln - s.lnNd >= Math.LN2) {
      T2 = T;
      break;
    }
  }
  const c = { Nd, lgNd: Number(dop), pts, T90, T2 };
  CACHE.set(dop, c);
  return c;
}
/** Første T der kurven key når nivået lg (lineær interpolasjon), etter T ≥ from. */
function tAt(c, key, lg, from = TMIN) {
  const a = c.pts;
  for (let i = 1; i < a.length; i++) {
    if (a[i].T < from) continue;
    if (a[i][key] >= lg) {
      const u = a[i - 1][key];
      const v = a[i][key];
      const t = v === u ? 1 : (lg - u) / (v - u);
      return a[i - 1].T + Math.max(0, Math.min(1, t)) * (a[i].T - a[i - 1].T);
    }
  }
  return TMAX;
}

/** Sådd tilfeldighet (mulberry32), så prikkene får de samme plassene hver gang. */
function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/**
 * CAP plasser i et rutenett cols × rows med litt rystelse, ordnet slik at de første k alltid er spredt over hele
 * båndet (grådig lengst-unna-valg). Loddrett rystelse holdes liten, så to prikker aldri overlapper.
 */
function spread(seed, cols, rows, aspect) {
  const r = rng(seed);
  const pts = [];
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols; i++) pts.push([(i + 0.15 + 0.7 * r()) / cols, (j + 0.35 + 0.3 * r()) / rows]);
  const d2 = (a, b) => ((a[0] - b[0]) * cols) ** 2 + ((a[1] - b[1]) * rows * aspect) ** 2;
  const order = [Math.floor(r() * pts.length)];
  const used = new Set(order);
  while (order.length < pts.length) {
    let best = -1;
    let bestD = -1;
    for (let k = 0; k < pts.length; k++) {
      if (used.has(k)) continue;
      let m = Infinity;
      for (const o of order) m = Math.min(m, d2(pts[k], pts[o]));
      m *= 1 + 0.35 * r();
      if (m > bestD) {
        bestD = m;
        best = k;
      }
    }
    order.push(best);
    used.add(best);
  }
  return order.map((k) => pts[k]);
}
const E_SPOTS = spread(4220, 10, 4, 0.5);
const H_SPOTS = spread(8, 10, 4, 0.5);
// rekkefølgen donorene ioniseres i: spredt langs raden
const ION_ORDER = (() => {
  const r = rng(77);
  const order = [Math.floor(r() * NDON)];
  while (order.length < NDON) {
    let best = -1;
    let bestD = -1;
    for (let k = 0; k < NDON; k++) {
      if (order.includes(k)) continue;
      const m = Math.min(...order.map((o) => Math.abs(o - k))) * (1 + 0.6 * r());
      if (m > bestD) {
        bestD = m;
        best = k;
      }
    }
    order.push(best);
  }
  return order;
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

export default function init({ stage, controls, getSize, onResize, signal, mathLabels, tex }) {
  const state = { T: 300, dop: "15" };
  const clipId = `donorer-clip-${Math.random().toString(36).slice(2, 8)}`;

  // ── kontroller ──
  const label = document.createElement("label");
  // tekst og verdi i ett spenn, så «Temperatur 300 K» står på én linje over glideren
  const head = document.createElement("span");
  head.append("Temperatur ");
  const out = document.createElement("output");
  head.append(out);
  const input = document.createElement("input");
  input.type = "range";
  input.min = String(TMIN);
  input.max = String(TMAX);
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
  const dop = choiceRow({
    ariaLabel: "Donorer per kubikkcentimeter",
    label: "Donorer",
    items: DOPS.map((d) => ({ value: d.value, label: d.label, html: tex(d.tex) })),
    onPick: (v) => {
      state.dop = v;
      dop.sync(v);
      render();
    },
    signal,
  });
  dop.sync(state.dop);
  // choiceRow tar en hel rad; på en bred scene får den stå på raden med glideren.
  dop.el.style.flexBasis = "auto";
  controls.append(label, dop.el);

  function render() {
    const { w, h: hDesk } = getSize();
    const wide = w >= WIDE;
    const h = wide ? hDesk : STACK_H;
    if (stage.style.height !== `${h}px`) stage.style.height = stage.style.minHeight = `${h}px`;
    if (w < 200 || h < 300) return;

    const c = curvesFor(state.dop);
    const s = solve(state.T, c.Nd);
    const ionFrac = Math.exp(s.lnd - s.lnNd);
    const pRel = Math.exp(s.lp - s.lnNd);
    const nIon = Math.round(NDON * ionFrac);
    const nHole = Math.round(NDON * pRel);
    const nElec = nIon + nHole;

    // ── oppsett ──
    let lx0, lx1, yT, yc, yd, yv, yB, gx0, gx1, gTop, gBot;
    if (wide) {
      lx0 = 4;
      lx1 = Math.round(w * 0.48);
      yT = 6;
      yc = 100;
      yd = 142; // E_c − E_d er ikke i skala (se toppen)
      yv = h - 98;
      yB = h - 6;
      gx0 = lx1 + 64;
      gx1 = w - 14;
      gTop = 28;
      gBot = h - 42;
    } else {
      lx0 = 2;
      lx1 = w - 4;
      yT = 6;
      yc = 90;
      yd = 126;
      yv = 226;
      yB = 312;
      gx0 = 48;
      gx1 = w - 14;
      gTop = 350;
      gBot = h - 42;
    }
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

    // ── nivåbildet ──
    const ax0 = lx0 + (wide ? 30 : 26); // nivålinjene begynner her; etikettene står til venstre
    const ax1 = lx1;
    g += `<rect x="${P(ax0)}" y="${P(yT)}" width="${P(ax1 - ax0)}" height="${P(yc - yT)}" style="fill:var(--fg);fill-opacity:0.06"/>`;
    g += `<rect x="${P(ax0)}" y="${P(yv)}" width="${P(ax1 - ax0)}" height="${P(yB - yv)}" style="fill:var(--fg);fill-opacity:0.06"/>`;
    g += `<rect x="${P(ax0)}" y="${P(yc)}" width="${P(ax1 - ax0)}" height="${P(yv - yc)}" style="fill:var(--orange);fill-opacity:0.15"/>`;
    for (const y of [yc, yv]) g += `<line x1="${P(ax0)}" y1="${P(y)}" x2="${P(ax1)}" y2="${P(y)}" style="stroke:var(--fg);stroke-width:1.8"/>`;
    math(lx0, yc + 4, "E_c");
    math(lx0, yd + 4, "E_d");
    math(lx0, yv + 4, "E_v");
    g += `<text x="${P(ax0 + 6)}" y="${P(yT + 15)}" style="${TXT("var(--muted)")}">ledningsbånd</text>`;
    g += `<text x="${P(ax0 + 6)}" y="${P(yB - 7)}" style="${TXT("var(--muted)")}">valensbånd</text>`;

    // μ: lineært i hvert av stykkene [E_v, E_g/2], [E_g/2, E_d] og [E_d, E_c], siden E_d–E_c er strukket;
    // midten av gapet står midt i det tegnede gapet
    const yMid = (yc + yv) / 2;
    const half = s.Ec / 2;
    const yMu = s.mu >= s.Ed
      ? yd - ((Math.min(s.mu, s.Ec) - s.Ed) / (s.Ec - s.Ed)) * (yd - yc)
      : s.mu >= half
        ? yMid - ((s.mu - half) / (s.Ed - half)) * (yMid - yd)
        : yv - (Math.max(s.mu, 0) / half) * (yv - yMid);
    g += `<line x1="${P(ax0)}" y1="${P(yMu)}" x2="${P(ax1 - 16)}" y2="${P(yMu)}" style="stroke:var(--fg);stroke-width:1.2;stroke-dasharray:4 3"/>`;
    math(ax1 - 3, yMu + 4, "\\mu", "var(--fg)", "end");

    // donorene
    const dx0 = ax0 + (wide ? 14 : 10);
    const dx1 = ax1 - (wide ? 26 : 22);
    // på en smal scene står donorene tettere; prikken krymper så den aldri rører naboen
    const rD = Math.min(5, ((dx1 - dx0) / (NDON - 1) - 2.2) / 2);
    const ionized = new Set(ION_ORDER.slice(0, nIon));
    for (let i = 0; i < NDON; i++) {
      const x = dx0 + ((dx1 - dx0) * i) / (NDON - 1);
      g += `<line x1="${P(x - 4.5)}" y1="${P(yd)}" x2="${P(x + 4.5)}" y2="${P(yd)}" style="stroke:var(--fg);stroke-width:2;stroke-linecap:round"/>`;
      if (ionized.has(i)) {
        // det ioniserte donoratomet: streken blir et «+»
        g += `<line x1="${P(x)}" y1="${P(yd - 4.5)}" x2="${P(x)}" y2="${P(yd + 4.5)}" style="stroke:var(--fg);stroke-width:2;stroke-linecap:round"/>`;
      } else {
        g += `<circle cx="${P(x)}" cy="${P(yd - rD - 1.5)}" r="${P(rD)}" style="fill:var(--accent);stroke:var(--canvas-bg);stroke-width:1.2"/>`;
      }
    }

    // elektronene i ledningsbåndet og hullene i valensbåndet
    const bx0 = ax0 + 8;
    const bx1 = ax1 - 8;
    const eTop = yT + 22;
    const eBot = yc - 6;
    for (let k = 0; k < Math.min(CAP, nElec); k++) {
      const [u, v] = E_SPOTS[k];
      g += `<circle cx="${P(bx0 + u * (bx1 - bx0))}" cy="${P(eTop + v * (eBot - eTop))}" r="5" style="fill:var(--accent);stroke:var(--canvas-bg);stroke-width:1.2"/>`;
    }
    if (nElec > CAP) g += `<text x="${P(ax1 - 6)}" y="${P(yT + 15)}" text-anchor="end" style="${TXT()}">+ flere</text>`;
    const hTop = yv + 6;
    const hBot = yB - 22;
    for (let k = 0; k < Math.min(CAP, nHole); k++) {
      const [u, v] = H_SPOTS[k];
      g += `<circle cx="${P(bx0 + u * (bx1 - bx0))}" cy="${P(hTop + v * (hBot - hTop))}" r="4.5" style="fill:var(--canvas-bg);stroke:var(--red);stroke-width:2"/>`;
    }
    if (nHole > CAP) g += `<text x="${P(ax1 - 6)}" y="${P(yB - 7)}" text-anchor="end" style="${TXT()}">+ flere</text>`;

    // ── grafen ──
    const X = (T) => gx0 + (T / TMAX) * (gx1 - gx0);
    const Y = (lg) => gBot - ((Math.max(LG_LO - 0.5, Math.min(LG_HI + 0.5, lg)) - LG_LO) / (LG_HI - LG_LO)) * (gBot - gTop);
    g += `<defs><clipPath id="${clipId}"><rect x="${P(gx0)}" y="${P(gTop - 2)}" width="${P(gx1 - gx0 + 2)}" height="${P(gBot - gTop + 2)}"/></clipPath></defs>`;
    g += `<line x1="${P(gx0)}" y1="${P(gBot)}" x2="${P(gx1)}" y2="${P(gBot)}" style="stroke:var(--border-strong);stroke-width:1"/>`;
    g += `<line x1="${P(gx0)}" y1="${P(gTop)}" x2="${P(gx0)}" y2="${P(gBot)}" style="stroke:var(--border-strong);stroke-width:1"/>`;
    for (let k = LG_LO; k <= LG_HI; k++) {
      const y = Y(k);
      g += `<line x1="${P(gx0 - 4)}" y1="${P(y)}" x2="${P(gx0)}" y2="${P(y)}" style="stroke:var(--border-strong);stroke-width:1"/>`;
      math(gx0 - 7, y + 4, `10^{${k}}`, "var(--muted)", "end");
    }
    for (let T = 0; T <= TMAX; T += 100) {
      const x = X(T);
      g += `<line x1="${P(x)}" y1="${P(gBot)}" x2="${P(x)}" y2="${P(gBot + 4)}" style="stroke:var(--border-strong);stroke-width:1"/>`;
      g += `<text x="${P(x)}" y="${P(gBot + 17)}" text-anchor="middle" style="${TXT("var(--muted)")}">${T}</text>`;
    }
    math(gx1, gBot + 35, "T\\;(\\mathrm K)", "var(--muted)", "end");
    seq(gx0 - 36, gTop - 16, [{ t: "tetthet " }, { m: "(\\mathrm{cm^{-3}})" }], "var(--muted)");

    // N_d og kurvene
    const yNd = Y(c.lgNd);
    g += `<line x1="${P(gx0)}" y1="${P(yNd)}" x2="${P(gx1)}" y2="${P(yNd)}" style="stroke:var(--border);stroke-width:1.2;stroke-dasharray:5 4"/>`;
    const path = (key) => c.pts.map((q, i) => `${i ? "L" : "M"}${P(X(q.T))} ${P(Y(q[key]))}`).join("");
    g += `<g clip-path="url(#${clipId})">`;
    g += `<path d="${path("i")}" style="fill:none;stroke:var(--muted);stroke-width:1.2"/>`;
    g += `<path d="${path("p")}" style="fill:none;stroke:var(--red);stroke-width:1.5;stroke-dasharray:5 3"/>`;
    g += `<path d="${path("n")}" style="fill:none;stroke:var(--fg);stroke-width:2"/>`;
    g += `</g>`;

    // T nå
    const xT = X(s.T);
    g += `<line x1="${P(xT)}" y1="${P(gTop)}" x2="${P(xT)}" y2="${P(gBot)}" style="stroke:var(--border-strong);stroke-width:1;stroke-dasharray:3 3"/>`;

    // ordene ved kurvene
    const lg10 = c.pts[0].n;
    // midt i stigningen, men minst 46 px under platået, så ordet ikke klemmes inntil «ekstrinsikk»
    const pxDec = (gBot - gTop) / (LG_HI - LG_LO);
    const lgRise = Math.max(lg10 + 0.2, Math.min((lg10 + c.lgNd + Math.log10(0.9)) / 2, c.lgNd - 46 / pxDec));
    const tRise = tAt(c, "n", lgRise);
    g += `<text x="${P(X(tRise) + 9)}" y="${P(Y(lgRise) + 4)}" style="${TXT()}">utfrysing</text>`;
    // midt på platået, men skjøvet til venstre om n_i-kurven ellers ville gått gjennom ordet (smal graf, 10¹⁴)
    const wEks = 11 * 7; // «ekstrinsikk», 11 tegn à ~7 px
    const xEksMax = X(tAt(c, "i", c.lgNd - 22 / pxDec)) - 6 - wEks / 2;
    const xEks = Math.max(X(c.T90) + 4 + wEks / 2, Math.min(X((c.T90 + c.T2) / 2), xEksMax));
    g += `<text x="${P(xEks)}" y="${P(yNd + 19)}" text-anchor="middle" style="${TXT()}">ekstrinsikk</text>`;
    const lgTop = c.pts[c.pts.length - 1].n;
    const lgHot = (c.lgNd + Math.log10(2) + lgTop) / 2;
    const tHot = tAt(c, "n", lgHot, c.T2);
    g += `<text x="${P(X(tHot) - 10)}" y="${P(Y(lgHot) - 3)}" text-anchor="end" style="${TXT()}">intrinsikk</text>`;
    math(X(c.T90) + 6, yNd - 11, "n");
    math(gx1 - 2, yNd - 6, "N_d", "var(--muted)", "end");
    const lgP = (LG_LO + c.lgNd) / 2;
    math(X(tAt(c, "p", lgP)) + 7, Y(lgP) + 8, "p", "var(--red)");
    const lgI = LG_LO + 1;
    math(X(tAt(c, "i", lgI)) - 7, Y(lgI) + 2, "n_i", "var(--muted)", "end");

    const yN = Y(s.ln * Math.LOG10E);
    g += `<circle cx="${P(xT)}" cy="${P(yN)}" r="6" style="fill:var(--accent);stroke:var(--canvas-bg);stroke-width:2"/>`;

    const region = s.T < c.T90
      ? `utfrysing: ${ionFrac < 0.5 ? "de fleste" : "noen av"} elektronene sitter på donorene`
      : s.T >= c.T2 ? "intrinsikt: elektronene fra valensbåndet er flere enn donorene"
        : "ekstrinsikt: n er omtrent lik donortettheten";
    const pct = 100 * ionFrac;
    const pctTxt = pct < 1 ? fmt(pct, 1) : String(Math.min(100, Math.round(pct)));
    const doLabel = DOPS.find((d) => d.value === state.dop).label;
    stage.innerHTML =
      `<svg width="100%" height="100%" viewBox="0 0 ${P(w)} ${P(h)}" role="img" ` +
      `aria-label="Germanium med ${doLabel} arsendonorer ved ${s.T} K. ${pctTxt} % av donorene er ionisert, ` +
      `og n er ${sci(Math.exp(s.ln))} cm⁻³. Området er ${region}." ` +
      `style="display:block;user-select:none;-webkit-user-select:none">${g}</svg>`;
  }

  onResize(render);
  render();
}
