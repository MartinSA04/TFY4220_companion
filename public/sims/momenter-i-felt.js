/**
 * Momenter i et magnetfelt, for TFY4220, modulen «Diamagnetisme og paramagnetisme».
 *
 * Modellen (Kittel kap. 11): 64 ioner på et 8 × 8-gitter, hvert i en tilstand m_J ∈ {−J, …, J} med energien
 * E = gμ_Bμ_0H m_J og momentkomponenten μ_z = −gμ_B m_J langs feltet. Den laveste tilstanden, m_J = −J, har
 * momentet langs feltet. μ_B/k_B = 0,6717 K/T. Ionene er ett spinn (J = ½, g = 2), Fe³⁺ (J = 5/2, g = 2) og
 * Gd³⁺ (J = 7/2, g = 2). Varmebad: hvert ion trekker en ny m_J fra Boltzmann-fordelingen ved feltet og
 * temperaturen nå i snitt RATE = 2,4 ganger i sekundet, det vil si rundt 4 % av ionene per bilde ved
 * 60 bilder/s, så bildet flimrer termisk og følger etter når feltet eller temperaturen endres. Med redusert
 * bevegelse, på pause og når ionet byttes, trekkes alle ionene på nytt med en gang.
 *
 * Kontrolltall: ett spinn ved 300 K og 1 T gir x = gμ_Bμ_0HJ/k_BT = 0,00224 og B_J = 0,2 %, så pilene ser
 * tilfeldige ut; Gd³⁺ ved 1,3 K og 5 T gir x = 18,1 og B_J = 0,998.
 *
 * Til venstre (øverst på smal scene) prøven: ionene som små sirkler, hver med en loddrett pil gjennom seg med
 * lengden μ_z/(gμ_BJ) av full lengde, altså 2J + 1 mulige lengder, opp langs feltet. Ved siden av står
 * feltpilen μ_0H, som vokser fra en stump ved 0 T til nesten hele høyden ved 5 T. Til høyre (nederst) grafen
 * y = B_J(x) = M/(n g μ_B J) mot μ_0H/T fra 0 til 5 T/K, der x = g J (μ_B/k_B) μ_0H/T, for alle tre ionene
 * (det valgte heltrukket, de andre svakere), Curies lov y = (J + 1)x/3J for det valgte ionet (stiplet,
 * klippet ved 1), en stiplet linje ved 1 og punktet for feltet og temperaturen nå. Navnene på kurvene står
 * der de ikke krysser en kurve, Curie-linjen, linjen ved 1 eller et annet navn, og nærmere sin egen kurve
 * enn noen annen. På scenen på 786 px får alle tre plass med ladning; på smalere scener står Fe og Gd uten
 * ladning når det trengs, og på telefon kan ett navn falle bort.
 * 64 ioner er få: et virkelig stykke har rundt 10²² per cm³, så pilene i prøven svinger mer rundt
 * middelverdien enn i et virkelig stoff. Temperaturglideren er logaritmisk, og verdien er avrundet (0,1 K
 * under 10 K, 1 K under 100 K, 5 K over); fysikken bruker den avrundede verdien, så 1 T ved 2,0 K og 5 T ved
 * 10 K gir samme punkt.
 *
 * Laget for PC: fra 600 px bredde står prøven (37 px per ion) og grafen side om side i høyden fra
 * <Simulation height>, og kontrollene ligger på én rad. Smalere scener stabler dem og setter scenen til
 * STACK_H.
 *
 * Kontrakt: default-eksporter init(api), api = { stage, controls, getSize, onResize, signal, mathLabels, tex }.
 */
import { choiceRow, fmt } from "./_controls.js";

const MU_K = 0.6717; // μ_B/k_B i K/T
const IONS = {
  spinn: { J: 0.5, g: 2, label: "Ett spinn", tex: null, word: "ett spinn" },
  fe: { J: 2.5, g: 2, label: "Fe³⁺", tex: "\\mathrm{Fe}^{3+}", short: "\\mathrm{Fe}", word: "Fe³⁺" },
  gd: { J: 3.5, g: 2, label: "Gd³⁺", tex: "\\mathrm{Gd}^{3+}", short: "\\mathrm{Gd}", word: "Gd³⁺" },
};
const ORDER = ["spinn", "fe", "gd"];
const NX = 8; // ioner per rad
const N = NX * NX;
const B_MAX = 5; // T
const T_MIN = 1; // K
const T_MAX = 300;
const T_STEPS = 600; // glideren går fra 0 til T_STEPS, logaritmisk i T
const U_MAX = 5; // T/K, grafens akse μ_0H/T
const Y_MAX = 1.1; // plass over linjen ved 1 til «Curies lov»
const RATE = 2.4; // nye trekk per ion per sekund
const WIDE = 600;
const STACK_H = 640;

const HALO = "paint-order:stroke;stroke:var(--canvas-bg);stroke-width:4px;stroke-linejoin:round";
const P = (x) => x.toFixed(1);
const TXT = (fill = "var(--fg)") => `font-family:var(--font-mono);font-size:var(--text-xs);fill:${fill};${HALO}`;

/** Brillouin-funksjonen B_J(x), uten NaN ved x → 0. */
function brillouin(J, x) {
  if (Math.abs(x) < 1e-3) return ((J + 1) / (3 * J)) * x;
  const a = (2 * J + 1) / (2 * J);
  const b = 1 / (2 * J);
  return a / Math.tanh(a * x) - b / Math.tanh(b * x);
}
/** y = M/(n g μ_B J) ved μ_0H/T = u (T/K). */
const yOf = (ion, u) => brillouin(ion.J, ion.g * ion.J * MU_K * u);
/** Helningen til Curies lov i y mot u: (J + 1)/3J · g J μ_B/k_B. */
const curieSlope = (ion) => ((ion.J + 1) / 3) * ion.g * MU_K;

/** Temperaturen fra glideren, avrundet slik den vises: 1,0 … 9,9 K, 10 … 99 K, 100 … 300 K i steg på 5. */
function tFromSlider(s) {
  const t = T_MIN * (T_MAX / T_MIN) ** (s / T_STEPS);
  if (t < 9.95) return Math.round(t * 10) / 10;
  if (t < 99.5) return Math.round(t);
  return Math.round(t / 5) * 5;
}
const tText = (t) => (t < 10 ? `${fmt(t, 1)} K` : `${t} K`);
const bText = (b) => `${fmt(b, 2)} T`;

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
  const state = { ion: "spinn", B: 1, s: T_STEPS, T: T_MAX };
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let playing = !reduceMotion;

  // ── ionene: k = 0 … 2J er tilstanden m_J = −J + k; k = 0 har momentet langs feltet ──
  const ks = new Uint8Array(N);
  let cdf = [1];
  /** Den kumulative Boltzmann-fordelingen over k ved feltet og temperaturen nå. */
  function updateCdf() {
    const ion = IONS[state.ion];
    const nS = Math.round(2 * ion.J) + 1;
    const a = (ion.g * MU_K * state.B) / state.T; // E/k_BT per enhet m_J
    cdf = [];
    let sum = 0;
    for (let k = 0; k < nS; k++) {
      sum += Math.exp(-a * k); // relativt til den laveste tilstanden, så ingen overflyt
      cdf.push(sum);
    }
    for (let k = 0; k < nS; k++) cdf[k] /= sum;
  }
  function draw1() {
    const r = Math.random();
    let k = 0;
    while (k < cdf.length - 1 && r >= cdf[k]) k++;
    return k;
  }
  function resampleAll() {
    for (let i = 0; i < N; i++) ks[i] = draw1();
  }
  updateCdf();
  resampleAll();

  // ── kontroller ──
  const ionRow = choiceRow({
    ariaLabel: "Ion",
    items: ORDER.map((k) => ({ value: k, label: IONS[k].label, html: IONS[k].tex ? tex(IONS[k].tex) : undefined })),
    onPick: (v) => {
      state.ion = v;
      ionRow.sync(v);
      updateCdf();
      resampleAll(); // de gamle tilstandene hører til en annen J
      render();
    },
    signal,
  });
  ionRow.sync(state.ion);
  // choiceRow tar en hel rad; på en bred scene deler den raden med glidere og Pause.
  ionRow.el.style.flexBasis = "auto";

  /** En glider med navn og verdi i ett spenn, så de står på én linje over glideren. */
  function slider({ nameHtml, aria, min, max, step, value, onInput }) {
    const label = document.createElement("label");
    const head = document.createElement("span");
    head.innerHTML = nameHtml;
    const out = document.createElement("output");
    head.append(out);
    const input = document.createElement("input");
    input.type = "range";
    input.min = String(min);
    input.max = String(max);
    input.step = String(step);
    input.value = String(value);
    input.setAttribute("aria-label", aria);
    label.append(head, input);
    input.addEventListener("input", () => onInput(Number(input.value)), { signal });
    return { label, out, input };
  }
  const fSl = slider({
    nameHtml: `Felt ${tex("\\mu_0H")} `,
    aria: "Feltet μ0H i tesla",
    min: 0,
    max: B_MAX,
    step: 0.05,
    value: state.B,
    onInput: (v) => {
      state.B = v;
      syncOut();
      changed();
    },
  });
  const tSl = slider({
    nameHtml: "Temperatur ",
    aria: "Temperaturen T, logaritmisk skala",
    min: 0,
    max: T_STEPS,
    step: 1,
    value: state.s,
    onInput: (v) => {
      state.s = v;
      state.T = tFromSlider(v);
      syncOut();
      changed();
    },
  });
  function syncOut() {
    fSl.out.textContent = bText(state.B);
    tSl.out.textContent = tText(state.T);
    fSl.input.setAttribute("aria-valuetext", bText(state.B));
    tSl.input.setAttribute("aria-valuetext", tText(state.T));
  }
  syncOut();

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
  controls.append(ionRow.el, fSl.label, tSl.label, playBtn);

  /** Feltet eller temperaturen er endret: varmebadet følger etter, eller alle trekkes på nytt med en gang. */
  function changed() {
    updateCdf();
    if (!raf) resampleAll();
    render();
  }

  // ── tegningen ──
  let arrowEls = [];
  let geo = null;
  let labelCache = null;

  /** Pilen gjennom ion i: lengden len ∈ [−1, 1] av full lengde, opp = langs feltet. */
  function arrowPath(i) {
    const { cx0, cy0, cell, full, head } = geo;
    const ion = IONS[state.ion];
    const len = (ion.J - ks[i]) / ion.J;
    const x = cx0 + ((i % NX) + 0.5) * cell;
    const cy = cy0 + (Math.floor(i / NX) + 0.5) * cell;
    const L = Math.abs(len) * full;
    const dir = len > 0 ? -1 : 1; // SVG-y peker ned
    const tip = cy + (dir * L) / 2;
    const tail = cy - (dir * L) / 2;
    const hl = Math.min(head, 0.7 * L);
    const hw = hl * 0.62;
    const base = tip - dir * hl;
    return `M${P(x)} ${P(tail)}V${P(base)}M${P(x)} ${P(tip)}L${P(x - hw)} ${P(base)}L${P(x + hw)} ${P(base)}Z`;
  }

  function render() {
    const { w, h: hDesk } = getSize();
    const wide = w >= WIDE;
    const h = wide ? hDesk : STACK_H;
    if (stage.style.height !== `${h}px`) stage.style.height = stage.style.minHeight = `${h}px`;
    if (w < 200 || h < 300) return;
    const ion = IONS[state.ion];
    const B = state.B;
    const T = state.T;
    const u = B / T;
    const x = ion.g * ion.J * MU_K * u;
    const yNow = yOf(ion, u);
    let g = "";
    mathLabels.clear();
    // KaTeX-etiketter; y er grunnlinjen en SVG-tekst ville hatt, midten av etiketten ligger 4 px over.
    const math = (xx, yy, src, color = "var(--fg)", anchor = "start", size = 12) =>
      mathLabels.add(xx, yy - 4, src, { color, anchor, size, halo: true });

    // ── oppsett ──
    let cell, cx0, cy0, fx, gx0, gx1, gTop, gBot;
    if (wide) {
      // Prøven får 37 px per ion; resten av bredden går til grafen, der kurvene for Fe³⁺ og Gd³⁺ er bratte.
      cell = Math.floor(Math.min(37, (h - 56) / NX, (w * 0.46 - 56) / NX));
      cx0 = 50;
      cy0 = Math.round((h - NX * cell) / 2);
      fx = 24;
      gx0 = cx0 + NX * cell + 52;
      gx1 = w - 16;
      gTop = 32;
      gBot = h - 26;
    } else {
      cell = Math.floor(Math.min(36, (w - 50) / NX));
      cx0 = Math.round(40 + (w - 40 - 10 - NX * cell) / 2);
      cy0 = 30;
      fx = 18;
      gx0 = 46;
      gx1 = w - 14;
      gTop = cy0 + NX * cell + 54;
      gBot = h - 26;
    }
    const gridH = NX * cell;
    geo = { cx0, cy0, cell, full: cell * 0.8, head: wide ? 8 : 7 };

    // ── prøven ──
    const rIon = wide ? 5.5 : 4.5;
    for (let i = 0; i < N; i++) {
      const cxI = cx0 + ((i % NX) + 0.5) * cell;
      const cyI = cy0 + (Math.floor(i / NX) + 0.5) * cell;
      g += `<circle cx="${P(cxI)}" cy="${P(cyI)}" r="${rIon}" style="fill:var(--bg-elevated);stroke:var(--border-strong);stroke-width:1"/>`;
    }
    g += `<g style="fill:var(--accent);stroke:var(--accent);stroke-width:2.3;stroke-linejoin:round">`;
    for (let i = 0; i < N; i++) g += `<path class="mom" d="${arrowPath(i)}"/>`;
    g += `</g>`;

    // feltpilen ved siden av prøven, fra en stump ved 0 T til nesten hele høyden ved 5 T
    const fBase = cy0 + gridH;
    const stub = 12;
    const fLen = stub + (gridH - 26 - stub) * (B / B_MAX);
    const fTip = fBase - fLen;
    const fhl = Math.min(11, fLen * 0.8);
    g += `<path d="M${P(fx)} ${P(fBase)}V${P(fTip + fhl)}" style="fill:none;stroke:var(--muted);stroke-width:3"/>`;
    g += `<path d="M${P(fx)} ${P(fTip)}L${P(fx - 6.5)} ${P(fTip + fhl)}L${P(fx + 6.5)} ${P(fTip + fhl)}Z" style="fill:var(--muted);stroke:var(--muted);stroke-width:1;stroke-linejoin:round"/>`;
    mathLabels.add(fx, fTip - 5, "\\mu_0 H", { color: "var(--muted)", anchor: "middle", valign: "bottom", size: 12, halo: true });

    // ── grafen ──
    const UX = (uu) => gx0 + (uu / U_MAX) * (gx1 - gx0);
    const YY = (yy) => gBot - (yy / Y_MAX) * (gBot - gTop);
    // akser og merker
    g += `<line x1="${P(gx0)}" y1="${P(gBot)}" x2="${P(gx1)}" y2="${P(gBot)}" style="stroke:var(--border-strong);stroke-width:1"/>`;
    g += `<line x1="${P(gx0)}" y1="${P(gTop - 6)}" x2="${P(gx0)}" y2="${P(gBot)}" style="stroke:var(--border-strong);stroke-width:1"/>`;
    for (let k = 0; k <= U_MAX; k++) {
      const xx = UX(k);
      g += `<line x1="${P(xx)}" y1="${P(gBot)}" x2="${P(xx)}" y2="${P(gBot + 4)}" style="stroke:var(--border-strong);stroke-width:1"/>`;
      g += `<text x="${P(xx)}" y="${P(gBot + 17)}" text-anchor="middle" style="${TXT("var(--muted)")}">${k}</text>`;
    }
    for (const yy of [0, 0.5, 1]) {
      const py = YY(yy);
      g += `<line x1="${P(gx0 - 4)}" y1="${P(py)}" x2="${P(gx0)}" y2="${P(py)}" style="stroke:var(--border-strong);stroke-width:1"/>`;
      g += `<text x="${P(gx0 - 7)}" y="${P(py + 4)}" text-anchor="end" style="${TXT("var(--muted)")}">${yy === 0.5 ? "0,5" : yy}</text>`;
    }
    // aksenavnet inne i grafen nede til høyre, der ingen kurve går
    math(gx1, gBot - 8, "\\mu_0H/T\\;(\\mathrm{T/K})", "var(--muted)", "end");
    math(gx0 - 8, gTop - 16, "M/ng\\mu_BJ", "var(--muted)");
    // linjen ved 1
    g += `<line x1="${P(gx0)}" y1="${P(YY(1))}" x2="${P(gx1)}" y2="${P(YY(1))}" style="stroke:var(--border-strong);stroke-width:1;stroke-dasharray:5 4"/>`;

    // kurvene, tett nær null der de er brattest
    const NP = 220;
    const pts = {};
    for (const k of ORDER) {
      pts[k] = [];
      for (let i = 0; i <= NP; i++) {
        const uu = U_MAX * (i / NP) ** 1.6;
        pts[k].push([UX(uu), YY(yOf(IONS[k], uu))]);
      }
    }
    // Curies lov for det valgte ionet, klippet ved 1
    const uEnd = 1 / curieSlope(ion);
    const cPts = [];
    for (let i = 0; i <= 40; i++) cPts.push([UX((uEnd * i) / 40), YY(i / 40)]);
    g += `<line x1="${P(UX(0))}" y1="${P(YY(0))}" x2="${P(UX(uEnd))}" y2="${P(YY(1))}" style="stroke:var(--fg);stroke-width:1.3;stroke-dasharray:6 4"/>`;
    const drawOrder = ORDER.filter((k) => k !== state.ion).concat(state.ion);
    for (const k of drawOrder) {
      const on = k === state.ion;
      const d = pts[k].map(([px, py], i) => `${i ? "L" : "M"}${P(px)} ${P(py)}`).join("");
      g += `<path d="${d}" style="fill:none;stroke:${on ? "var(--fg)" : "var(--muted)"};stroke-width:${on ? 1.8 : 1.2};stroke-linejoin:round"/>`;
    }

    // navnene: «Curies lov» ved enden av den stiplede linjen, over linjen ved 1; ionene der de ikke krysser noe
    const cLabW = wordWidth("Curies lov");
    const cx = Math.min(UX(uEnd) + 5, gx1 - cLabW - 2);
    g += `<text x="${P(cx)}" y="${P(YY(1) - 6)}" style="${TXT()}">Curies lov</text>`;
    // Navnene på kurvene står der de ikke krysser en kurve, Curie-linjen, linjen ved 1 eller et annet navn, og
    // nærmere sin egen kurve enn noen annen. Får ikke alle plass, prøves navnene uten ladning (Fe, Gd); et
    // navn som fortsatt ikke får plass, faller bort (bare på smale scener).
    const placed0 = [{ x0: cx, x1: cx + cLabW, y0: YY(1) - 18, y1: YY(1) - 3 }];
    // [x, y, klaring]: kurvene og linjen ved 1 med 3 px, den stiplede Curie-linjen med 4 px
    const obstacles = [...ORDER.flatMap((k) => pts[k].map(([px, py]) => [px, py, 3])), ...cPts.map(([px, py]) => [px, py, 4])];
    for (let xx = gx0; xx <= gx1; xx += 4) obstacles.push([xx, YY(1), 3]);
    // under linjen ved 1, og over foten nær origo der kurvene ligger for tett til å skilles
    const narrow = gx1 - gx0 < 300;
    const box = { x0: gx0 + 3, x1: gx1 - 2, y0: YY(1) + 4, y1: YY(narrow ? 0.25 : 0.12) };
    const dist = (r, list) => {
      let d = Infinity;
      for (const [px, py] of list) d = Math.min(d, Math.hypot(Math.max(r.x0 - px, 0, px - r.x1), Math.max(r.y0 - py, 0, py - r.y1)));
      return d;
    };
    const texOf = (k, short) => (short ? IONS[k].short : IONS[k].tex);
    const widthOf = (k, short) => (IONS[k].tex ? mathLabels.width(texOf(k, short), 12) : wordWidth(IONS[k].label));
    // En stigende kurve har ledig plass over til venstre (L) og under til høyre (R) for hvert punkt.
    const pref = { gd: ["L", 1.0], fe: ["R", 1.0], spinn: ["R", 1.8] };
    function placeLabels(short) {
      const placed = [...placed0];
      const out = [];
      const free = (r) => {
        if (r.x0 < box.x0 || r.x1 > box.x1 || r.y0 < box.y0 || r.y1 > box.y1) return false;
        for (const [px, py, m] of obstacles) if (px > r.x0 - m && px < r.x1 + m && py > r.y0 - m && py < r.y1 + m) return false;
        for (const q of placed) if (!(r.x1 < q.x0 - 6 || r.x0 > q.x1 + 6 || r.y1 < q.y0 - 3 || r.y0 > q.y1 + 3)) return false;
        return true;
      };
      const mine = (r, k) => dist(r, pts[k]) < Math.min(...ORDER.filter((o) => o !== k).map((o) => dist(r, pts[o])));
      for (const k of ["gd", "fe", "spinn"]) {
        const lw = widthOf(k, short);
        const lh = IONS[k].tex ? (short ? 12 : 15) : 12; // synlig høyde: KaTeX med hevet skrift, mono-tekst
        const [side0, u0] = pref[k];
        // Kandidater: navnet til venstre eller høyre for et punkt på kurven, dx fra punktet og med midten dy
        // over eller under det.
        const cands = [];
        for (let i = 0; i <= NP; i += 2) {
          const [px, py] = pts[k][i];
          const base = Math.abs(U_MAX * (i / NP) ** 1.6 - u0);
          for (const side of ["L", "R"]) {
            const dyPref = side === "L" ? -(lh / 2 + 4) : lh / 2 + 4;
            for (const dx of [4, 7, 10]) {
              for (const f of [-1, -0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.75, 1]) {
                const dy = f * (lh / 2 + 4);
                const x0 = side === "L" ? px - dx - lw : px + dx;
                const r = { x0, x1: x0 + lw, y0: py + dy - lh / 2, y1: py + dy + lh / 2 };
                cands.push({ r, cost: base + (side === side0 ? 0 : 0.6) + 0.01 * dx + 0.004 * Math.abs(dy - dyPref) });
              }
            }
          }
        }
        cands.sort((p, q) => p.cost - q.cost);
        const r = cands.find((c) => free(c.r) && mine(c.r, k))?.r;
        if (!r) continue;
        placed.push(r);
        out.push({ k, r, src: texOf(k, short), lh });
      }
      return out;
    }
    // Plasseringen avhenger bare av ionet, størrelsen og bredden på navnene, ikke av feltet eller
    // temperaturen, så den regnes ut én gang og huskes mens glideren dras.
    const key = [state.ion, w, h, cLabW, ...ORDER.map((k) => widthOf(k, false))].join("|");
    if (!labelCache || labelCache.key !== key) {
      let names = placeLabels(false);
      if (names.length < ORDER.length) {
        const shortNames = placeLabels(true);
        if (shortNames.length > names.length) names = shortNames;
      }
      labelCache = { key, names };
    }
    for (const { k, r, src, lh } of labelCache.names) {
      const col = k === state.ion ? "var(--fg)" : "var(--muted)";
      // KaTeX midt i boksen (hevet skrift øverst); mono-teksten på grunnlinjen 2 px over bunnen
      if (src) mathLabels.add(r.x0, (r.y0 + r.y1) / 2 - (lh > 12 ? 1 : 0), src, { color: col, anchor: "start", size: 12, halo: true });
      else g += `<text x="${P(r.x0)}" y="${P(r.y1 - 2)}" style="${TXT(col)}">${IONS[k].label}</text>`;
    }

    // punktet for feltet og temperaturen nå
    g += `<circle cx="${P(UX(u))}" cy="${P(YY(yNow))}" r="5.5" style="fill:var(--accent);stroke:var(--canvas-bg);stroke-width:2"/>`;

    const pct = 100 * yNow;
    const pctS = pct > 99.9 ? fmt(pct, 2) : fmt(pct, 1);
    const xs = x === 0 ? "0" : x < 0.01 ? fmt(x, 4) : x < 10 ? fmt(x, 2) : fmt(x, 1);
    const look = pct < 5 ? "pilene ser tilfeldige ut" : pct > 95 ? "nesten alle pilene peker langs feltet" : "flere piler peker langs feltet enn mot det";
    stage.innerHTML =
      `<svg width="100%" height="100%" viewBox="0 0 ${P(w)} ${P(h)}" role="img" ` +
      `aria-label="64 ioner, ${ion.word}, ved ${tText(T)} i feltet ${bText(B)}: x = ${xs}, og magnetiseringen er ${pctS} % av den største mulige; ${look}." ` +
      `style="display:block;user-select:none;-webkit-user-select:none">${g}</svg>`;
    arrowEls = [...stage.querySelectorAll("path.mom")];
  }

  // ── animasjonen: varmebadet ──
  let raf = 0;
  let last = 0;
  let visible = false;
  let due = 0;
  function frame(now) {
    raf = 0;
    if (signal.aborted) return;
    const dt = Math.max(0, Math.min(0.05, (now - last) / 1000 || 0));
    last = now;
    due += N * RATE * dt;
    while (due >= 1) {
      due -= 1;
      const i = Math.floor(Math.random() * N);
      const k = draw1();
      if (k !== ks[i]) {
        ks[i] = k;
        if (arrowEls[i] && geo) arrowEls[i].setAttribute("d", arrowPath(i));
      }
    }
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
    else if (raf) {
      cancelAnimationFrame(raf);
      raf = 0;
    }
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
