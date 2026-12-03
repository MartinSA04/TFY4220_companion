/**
 * Spinn på et gitter, for TFY4220, modulen «Ferromagnetisme og antiferromagnetisme».
 *
 * Modellen: Ising-spinn s_i = ±1 (bare opp eller ned) med momentet μ_i på et todimensjonalt gitter med periodiske
 * kanter, energien E = −J Σ μ_i μ_j s_i s_j over alle par av nærmeste naboer, og Metropolis-trekk ved temperaturen
 * T (|J| = 1, k_B = 1). Fire tilfeller:
 *  - «Ferro»: kvadratisk gitter 16 × 16 (z = 4), J > 0, alle μ = 1.
 *  - «Antiferro»: det samme gitteret med J < 0.
 *  - «Ferri»: det samme gitteret med J < 0, μ = 1 på undergitter A (x + y partall) og 0,5 på undergitter B, som et
 *    sjakkbrett. Alle bindingene går mellom A og B.
 *  - «Trekanter»: trekantgitter med 16 ioner per rad og 18 rader (annenhver rad forskjøvet en halv avstand,
 *    z = 6, periodisk), J < 0, alle μ = 1.
 * Glideren gir t = T/T_c (Ferro) eller T/T_N (de tre andre), i enheter av overgangstemperaturen til det kvadratiske
 * gitteret med de samme bindingene (Onsager): k_BT_c = 2,269|J| for Ferro og Antiferro og 2,269 · 0,5|J| for Ferri
 * (μ_Aμ_B = 0,5 i hver binding). Trekanter får T_N til det kvadratiske gitteret med samme |J|; der ordner spinnene
 * seg ikke ved noen temperatur, for i hver trekant er minst to av de tre spinnene parallelle.
 *
 * Kontrolltall (Onsager): Ferro ved t = 0,5 har M = 0,998; ett spinn snudd mot fire naboer koster 8|J| = 7,1 k_BT,
 * så rundt 0,1 % av spinnene står snudd om gangen, og de snur straks tilbake. Ved t = 0,95 er M = 0,83 i et
 * uendelig gitter. Ferri i grunntilstanden har M = (128 − 64)/192 = 1/3 og N_s = 1.
 * Målt i simuleringen (glattet M): 0,998 ved t = 0,5 og 0,8–0,9 ved 0,9–0,95. 16 × 16 spinn er få, så overgangen
 * er utsmurt: ved t = 1 snur hele gitteret av og til (M gikk fra +0,8 til −0,8 på 12 s), ved 1,1 er |M| ≈ 0,5,
 * ved 1,2–1,3 vandrer M innenfor ±0,3–0,4, og ved 1,5 innenfor ±0,1. Antiferro gir det samme for N_s. Trekanter
 * ved t = 0,1 har nøyaktig én rød strek i hver trekant (288 av 864 par), M innenfor ±0,01, og mønsteret endrer seg
 * hele tiden: et spinn med tre naboer opp og tre ned snur uten å koste energi (126 av 288 spinn var annerledes etter
 * 2 s, 195 etter 10 s).
 *
 * Dynamikken: SWEEPS = 30 Metropolis-runder (N forsøk hver) per sekund, 0,5 per bilde ved 60 bilder/s, så ved
 * t = 0,5 blinker bare noen få spinn, nær t = 1 vokser og krymper store klynger, og ved t = 1,5 ser gitteret
 * tilfeldig ut. Tempoet er ikke i skala. Målerne viser M = Σμ_is_i/Σμ_i og N_s = Σ(−1)^{x+y}μ_is_i/Σμ_i, glattet
 * med et glidende snitt (τ = 0,5 s) så de ikke dirrer; N_s står ikke for Trekanter, som ikke har to undergitter.
 * Et nytt tilfelle og Nullstill starter fra grunntilstanden (Ferro alle opp, Antiferro og Ferri sjakkbrett,
 * Trekanter tilfeldig). Med redusert bevegelse og på pause kjøres 300 runder på en gang når temperaturen eller
 * tilfellet endres, og målerne viser snittet av de siste 150; Nullstill viser da grunntilstanden som den er
 * (Trekanter, som starter tilfeldig, får de 300 rundene).
 *
 * Tegningen: hvert ion en liten sirkel med en loddrett pil gjennom seg (kortere på B i Ferri), naboparene som svake
 * streker (halve streker ut over kanten for parene som går rundt de periodiske kantene), og hvert par med høy
 * utvekslingsenergi (motsatt vei når J > 0, samme vei når J < 0) som en tykk rød strek under pilene.
 *
 * Laget for PC: fra 600 px bredde står gitteret til venstre, så stort som høyden fra <Simulation height> gir, og de
 * to målerne til høyre; kontrollene ligger på én rad. Smalere scener har gitteret øverst i full bredde og målerne
 * side om side under; scenen blir 600–690 px høy (STACK_B, STACK_TRACK).
 *
 * Kontrakt: default-eksporter init(api), api = { stage, controls, getSize, onResize, signal, mathLabels, tex }.
 */
import { choiceRow, fmt } from "./_controls.js";

const ONSAGER = 2 / Math.log(1 + Math.SQRT2); // k_BT_c/|J| for det kvadratiske Ising-gitteret, 2,269
const MODES = {
  ferro: { label: "Ferro", J: 1, tri: false, ferri: false, tc: "T_c", tcText: "T_c", word: "Ferro, J > 0" },
  antiferro: { label: "Antiferro", J: -1, tri: false, ferri: false, tc: "T_N", tcText: "T_N", word: "Antiferro, J < 0" },
  ferri: { label: "Ferri", J: -1, tri: false, ferri: true, tc: "T_c", tcText: "T_c", word: "Ferri, J < 0, korte piler på det ene undergitteret" },
  trekanter: { label: "Trekanter", J: -1, tri: true, ferri: false, tc: "T_N", tcText: "T_N", word: "Trekanter, J < 0" },
};
const ORDER = ["ferro", "antiferro", "ferri", "trekanter"];
const SQ = 16; // kvadratisk gitter SQ × SQ
const TX = 16; // trekantgitter: ioner per rad
const TY = 18; // og rader (partall, for de periodiske kantene)
const H3 = Math.sqrt(3) / 2;
const MU_B = 0.5; // momentet på undergitter B i Ferri
const SWEEPS = 30; // Metropolis-runder per sekund
const TAU = 0.5; // s, glidende snitt for målerne
const STILL_SWEEPS = 300; // ved redusert bevegelse og på pause
const STILL_AVG = 150;
const T_MIN = 0.05;
const T_MAX = 2;
const WIDE = 600;
const STACK_B = 380; // smal scene: gitteret høyst så bredt
const STACK_TRACK = 190; // og sporet i målerne så høyt; scenen blir rundt 600–690 px høy
const RED_W = 4; // de røde strekene
const TRACK_W = 30; // målerne: sporet, skaftet og hodet på pilen
const MS_W = 5;
const MH_W = 14;
const MH_L = 20;

const HALO = "paint-order:stroke;stroke:var(--canvas-bg);stroke-width:4px;stroke-linejoin:round";
const P = (x) => x.toFixed(1);
/** To desimaler uten «−0,00». */
const fmt2 = (v) => fmt(Math.round(v * 100) / 100 || 0, 2);
const TXT = (fill = "var(--fg)") => `font-family:var(--font-mono);font-size:var(--text-xs);fill:${fill};${HALO}`;

let measureCtx = null;
/** Bredden av ord i SVG-teksten (--font-mono i --text-xs), målt med et lerret. */
function wordWidth(t) {
  const cs = getComputedStyle(document.documentElement);
  measureCtx ??= document.createElement("canvas").getContext("2d");
  measureCtx.font = `${0.72 * (parseFloat(cs.fontSize) || 16)}px ${cs.getPropertyValue("--font-mono").trim() || "monospace"}`;
  return measureCtx.measureText(t).width;
}

/** Gitteret for et tilfelle: naboer, momenter, fortegnet (−1)^{x+y}, posisjoner i enheter av naboavstanden. */
function buildLattice(mode) {
  const m = MODES[mode];
  const nx = m.tri ? TX : SQ;
  const ny = m.tri ? TY : SQ;
  const n = nx * ny;
  const z = m.tri ? 6 : 4;
  const id = (x, y) => ((y + ny) % ny) * nx + ((x + nx) % nx);
  const px = new Float64Array(n);
  const py = new Float64Array(n);
  const mu = new Float64Array(n);
  const par = new Int8Array(n);
  for (let y = 0; y < ny; y++) {
    for (let x = 0; x < nx; x++) {
      const i = id(x, y);
      px[i] = x + 0.5 + (m.tri && y % 2 ? 0.5 : 0);
      py[i] = m.tri ? 0.5 + y * H3 : y + 0.5;
      par[i] = (x + y) % 2 ? -1 : 1;
      mu[i] = m.ferri && par[i] < 0 ? MU_B : 1;
    }
  }
  // Hvert par én gang: [i, j, dx, dy], der (dx, dy) er steget fra i til j uten å gå rundt kanten.
  const bonds = [];
  for (let y = 0; y < ny; y++) {
    for (let x = 0; x < nx; x++) {
      const i = id(x, y);
      bonds.push([i, id(x + 1, y), 1, 0]);
      if (!m.tri) bonds.push([i, id(x, y + 1), 0, 1]);
      else if (y % 2 === 0) {
        bonds.push([i, id(x - 1, y + 1), -0.5, H3]);
        bonds.push([i, id(x, y + 1), 0.5, H3]);
      } else {
        bonds.push([i, id(x, y + 1), -0.5, H3]);
        bonds.push([i, id(x + 1, y + 1), 0.5, H3]);
      }
    }
  }
  const nb = new Int32Array(n * z);
  const fill = new Uint8Array(n);
  const bondsOf = Array.from({ length: n }, () => []);
  bonds.forEach(([i, j], b) => {
    nb[i * z + fill[i]++] = j;
    nb[j * z + fill[j]++] = i;
    bondsOf[i].push(b);
    bondsOf[j].push(b);
  });
  let muSum = 0;
  for (let i = 0; i < n; i++) muSum += mu[i];
  const w = m.tri ? nx + 0.5 : nx;
  const h = m.tri ? 1 + (ny - 1) * H3 : ny;
  return { mode, nx, ny, n, z, nb, px, py, mu, par, bonds, bondsOf, muSum, w, h };
}

export const usesMath = true;

export default function init({ stage, controls, getSize, onResize, signal, mathLabels, tex }) {
  const state = { mode: "ferro", t: 0.5 };
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let playing = !reduceMotion;

  let lat = buildLattice(state.mode);
  let s = new Int8Array(lat.n);
  let mS = 0; // glattet M
  let nS = 0; // glattet N_s
  const kT = () => state.t * ONSAGER * (MODES[state.mode].ferri ? MU_B : 1);

  /** Grunntilstanden: Ferro alle opp, Antiferro og Ferri sjakkbrett, Trekanter tilfeldig. */
  function groundState() {
    for (let i = 0; i < lat.n; i++) {
      if (state.mode === "ferro") s[i] = 1;
      else if (state.mode === "trekanter") s[i] = Math.random() < 0.5 ? 1 : -1;
      else s[i] = lat.par[i];
    }
    const [m, ns] = measure();
    mS = m;
    nS = ns;
  }
  function measure() {
    let m = 0;
    let ns = 0;
    for (let i = 0; i < lat.n; i++) {
      const v = lat.mu[i] * s[i];
      m += v;
      ns += lat.par[i] * v;
    }
    return [m / lat.muSum, ns / lat.muSum];
  }

  const dirty = new Uint8Array(SQ * SQ + TX * TY);
  const dirtyList = [];
  /** Ett Metropolis-forsøk på et tilfeldig spinn. */
  function attempt(J, T) {
    const { n, z, nb, mu } = lat;
    const i = (Math.random() * n) | 0;
    let hsum = 0;
    for (let k = i * z, e = k + z; k < e; k++) hsum += mu[nb[k]] * s[nb[k]];
    const dE = 2 * J * mu[i] * s[i] * hsum;
    if (dE <= 0 || Math.random() < Math.exp(-dE / T)) {
      s[i] = -s[i];
      if (!dirty[i]) {
        dirty[i] = 1;
        dirtyList.push(i);
      }
    }
  }
  function sweeps(count) {
    const J = MODES[state.mode].J;
    const T = kT();
    for (let k = 0, e = count * lat.n; k < e; k++) attempt(J, T);
  }
  /** Uten løkke: STILL_SWEEPS runder, og målerne viser snittet over de siste STILL_AVG. */
  function settle() {
    sweeps(STILL_SWEEPS - STILL_AVG);
    let am = 0;
    let an = 0;
    for (let k = 0; k < STILL_AVG; k++) {
      sweeps(1);
      const [m, ns] = measure();
      am += m;
      an += ns;
    }
    mS = am / STILL_AVG;
    nS = an / STILL_AVG;
  }

  groundState();

  // ── kontroller ──
  const modeRow = choiceRow({
    ariaLabel: "Gitter og fortegn på J",
    items: ORDER.map((k) => ({ value: k, label: MODES[k].label })),
    onPick: (v) => {
      if (v === state.mode) return;
      state.mode = v;
      modeRow.sync(v);
      lat = buildLattice(v);
      s = new Int8Array(lat.n);
      groundState();
      if (!raf) settle();
      syncOut();
      render();
    },
    signal,
  });
  modeRow.sync(state.mode);
  // choiceRow tar en hel rad; på en bred scene deler den raden med glideren og knappene.
  modeRow.el.style.flexBasis = "auto";

  const tLabel = document.createElement("label");
  const tHead = document.createElement("span");
  tHead.textContent = "Temperatur ";
  const tOut = document.createElement("output");
  tHead.append(tOut);
  const tIn = document.createElement("input");
  tIn.type = "range";
  tIn.min = String(T_MIN);
  tIn.max = String(T_MAX);
  tIn.step = "0.01";
  tIn.value = String(state.t);
  tIn.setAttribute("aria-label", "Temperaturen i enheter av overgangstemperaturen");
  tLabel.append(tHead, tIn);
  tIn.addEventListener("input", () => {
    state.t = Number(tIn.value);
    syncOut();
    if (!raf) {
      settle();
      paintAll();
    }
    updateAria();
  }, { signal });
  function syncOut() {
    const m = MODES[state.mode];
    tOut.innerHTML = `${fmt(state.t, 2)}\u00a0${tex(m.tc)}`;
    tIn.setAttribute("aria-valuetext", `${fmt(state.t, 2)} ${m.tcText}`);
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

  const resetBtn = document.createElement("button");
  resetBtn.type = "button";
  resetBtn.className = "sim-btn";
  resetBtn.textContent = "Nullstill";
  resetBtn.addEventListener("click", () => {
    groundState();
    // Trekanter starter tilfeldig, så uten løkke får den rundene med en gang; de ordnede tilstandene vises som de er.
    if (!raf && state.mode === "trekanter") settle();
    render();
  }, { signal });

  controls.append(modeRow.el, tLabel, playBtn, resetBtn);

  // ── tegningen ──
  let geo = null;
  let arrowEls = [];
  let redEl = null;
  let svgEl = null;
  let meterEls = { m: null, ns: null };
  let shown = { m: NaN, ns: NaN };

  /** Pilen gjennom ion i: opp eller ned, kortere for det lille momentet i Ferri. */
  function arrowPath(i) {
    const { ox, oy, cell, full, head } = geo;
    const x = ox + lat.px[i] * cell;
    const cy = oy + lat.py[i] * cell;
    const L = full * lat.mu[i];
    const dir = s[i] > 0 ? -1 : 1; // SVG-y peker ned
    const tip = cy + (dir * L) / 2;
    const tail = cy - (dir * L) / 2;
    const hl = Math.min(head, 0.55 * L);
    const hw = hl * 0.62;
    const base = tip - dir * hl;
    return `M${P(x)} ${P(tail)}V${P(base)}M${P(x)} ${P(tip)}L${P(x - hw)} ${P(base)}L${P(x + hw)} ${P(base)}Z`;
  }
  /** Ett nabopar som strek: hele streken inne i gitteret, to halve ut over kantene når paret går rundt. */
  function bondSeg(b) {
    const { ox, oy, cell } = geo;
    const [i, j, dx, dy] = lat.bonds[b];
    const xi = ox + lat.px[i] * cell;
    const yi = oy + lat.py[i] * cell;
    const xj = ox + lat.px[j] * cell;
    const yj = oy + lat.py[j] * cell;
    const ex = xi + dx * cell;
    const ey = yi + dy * cell;
    if (Math.abs(ex - xj) < 0.5 && Math.abs(ey - yj) < 0.5) return `M${P(xi)} ${P(yi)}L${P(xj)} ${P(yj)}`;
    const hx = 0.5 * dx * cell;
    const hy = 0.5 * dy * cell;
    return `M${P(xi)} ${P(yi)}l${P(hx)} ${P(hy)}M${P(xj)} ${P(yj)}l${P(-hx)} ${P(-hy)}`;
  }
  /** Høy utvekslingsenergi: motsatt vei når J > 0, samme vei når J < 0. */
  const isRed = (b) => {
    const [i, j] = lat.bonds[b];
    return MODES[state.mode].J * s[i] * s[j] < 0;
  };
  function redPath() {
    let d = "";
    let count = 0;
    for (let b = 0; b < lat.bonds.length; b++) {
      if (isRed(b)) {
        d += geo.seg[b];
        count++;
      }
    }
    return { d, count };
  }

  /** Pilen i en måler, fra nullstreken til verdien v ∈ [−1, 1]. */
  function meterPath(meter, v) {
    const { cx, y0, unit } = meter;
    const L = Math.abs(v) * unit;
    if (L < 0.5) return "";
    const dir = v > 0 ? -1 : 1;
    const tip = y0 + dir * L;
    const hl = Math.min(MH_L, L);
    const hw = MH_W * (hl / MH_L);
    const base = tip - dir * hl;
    const sw = MS_W;
    return (
      `M${P(cx - sw)} ${P(y0)}L${P(cx - sw)} ${P(base)}L${P(cx - hw)} ${P(base)}L${P(cx)} ${P(tip)}` +
      `L${P(cx + hw)} ${P(base)}L${P(cx + sw)} ${P(base)}L${P(cx + sw)} ${P(y0)}Z`
    );
  }

  function render() {
    const { w, h: hDesk } = getSize();
    const wide = w >= WIDE;
    // Smalt: gitteret i hele bredden (høyst STACK_B), forklaringen, J-tegnet og målerne under; høyden følger.
    const bStack = Math.min(w - 8, STACK_B);
    const h = wide ? hDesk : Math.round(6 + bStack + 22 + 74 + STACK_TRACK + 22);
    if (stage.style.height !== `${h}px`) stage.style.height = stage.style.minHeight = `${h}px`;
    if (w < 200 || h < 300) return;
    const mode = MODES[state.mode];
    mathLabels.clear();
    let g = "";

    // ── oppsett ──
    // Bredt: gitteret i hele høyden til venstre; J-tegnet øverst og målerne i kolonnen til høyre, forklaringen
    // nederst i kolonnen når den får plass der, ellers under gitteret. Smalt: gitteret i hele bredden, forklaringen
    // under det, så J-tegnet og målerne side om side.
    const legText = "naboer med høy utvekslingsenergi";
    const legW = 26 + 8 + wordWidth(legText);
    let bx, by, B, legX, legY, meters, jX, jY;
    if (wide) {
      bx = 12;
      by = 10;
      B = Math.min(h - 20, w * 0.56);
      const legRight = legW <= w - 24 - (B + 28);
      if (!legRight) B = Math.min(h - 44, w * 0.56);
      const mx0 = bx + B + 28;
      const mx1 = w - 12;
      const top = 82;
      const bot = legRight ? h - 62 : h - 40;
      meters = [
        { key: "m", cx: mx0 + (mx1 - mx0) * 0.3, top, bot },
        { key: "ns", cx: mx0 + (mx1 - mx0) * 0.75, top, bot },
      ];
      jX = (mx0 + mx1) / 2;
      jY = 26;
      if (legRight) {
        legX = Math.max(mx0, (mx0 + mx1) / 2 - legW / 2);
        legY = by + B - 4;
      } else {
        legX = Math.max(bx + 2, bx + B / 2 - legW / 2);
        legY = by + B + 22;
      }
    } else {
      B = bStack;
      bx = (w - B) / 2;
      by = 6;
      legX = Math.max(4, w / 2 - legW / 2);
      legY = by + B + 22;
      const top = legY + 74;
      const bot = top + STACK_TRACK;
      const dm = Math.min(0.22 * w, 80);
      meters = [
        { key: "m", cx: w / 2 - dm + 12, top, bot },
        { key: "ns", cx: w / 2 + dm + 12, top, bot },
      ];
      jX = w / 2 + 12;
      jY = legY + 30;
    }
    const cell = Math.min(B / lat.w, B / lat.h);
    const ox = bx + (B - lat.w * cell) / 2;
    const oy = by + (B - lat.h * cell) / 2;
    // Pilen 0,68 av naboavstanden, så de røde strekene mellom to ioner over hverandre synes i mellomrommet;
    // hodet slutter like over ionet.
    geo = { ox, oy, cell, full: cell * 0.68, head: Math.max(4.5, cell * 0.2) };
    geo.seg = lat.bonds.map((_, b) => bondSeg(b));

    // ── gitteret ──
    g += `<path d="${geo.seg.join("")}" style="fill:none;stroke:var(--border);stroke-width:1"/>`;
    const red = redPath();
    g += `<path class="red" d="${red.d}" style="fill:none;stroke:var(--red);stroke-width:${RED_W};stroke-linecap:butt"/>`;
    const rIon = Math.max(2.4, Math.min(5, cell * 0.13));
    for (let i = 0; i < lat.n; i++) {
      g += `<circle cx="${P(ox + lat.px[i] * cell)}" cy="${P(oy + lat.py[i] * cell)}" r="${P(rIon)}" style="fill:var(--bg-elevated);stroke:var(--border-strong);stroke-width:1"/>`;
    }
    g += `<g style="fill:var(--accent);stroke:var(--accent);stroke-width:2.2;stroke-linejoin:round">`;
    for (let i = 0; i < lat.n; i++) g += `<path class="spin" d="${arrowPath(i)}"/>`;
    g += `</g>`;

    // forklaringen
    g += `<line x1="${P(legX)}" y1="${P(legY - 4)}" x2="${P(legX + 26)}" y2="${P(legY - 4)}" style="stroke:var(--red);stroke-width:${RED_W}"/>`;
    g += `<text x="${P(legX + 34)}" y="${P(legY)}" style="${TXT("var(--muted)")}">${legText}</text>`;

    // ── målerne ──
    mathLabels.add(jX, jY, mode.J > 0 ? "J > 0" : "J < 0", { color: "var(--muted)", anchor: "middle", size: 15, halo: true });
    for (const me of meters) {
      if (me.key === "ns" && mode.tri) continue;
      const yT = me.top;
      const yB = me.bot;
      me.y0 = (yT + yB) / 2;
      me.unit = (yB - yT) / 2;
      const Y = (v) => me.y0 - v * me.unit;
      const tw = TRACK_W;
      g += `<rect x="${P(me.cx - tw / 2)}" y="${P(yT)}" width="${tw}" height="${P(yB - yT)}" rx="4" style="fill:var(--muted);fill-opacity:0.14"/>`;
      for (const v of [1, 0.5, 0, -0.5, -1]) {
        const yy = Y(v);
        g += `<line x1="${P(me.cx - tw / 2 - 5)}" y1="${P(yy)}" x2="${P(me.cx - tw / 2)}" y2="${P(yy)}" style="stroke:var(--border-strong);stroke-width:1"/>`;
        const lab = v === 0 ? "0" : `${v < 0 ? "−" : ""}${Math.abs(v) === 1 ? "1" : "0,5"}`;
        g += `<text x="${P(me.cx - tw / 2 - 8)}" y="${P(yy + 4)}" text-anchor="end" style="${TXT("var(--muted)")}">${lab}</text>`;
      }
      g += `<line x1="${P(me.cx - tw / 2 - 2)}" y1="${P(me.y0)}" x2="${P(me.cx + tw / 2 + 2)}" y2="${P(me.y0)}" style="stroke:var(--border-strong);stroke-width:1.2"/>`;
      g += `<path class="meter-${me.key}" d="${meterPath(me, me.key === "m" ? mS : nS)}" style="fill:var(--orange);stroke:var(--orange);stroke-width:1;stroke-linejoin:round"/>`;
      mathLabels.add(me.cx, yT - 18, me.key === "m" ? "M" : "N_s", { color: "var(--fg)", anchor: "middle", size: 17, halo: true });
    }
    geo.meters = Object.fromEntries(meters.filter((me) => me.unit).map((me) => [me.key, me]));

    stage.innerHTML =
      `<svg width="100%" height="100%" viewBox="0 0 ${P(w)} ${P(h)}" role="img" ` +
      `style="display:block;user-select:none;-webkit-user-select:none">${g}</svg>`;
    svgEl = stage.querySelector("svg");
    arrowEls = [...stage.querySelectorAll("path.spin")];
    redEl = stage.querySelector("path.red");
    meterEls = { m: stage.querySelector("path.meter-m"), ns: stage.querySelector("path.meter-ns") };
    shown = { m: mS, ns: nS };
    for (const i of dirtyList) dirty[i] = 0;
    dirtyList.length = 0;
    updateAria(red.count);
  }

  /** Spinnene som har snudd, de røde strekene og målerne, uten å bygge tegningen på nytt. */
  function paintSpins() {
    if (!geo || !redEl) return;
    for (const i of dirtyList) {
      dirty[i] = 0;
      arrowEls[i]?.setAttribute("d", arrowPath(i));
    }
    dirtyList.length = 0;
    redEl.setAttribute("d", redPath().d);
  }
  function paintMeters() {
    if (!geo?.meters) return;
    for (const key of ["m", "ns"]) {
      const v = key === "m" ? mS : nS;
      const el = meterEls[key];
      const me = geo.meters[key];
      if (!el || !me || Math.abs(v - shown[key]) * me.unit < 0.1) continue;
      shown[key] = v;
      el.setAttribute("d", meterPath(me, v));
    }
  }
  function paintAll() {
    paintSpins();
    paintMeters();
  }
  function updateAria(redCount) {
    if (!svgEl) return;
    const mode = MODES[state.mode];
    const rc = redCount ?? redPath().count;
    const ns = mode.tri ? "" : ` og N_s = ${fmt2(nS)}`;
    svgEl.setAttribute(
      "aria-label",
      `${mode.word}: ${lat.n} spinn ved ${fmt(state.t, 2)} ${mode.tcText}. M = ${fmt2(mS)}${ns}. ` +
        `${rc} av ${lat.bonds.length} nabopar har høy utvekslingsenergi.`,
    );
  }

  // ── animasjonen: Metropolis ──
  let raf = 0;
  let last = 0;
  let visible = false;
  let due = 0;
  let ariaT = 0;
  function frame(now) {
    raf = 0;
    if (signal.aborted) return;
    const dt = Math.max(0, Math.min(0.05, (now - last) / 1000 || 0));
    last = now;
    due += SWEEPS * dt * lat.n;
    const J = MODES[state.mode].J;
    const T = kT();
    while (due >= 1) {
      due -= 1;
      attempt(J, T);
    }
    if (dirtyList.length) paintSpins();
    const [m, ns] = measure();
    const a = 1 - Math.exp(-dt / TAU);
    mS += (m - mS) * a;
    nS += (ns - nS) * a;
    paintMeters();
    ariaT += dt;
    if (ariaT > 0.5) {
      ariaT = 0;
      updateAria();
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

  if (!playing) settle();
  onResize(render);
  render();
  start();
}
