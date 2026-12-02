/**
 * Lys inn i halvlederen, for TFY4220, modulen «Halvledere».
 *
 * Til venstre (øverst på smal scene): båndene ε(k) fra −π/a til π/a, med ε = 0 på toppen av valensbåndet.
 * Valensbåndet er ε_v = −W_v(1 − cos ka)/2 med W_v = 3 eV, og det er fullt. Ledningsbåndet er tomt:
 *  - direkte gap (galliumarsenid 1,43 eV, kadmiumsulfid 2,42 eV, galliumnitrid 3,4 eV):
 *    ε_c = E_g + W_c(1 − cos ka)/2 med W_c = 3 eV, så bunnen ligger ved k = 0;
 *  - indirekte gap (silisium): en «W», ε_c = E_g + (E_vert − E_g)·f(s) med s = (k/k_c)²,
 *    f = (1 − s)²(1 + 2s − 1,437s²), E_g = 1,11 eV, E_vert = 3,4 eV og k_c = 0,85π/a. Bunnene ligger ved ±k_c,
 *    toppen ved k = 0 er flat (f ≈ 1 − 4,4s²), og ved sonegrensen er ε_c = 1,45 eV. Den flate toppen gjør at
 *    ε_c − ε_v er minst ved k = 0 (E_vert) og vokser fort nok til at de loddrette overgangene opp til 4 eV
 *    lander på toppen (k < 0,4π/a), ikke nede ved k_c.
 * Formene er skjematiske; bare E_g og E_vert er stoffenes verdier.
 *
 * Fotonet (bølgepil i spektralfargen når det er synlig lys, ellers dempet) løfter et elektron loddrett, fordi
 * det nesten ikke har bølgevektor:
 *  - ħω under terskelen: en stiplet pil som ender i gapet, «ingen tilstand»;
 *  - direkte, ħω ≥ E_g: pila står ved den k der ε_c − ε_v = ħω, elektron (prikk) oppe og hull (ring) nede;
 *  - silisium, E_g + ħΩ ≤ ħω < E_vert: pila går fra toppen av valensbåndet opp til nivået ħω, og et fonon
 *    (grønn bølgepil, ħΩ = 0,03 eV, emisjon) gir elektronet bølgevektoren: det havner på ledningsbåndet ved
 *    ε_c = ħω − ħΩ, i den løsningen et vannrett fonon fra k = 0 treffer først (innsiden av bunnen);
 *  - silisium, ħω ≥ E_vert: pila står ved den minste k der ε_c − ε_v = ħω, uten fonon.
 *
 * Til høyre (nederst): absorpsjonen mot ħω fra 0,5 til 4,0 eV, skjematisk (formen teller, ikke enhetene):
 *  - direkte: 0 under E_g, så 0,92·(1 − exp(−2,4√(ħω − E_g))), bratt som √ og mettende;
 *  - silisium: 0 under E_g + ħΩ, så en svak rampe r = b(ħω − E_g − ħΩ)² med r(E_vert) = 0,13, og fra E_vert
 *    r + (0,92 − r)(1 − exp(−2,4√(ħω − E_vert))).
 * Under aksen ligger det synlige spekteret, 1,8–3,1 eV (λ = 1240 nm·eV/ħω), i spektralfargene (Brutons
 * tilnærming, som i «planck.js»), det eneste stedet med faste farger. Leseren velger ħω med glidebryteren
 * eller ved å dra vannrett i grafen.
 *
 * Laget for PC: fra 600 px bredde står båndene (55 %) og grafen side om side i høyden fra
 * <Simulation height>. Smalere scener stabler dem og setter scenen til STACK_H.
 *
 * Kontrakt: default-eksporter init(api), api = { stage, controls, getSize, onResize, signal }.
 */
import { choiceRow, fmt } from "./_controls.js";

const WV = 3; // eV, bredden av valensbåndet
const WC = 3; // eV, bredden av ledningsbåndet (direkte)
const HO = 0.03; // eV, fononenergien ħΩ (Kittel: 0,01–0,03 eV)
const KC = 0.85 * Math.PI; // k_c·a for silisium
const SE = (Math.PI / KC) ** 2; // s ved sonegrensen
const GAM = -1.437; // gir ε_c(π/a) ≈ E_g + 0,15(E_vert − E_g)
const E_LO = -3.2;
const E_HI_WIDE = 4.6;
const E_HI_STACK = 5.0; // smal scene: mer plass over bunnen av ledningsbåndet til etiketten
const W_LO = 0.5; // ħω-aksen, eV
const W_HI = 4.0;
const VIS = [1.8, 3.1]; // synlig lys, eV, som i modulen «Energibånd» (690–400 nm)
const SAT = 0.92;
const R_VERT = 0.13; // rampen ved E_vert, andel av full skala
const WIDE = 600;
const STACK_H = 612;

const MATS = {
  si: { name: "Silisium", kind: "ind", Eg: 1.11, Ev: 3.4 },
  gaas: { name: "Galliumarsenid", kind: "dir", Eg: 1.43 },
  cds: { name: "Kadmiumsulfid", kind: "dir", Eg: 2.42 },
  gan: { name: "Galliumnitrid", kind: "dir", Eg: 3.4 },
};

const HALO = "paint-order:stroke;stroke:var(--canvas-bg);stroke-width:4px;stroke-linejoin:round";
const P = (x) => x.toFixed(1);
const TXT = (fill = "var(--fg)") => `font-family:var(--font-mono);font-size:var(--text-xs);fill:${fill};${HALO}`;
const SUB = (s) => `<tspan baseline-shift="sub" font-size="75%">${s}</tspan>`;
const EG = `E${SUB("g")}`;
const EVERT = `E${SUB("vert")}`;
const fmtE = (e) => (Math.abs(e * 10 - Math.round(e * 10)) < 1e-9 ? fmt(e, 1) : fmt(e, 2));
const nm = (hw) => Math.round(1240 / hw);

// ── båndene, x = ka ──
const ev = (x) => (-WV * (1 - Math.cos(x))) / 2;
const fSi = (s) => (1 - s) ** 2 * (1 + 2 * s + GAM * s * s);
function ec(m, x) {
  if (m.kind === "dir") return m.Eg + (WC * (1 - Math.cos(x))) / 2;
  return m.Eg + (m.Ev - m.Eg) * fSi((x / KC) ** 2);
}
/** Minste x ≥ 0 der fn(x) = target, når fn(0) < target; null om den ikke finnes på [0, xMax]. */
function firstCross(fn, target, xMax = Math.PI) {
  const N = 600;
  let a = 0;
  let fa = fn(0) - target;
  if (fa >= 0) return 0;
  for (let i = 1; i <= N; i++) {
    const b = (xMax * i) / N;
    const fb = fn(b) - target;
    if (fb >= 0) {
      let lo = a;
      let hi = b;
      for (let j = 0; j < 40; j++) {
        const mid = (lo + hi) / 2;
        if (fn(mid) - target >= 0) hi = mid;
        else lo = mid;
      }
      return (lo + hi) / 2;
    }
    a = b;
    fa = fb;
  }
  return null;
}

/** Hva fotonet gjør i stoffet m ved energien hw. */
function transition(m, hw) {
  if (m.kind === "dir") {
    if (hw < m.Eg) return { kind: "none" };
    const x = Math.acos(Math.max(-1, 1 - (2 * (hw - m.Eg)) / (WV + WC)));
    return { kind: "vert", x };
  }
  if (hw < m.Eg + HO) return { kind: "none" };
  if (hw < m.Ev) {
    // ε_c synker fra E_vert ved k = 0 til E_g ved k_c; første k der ε_c = ħω − ħΩ
    const t = hw - HO;
    const x = firstCross((y) => -ec(m, y), -t, KC);
    return { kind: "phonon", x: x ?? KC, e: t };
  }
  const x = firstCross((y) => ec(m, y) - ev(y), hw);
  return { kind: "vert", x: x ?? 0 };
}

// ── absorpsjonen ──
const rise = (d) => (d <= 0 ? 0 : 1 - Math.exp(-2.4 * Math.sqrt(d)));
function absorb(m, hw) {
  if (m.kind === "dir") return SAT * rise(hw - m.Eg);
  const t0 = m.Eg + HO;
  const b = R_VERT / (m.Ev - t0) ** 2;
  const r = hw > t0 ? b * (hw - t0) ** 2 : 0;
  return r + (SAT - r) * rise(hw - m.Ev);
}

/** Spektralfargen til en bølgelengde i nm (Brutons tilnærming), med fall mot kantene av det synlige. */
function spectral(lam) {
  let r = 0;
  let g = 0;
  let b = 0;
  if (lam < 440) {
    r = (440 - lam) / 60;
    b = 1;
  } else if (lam < 490) {
    g = (lam - 440) / 50;
    b = 1;
  } else if (lam < 510) {
    g = 1;
    b = (510 - lam) / 20;
  } else if (lam < 580) {
    r = (lam - 510) / 70;
    g = 1;
  } else if (lam < 645) {
    r = 1;
    g = (645 - lam) / 65;
  } else {
    r = 1;
  }
  const f = lam < 420 ? 0.3 + (0.7 * (lam - 380)) / 40 : lam > 700 ? 0.3 + (0.7 * (780 - lam)) / 80 : 1;
  const c = (v) => Math.round(255 * Math.pow(Math.max(0, Math.min(1, v * f)), 0.8));
  return `rgb(${c(r)},${c(g)},${c(b)})`;
}
const photonColor = (hw) => (hw >= VIS[0] && hw <= VIS[1] ? spectral(1240 / hw) : "var(--muted)");

/** En bølgepil fra (x0, y0) til (x1, y1): sinus med bølgelengde lam og amplitude amp, spiss i enden. */
function wavyArrow(x0, y0, x1, y1, lam, amp, color, width, under = false) {
  const L = Math.hypot(x1 - x0, y1 - y0);
  const ux = (x1 - x0) / L;
  const uy = (y1 - y0) / L;
  const head = 7;
  const Lw = Math.max(0, L - head);
  const n = Math.max(8, Math.ceil(Lw / 1.5));
  let d = "";
  for (let i = 0; i <= n; i++) {
    const t = (Lw * i) / n;
    const taper = Math.min(1, t / (lam * 0.5), (Lw - t) / (lam * 0.5));
    const o = amp * Math.max(0, taper) * Math.sin((2 * Math.PI * t) / lam);
    d += `${i ? "L" : "M"}${P(x0 + ux * t - uy * o)} ${P(y0 + uy * t + ux * o)}`;
  }
  const hx = x0 + ux * Lw;
  const hy = y0 + uy * Lw;
  const tri = `M${P(x1)} ${P(y1)}L${P(hx - uy * 4)} ${P(hy + ux * 4)}L${P(hx + uy * 4)} ${P(hy - ux * 4)}Z`;
  // under: en svak strek i forgrunnsfargen under, så gult synes på lys bunn og fiolett på mørk
  const u = under
    ? `<path d="${d}${tri}" style="fill:none;stroke:var(--fg);stroke-opacity:0.28;stroke-width:${width + 2.4};stroke-linecap:round;stroke-linejoin:round"/>`
    : "";
  return (
    u +
    `<path d="${d}" style="fill:none;stroke:${color};stroke-width:${width};stroke-linecap:round;stroke-linejoin:round"/>` +
    `<path d="${tri}" style="fill:${color};stroke:${color};stroke-width:1;stroke-linejoin:round"/>`
  );
}

/** Loddrett pil fra y0 opp til y1 (y1 < y0), med spiss i y1. */
function upArrow(x, y0, y1, dashed) {
  const dash = dashed ? ";stroke-dasharray:4 3" : "";
  return (
    `<line x1="${P(x)}" y1="${P(y0)}" x2="${P(x)}" y2="${P(y1 + 6)}" style="stroke:var(--fg);stroke-width:${dashed ? 1.6 : 2}${dash}"/>` +
    `<path d="M${P(x)} ${P(y1)}L${P(x - 4.5)} ${P(y1 + 8)}L${P(x + 4.5)} ${P(y1 + 8)}Z" style="fill:var(--fg)"/>`
  );
}

const electron = (x, y) => `<circle cx="${P(x)}" cy="${P(y)}" r="5" style="fill:var(--accent);stroke:var(--canvas-bg);stroke-width:1.2"/>`;
const hole = (x, y) => `<circle cx="${P(x)}" cy="${P(y)}" r="5" style="fill:var(--canvas-bg);stroke:var(--red);stroke-width:2"/>`;

let uidCounter = 0;

export default function init({ stage, controls, getSize, onResize, signal }) {
  const uid = `lysgap${++uidCounter}${Math.random().toString(36).slice(2, 7)}`;
  const state = { mat: "gaas", hw: 2.0 };

  // ── kontroller ──
  const mat = choiceRow({
    ariaLabel: "Stoffet",
    label: "Stoff",
    items: Object.entries(MATS).map(([value, m]) => ({ value, label: m.name })),
    onPick: (v) => {
      state.mat = v;
      mat.sync(v);
      render();
    },
    signal,
  });
  mat.sync(state.mat);
  mat.el.style.flexBasis = "auto";

  const label = document.createElement("label");
  const labText = document.createElement("span");
  const input = document.createElement("input");
  input.type = "range";
  input.min = String(W_LO);
  input.max = String(W_HI);
  input.step = "0.01";
  input.value = String(state.hw);
  input.setAttribute("aria-label", "Fotonenergien ħω i eV");
  input.addEventListener("input", () => {
    state.hw = Number(input.value);
    syncHw();
    render();
  }, { signal });
  label.append(labText, input);
  const syncHw = () => {
    labText.textContent = `Fotonenergi ${fmt(state.hw, 2)} eV (${nm(state.hw)} nm)`;
    input.value = String(state.hw);
  };
  syncHw();
  controls.append(mat.el, label);

  let geo = null;

  function render() {
    const { w, h: hDesk } = getSize();
    const wide = w >= WIDE;
    const h = wide ? hDesk : STACK_H;
    if (stage.style.height !== `${h}px`) stage.style.height = stage.style.minHeight = `${h}px`;
    if (w < 200 || h < 300) return;
    const m = MATS[state.mat];
    const hw = state.hw;
    const tr = transition(m, hw);
    let g = "";

    // ── oppsett ──
    let bx0, bx1, bTop, bBot, ax0, ax1, aTop, aBot;
    if (wide) {
      bx0 = 44;
      bx1 = Math.round(w * 0.55) - 8;
      bTop = 26;
      bBot = h - 46;
      ax0 = Math.round(w * 0.55) + 30;
      ax1 = w - 24;
      aTop = 34;
      aBot = h - 46;
    } else {
      bx0 = 40;
      bx1 = w - 14;
      bTop = 26;
      bBot = 312;
      ax0 = 24;
      ax1 = w - 22;
      aTop = 380;
      aBot = h - 46;
    }
    const KX = (x) => bx0 + ((x + Math.PI) / (2 * Math.PI)) * (bx1 - bx0);
    const E_HI = wide ? E_HI_WIDE : E_HI_STACK;
    const EY = (e) => bBot - ((e - E_LO) / (E_HI - E_LO)) * (bBot - bTop);
    const AX = (e) => ax0 + ((e - W_LO) / (W_HI - W_LO)) * (ax1 - ax0);
    const AY = (a) => aBot - a * (aBot - aTop - 18);
    geo = { ax0, ax1, aTop, aBot, AXinv: (px) => W_LO + ((px - ax0) / (ax1 - ax0)) * (W_HI - W_LO) };
    const col = photonColor(hw);

    // ── båndene ──
    const clip = `${uid}-clip`;
    g += `<defs><clipPath id="${clip}"><rect x="${P(bx0)}" y="${P(bTop)}" width="${P(bx1 - bx0)}" height="${P(bBot - bTop)}"/></clipPath></defs>`;
    // gapet
    g += `<rect x="${P(bx0)}" y="${P(EY(m.Eg))}" width="${P(bx1 - bx0)}" height="${P(EY(0) - EY(m.Eg))}" style="fill:var(--orange);fill-opacity:0.15"/>`;
    // akser
    g += `<line x1="${P(bx0)}" y1="${P(bBot)}" x2="${P(bx1)}" y2="${P(bBot)}" style="stroke:var(--border-strong);stroke-width:1"/>`;
    g += `<line x1="${P(bx0)}" y1="${P(bTop)}" x2="${P(bx0)}" y2="${P(bBot)}" style="stroke:var(--border-strong);stroke-width:1"/>`;
    for (const [q, tx] of [[-1, "−π/a"], [0, "0"], [1, "π/a"]]) {
      const x = KX(q * Math.PI);
      g += `<line x1="${P(x)}" y1="${P(bBot)}" x2="${P(x)}" y2="${P(bBot + 4)}" style="stroke:var(--border-strong);stroke-width:1"/>`;
      if (q !== 0) g += `<line x1="${P(x)}" y1="${P(bTop)}" x2="${P(x)}" y2="${P(bBot)}" style="stroke:var(--border);stroke-width:1;stroke-dasharray:3 4"/>`;
      g += `<text x="${P(x)}" y="${P(bBot + 20)}" text-anchor="${q < 0 ? "start" : q > 0 ? "end" : "middle"}" style="${TXT("var(--muted)")}">${tx}</text>`;
    }
    g += `<text x="${P(bx1)}" y="${P(bBot + 37)}" text-anchor="end" style="${TXT("var(--muted)")}">k</text>`;
    for (let e = -3; e <= 4; e++) {
      g += `<line x1="${P(bx0 - 4)}" y1="${P(EY(e))}" x2="${P(bx0)}" y2="${P(EY(e))}" style="stroke:var(--border-strong);stroke-width:1"/>`;
      g += `<text x="${P(bx0 - 7)}" y="${P(EY(e) + 4)}" text-anchor="end" style="${TXT("var(--muted)")}">${e < 0 ? `−${-e}` : e}</text>`;
    }
    g += `<text x="${P(4)}" y="${P(bTop - 11)}" style="${TXT("var(--muted)")}">ε (eV)</text>`;
    // kurvene
    const NB = 240;
    let pv = "";
    let pc = "";
    for (let i = 0; i <= NB; i++) {
      const x = -Math.PI + (2 * Math.PI * i) / NB;
      pv += `${i ? "L" : "M"}${P(KX(x))} ${P(EY(ev(x)))}`;
      pc += `${i ? "L" : "M"}${P(KX(x))} ${P(EY(ec(m, x)))}`;
    }
    g += `<g clip-path="url(#${clip})"><path d="${pv}" style="fill:none;stroke:var(--fg);stroke-width:1.8"/><path d="${pc}" style="fill:none;stroke:var(--fg);stroke-width:1.8"/></g>`;
    g += `<text x="${P(KX(0))}" y="${P(EY(-1.2) + 4)}" text-anchor="middle" style="${TXT()}">valensbånd</text>`;
    if (m.kind === "dir") {
      // inne i båndet, øverst, over der pilene kan nå
      g += `<text x="${P(KX(0))}" y="${P(EY(E_HI - 0.3) + 4)}" text-anchor="middle" style="${TXT()}">ledningsbånd</text>`;
    } else {
      g += `<text x="${P(KX(0))}" y="${P(EY(m.Ev) - 24)}" text-anchor="middle" style="${TXT()}">ledningsbånd</text>`;
      // E_vert: stiplet hjelpelinje fra aksen til toppen ved k = 0
      g += `<line x1="${P(bx0)}" y1="${P(EY(m.Ev))}" x2="${P(KX(0))}" y2="${P(EY(m.Ev))}" style="stroke:var(--border-strong);stroke-width:1;stroke-dasharray:2 3"/>`;
      g += `<text x="${P(bx0 + 6)}" y="${P(EY(m.Ev) - 8)}" style="${TXT()}">${EVERT} = ${fmtE(m.Ev)} eV</text>`;
    }
    // E_g: dobbeltpil gjennom gapet, helt til venstre
    {
      const x = KX(-0.92 * Math.PI);
      const y0 = EY(0);
      const y1 = EY(m.Eg);
      g += `<line x1="${P(x)}" y1="${P(y0 - 2)}" x2="${P(x)}" y2="${P(y1 + 2)}" style="stroke:var(--fg);stroke-width:1.2"/>`;
      g += `<path d="M${P(x)} ${P(y1)}l-3.5 6.5h7zM${P(x)} ${P(y0)}l-3.5 -6.5h7z" style="fill:var(--fg)"/>`;
      const ym = (y0 + y1) / 2;
      g += `<text x="${P(x + 7)}" y="${P(ym - 5)}" style="${TXT()}">${EG}</text>`;
      g += `<text x="${P(x + 7)}" y="${P(ym + 13)}" style="${TXT("var(--muted)")}">${fmtE(m.Eg)} eV</text>`;
    }

    // ── overgangen ──
    const lam = 7 + (15 * (W_HI - hw)) / (W_HI - W_LO);
    const photon = (xA, yM) => {
      const x0 = xA - (wide ? 66 : 42);
      const x1 = xA - 5;
      let s = wavyArrow(x0, yM, x1, yM, lam, 4, col, 2.4, col !== "var(--muted)");
      s += `<text x="${P((x0 + x1) / 2)}" y="${P(yM - 10)}" text-anchor="middle" style="${TXT()}">foton</text>`;
      return s;
    };
    let aria = "";
    const where = `${m.name} (${m.kind === "dir" ? "direkte" : "indirekte"} gap ${fmtE(m.Eg)} eV)`;
    if (tr.kind === "none") {
      const xA = KX(0);
      const y0 = EY(0);
      const y1 = EY(hw);
      g += upArrow(xA, y0, y1, true);
      g += photon(xA, (y0 + y1) / 2);
      const yT = Math.max(y1 + 12, Math.min(y1 + 16, y0 - 5));
      g += `<text x="${P(xA + 9)}" y="${P(yT)}" style="${TXT()}">ingen tilstand</text>`;
      aria = `${where}. Fotonet har ${fmt(hw, 2)} eV, for lite til å løfte et elektron opp i ledningsbåndet, så det tas ikke opp.`;
    } else if (tr.kind === "vert") {
      const xA = KX(tr.x);
      const yv = EY(ev(tr.x));
      const yc = EY(ec(m, tr.x));
      g += upArrow(xA, yv - 6, yc + 5.5, false);
      g += photon(xA, (yv + yc) / 2);
      g += hole(xA, yv);
      g += electron(xA, yc);
      aria = `${where}. Fotonet med ${fmt(hw, 2)} eV løfter et elektron rett opp fra valensbåndet til ledningsbåndet, og lyset tas opp${m.kind === "ind" ? " sterkt" : ""}.`;
    } else {
      const xA = KX(0);
      const y0 = EY(0);
      const yL = EY(hw);
      const xe = KX(tr.x);
      const ye = EY(tr.e);
      g += `<line x1="${P(xA - 18)}" y1="${P(yL)}" x2="${P(xe)}" y2="${P(yL)}" style="stroke:var(--muted);stroke-width:1;stroke-dasharray:3 3"/>`;
      g += upArrow(xA, y0 - 6, yL, false);
      g += photon(xA, (y0 + yL) / 2);
      g += wavyArrow(xA + 4, yL, xe - 6.5, ye, 9, 3, "var(--green)", 2);
      // under midten av en lang fononpil, ellers over til høyre for elektronet (inne i båndet)
      if (xe - xA >= 48) g += `<text x="${P((xA + xe) / 2)}" y="${P(yL + 18)}" text-anchor="middle" style="${TXT("var(--green)")}">fonon</text>`;
      else g += `<text x="${P(xe + 7)}" y="${P(ye - 8)}" style="${TXT("var(--green)")}">fonon</text>`;
      g += hole(xA, y0);
      g += electron(xe, ye);
      aria = `${where}. Fotonet med ${fmt(hw, 2)} eV løfter et elektron bare når et fonon samtidig gir det bølgevektoren det trenger, så lyset tas svakt opp.`;
    }

    // ── absorpsjonen ──
    g += `<line x1="${P(ax0)}" y1="${P(aBot)}" x2="${P(ax1)}" y2="${P(aBot)}" style="stroke:var(--border-strong);stroke-width:1"/>`;
    g += `<line x1="${P(ax0)}" y1="${P(aTop)}" x2="${P(ax0)}" y2="${P(aBot)}" style="stroke:var(--border-strong);stroke-width:1"/>`;
    g += `<text x="${P(ax0 - 6)}" y="${P(aTop - 12)}" style="${TXT("var(--muted)")}">absorpsjon</text>`;
    // det synlige spekteret under aksen
    {
      const grad = `${uid}-vis`;
      let stops = "";
      for (let l = 750; l >= 380; l -= 10) {
        const e = 1240 / l;
        const off = ((e - VIS[0]) / (VIS[1] - VIS[0])) * 100;
        stops += `<stop offset="${Math.max(0, Math.min(100, off)).toFixed(1)}%" stop-color="${spectral(l)}"/>`;
      }
      g += `<defs><linearGradient id="${grad}" gradientUnits="userSpaceOnUse" x1="${P(AX(VIS[0]))}" x2="${P(AX(VIS[1]))}" y1="0" y2="0">${stops}</linearGradient></defs>`;
      g += `<rect x="${P(AX(VIS[0]))}" y="${P(aBot + 1.5)}" width="${P(AX(VIS[1]) - AX(VIS[0]))}" height="7" style="fill:url(#${grad})"/>`;
      g += `<text x="${P((AX(VIS[0]) + AX(VIS[1])) / 2)}" y="${P(aBot + 37)}" text-anchor="middle" style="${TXT("var(--muted)")}">synlig</text>`;
    }
    const every = AX(1) - AX(0.5) < 40 ? 2 : 1; // på smal graf: tall bare på hele eV
    for (let i = 0; i <= 7; i++) {
      const e = W_LO + 0.5 * i;
      const x = AX(e);
      g += `<line x1="${P(x)}" y1="${P(aBot)}" x2="${P(x)}" y2="${P(aBot - 4)}" style="stroke:var(--border-strong);stroke-width:1"/>`;
      if ((i + 1) % every === 0) g += `<text x="${P(x)}" y="${P(aBot + 22)}" text-anchor="middle" style="${TXT("var(--muted)")}">${fmt(e, 1)}</text>`;
    }
    g += `<text x="${P(ax1)}" y="${P(aBot + 37)}" text-anchor="end" style="${TXT("var(--muted)")}">ħω (eV)</text>`;
    // E_g (og E_vert) merket på aksen
    const mark = (e, txt) => {
      const x = AX(e);
      g += `<line x1="${P(x)}" y1="${P(aBot)}" x2="${P(x)}" y2="${P(aBot - 8)}" style="stroke:var(--fg);stroke-width:1.4"/>`;
      g += `<text x="${P(x - 4)}" y="${P(aBot - 6)}" text-anchor="end" style="${TXT()}">${txt}</text>`;
    };
    mark(m.Eg, EG);
    if (m.kind === "ind") mark(m.Ev, EVERT);
    // kurven
    {
      const xs = [];
      const NA = 700;
      for (let i = 0; i <= NA; i++) xs.push(W_LO + ((W_HI - W_LO) * i) / NA);
      xs.push(m.Eg, m.Eg + HO);
      if (m.kind === "ind") xs.push(m.Ev);
      xs.sort((a, b) => a - b);
      let d = "";
      for (const [i, e] of xs.entries()) d += `${i ? "L" : "M"}${P(AX(e))} ${P(AY(absorb(m, e)))}`;
      g += `<path d="${d}L${P(ax1)} ${P(aBot)}L${P(ax0)} ${P(aBot)}Z" style="fill:var(--fg);fill-opacity:0.06;stroke:none"/>`;
      g += `<path d="${d}" style="fill:none;stroke:var(--fg);stroke-width:2;stroke-linejoin:round"/>`;
    }
    // markøren ved ħω, med et grep øverst
    {
      const x = AX(hw);
      const a = absorb(m, hw);
      g += `<line x1="${P(x)}" y1="${P(aTop + 7)}" x2="${P(x)}" y2="${P(aBot)}" style="stroke:var(--fg);stroke-width:1.2;stroke-opacity:0.55"/>`;
      g += `<rect x="${P(x - 13)}" y="${P(aTop - 4)}" width="26" height="14" rx="7" style="fill:var(--canvas-bg);stroke:var(--border-strong);stroke-width:1"/>`;
      g += `<path d="M${P(x - 4)} ${P(aTop)}l-4 3l4 3M${P(x + 4)} ${P(aTop)}l4 3l-4 3" style="fill:none;stroke:var(--fg);stroke-width:1.3;stroke-linecap:round;stroke-linejoin:round"/>`;
      g += `<circle cx="${P(x)}" cy="${P(AY(a))}" r="5.5" style="fill:${col};stroke:var(--fg);stroke-width:1.5"/>`;
    }

    stage.innerHTML =
      `<svg width="100%" height="100%" viewBox="0 0 ${P(w)} ${P(h)}" role="img" aria-label="${aria}" ` +
      `style="display:block;user-select:none;-webkit-user-select:none">${g}</svg>`;
  }

  // ── dra vannrett i grafen ──
  let drag = null;
  const local = (e) => {
    const r = stage.getBoundingClientRect();
    return [e.clientX - r.left - stage.clientLeft, e.clientY - r.top - stage.clientTop];
  };
  const onGraph = ([x, y]) => geo && x >= geo.ax0 - 12 && x <= geo.ax1 + 12 && y >= geo.aTop - 12 && y <= geo.aBot + 12;
  const setFrom = (x) => {
    const e = Math.max(W_LO, Math.min(W_HI, geo.AXinv(x)));
    state.hw = Math.round(e * 100) / 100;
    syncHw();
    render();
  };
  stage.style.touchAction = "pan-y";
  stage.addEventListener("pointerdown", (e) => {
    const p = local(e);
    if (!onGraph(p)) return;
    drag = e.pointerId;
    stage.setPointerCapture?.(e.pointerId);
    e.preventDefault();
    setFrom(p[0]);
  }, { signal });
  stage.addEventListener("pointermove", (e) => {
    const p = local(e);
    if (drag === e.pointerId) {
      e.preventDefault();
      setFrom(p[0]);
      return;
    }
    stage.style.cursor = onGraph(p) ? "ew-resize" : "";
  }, { signal });
  const end = (e) => {
    if (drag !== e.pointerId) return;
    drag = null;
    stage.releasePointerCapture?.(e.pointerId);
  };
  stage.addEventListener("pointerup", end, { signal });
  stage.addEventListener("pointercancel", end, { signal });

  onResize(render);
  render();
}
