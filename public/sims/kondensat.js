/**
 * Skyen og tellingen, for TFY4220, modulen «Bose-Einstein-kondensasjon».
 *
 * N atomer i en boks med fast tetthet, ved temperaturen T = t·T_c. Glideren går lineært fra t = 0,02 til 2,00 i
 * steg på 0,01 og starter på 1,60.
 *
 * Tellingen: de eksiterte tilstandene rommer høyst N_maks = 2,612 V/λ_th³ = N t^{3/2} atomer. Over T_c er alle
 * atomene der (N_eks = N); under T_c er N_eks = N_maks, og resten, N_0 = N − N_maks, er i den laveste tilstanden.
 * Kontrolltall: N_0/N = 0,646 ved t = 0,5, 0,911 ved t = 0,2 og 0,997 ved t = 0,02.
 *
 * Bildet er gassen etter at den har fløyet fritt en stund, sett fra siden: hvert atom har flyttet seg et stykke
 * proporsjonalt med farten, så bildet er fartsfordelingen projisert ned på et plan (søyletettheten).
 *  - Eksiterte atomer: Bose-Einstein-fordelingen med fugasiteten z = e^{μ/k_BT}. Under T_c er z = 1; over T_c
 *    løses g(z) = 2,612·t^{−3/2} med g(z) = Σ z^j/j^{3/2} (60 ledd pluss halen som integral, halvering).
 *    Kontrolltall: z = 0,964 ved t = 1,2, 0,811 ved 1,6 og 0,663 ved 2. Fartsskalaen er σ = √(k_BT/m) ∝ √t.
 *    Fordelingen er en sum av gaussere, z^j e^{−j v²/2σ²}, så søyletettheten er
 *    n_eks(ρ) = N_eks/g(z) · Σ_j z^j j^{−3/2} · G(ρ; σ²/j + σ_0²), der G(ρ; s²) = e^{−ρ²/2s²}/(2πs²).
 *  - Laveste tilstand: nesten ingen fart, så den er en smal topp n_0(ρ) = N_0·G(ρ; σ_0²) med σ_0 = SIG0 = 0,1 av
 *    σ ved T_c (5 px på PC). Den virkelige toppen er mye smalere; σ_0 er bare stor nok til at ringene i toppen
 *    kan skilles. Bildet av de eksiterte atomene er smurt ut over den samme bredden σ_0 (skyens egen størrelse før
 *    den fløy fra hverandre). Uten det ville 1/ρ-spissen i midten ved z = 1 (Bose-atomene trenges sammen mot lav
 *    fart) blitt én piksel høy. Smøringen flytter ingen atomer: summen integrerer til N_eks for alle t. Spissen er
 *    virkelig: rett over T_c er skyen tydelig tettere i midten (oransje), og toppen i aksentfargen kommer fra
 *    t = 0,99.
 *  - Fast fartsskala for alle t: rammen går til RV = 3,4σ_c ut fra midten. Skyggen (oransje for de eksiterte,
 *    aksentfargen for toppen oppå) har dekkevnen A·(1 − e^{−(n/N_REF)^γ}) med A = 0,85, N_REF = 0,3 N/σ_c² og
 *    γ = 0,6, så samme N gir sterkere farge når skyen krymper, og toppen metter mykt. Fem konturlinjer ligger ved
 *    faste tettheter 0,006 · 6^k N/σ_c² (k = 0 … 4), som i forelesningens tegning: skyen får én eller to ringer,
 *    en høy topp mange tett i tett. Nivåene er valgt så ingen ring står som en prikk i midten ved 2,0 og 1,6 T_c;
 *    en ring som nettopp har dukket opp, toner inn over de første 3 px. Den ytterste ringen ved 2T_c ligger på
 *    89 % av rammens halve bredde. Kontrolltall for ringenes radier på PC (px): 165 og 93 ved t = 2; 119, 73,
 *    28 og 7 ved t = 1; 79, 45, 18, 12 og 5 ved t = 0,5; 22, 19, 16, 12 og 7 ved t = 0,02.
 *
 * Til høyre grafen over antall atomer mot T fra 0 til 2T_c: kurven N_maks = N t^{3/2} (klippet ved 1,3N), den
 * stiplede linjen ved N, oransje under min(N_maks, N) (atomene i eksiterte tilstander) og aksentfarge mellom
 * N_maks og N under T_c (atomene i den laveste tilstanden). Temperaturen nå er en svak loddrett linje fra aksen
 * opp til N, et punkt på min(N_maks, N) og en tykk strek fra N_maks til N når N_0 > 0. «laveste tilstand» står på
 * to linjer til venstre i feltet eller ved siden av streken; får ordene ikke plass, står N_0 der i stedet.
 * «eksiterte tilstander» brytes over to linjer når grafen er smal.
 *
 * Laget for PC: fra 600 px bredde står bildet (kvadratisk, ≈ 370 px) til venstre og grafen til høyre, i høyden fra
 * <Simulation height>. Smalere scener stabler bildet over grafen og setter scenen selv til STACK_H. Ingen
 * animasjon: et flytt på glideren tegner alt på nytt, høyst én gang per bilde.
 *
 * Kontrakt: default-eksporter init(api), api = { stage, controls, getSize, onResize, signal, mathLabels, tex }.
 */
import { fmt } from "./_controls.js";

const ZETA = 2.612375; // ζ(3/2) = g(1)
const T_MIN = 0.02;
const T_MAX = 2;
const T_STEP = 0.01;
const T_START = 1.6;
const SIG0 = 0.1; // bredden på toppen i bildet, i enheter av σ ved T_c
const RV = 3.4; // fra midten av rammen til kanten, i enheter av σ ved T_c
const J = 60; // ledd i summene før halen tas som integral
const VJ = 1 / Math.sqrt(J + 0.5);
const NS = 24; // Simpson-intervaller i halen
const N_REF = 0.3; // referansetettheten for skyggen, i N/σ_c²
const GAMMA = 0.6;
const A_MAX = 0.85;
const LF = 6; // faktoren mellom konturnivåene
const LEVELS = [0, 1, 2, 3, 4].map((k) => 0.006 * LF ** k);
const Y_MAX = 1.3; // grafens y-akse i enheter av N
const WIDE = 600;
const STACK_H = 680;

const HALO = "paint-order:stroke;stroke:var(--canvas-bg);stroke-width:4px;stroke-linejoin:round";
const P = (x) => x.toFixed(1);
const TXT = (fill = "var(--fg)") => `font-family:var(--font-mono);font-size:var(--text-xs);fill:${fill};${HALO}`;

// ── modellen ──

/** erfc(x) for x ≥ 0 (Abramowitz og Stegun 7.1.26, feil under 1,5·10⁻⁷). */
function erfc(x) {
  const t = 1 / (1 + 0.3275911 * x);
  const y = t * (0.254829592 + t * (-0.284496736 + t * (1.421413741 + t * (-1.453152027 + t * 1.061405429))));
  return y * Math.exp(-x * x);
}
/** g(z) = Σ z^j/j^{3/2}: J ledd, og halen Σ_{j>J} som integralet 2∫_0^{v_J} e^{−a/v²} dv med a = −ln z. */
function g32(z) {
  let s = 0;
  let zj = 1;
  for (let j = 1; j <= J; j++) {
    zj *= z;
    s += zj / j ** 1.5;
  }
  const a = -Math.log(z);
  return s + 2 * VJ * Math.exp(-a / (VJ * VJ)) - 2 * Math.sqrt(Math.PI * a) * erfc(Math.sqrt(a) / VJ);
}
/** Fugasiteten z: 1 under T_c, over T_c løsningen av g(z) = 2,612·t^{−3/2}. */
function zOf(t) {
  if (t <= 1) return 1;
  const target = ZETA * t ** -1.5;
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 50; i++) {
    const m = (lo + hi) / 2;
    if (g32(m) > target) hi = m;
    else lo = m;
  }
  return (lo + hi) / 2;
}
const gauss = (r2, s2) => Math.exp(-r2 / (2 * s2)) / (2 * Math.PI * s2);

/**
 * Søyletettheten (i N/σ_c²) av de eksiterte atomene og av toppen, i nr punkter ρ = i·dr (ρ i enheter av σ_c).
 */
function profile(t, dr, nr) {
  const z = zOf(t);
  const a = -Math.log(z);
  const g = t > 1 ? ZETA * t ** -1.5 : ZETA;
  const nEx = Math.min(1, t ** 1.5);
  const n0 = 1 - nEx;
  const s02 = SIG0 * SIG0;
  // leddene j = 1 … J: vekt z^j/j^{3/2}/g og varians t/j + σ_0²
  const terms = [];
  let zj = 1;
  for (let j = 1; j <= J; j++) {
    zj *= z;
    if (zj > 1e-9) terms.push([(nEx * zj) / j ** 1.5 / g, t / j + s02]);
  }
  // halen: 2∫_0^{v_J} e^{−a/v²} G(ρ; t v² + σ_0²) dv med Simpson
  const h = VJ / NS;
  for (let k = 0; k <= NS; k++) {
    const v = k * h;
    const c = k === 0 || k === NS ? 1 : k % 2 ? 4 : 2;
    const e = v === 0 ? (a > 0 ? 0 : 1) : Math.exp(-a / (v * v));
    if (e > 0) terms.push([(nEx * 2 * e * c * h) / 3 / g, t * v * v + s02]);
  }
  const th = new Float64Array(nr);
  const c0 = new Float64Array(nr);
  for (let i = 0; i < nr; i++) {
    const r2 = (i * dr) ** 2;
    let s = 0;
    for (const [wgt, s2] of terms) s += wgt * gauss(r2, s2);
    th[i] = s;
    c0[i] = n0 * gauss(r2, s02);
  }
  return { th, c0, nEx, n0 };
}

const alphaOf = (n) => A_MAX * (1 - Math.exp(-((n / N_REF) ** GAMMA)));

/** Temperaturen som TeX, «T = 1{,}60\,T_c». */
const tTex = (t) => `T = ${fmt(t, 2).replace(",", "{,}")}\\,T_c`;
const tWords = (t) => `T = ${fmt(t, 2)} T_c`;

let measureCtx = null;
/** Bredden av ord i SVG-teksten (--font-mono i --text-xs), målt med et lerret. */
function wordWidth(s) {
  const cs = getComputedStyle(document.documentElement);
  measureCtx ??= document.createElement("canvas").getContext("2d");
  measureCtx.font = `${0.72 * (parseFloat(cs.fontSize) || 16)}px ${cs.getPropertyValue("--font-mono").trim() || "monospace"}`;
  return measureCtx.measureText(s).width;
}

export const usesMath = true;

export default function init({ stage, controls, getSize, onResize, signal, mathLabels, tex }) {
  const state = { t: T_START };

  // ── kontroller: én glider ──
  const label = document.createElement("label");
  const head = document.createElement("span");
  head.append("Temperatur ");
  const out = document.createElement("output");
  head.append(out);
  const input = document.createElement("input");
  input.type = "range";
  input.min = String(T_MIN);
  input.max = String(T_MAX);
  input.step = String(T_STEP);
  input.value = String(state.t);
  input.setAttribute("aria-label", "Temperaturen T i enheter av T_c");
  // Én glider med 199 steg: bredere enn rammeverkets 160 px, så 1,00 og 0,50 er lette å treffe.
  input.style.width = "100%";
  label.style.maxWidth = "420px";
  label.append(head, input);
  input.addEventListener("input", () => {
    state.t = Math.round(Number(input.value) * 100) / 100;
    syncOut();
    schedule();
  }, { signal });
  // Mens glideren dras, tegnes bildet høyst én gang per bilde på skjermen.
  let pending = 0;
  function schedule() {
    if (pending) return;
    pending = requestAnimationFrame(() => {
      pending = 0;
      if (!signal.aborted) render();
    });
  }
  signal.addEventListener("abort", () => {
    if (pending) cancelAnimationFrame(pending);
  }, { once: true });
  controls.append(label);
  function syncOut() {
    out.innerHTML = tex(tTex(state.t));
    input.setAttribute("aria-valuetext", tWords(state.t));
  }
  syncOut();

  // ── scenen: bildet på et lerret, alt annet i en svg over ──
  stage.style.position = "relative";
  stage.innerHTML =
    `<canvas aria-hidden="true" style="position:absolute;left:0;top:0;width:100%;height:100%;display:block"></canvas>` +
    `<svg role="img" style="position:absolute;left:0;top:0;width:100%;height:100%;display:block;` +
    `user-select:none;-webkit-user-select:none"></svg>`;
  const canvas = stage.querySelector("canvas");
  const ctx = canvas.getContext("2d");
  const svg = stage.querySelector("svg");
  const offTh = document.createElement("canvas");
  const offC = document.createElement("canvas");
  const thCtx = offTh.getContext("2d");
  const cCtx = offC.getContext("2d");
  let buf = null; // bildepunktene til de to lagene, gjenbrukt mellom tegningene

  function render() {
    const { w, h: hDesk } = getSize();
    const wide = w >= WIDE;
    const h = wide ? hDesk : STACK_H;
    if (stage.style.height !== `${h}px`) stage.style.height = stage.style.minHeight = `${h}px`;
    if (w < 200 || h < 300) return;
    const t = state.t;
    const cs = getComputedStyle(stage);
    const orange = cs.getPropertyValue("--orange").trim();
    const accent = cs.getPropertyValue("--accent").trim();

    // ── oppsett ──
    let S, x0, y0, gx0, gx1, gTop, gBot;
    if (wide) {
      S = Math.round(Math.min(hDesk - 28, w * 0.47));
      x0 = 14;
      y0 = Math.round((h - S) / 2);
      gx0 = x0 + S + 62;
      gx1 = w - 22;
      gTop = 34;
      gBot = h - 36;
    } else {
      S = Math.round(Math.min(w - 28, 360));
      x0 = Math.round((w - S) / 2);
      y0 = 12;
      gx0 = 50;
      gx1 = w - 20;
      gTop = y0 + S + 46;
      gBot = h - 34;
    }
    const cx = x0 + S / 2;
    const cy = y0 + S / 2;
    const pxPerV = S / 2 / RV;

    // ── bildet: tettheten langs ρ, så skyggen piksel for piksel ──
    // Lerretet har CSS-oppløsning: skyggen er myk (toppen er rundt 5 px bred), og konturene står skarpt i svg-en
    // over. Det holder tegningen under ti millisekunder mens glideren dras.
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    const dr = 1 / (2 * pxPerV); // en halv piksel
    const nr = Math.ceil((RV * Math.SQRT2) / dr) + 2;
    const prof = profile(t, dr, nr);
    const aTh = new Uint8ClampedArray(nr);
    const aC = new Uint8ClampedArray(nr);
    for (let i = 0; i < nr; i++) {
      aTh[i] = Math.round(255 * alphaOf(prof.th[i]));
      aC[i] = Math.round(255 * alphaOf(prof.c0[i]));
    }
    // Bildepunktene er hvite med dekkevne fra tabellen; de farges med tokenfargen under. Bufferne lages bare på
    // nytt når størrelsen endres, ikke for hvert steg på glideren.
    // Avstanden fra midten til hvert bildepunkt, som indeks i tabellen, regnes også bare når størrelsen endres.
    const PS = S;
    if (!buf || buf.PS !== PS || buf.nr !== nr) {
      for (const off of [offTh, offC]) {
        off.width = PS;
        off.height = PS;
      }
      const imTh = thCtx.createImageData(PS, PS);
      const imC = cCtx.createImageData(PS, PS);
      imTh.data.fill(255);
      imC.data.fill(255);
      const idx = new Uint16Array(PS * PS);
      const k = 1 / (pxPerV * dr);
      const mid = PS / 2;
      for (let j = 0; j < PS; j++) {
        const dy = j + 0.5 - mid;
        for (let i = 0; i < PS; i++) {
          const dx = i + 0.5 - mid;
          idx[j * PS + i] = Math.min(nr - 1, Math.round(Math.sqrt(dx * dx + dy * dy) * k));
        }
      }
      buf = { PS, nr, imTh, imC, idx };
    }
    const { imTh, imC, idx } = buf;
    const dTh = imTh.data;
    const dC = imC.data;
    for (let p = 0, q = 3; p < idx.length; p++, q += 4) {
      const i0 = idx[p];
      dTh[q] = aTh[i0];
      dC[q] = aC[i0];
    }
    for (const [oc, im, col] of [[thCtx, imTh, orange], [cCtx, imC, accent]]) {
      oc.globalCompositeOperation = "source-over";
      oc.putImageData(im, 0, 0);
      oc.globalCompositeOperation = "source-in";
      oc.fillStyle = col;
      oc.fillRect(0, 0, PS, PS);
      oc.globalCompositeOperation = "source-over";
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(offTh, x0, y0);
    ctx.drawImage(offC, x0, y0);

    let g = "";
    mathLabels.clear();
    const math = (xx, yy, src, o = {}) =>
      mathLabels.add(xx, yy, src, { size: 12, color: "var(--fg)", anchor: "middle", halo: true, ...o });

    // konturlinjene: tettheten avtar utover, så hvert nivå er én sirkel
    const tot = (i) => prof.th[i] + prof.c0[i];
    const clipId = `kd-${Math.random().toString(36).slice(2, 8)}`;
    g += `<defs><clipPath id="${clipId}"><rect x="${P(x0)}" y="${P(y0)}" width="${P(S)}" height="${P(S)}"/></clipPath></defs>`;
    let rings = "";
    for (const L of LEVELS) {
      if (tot(0) < L) continue;
      let lo = 0;
      let hi = nr - 1;
      if (tot(hi) >= L) continue;
      while (hi - lo > 1) {
        const m = (lo + hi) >> 1;
        if (tot(m) >= L) lo = m;
        else hi = m;
      }
      const r = (lo + (tot(lo) - L) / (tot(lo) - tot(hi))) * dr * pxPerV;
      if (r < 1) continue;
      // en ring som nettopp er dukket opp, toner inn over de første pikslene i stedet for å stå som et prikk
      const op = 0.7 * Math.min(1, (r - 1) / 3);
      rings += `<circle cx="${P(cx)}" cy="${P(cy)}" r="${r.toFixed(2)}" stroke-opacity="${op.toFixed(2)}"/>`;
    }
    if (rings) g += `<g clip-path="url(#${clipId})" style="fill:none;stroke:var(--fg);stroke-width:1">${rings}</g>`;
    g += `<rect x="${P(x0)}" y="${P(y0)}" width="${P(S)}" height="${P(S)}" style="fill:none;stroke:var(--border-strong);stroke-width:1.5"/>`;

    // ── grafen ──
    const X = (tt) => gx0 + (tt / T_MAX) * (gx1 - gx0);
    const Y = (nn) => gBot - (nn / Y_MAX) * (gBot - gTop);
    const NP = 200;
    const nMaks = (tt) => tt ** 1.5;
    // oransje under min(N_maks, N)
    let dEx = `M${P(X(0))} ${P(Y(0))}`;
    for (let i = 0; i <= NP; i++) {
      const tt = (i / NP) * T_MAX;
      dEx += `L${P(X(tt))} ${P(Y(Math.min(1, nMaks(tt))))}`;
    }
    dEx += `L${P(X(T_MAX))} ${P(Y(0))}Z`;
    g += `<path d="${dEx}" style="fill:var(--orange);fill-opacity:0.3;stroke:none"/>`;
    // aksentfarge mellom N_maks og N under T_c
    let d0 = `M${P(X(0))} ${P(Y(1))}`;
    for (let i = 0; i <= NP / 2; i++) {
      const tt = (i / (NP / 2)) * 1;
      d0 += `L${P(X(tt))} ${P(Y(nMaks(tt)))}`;
    }
    d0 += "Z";
    g += `<path d="${d0}" style="fill:var(--accent);fill-opacity:0.3;stroke:none"/>`;
    // akser
    g += `<line x1="${P(gx0)}" y1="${P(gBot)}" x2="${P(gx1)}" y2="${P(gBot)}" style="stroke:var(--border-strong);stroke-width:1"/>`;
    g += `<line x1="${P(gx0)}" y1="${P(gTop - 6)}" x2="${P(gx0)}" y2="${P(gBot)}" style="stroke:var(--border-strong);stroke-width:1"/>`;
    for (const [tt, src] of [[0, "0"], [1, "T_c"], [2, "2T_c"]]) {
      const xx = X(tt);
      g += `<line x1="${P(xx)}" y1="${P(gBot)}" x2="${P(xx)}" y2="${P(gBot + 4)}" style="stroke:var(--border-strong);stroke-width:1"/>`;
      math(xx, gBot + 15, src, { color: "var(--muted)" });
    }
    // linjen ved N, og merket
    g += `<line x1="${P(gx0)}" y1="${P(Y(1))}" x2="${P(gx1)}" y2="${P(Y(1))}" style="stroke:var(--muted);stroke-width:1.3;stroke-dasharray:6 4"/>`;
    g += `<line x1="${P(gx0 - 4)}" y1="${P(Y(1))}" x2="${P(gx0)}" y2="${P(Y(1))}" style="stroke:var(--border-strong);stroke-width:1"/>`;
    math(gx0 - 8, Y(1), "N", { anchor: "end", color: "var(--muted)" });
    g += `<line x1="${P(gx0 - 4)}" y1="${P(gBot)}" x2="${P(gx0)}" y2="${P(gBot)}" style="stroke:var(--border-strong);stroke-width:1"/>`;
    g += `<text x="${P(gx0 - 8)}" y="${P(gBot + 4)}" text-anchor="end" style="${TXT("var(--muted)")}">0</text>`;
    g += `<text x="${P(gx0 - 8)}" y="${P(gTop - 14)}" style="${TXT("var(--muted)")}">antall atomer</text>`;
    // kurven N_maks, klippet ved toppen
    const tTop = Y_MAX ** (2 / 3);
    let dC2 = "";
    for (let i = 0; i <= NP; i++) {
      const tt = (i / NP) * tTop;
      dC2 += `${i ? "L" : "M"}${P(X(tt))} ${P(Y(nMaks(tt)))}`;
    }
    g += `<path d="${dC2}" style="fill:none;stroke:var(--fg);stroke-width:1.8;stroke-linejoin:round"/>`;
    math(X(1.1) - 8, Y(1.17), "N_\\text{maks}", { anchor: "end" });
    // navnene på feltene: «eksiterte tilstander» midt i den oransje delen over T_c, på to linjer når den er smal
    const xt = X(t);
    const wEx = wordWidth("eksiterte tilstander");
    const exMid = (X(1) + X(2)) / 2;
    if (wEx <= X(2) - X(1) - 16) {
      g += `<text x="${P(exMid)}" y="${P(Y(0.45))}" text-anchor="middle" style="${TXT()}">eksiterte tilstander</text>`;
    } else {
      g += `<text x="${P(exMid)}" y="${P(Y(0.45))}" text-anchor="middle" style="${TXT()}">eksiterte</text>`;
      g += `<text x="${P(exMid)}" y="${P(Y(0.45) + 14)}" text-anchor="middle" style="${TXT()}">tilstander</text>`;
    }
    // «laveste tilstand» på to linjer til venstre i feltet, eller ved siden av streken for T nå; får ordene ikke
    // plass uten å krysse streken eller kurven, står N_0 i stedet
    const yL1 = Y(0.9);
    const yL2 = yL1 + 14;
    const curveX = (yy) => X(Math.max(0, ((gBot - yy) / (gBot - gTop)) * Y_MAX) ** (2 / 3)); // kurven i høyden yy
    const roomTo = curveX(yL2 + 4) - 5;
    const bar = t < 1 ? [xt - 8, xt + 8] : null;
    let low = null;
    for (const [kind, lw] of [["ord", Math.max(wordWidth("laveste"), wordWidth("tilstand"))], ["N0", mathLabels.width("N_0", 12)]]) {
      for (const x of [gx0 + 6, xt + 9, xt - 9 - lw]) {
        if (x < gx0 + 4 || x + lw > roomTo) continue;
        if (bar && x < bar[1] && x + lw > bar[0]) continue;
        low = { kind, x };
        break;
      }
      if (low) break;
    }
    if (low?.kind === "ord") {
      g += `<text x="${P(low.x)}" y="${P(yL1)}" style="${TXT()}">laveste</text>`;
      g += `<text x="${P(low.x)}" y="${P(yL2)}" style="${TXT()}">tilstand</text>`;
    } else if (low) math(low.x, yL1 + 3, "N_0", { anchor: "start" });

    // temperaturen nå
    const yEx = Y(Math.min(1, nMaks(t)));
    g += `<line x1="${P(xt)}" y1="${P(Y(1))}" x2="${P(xt)}" y2="${P(gBot)}" style="stroke:var(--muted);stroke-opacity:0.5;stroke-width:1"/>`;
    if (t < 1) g += `<line x1="${P(xt)}" y1="${P(yEx)}" x2="${P(xt)}" y2="${P(Y(1))}" style="stroke:var(--accent);stroke-width:4;stroke-linecap:round"/>`;
    g += `<circle cx="${P(xt)}" cy="${P(yEx)}" r="5" style="fill:var(--orange);stroke:var(--canvas-bg);stroke-width:2"/>`;

    // ── tekst til skjermlesere ──
    const pct = Math.round(100 * prof.n0);
    let what;
    if (t > 1) what = "alle atomene er i eksiterte tilstander, og bildet er én rund sky";
    else if (t === 1) what = "de eksiterte tilstandene er akkurat fulle, og bildet er én rund sky, tettest i midten";
    else if (pct < 95) what = `${pct} % av atomene er i den laveste tilstanden, og bildet er en sky med en skarp topp i midten`;
    else what = `${pct} % av atomene er i den laveste tilstanden, og bildet er nesten bare den skarpe toppen`;
    svg.setAttribute("viewBox", `0 0 ${P(w)} ${P(h)}`);
    svg.setAttribute("aria-label", `Gassen etter fri flukt ved ${tWords(t)}: ${what}. Grafen viser antall atomer i eksiterte tilstander og i den laveste tilstanden mot temperaturen.`);
    svg.innerHTML = g;
  }

  onResize(render);
  render();
}
