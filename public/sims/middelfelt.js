/**
 * Middelfeltet, for TFY4220, modulen «Ferromagnetisme og antiferromagnetisme».
 *
 * Modellen (Kittel kap. 12, likn. 8–9): spinn ½ med g = 2, så hvert spinn har momentet μ_B. Naboene virker på
 * et spinn som et ekstra felt λM, middelfeltet, så spinnet er en paramagnet i feltet H + λM og gir
 * M = nμ_B tanh(μ_Bμ_0(H + λM)/k_BT). Med m = M/nμ_B, t = T/T_c og h = μ_Bμ_0H/k_BT_c blir det
 * m = tanh((m + h)/t), der T_c = μ_0nμ_B²λ/k_B. T_c = 1043 K (curietemperaturen til jern), så
 * k_BT_c/μ_B = 1043 K / 0,6717 K/T = 1553 T, og 20 T gir h = 0,0129. Simuleringen viser den største roten
 * (halvering på [0, 1]); med h = 0 og T ≥ T_c er den 0.
 *
 * Kontrolltall: 520 K og 0 T gir m = 0,958; 520 K og 20 T gir 0,961; 1040 K gir 0,093; 1043 K og 20 T gir 0,330;
 * 1100 K og 20 T gir 0,190; 1500 K og 20 T gir 0,029.
 *
 * Til venstre (øverst på smal scene) selvkonsistensen: x-aksen er M/nμ_B, magnetiseringen spinnene antas å ha,
 * y-aksen det samme. Linjen y = x heter M (navnet ved enden); kurven y = tanh((x + h)/t) er det spinnene gir
 * tilbake i feltet H + λM. Skjæringspunktet (den største roten) er en oransje prikk med en stiplet loddlinje ned
 * til x-aksen, der verdien står med to desimaler (de faste tallene den ville trengt seg inntil, skjules). Navnet
 * på kurven står inntil kurven: oppe til venstre for den der det er plass (lave T), ellers under den til høyre
 * (rundt og over T_c), om nødvendig litt ut forbi enden av x-aksen. Det krysser aldri kurven, linjen, loddlinjen,
 * prikken eller aksenavnet, og står nærmere kurven enn linjen: med minst 10 px på scenen på 786 px, bortsett fra
 * 855–940 K, der kurven og linjen går tett sammen nesten helt ut, og det er 6–10 px. På telefon er grafen for
 * smal til det; der står navnet over grafen med en strek i kurvens stil foran, som en forklaring.
 * Til høyre (nederst) M/M(0) mot T fra 0 til 1600 K: kurven uten felt (heltrukket, 0 over T_c), kurven med
 * feltet nå (stiplet, bare når feltet ikke er 0, med navnet μ_0H = … over halen til høyre for T_c; på smal
 * scene bare tallet med enhet), T_c som stiplet loddlinje og punktet for temperaturen og feltet nå. På bred
 * scene har de to grafene samme loddrette skala, så de to prikkene står i samme høyde.
 *
 * Ikke i skala: modellen er middelfeltmodellen for spinn ½. Jern har ikke spinn ½; T_c = 1043 K er lånt fra jern
 * for at aksene og feltet skal ha virkelige tall. Middelfeltet gir M for nær M(0) ved lave temperaturer (det
 * mangler magnonene) og en for skarp overgang ved T_c.
 *
 * Temperaturglideren går i steg på 5 K, med 1043 K (T_c) som et ekstra steg mellom 1040 og 1045 K, så leseren
 * kan stille inn T_c nøyaktig. Feltglideren går fra 0 til 20 T i steg på 0,5 T. Ingen animasjon.
 *
 * Laget for PC: fra 600 px bredde står de to grafene side om side i høyden fra <Simulation height> (den venstre
 * litt bredere enn høy, 361 × 304 px på scenen på 786 px, så navnet på kurven får plass), og gliderne ligger på
 * én rad. Smalere scener stabler dem og setter scenen til STACK_H.
 *
 * Kontrakt: default-eksporter init(api), api = { stage, controls, getSize, onResize, signal, mathLabels, tex }.
 */
import { fmt } from "./_controls.js";

const MU_K = 0.6717; // μ_B/k_B i K/T
const TC = 1043; // K, jern
const HC = TC / MU_K; // k_BT_c/μ_B i T, ≈ 1553 T
const T_MAX = 1600;
const B_MAX = 20;
const X_MAX = 1.1; // venstre graf: M/nμ_B fra 0 til 1,1 på begge akser
const Y_MAX = 1.1;
const WIDE = 600;
const STACK_H = 680;
const LAB_SIZE = 12;
const TANH_TEX = "\\tanh\\dfrac{\\mu_B\\mu_0(H + \\lambda M)}{k_BT}";

/** Temperaturene glideren kan stå på: 0, 5, …, 1040, 1043, 1045, …, 1600 K. */
const T_VALUES = [];
for (let T = 0; T <= T_MAX; T += 5) {
  if (T === 1045) T_VALUES.push(TC);
  T_VALUES.push(T);
}

const HALO = "paint-order:stroke;stroke:var(--canvas-bg);stroke-width:4px;stroke-linejoin:round";
const P = (x) => x.toFixed(1);
const TXT = (fill = "var(--fg)") => `font-family:var(--font-mono);font-size:var(--text-xs);fill:${fill};${HALO}`;
const texNum = (x, d) => fmt(x, d).replace(",", "{,}");

/** Den største roten av m = tanh((m + h)/t) på [0, 1]. */
function root(t, h) {
  if (t <= 0) return 1;
  const f = (x) => Math.tanh((x + h) / t) - x;
  if (h <= 0 && t >= 1) return 0;
  // For x ≥ 0 er f konkav; med h > 0 er f(0) > 0, og med h = 0, t < 1 er f > 0 rett over 0.
  let lo = h > 0 ? 0 : 1e-12;
  let hi = 1;
  if (f(hi) >= 0) return 1;
  for (let i = 0; i < 64; i++) {
    const mid = (lo + hi) / 2;
    if (f(mid) > 0) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

/** m(T) for feltet h, tett nær T_c der kurven uten felt er bratt. */
function mCurve(h) {
  const Ts = [];
  for (let T = 0; T <= T_MAX; T += 4) Ts.push(T);
  for (let k = 1; k <= 40; k++) Ts.push(TC * (1 - (k / 40) ** 2 * 0.06));
  Ts.push(TC);
  Ts.sort((a, b) => a - b);
  return Ts.map((T) => [T, root(T / TC, h)]);
}
const M0_CURVE = mCurve(0);

const tText = (T) => `${T} K`;
const bText = (B) => `${fmt(B, 1)} T`;
const mText = (m) => (m < 0.005 ? "0" : fmt(m, 2));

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
  const state = { i: T_VALUES.indexOf(520), B: 0 };

  // En skjult boks til å måle høyden og bredden av KaTeX-etiketter, slik rammeverket måler bredden.
  const meas = document.createElement("div");
  meas.setAttribute("aria-hidden", "true");
  meas.style.cssText = "position:absolute;left:-10000px;top:0;visibility:hidden;white-space:nowrap;line-height:1";
  document.body.append(meas);
  signal.addEventListener("abort", () => meas.remove(), { once: true });
  function texBox(src, size) {
    meas.style.fontSize = `${size}px`;
    meas.innerHTML = tex(src);
    const r = meas.getBoundingClientRect();
    return { w: r.width, h: r.height };
  }

  // ── kontroller ──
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
  const tSl = slider({
    nameHtml: `Temperatur ${tex("T")} `,
    aria: "Temperaturen T i kelvin",
    min: 0,
    max: T_VALUES.length - 1,
    step: 1,
    value: state.i,
    onInput: (v) => {
      state.i = v;
      syncOut();
      render();
    },
  });
  const fSl = slider({
    nameHtml: `Felt ${tex("\\mu_0H")} `,
    aria: "Feltet μ0H i tesla",
    min: 0,
    max: B_MAX,
    step: 0.5,
    value: state.B,
    onInput: (v) => {
      state.B = v;
      syncOut();
      render();
    },
  });
  function syncOut() {
    const T = T_VALUES[state.i];
    tSl.out.textContent = tText(T);
    fSl.out.textContent = bText(state.B);
    tSl.input.setAttribute("aria-valuetext", tText(T));
    fSl.input.setAttribute("aria-valuetext", bText(state.B));
  }
  syncOut();
  controls.append(tSl.label, fSl.label);

  let hCurve = { B: null, pts: null };

  function render() {
    const { w, h: hDesk } = getSize();
    const wide = w >= WIDE;
    const h = wide ? hDesk : STACK_H;
    if (stage.style.height !== `${h}px`) stage.style.height = stage.style.minHeight = `${h}px`;
    if (w < 200 || h < 300) return;
    const T = T_VALUES[state.i];
    const B = state.B;
    const t = T / TC;
    const hh = B / HC;
    const m = root(t, hh);
    let g = "";
    mathLabels.clear();
    const math = (xx, yy, src, o = {}) =>
      mathLabels.add(xx, yy, src, { color: "var(--fg)", anchor: "start", size: LAB_SIZE, halo: true, ...o });

    // ── oppsett: L = selvkonsistensen, R = M(T) ──
    let L, R;
    if (wide) {
      // Venstre graf litt bredere enn høy, så navnet på kurven får plass ved siden av den ved alle T.
      const top = 40;
      const bot = h - 48;
      const lw = Math.round((w - 52 - 66 - 18) * 0.555);
      L = { x0: 52, x1: 52 + lw, top, bot };
      R = { x0: L.x1 + 66, x1: w - 18, top, bot };
    } else {
      // Over den venstre grafen står navnet på kurven som en forklaring med en strek foran.
      const side = Math.min(w - 48 - 24, 280);
      L = { x0: 48, x1: 48 + side, top: 66, bot: 66 + side };
      R = { x0: 48, x1: w - 18, top: L.bot + 82, bot: h - 48 };
    }
    const LX = (x) => L.x0 + (x / X_MAX) * (L.x1 - L.x0);
    const LY = (y) => L.bot - (y / Y_MAX) * (L.bot - L.top);
    const RX = (TT) => R.x0 + (TT / T_MAX) * (R.x1 - R.x0);
    const RY = (y) => R.bot - (y / Y_MAX) * (R.bot - R.top);

    /** Akser, merker og tall for en graf. */
    function axes(G, X, Y, xTicks, yTicks, hide = () => false) {
      let s = "";
      s += `<line x1="${P(G.x0)}" y1="${P(G.bot)}" x2="${P(G.x1)}" y2="${P(G.bot)}" style="stroke:var(--border-strong);stroke-width:1"/>`;
      s += `<line x1="${P(G.x0)}" y1="${P(G.top - 6)}" x2="${P(G.x0)}" y2="${P(G.bot)}" style="stroke:var(--border-strong);stroke-width:1"/>`;
      for (const [v, lab] of xTicks) {
        const xx = X(v);
        s += `<line x1="${P(xx)}" y1="${P(G.bot)}" x2="${P(xx)}" y2="${P(G.bot + 4)}" style="stroke:var(--border-strong);stroke-width:1"/>`;
        if (!hide(xx, lab)) s += `<text x="${P(xx)}" y="${P(G.bot + 17)}" text-anchor="middle" style="${TXT("var(--muted)")}">${lab}</text>`;
      }
      for (const [v, lab] of yTicks) {
        const yy = Y(v);
        s += `<line x1="${P(G.x0 - 4)}" y1="${P(yy)}" x2="${P(G.x0)}" y2="${P(yy)}" style="stroke:var(--border-strong);stroke-width:1"/>`;
        s += `<text x="${P(G.x0 - 7)}" y="${P(yy + 4)}" text-anchor="end" style="${TXT("var(--muted)")}">${lab}</text>`;
      }
      return s;
    }
    const unitTicks = [[0, "0"], [0.5, "0,5"], [1, "1"]];

    // ══ venstre graf: selvkonsistensen ══
    // verdien under loddlinjen, og de faste tallene den ville dekket
    const mLab = mText(m);
    const mLabW = wordWidth(mLab);
    const mLabX = Math.min(Math.max(LX(m), L.x0 + mLabW / 2 - 4), L.x1 + 6);
    const hideTick = (xx, lab) => Math.abs(xx - mLabX) < (mLabW + wordWidth(lab)) / 2 + 10;
    g += axes(L, LX, LY, unitTicks, unitTicks, hideTick);
    const yNameL = texBox("M/n\\mu_B", LAB_SIZE);
    math(L.x0 - 8, L.top - 20, "M/n\\mu_B", { color: "var(--muted)" });
    math((L.x0 + L.x1) / 2, L.bot + 36, "M/n\\mu_B", { color: "var(--muted)", anchor: "middle" });

    // linjen y = x og navnet M ved enden
    g += `<line x1="${P(LX(0))}" y1="${P(LY(0))}" x2="${P(LX(X_MAX))}" y2="${P(LY(Y_MAX))}" style="stroke:var(--muted);stroke-width:1.5"/>`;
    math(LX(X_MAX) + 5, LY(Y_MAX), "M", { color: "var(--muted)" });

    // kurven y = tanh((x + h)/t): et jevnt x-nett pluss et y-nett gjennom den bratte delen
    let cPts;
    if (t <= 0) {
      cPts = hh > 0 ? [[0, 1], [X_MAX, 1]] : [[0, 0], [0, 1], [X_MAX, 1]];
    } else {
      const xs = [];
      for (let i = 0; i <= 240; i++) xs.push((X_MAX * i) / 240);
      const y0 = Math.tanh(hh / t);
      const y1 = Math.tanh((X_MAX + hh) / t);
      for (let i = 1; i < 240; i++) {
        const y = y0 + ((y1 - y0) * i) / 240;
        const x = t * Math.atanh(y) - hh;
        if (x > 0 && x < X_MAX) xs.push(x);
      }
      xs.sort((a, b) => a - b);
      cPts = xs.map((x) => [x, Math.tanh((x + hh) / t)]);
    }
    const cPx = cPts.map(([x, y]) => [LX(x), LY(y)]);
    g += `<path d="${cPx.map(([px, py], i) => `${i ? "L" : "M"}${P(px)} ${P(py)}`).join("")}" style="fill:none;stroke:var(--fg);stroke-width:1.8;stroke-linejoin:round"/>`;

    // skjæringspunktet med loddlinje og verdi
    const dotX = LX(m);
    const dotY = LY(m);
    if (m > 0) g += `<line x1="${P(dotX)}" y1="${P(dotY)}" x2="${P(dotX)}" y2="${P(L.bot)}" style="stroke:var(--orange);stroke-width:1.3;stroke-dasharray:4 3"/>`;
    g += `<text x="${P(mLabX)}" y="${P(L.bot + 17)}" text-anchor="middle" style="${TXT()}">${mLab}</text>`;
    g += `<circle cx="${P(dotX)}" cy="${P(dotY)}" r="5.5" style="fill:var(--orange);stroke:var(--canvas-bg);stroke-width:2"/>`;

    // ── navnet på kurven ──
    // Kandidater: boksen oppe til venstre for et punkt P på kurven (hjørnet nede til høyre d px skrått
    // opp-venstre for P) eller nede til høyre for det. Kurven stiger, så boksen holder da minst d px fra
    // hele kurven. Den må ikke krysse linjen, loddlinjen, prikken eller aksenavnet, og må ligge nærmere
    // kurven enn linjen.
    const lab = texBox(TANH_TEX, LAB_SIZE);
    const lineObs = [];
    for (let s = 0; s <= 1; s += 1 / 160) lineObs.push([LX(X_MAX * s), LY(Y_MAX * s)]);
    const dropObs = [];
    if (m > 0) for (let yy = dotY; yy <= L.bot; yy += 3) dropObs.push([dotX, yy]);
    const rects = [
      // aksenavnet over y-aksen
      { x0: L.x0 - 8, x1: L.x0 - 8 + yNameL.w, y0: L.top - 20 - yNameL.h / 2, y1: L.top - 20 + yNameL.h / 2 },
    ];
    // Nede til høyre kan navnet om nødvendig stikke litt ut forbi enden av x-aksen, i mellomrommet mellom grafene.
    const bounds = { x0: L.x0 + 6, x1: L.x1 - 2, y0: L.top - 18, y1: L.bot - 5 };
    let over = 0;
    const hits = (r) => {
      if (r.x0 < bounds.x0 || r.x1 > bounds.x1 + over || r.y0 < bounds.y0 || r.y1 > bounds.y1) return true;
      for (const [px, py] of lineObs) if (px > r.x0 - 5 && px < r.x1 + 5 && py > r.y0 - 5 && py < r.y1 + 5) return true;
      for (const [px, py] of dropObs) if (px > r.x0 - 5 && px < r.x1 + 5 && py > r.y0 - 5 && py < r.y1 + 5) return true;
      if (dotX > r.x0 - 9 && dotX < r.x1 + 9 && dotY > r.y0 - 9 && dotY < r.y1 + 9) return true;
      for (const q of rects) if (!(r.x1 < q.x0 - 6 || r.x0 > q.x1 + 6 || r.y1 < q.y0 - 4 || r.y0 > q.y1 + 4)) return true;
      return false;
    };
    const distTo = (r, list) => {
      let d = Infinity;
      for (const [px, py] of list) d = Math.min(d, Math.hypot(Math.max(r.x0 - px, 0, px - r.x1), Math.max(r.y0 - py, 0, py - r.y1)));
      return d;
    };
    // punktene langs kurven, omtrent 3 px fra hverandre (også langs de rette stykkene ved T = 0)
    const along = [cPx[0]];
    for (let k = 1; k < cPx.length; k++) {
      const [ax, ay] = cPx[k - 1];
      const [bx, by] = cPx[k];
      const n = Math.max(1, Math.floor(Math.hypot(bx - ax, by - ay) / 3));
      for (let j = 1; j <= n; j++) {
        const p = [ax + ((bx - ax) * j) / n, ay + ((by - ay) * j) / n];
        const q = along[along.length - 1];
        if (Math.hypot(p[0] - q[0], p[1] - q[1]) >= 3 || (k === cPx.length - 1 && j === n)) along.push(p);
      }
    }
    /** Første ledige boks oppe til venstre for kurven (fra origo og oppover), ellers nede til høyre for den
     *  (fra høyre mot venstre), som ligger minst margin px nærmere kurven enn linjen. */
    function search(margin, overhang) {
      over = overhang;
      const ok = (r) => !hits(r) && distTo(r, lineObs) >= distTo(r, cPx) + margin;
      for (const [px, py] of along) {
        for (const d of [6, 10]) {
          const r = { x0: px - d - lab.w, x1: px - d, y0: py - d - lab.h, y1: py - d };
          if (r.x1 <= L.x1 - 2 && ok(r)) return r;
        }
      }
      for (let k = along.length - 1; k >= 0; k--) {
        const [px, py] = along[k];
        for (const d of [6, 10]) {
          const r = { x0: px + d, x1: px + d + lab.w, y0: py + d, y1: py + d + lab.h };
          if (ok(r)) return r;
        }
      }
      return null;
    }
    // Først klart nærmere kurven og inne i grafen; så litt løsere krav, og til slutt bare fritt.
    let box = null;
    if (wide) {
      for (const [margin, overhang] of [[10, 0], [10, 22], [5, 0], [5, 22], [-Infinity, 22]]) {
        box = search(margin, overhang);
        if (box) break;
      }
    }
    // På telefon (og som nødløsning) står navnet over grafen, høyrejustert, med en strek i kurvens stil foran.
    if (!box) {
      const y0 = Math.max(4, L.top - 62);
      box = { x0: L.x1 - lab.w, x1: L.x1, y0, y1: y0 + lab.h };
      const yc = (box.y0 + box.y1) / 2;
      g += `<line x1="${P(box.x0 - 24)}" y1="${P(yc)}" x2="${P(box.x0 - 6)}" y2="${P(yc)}" style="stroke:var(--fg);stroke-width:1.8"/>`;
    }
    math(box.x0, box.y0, TANH_TEX, { valign: "top" });

    // ══ høyre graf: M/M(0) mot T ══
    g += axes(R, RX, RY, [[0, "0"], [400, "400"], [800, "800"], [1200, "1200"], [1600, "1600"]], unitTicks);
    math(R.x0 - 8, R.top - 20, "M/M(0)", { color: "var(--muted)" });
    math((R.x0 + R.x1) / 2, R.bot + 36, "T\\;(\\mathrm{K})", { color: "var(--muted)", anchor: "middle" });
    // T_c
    g += `<line x1="${P(RX(TC))}" y1="${P(R.top - 4)}" x2="${P(RX(TC))}" y2="${P(R.bot)}" style="stroke:var(--border-strong);stroke-width:1;stroke-dasharray:5 4"/>`;
    math(RX(TC), R.top - 14, "T_c", { anchor: "middle" });
    const path = (pts) => pts.map(([TT, y], i) => `${i ? "L" : "M"}${P(RX(TT))} ${P(RY(y))}`).join("");
    // kurven med feltet nå
    if (B > 0) {
      if (hCurve.B !== B) hCurve = { B, pts: mCurve(hh) };
      g += `<path d="${path(hCurve.pts)}" style="fill:none;stroke:var(--muted);stroke-width:1.4;stroke-dasharray:6 4;stroke-linejoin:round"/>`;
    }
    g += `<path d="${path(M0_CURVE)}" style="fill:none;stroke:var(--fg);stroke-width:1.8;stroke-linejoin:round"/>`;
    // navnet på den stiplede kurven: over halen til høyre for T_c
    // (på en smal scene bare feltet med enhet, om hele navnet ikke får plass)
    if (B > 0) {
      const src = `\\mu_0H = ${texNum(B, B % 1 ? 1 : 0)}\\,\\mathrm{T}`;
      const short = `${fmt(B, B % 1 ? 1 : 0)} T`;
      const full = RX(TC) + 8 + texBox(src, LAB_SIZE).w <= w - 4;
      const bw = full ? texBox(src, LAB_SIZE).w : wordWidth(short);
      const x0 = Math.max(R.x1 - 2 - bw, RX(TC) + 8);
      // halen synker med T, så den er høyest ved venstre kant av navnet (og 16 px til venstre, for prikken)
      const yTail = root(Math.max(((x0 - 16 - R.x0) / (R.x1 - R.x0)) * T_MAX, TC) / TC, hh);
      const yb = Math.min(RY(yTail) - 9, R.bot - 6);
      if (full) math(x0, yb, src, { color: "var(--muted)", valign: "bottom" });
      else g += `<text x="${P(x0)}" y="${P(yb - 3)}" style="${TXT("var(--muted)")}">${short}</text>`;
    }
    // punktet nå
    g += `<circle cx="${P(RX(T))}" cy="${P(RY(m))}" r="5.5" style="fill:var(--orange);stroke:var(--canvas-bg);stroke-width:2"/>`;

    const look =
      m < 0.005
        ? "kurven og linjen krysser bare ved 0, så magnetiseringen er 0"
        : `kurven krysser linjen ved M/nμB = ${fmt(m, 2)}, og det er magnetiseringen`;
    stage.innerHTML =
      `<svg width="100%" height="100%" viewBox="0 0 ${P(w)} ${P(h)}" role="img" ` +
      `aria-label="Middelfeltet ved ${tText(T)} og feltet ${bText(B)}: ${look}. Ved siden av M/M(0) mot temperaturen, som uten felt er 0 over Tc = 1043 K." ` +
      `style="display:block;user-select:none;-webkit-user-select:none">${g}</svg>`;
  }

  onResize(render);
  render();
}
