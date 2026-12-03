/**
 * Elektronet trekker i gitteret, for TFY4220, modulen «Superledning».
 *
 * Modellen (gitterenheter: avstanden mellom ionene er a = 1): et kvadratisk gitter av positive ioner. Elektron 1
 * går med fast fart V = 7 a/s langs en rett linje midt mellom to rader. Hvert ion i de seks radene nærmest linjen
 * (|y| ≤ 2,5 a) er en dempet harmonisk oscillator om plassen sin R:
 *   ü = −ω₀²u − γu̇ + F/M,   F = K (r₁ − R − u)/(|r₁ − R − u|² + s²)^{3/2} · T(|r₁ − R − u|),
 * med K = 5,5, s = 0,8 a og en myk avskjæring T som går fra 1 ved 2 a til 0 ved 3 a; radene lenger ute når kraften
 * aldri og står stille. Med s = 0,5 a skiftet kraften på elektron 2 med en faktor seks mellom to naboruter, og
 * pilen hoppet når elektronet ble dratt; med 0,8 a er den jevn. Ionemassen M: ω₀ = 2,5 s⁻¹ (perioden 2,5 s).
 * 4M: samme fjær, så ω₀ = 1,25 s⁻¹ (perioden 5,0 s). Dempingen er den samme brøkdelen per svingning for begge,
 * γ = 2 · 0,3 · ω₀, så utslaget faller til 14 % på én periode, og det tunge gitteret svarer som det lette i sakte
 * film. Fast tidssteg 1/240 s (semi-implisitt Euler), fire steg per bilde ved 60 bilder/s.
 *
 * Elektronet går forbi på kort tid mot en ionperiode, så hvert ion får et støt og svinger etterpå. Utslaget er
 * størst en kvart periode senere, og da er elektronet kommet et godt stykke videre: tettheten av positiv ladning
 * er størst bak elektronet. Samme støt gir det tunge ionet en firedel av farten og halve utslaget, og det kommer
 * dobbelt så sent: sporet med 4M er halvt så dypt og dobbelt så langt, så summen av utslagene langs sporet er den
 * samme. Kontrolltall (elektron 1 ved x = 18 a, sendt fra x = −7,5 a med gitteret i ro): største utslag 0,20 a
 * for M og 0,11 a for 4M; på linjen er ekstraladningen størst 3,9 a bak elektronet for M (over halvparten av
 * toppen fra 1,2 til 6,9 a bak) og 7,0 a bak for 4M (fra 2,2 til 14 a bak), toppen for 4M er 0,52 av toppen for M,
 * og den positive delen av sporet slutter 9 a og 18 a bak. Etter den kommer en del der ionene er skjøvet ut fra
 * linjen; der samles ladningen svakt mellom første og andre rad, og gløden viser seg som to svake bånd, ett på
 * hver side av linjen.
 *
 * Ikke i skala: i et virkelig metall (v_F ≈ 10⁶ m/s, ω_D ≈ 10¹³ s⁻¹) går elektronet rundt hundre
 * gitteravstander eller mer på en kvart ionesvingning, så sporet er så langt, og utslagene er bitte små. Her er
 * sporet noen få avstander og utslaget en femdel av avstanden.
 *
 * Tegningen, bakfra: svake gitterlinjer gjennom ionene (de bøyer seg der ionene er flyttet) i én svg; ekstraladningen
 * som en rød glød på et lerret, ρ₊(r) = Σ [G(r − R − u) − G(r − R)] med en gaussisk G med bredde 0,45 a, bare den
 * positive delen, regnet i 5 punkter per a og skalert opp; dekkevnen er 0,5 ved den største verdien for M i
 * startbildet, med samme skala for 4M, så sporet for 4M er svakere; foran, i en svg til, ionene som røde sirkler
 * der de står nå, banen til elektron 1 stiplet, elektronene og pilen. Elektron 1 er en prikk i aksentfargen merket
 * «1». Elektron 2 (samme prikk med en svak ring, «2») starter 4,5 a bak elektron 1 og 1,25 a ut fra linjen, mellom to
 * ioner. Det dras med musen eller med fingeren i ringen (en html-flate over ringen, siden Chrome overser touch-action
 * på svg-elementer), flyttes med et klikk eller trykk, eller med piltastene.
 * Pilen på det viser kraften fra de forskjøvne ionene alene, F₂ = Σ [f(r₂ − R − u) − f(r₂ − R)] med f den samme
 * myke tiltrekningen; den er 1,8 a lang ved startplassen i startbildet for M og 0,77 a for 4M, høyst 2,6 a,
 * og kortere enn 8 px (en åttendedel av den) tegnes den ikke. Mer enn en halv a foran elektron 1 er kraften under
 * 10 % (M) og 4 % (4M) av den ved startplassen, så der står ingen pil. Ved siden av sporet peker pilen inn mot
 * linjen. På linjen peker den langs linjen mot der gløden er sterkest, og der er den nesten null (bunnen av
 * gropen, 3,6 a bak elektron 1 for M og 7,3 a for 4M, målt midt i rutene); på linjen er kraften for 4M under
 * grensen for en pil nesten overalt. Frastøtningen mellom elektronene er ikke med.
 *
 * Gangen: elektron 1 starter 7,5 a til venstre for den første kolonnen, utenfor rekkevidden til ionene. Når det
 * har passert de siste ionene som regnes med (kolonne 28), starter det på nytt fra venstre så snart det som er
 * igjen av svingningene i gitteret, dempet videre til elektronet når fram, er under 10 % av det største utslaget
 * (under 1 px, usynlig). En runde tar 5,6 s med M og 7,6 s med 4M; elektronet er på scenen i 3,2 s av den.
 * Byttes massen, regnes gitteret på nytt fra ro med den nye massen til elektron 1 er der det var, så sporene kan
 * sammenlignes på pause. Med redusert bevegelse står simuleringen på pause i startbildet (elektron 1 ved
 * x = 18 a, sporet ferdig for begge massene). Kostnad: rundt 1,5 ms skript per bilde (målt i Chrome uten
 * skjermkort); gløden og gitterlinjene tegnes bare når gitteret har endret seg.
 *
 * Laget for PC: fra 600 px bredde går elektronet fra venstre mot høyre midt gjennom scenen, 35 px per a ved
 * 786 px (22 kolonner), i høyden fra <Simulation height> (400). Smalere scener dreies en kvart omdreining:
 * elektronet går ovenfra og ned, scenen er STACK_H høy med rundt 28 px per a og 21 rader langs banen.
 *
 * Kontrakt: default-eksporter init(api), api = { stage, controls, getSize, onResize, signal, mathLabels, tex }.
 */
import { choiceRow } from "./_controls.js";

const V = 7; // a/s, farten til elektron 1
const W_M = 2.5; // s⁻¹, ω₀ for massen M
const ZETA = 0.3; // dempingsforholdet γ/2ω₀, likt for begge massene
const K = 5.5;
const S2 = 0.8 * 0.8; // s², mykheten i tiltrekningen
const CUT = 3; // a, avskjæringen
const SIG = 0.45; // a, bredden av gløden rundt hvert ion
const H = 1 / 240; // s, tidssteget
const X_START = -7.5; // a, der elektron 1 starter: utenfor rekkevidden til alle ionene
const X_SHOW = 18; // a, elektron 1 i startbildet
const COL_MIN = -4; // kolonnene som regnes med
const COL_MAX = 28;
const NCOL = COL_MAX - COL_MIN + 1;
const MROWS = [-2.5, -1.5, -0.5, 0.5, 1.5, 2.5]; // radene som kan flytte seg
const N = MROWS.length * NCOL;
const X_GONE = COL_MAX + CUT + 0.5; // forbi alle ionene
const RESIDUAL = 0.1; // nytt elektron når restene er under 10 % av det største utslaget
const ALPHA_MAX = 0.5;
const RES = 5; // punkter per a i gløden
const GY = 4; // gløden regnes for |y| ≤ GY
const ARROW_REF = 1.8; // a, pilen ved startplassen for M
const ARROW_MAX = 2.6; // a
const ARROW_MIN = 8; // px, kortere piler tegnes ikke
const ALONG_DESK = 22.46; // a langs banen på en bred scene (35 px per a ved 786 px)
const ALONG_PHONE = 21.6; // a langs banen på en smal scene
const WIDE = 600;
const STACK_H = 600;
const E2_START = { x: X_SHOW - 4.5, y: 1.25 };

const HALO = "paint-order:stroke;stroke:var(--canvas-bg);stroke-width:4px;stroke-linejoin:round";
const P = (x) => x.toFixed(1);
/** Som P, men raskere, for det som skrives hvert bilde. */
const Q = (x) => Math.round(x * 10) / 10;
const TXT = (fill = "var(--fg)") => `font-family:var(--font-mono);font-size:var(--text-xs);fill:${fill};${HALO}`;

const S2G = 2 * SIG * SIG;
const HS = 1 / RES; // a mellom punktene i gløden
const C2 = Math.exp((-2 * HS * HS) / S2G);
const REACH = 6; // punkter ut fra hvert ion i gløden, 2,7 bredder

/** out[k] = exp(−(x0 + k·HS)²/2σ²) for k = 0 … n − 1, med to exp-kall og resten ganger. */
function gaussRow(out, x0, n) {
  let g = Math.exp((-x0 * x0) / S2G);
  let q = Math.exp(-(2 * x0 * HS + HS * HS) / S2G);
  for (let k = 0; k < n; k++) {
    out[k] = g;
    g *= q;
    q *= C2;
  }
}

/** Den myke avskjæringen: 1 innenfor 2 a, 0 utenfor 3 a. */
const taper = (r) => (r <= 2 ? 1 : r >= CUT ? 0 : 0.5 + 0.5 * Math.cos(Math.PI * (r - 2)));

let measureCtx = null;
/** Bredden av ord i SVG-teksten (--font-mono i --text-xs), målt med et lerret. */
function wordWidth(t) {
  const cs = getComputedStyle(document.documentElement);
  measureCtx ??= document.createElement("canvas").getContext("2d");
  measureCtx.font = `${0.72 * (parseFloat(cs.fontSize) || 16)}px ${cs.getPropertyValue("--font-mono").trim() || "monospace"}`;
  return measureCtx.measureText(t).width;
}

/** Gitteret med de bevegelige ionene: hvileplasser, utslag og farter. */
function makeLattice() {
  const X0 = new Float64Array(N);
  const Y0 = new Float64Array(N);
  for (let r = 0; r < MROWS.length; r++) {
    for (let c = 0; c < NCOL; c++) {
      X0[r * NCOL + c] = COL_MIN + c;
      Y0[r * NCOL + c] = MROWS[r];
    }
  }
  return { X0, Y0, ux: new Float64Array(N), uy: new Float64Array(N), vx: new Float64Array(N), vy: new Float64Array(N), tau: 0, mass: 1, ver: 0 };
}

const xOf = (L) => X_START + V * L.tau;

/** Ett tidssteg h for hele gitteret. */
function step(L, h) {
  const w0 = W_M / Math.sqrt(L.mass);
  const w02 = w0 * w0;
  const g = 2 * ZETA * w0;
  const inv = 1 / L.mass;
  const xe = xOf(L);
  const { X0, Y0, ux, uy, vx, vy } = L;
  for (let i = 0; i < N; i++) {
    let fx = 0;
    let fy = 0;
    const dx = xe - X0[i] - ux[i];
    if (dx > -CUT && dx < CUT) {
      const dy = -Y0[i] - uy[i];
      const r2 = dx * dx + dy * dy;
      if (r2 < CUT * CUT) {
        const f = (K * taper(Math.sqrt(r2))) / (r2 + S2) ** 1.5;
        fx = f * dx;
        fy = f * dy;
      }
    }
    vx[i] += h * (-w02 * ux[i] - g * vx[i] + fx * inv);
    vy[i] += h * (-w02 * uy[i] - g * vy[i] + fy * inv);
    ux[i] += h * vx[i];
    uy[i] += h * vy[i];
  }
  L.tau += h;
  L.ver++;
}

/** Gitteret i ro med massen mass, og elektron 1 sendt fra start til tiden tau. */
function recompute(L, mass, tau) {
  L.mass = mass;
  L.ux.fill(0);
  L.uy.fill(0);
  L.vx.fill(0);
  L.vy.fill(0);
  L.tau = 0;
  L.ver++;
  const n = Math.round(tau / H);
  for (let k = 0; k < n; k++) step(L, H);
}

/** Kraften på et elektron i (x, y) fra de forskjøvne ionene alene (uten gitteret i ro). */
function forceOn(L, x, y) {
  let Fx = 0;
  let Fy = 0;
  const { X0, Y0, ux, uy } = L;
  const f = (dx, dy, sgn) => {
    const r2 = dx * dx + dy * dy;
    if (r2 >= CUT * CUT) return;
    const k = (sgn * taper(Math.sqrt(r2))) / (r2 + S2) ** 1.5;
    Fx -= k * dx; // mot ionet
    Fy -= k * dy;
  };
  for (let i = 0; i < N; i++) {
    if (Math.abs(x - X0[i]) > CUT + 0.5) continue;
    f(x - X0[i] - ux[i], y - Y0[i] - uy[i], 1);
    f(x - X0[i], y - Y0[i], -1);
  }
  return [Fx, Fy];
}

/** Største utslag i gitteret nå. */
function maxDisp(L) {
  let m = 0;
  for (let i = 0; i < N; i++) m = Math.max(m, Math.hypot(L.ux[i], L.uy[i]));
  return m;
}

/** Ekstraladningen ρ (begge fortegn) i punktet (x, y). */
function rhoAt(L, x, y) {
  let r = 0;
  for (let i = 0; i < N; i++) {
    const ax = x - L.X0[i];
    const ay = y - L.Y0[i];
    if (Math.abs(ax) > 1.6 || Math.abs(ay) > 1.6) continue;
    r += Math.exp(-((ax - L.ux[i]) ** 2 + (ay - L.uy[i]) ** 2) / S2G) - Math.exp(-(ax * ax + ay * ay) / S2G);
  }
  return r;
}

export const usesMath = true;

export default function init({ stage, controls, getSize, onResize, signal, tex }) {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let playing = !reduceMotion;
  const lat = makeLattice();
  const e2 = { ...E2_START };
  let touched = false; // hintet «dra elektron 2» forsvinner etter første flytt

  // ── skalaene, fra startbildet med M: største utslag, største glød og kraften ved startplassen ──
  recompute(lat, 1, (X_SHOW - X_START) / V);
  const U_PEAK = { 1: maxDisp(lat) };
  let RHO_REF = 0;
  for (let x = X_SHOW - 12; x <= X_SHOW; x += 0.1) for (let y = -1; y <= 1; y += 0.1) RHO_REF = Math.max(RHO_REF, rhoAt(lat, x, y));
  const F_REF = Math.hypot(...forceOn(lat, E2_START.x, E2_START.y));
  recompute(lat, 4, (X_SHOW - X_START) / V);
  U_PEAK[4] = maxDisp(lat);
  recompute(lat, 1, (X_SHOW - X_START) / V);

  // ── kontroller ──
  const massRow = choiceRow({
    ariaLabel: "Ionemasse",
    label: "Ionemasse",
    items: [
      { value: "1", label: "M", html: tex("M") },
      { value: "4", label: "4M", html: tex("4M") },
    ],
    onPick: (v) => {
      const m = Number(v);
      massRow.sync(v);
      if (m === lat.mass) return;
      recompute(lat, m, lat.tau);
      update();
      describe();
    },
    signal,
  });
  massRow.sync("1");
  // choiceRow tar en hel rad; på en bred scene deler den raden med Pause.
  massRow.el.style.flexBasis = "auto";

  const playBtn = document.createElement("button");
  playBtn.type = "button";
  playBtn.className = "sim-btn";
  const syncPlay = () => (playBtn.textContent = playing ? "Pause" : "Spill av");
  syncPlay();
  playBtn.addEventListener("click", () => {
    playing = !playing;
    syncPlay();
    describe();
    start();
  }, { signal });
  controls.append(massRow.el, playBtn);

  // ── scenen: gitterlinjene i en svg bakerst, gløden på et lerret over dem, alt annet i en svg foran ──
  stage.style.position = "relative";
  stage.innerHTML =
    `<svg class="back" aria-hidden="true" style="position:absolute;left:0;top:0;width:100%;height:100%;display:block;pointer-events:none"></svg>` +
    `<canvas aria-hidden="true" style="position:absolute;left:0;top:0;width:100%;height:100%;display:block"></canvas>` +
    `<svg tabindex="0" role="img" style="position:absolute;left:0;top:0;width:100%;height:100%;display:block;` +
    `user-select:none;-webkit-user-select:none;touch-action:pan-y;outline:none;outline-offset:-2px"></svg>`;
  const canvas = stage.querySelector("canvas");
  const ctx = canvas.getContext("2d");
  const back = stage.querySelector("svg.back");
  const svg = stage.querySelector("svg:not(.back)");
  // Fokusringen bare ved tastatur: Chrome tegner ellers sin egen ring rundt svg-en når den blir klikket.
  svg.addEventListener("focus", () => (svg.style.outline = svg.matches(":focus-visible") ? "2px solid var(--accent)" : "none"), { signal });
  svg.addEventListener("blur", () => (svg.style.outline = "none"), { signal });
  // Håndtaket på elektron 2 er en html-flate over ringen: Chrome bryr seg ikke om touch-action på et svg-element,
  // så et fingerdrag i ringen rullet siden i stedet for å flytte elektronet.
  const grip = document.createElement("div");
  grip.setAttribute("aria-hidden", "true");
  grip.style.cssText =
    "position:absolute;left:0;top:0;width:34px;height:34px;margin:-17px 0 0 -17px;border-radius:50%;cursor:grab;touch-action:none";
  stage.append(grip);
  const off = document.createElement("canvas");
  const offCtx = off.getContext("2d");

  const scratch = { gxd: new Float64Array(2 * REACH + 2), gxr: new Float64Array(2 * REACH + 2), gyd: new Float64Array(2 * REACH + 2), gyr: new Float64Array(2 * REACH + 2) };
  let geo = null; // oppsettet: mål, avbildningen og elementene som oppdateres
  let red = "";

  /** Oppsettet for bredden nå, og begge svg-ene og lerretet tegnet på nytt (endret størrelse eller tema). */
  function render() {
    const { w, h: hDesk } = getSize();
    const wide = w >= WIDE;
    const h = wide ? hDesk : STACK_H;
    if (stage.style.height !== `${h}px`) stage.style.height = stage.style.minHeight = `${h}px`;
    if (w < 200 || h < 260) return;
    red = getComputedStyle(stage).getPropertyValue("--red").trim();

    // avbildningen fra gitteret (x langs banen, y på tvers, opp/høyre) til scenen
    let sp, ox, oy, map, toLat, dirOf, xMin, xMax, yHalf;
    if (wide) {
      sp = w / ALONG_DESK;
      const n = Math.floor(w / sp + 1e-9);
      ox = (w - (n - 1) * sp) / 2;
      oy = h / 2;
      map = (x, y) => [ox + x * sp, oy - y * sp];
      toLat = (X, Y) => [(X - ox) / sp, (oy - Y) / sp];
      dirOf = (fx, fy) => [fx, -fy];
      xMin = -ox / sp;
      xMax = (w - ox) / sp;
      yHalf = h / 2 / sp;
    } else {
      sp = h / ALONG_PHONE;
      const n = Math.floor(h / sp + 1e-9);
      oy = (h - (n - 1) * sp) / 2;
      ox = w / 2;
      map = (x, y) => [ox + y * sp, oy + x * sp];
      toLat = (X, Y) => [(Y - oy) / sp, (X - ox) / sp];
      dirOf = (fx, fy) => [fy, fx];
      xMin = -oy / sp;
      xMax = (h - oy) / sp;
      yHalf = w / 2 / sp;
    }
    const rIon = Math.max(4.5, 0.15 * sp);
    // gitterlinjene går ut over kanten; ionene tegnes bare der midten er på scenen, så ingen biter titter inn
    const c0 = Math.floor(xMin) - 1;
    const c1 = Math.ceil(xMax) + 1;
    const i0 = Math.ceil(xMin);
    const i1 = Math.floor(xMax);
    const rTop = Math.ceil(yHalf + 0.5) - 0.5; // ytterste rad (halvtall) som når inn på scenen
    const rowsAll = [];
    for (let y = -rTop; y <= rTop + 1e-9; y += 1) rowsAll.push(y);

    // lerretet i full oppløsning, og gløden i RES punkter per a
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    const gx0 = xMin - 0.5;
    const gnx = Math.ceil((xMax + 0.5 - gx0) * RES);
    const gny = 2 * GY * RES;
    off.width = gnx;
    off.height = gny;

    // ── gitterlinjene i svg-en bakerst; banen, ionene, elektronene, pilen og hintet i svg-en foran ──
    let g = "";
    g += `<rect x="0" y="0" width="${P(w)}" height="${P(h)}" style="fill:transparent;cursor:pointer"/>`;
    g += `<g style="pointer-events:none">`;
    // gitterlinjene: de faste delene én gang, delene gjennom de bevegelige radene (|y| ≤ 3,5) hvert bilde
    let d0 = "";
    for (const y of rowsAll) {
      if (Math.abs(y) < 3.5) continue;
      const [A, B] = [map(c0, y), map(c1, y)];
      d0 += `M${P(A[0])} ${P(A[1])}L${P(B[0])} ${P(B[1])}`;
    }
    if (rTop >= 3.5) {
      for (let c = c0; c <= c1; c++) {
        for (const sg of [-1, 1]) {
          const [A, B] = [map(c, sg * 3.5), map(c, sg * rTop)];
          d0 += `M${P(A[0])} ${P(A[1])}L${P(B[0])} ${P(B[1])}`;
        }
      }
    }
    const gridStyle = "fill:none;stroke:var(--border);stroke-opacity:0.65;stroke-width:1";
    back.setAttribute("viewBox", `0 0 ${P(w)} ${P(h)}`);
    back.innerHTML = `<path d="${d0}" style="${gridStyle}"/><path class="grid" style="${gridStyle}"/>`;
    // banen til elektron 1
    const [ta, tb] = [map(xMin - 1, 0), map(xMax + 1, 0)];
    g += `<line x1="${P(ta[0])}" y1="${P(ta[1])}" x2="${P(tb[0])}" y2="${P(tb[1])}" style="stroke:var(--accent);stroke-opacity:0.45;stroke-width:1.2;stroke-dasharray:3 5"/>`;
    // ionene: de faste radene én gang, de bevegelige får egne elementer
    const ionStyle = `fill:var(--red);fill-opacity:0.28;stroke:var(--red);stroke-opacity:0.7;stroke-width:1.2`;
    for (const y of rowsAll) {
      if (Math.abs(y) <= 2.5 || Math.abs(y) > yHalf) continue;
      for (let c = i0; c <= i1; c++) {
        const [X, Y] = map(c, y);
        g += `<circle cx="${P(X)}" cy="${P(Y)}" r="${P(rIon)}" style="${ionStyle}"/>`;
      }
    }
    g += `<g class="mions" style="${ionStyle}">`;
    const moving = [];
    for (let r = 0; r < MROWS.length; r++) {
      for (let c = Math.max(i0, COL_MIN); c <= Math.min(i1, COL_MAX); c++) {
        moving.push(r * NCOL + (c - COL_MIN));
        g += `<circle r="${P(rIon)}"/>`;
      }
    }
    g += `</g>`;
    // elektron 1
    g += `<g class="e1"><circle r="5.5" style="fill:var(--accent);stroke:var(--canvas-bg);stroke-width:1.2"/>` +
      `<text x="8" y="-8" style="${TXT()}">1</text></g>`;
    g += `</g>`;
    // elektron 2: pilen under prikken, ringen er håndtaket
    g += `<path class="arrow" style="fill:var(--fg);stroke:var(--fg);stroke-width:2;stroke-linejoin:round;pointer-events:none"/>`;
    g += `<g class="e2">` +
      `<circle r="13" style="fill:var(--accent);fill-opacity:0.12;stroke:var(--accent);stroke-opacity:0.45;stroke-width:1.2;pointer-events:none"/>` +
      `<circle r="5.5" style="fill:var(--accent);stroke:var(--canvas-bg);stroke-width:1.2;pointer-events:none"/>` +
      `<text class="lab2" style="${TXT()};pointer-events:none">2</text></g>`;
    g += `<text class="hint" x="${P(w - 10)}" y="20" text-anchor="end" style="${TXT("var(--muted)")};pointer-events:none">dra elektron 2</text>`;
    svg.setAttribute("viewBox", `0 0 ${P(w)} ${P(h)}`);
    svg.innerHTML = g;

    geo = {
      w, h, wide, sp, map, toLat, dirOf, xMin, xMax, yHalf, rowsAll, c0, c1, dpr, gx0, gnx, gny,
      grid: back.querySelector("path.grid"),
      ions: [...svg.querySelectorAll("g.mions circle")],
      moving,
      e1: svg.querySelector("g.e1"),
      e2: svg.querySelector("g.e2"),
      lab2: svg.querySelector("text.lab2"),
      arrow: svg.querySelector("path.arrow"),
      hint: svg.querySelector("text.hint"),
      hintW: wordWidth("dra elektron 2"),
      rho: new Float32Array(gnx * gny),
      img: offCtx.createImageData(gnx, gny),
      lastX: new Float32Array(moving.length).fill(NaN),
      lastY: new Float32Array(moving.length).fill(NaN),
      ver: -1,
    };
    clampE2();
    update();
    describe();
  }

  /** Hold elektron 2 inne på scenen. */
  function clampE2() {
    if (!geo) return;
    const m = 0.4;
    e2.x = Math.min(geo.xMax - m, Math.max(geo.xMin + m, e2.x));
    e2.y = Math.min(geo.yHalf - m, Math.max(-geo.yHalf + m, e2.y));
  }

  /** Gløden: ekstraladningen ρ₊ regnet i RES punkter per a og tegnet skalert opp under ionene. */
  function drawGlow() {
    const { gx0, gnx, gny, rho, img, dpr, sp, wide, map } = geo;
    rho.fill(0);
    const { X0, Y0, ux, uy } = lat;
    const { gxd, gxr, gyd, gyr } = scratch;
    for (let i = 0; i < N; i++) {
      // et utslag under 0,002 a endrer dekkevnen med under 1/255
      if (Math.abs(ux[i]) + Math.abs(uy[i]) < 2e-3) continue;
      // punktene rundt ionet; punkt (a, b) ligger i (gx0 + (a + ½)/RES, −GY + (b + ½)/RES)
      const ac = Math.round((X0[i] - gx0) * RES);
      const bc = Math.round((Y0[i] + GY) * RES);
      const a0 = Math.max(0, ac - REACH);
      const a1 = Math.min(gnx - 1, ac + REACH);
      const b0 = Math.max(0, bc - REACH);
      const b1 = Math.min(gny - 1, bc + REACH);
      if (a0 > a1 || b0 > b1) continue;
      const xa = gx0 + (a0 + 0.5) * HS - X0[i]; // første punkt målt fra hvileplassen
      const yb = -GY + (b0 + 0.5) * HS - Y0[i];
      gaussRow(gxd, xa - ux[i], a1 - a0 + 1);
      gaussRow(gxr, xa, a1 - a0 + 1);
      gaussRow(gyd, yb - uy[i], b1 - b0 + 1);
      gaussRow(gyr, yb, b1 - b0 + 1);
      for (let b = b0; b <= b1; b++) {
        const yd = gyd[b - b0];
        const yr = gyr[b - b0];
        const row = b * gnx;
        for (let a = a0; a <= a1; a++) rho[row + a] += gxd[a - a0] * yd - gxr[a - a0] * yr;
      }
    }
    const d = img.data;
    const kA = (255 * ALPHA_MAX) / RHO_REF;
    for (let k = 0; k < rho.length; k++) {
      const j = k * 4;
      d[j] = d[j + 1] = d[j + 2] = 255;
      d[j + 3] = rho[k] > 0 ? Math.min(255 * ALPHA_MAX, rho[k] * kA) : 0;
    }
    offCtx.globalCompositeOperation = "source-over";
    offCtx.putImageData(img, 0, 0);
    offCtx.globalCompositeOperation = "source-in";
    offCtx.fillStyle = red;
    offCtx.fillRect(0, 0, gnx, gny);
    offCtx.globalCompositeOperation = "source-over";

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    // punkt (u, v) i gløden ligger i gitteret ved x = gx0 + u/RES, y = −GY + v/RES
    const k = sp / RES;
    const [Ex, Ey] = map(gx0, -GY);
    if (wide) ctx.setTransform(dpr * k, 0, 0, -dpr * k, dpr * Ex, dpr * Ey);
    else ctx.setTransform(0, dpr * k, dpr * k, 0, dpr * Ex, dpr * Ey);
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(off, 0, 0);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }

  /** Gløden, ionene og gitterlinjene, bare når gitteret har endret seg siden sist. */
  function drawLattice() {
    if (geo.ver === lat.ver) return;
    geo.ver = lat.ver;
    const { map, c0, c1, ions, moving, lastX, lastY } = geo;
    const { ux, uy } = lat;
    drawGlow();

    // ionene der de står; et ion som har flyttet seg under 0,05 px, får stå
    for (let k = 0; k < moving.length; k++) {
      const i = moving[k];
      const [X, Y] = map(lat.X0[i] + ux[i], lat.Y0[i] + uy[i]);
      if (Math.abs(X - lastX[k]) + Math.abs(Y - lastY[k]) < 0.05) continue;
      lastX[k] = X;
      lastY[k] = Y;
      ions[k].setAttribute("cx", Q(X));
      ions[k].setAttribute("cy", Q(Y));
    }

    // gitterlinjene gjennom de bevegelige radene: rader og kolonner, bøyd der ionene er flyttet
    const pos = (c, y) => {
      if (Math.abs(y) <= 2.5 && c >= COL_MIN && c <= COL_MAX) {
        const i = (y + 2.5) * NCOL + (c - COL_MIN);
        return map(c + ux[i], y + uy[i]);
      }
      return map(c, y);
    };
    let d = "";
    for (const y of MROWS) {
      for (let c = c0; c <= c1; c++) {
        const [X, Y] = pos(c, y);
        d += (c === c0 ? "M" : "L") + Q(X) + " " + Q(Y);
      }
    }
    for (let c = c0; c <= c1; c++) {
      for (let y = -3.5; y <= 3.5; y += 1) {
        const [X, Y] = pos(c, y);
        d += (y === -3.5 ? "M" : "L") + Q(X) + " " + Q(Y);
      }
    }
    geo.grid.setAttribute("d", d);
  }

  /** Ionene, gitterlinjene, elektronene og pilen ved tilstanden nå. */
  function update() {
    if (!geo) return;
    const { map, sp } = geo;
    drawLattice();

    // elektron 1
    const [X1, Y1] = map(xOf(lat), 0);
    geo.e1.setAttribute("transform", `translate(${Q(X1)} ${Q(Y1)})`);

    // elektron 2 og pilen
    const [X2, Y2] = map(e2.x, e2.y);
    geo.e2.setAttribute("transform", `translate(${P(X2)} ${P(Y2)})`);
    grip.style.transform = `translate(${P(X2)}px,${P(Y2)}px)`;
    const [fx, fy] = forceOn(lat, e2.x, e2.y);
    const [dx, dy] = geo.dirOf(fx, fy);
    const fm = Math.hypot(fx, fy);
    const len = Math.min(ARROW_MAX, (ARROW_REF * fm) / F_REF) * sp;
    // en kort pil får et mindre hode, så den fortsatt ser ut som en pil; under ARROW_MIN tegnes ingen
    const shown = len >= ARROW_MIN;
    const hl = Math.min(9, 0.5 * len);
    const hw = 0.55 * hl;
    const ex = shown ? dx / fm : 0;
    const ey = shown ? dy / fm : 0;
    if (shown) {
      const tx = X2 + ex * len;
      const ty = Y2 + ey * len;
      const bx = tx - ex * hl;
      const by = ty - ey * hl;
      geo.arrow.setAttribute(
        "d",
        `M${P(X2)} ${P(Y2)}L${P(bx)} ${P(by)}` +
          `M${P(tx)} ${P(ty)}L${P(bx - ey * hw)} ${P(by + ex * hw)}L${P(bx + ey * hw)} ${P(by - ex * hw)}Z`,
      );
    } else geo.arrow.setAttribute("d", "");
    // «2» på motsatt side av pilen, oppe til høyre når det ikke er noen pil
    if (shown) {
      geo.lab2.setAttribute("x", P(-ex * 22));
      geo.lab2.setAttribute("y", P(-ey * 22 + 4));
      geo.lab2.setAttribute("text-anchor", "middle");
    } else {
      geo.lab2.setAttribute("x", "11");
      geo.lab2.setAttribute("y", "-9");
      geo.lab2.setAttribute("text-anchor", "start");
    }

    // hintet til elektron 2 er flyttet første gang, og bare der det ikke ligger over elektron 2
    const hintOn = !touched && !(X2 > geo.w - 10 - geo.hintW - 20 && Y2 < 40);
    geo.hint.style.display = hintOn ? "" : "none";
  }

  /** Beskrivelse for skjermlesere. */
  function describe() {
    if (!geo) return;
    const way = geo.wide ? "fra venstre mot høyre" : "ovenfra og ned";
    const m = lat.mass === 1 ? "M" : "4M";
    const trail = lat.mass === 1 ? "rundt 4 gitteravstander" : "rundt 7 gitteravstander, og sporet er lengre og svakere enn med M";
    let pull = "";
    if (!playing) {
      const [fx, fy] = forceOn(lat, e2.x, e2.y);
      const fm = Math.hypot(fx, fy);
      if (Math.min(ARROW_MAX, (ARROW_REF * fm) / F_REF) * geo.sp < ARROW_MIN) pull = " Akkurat nå trekkes elektron 2 nesten ikke.";
      else {
        const [dx, dy] = geo.dirOf(fx, fy);
        const dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "mot høyre" : "mot venstre") : dy > 0 ? "nedover" : "oppover";
        pull = ` Akkurat nå trekkes elektron 2 ${dir}, mot den ekstra positive ladningen.`;
      }
    }
    svg.setAttribute(
      "aria-label",
      `Et gitter av positive ioner med masse ${m}. Elektron 1 går ${way} mellom to rader og trekker ionene mot seg. ` +
        `Ionene er trege, så den ekstra positive ladningen (rød glød) er størst ${trail} bak elektronet. ` +
        `Pilen på elektron 2 viser kraften fra de forskjøvne ionene; det kan flyttes med piltastene.${pull}`,
    );
  }

  // ── flytt elektron 2: med mus eller penn et klikk eller drag hvor som helst; med en finger et drag i ringen
  //    eller et trykk (et fingerdrag andre steder ruller siden) ──
  let grab = [0, 0]; // pekeren minus elektron 2 når ringen ble grepet, så elektronet ikke hopper
  function moveE2(clientX, clientY) {
    if (!geo) return;
    const rect = svg.getBoundingClientRect();
    const k = rect.width / geo.w || 1;
    const [x, y] = geo.toLat((clientX - rect.left) / k - grab[0], (clientY - rect.top) / k - grab[1]);
    e2.x = x;
    e2.y = y;
    clampE2();
    touched = true;
    update();
  }
  let drag = null;
  let tap = null;
  stage.addEventListener("pointerdown", (e) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    if (e.target !== grip && e.target !== svg && !svg.contains(e.target)) return;
    const onGrip = e.target === grip;
    if (e.pointerType === "touch" && !onGrip) {
      tap = { id: e.pointerId, x: e.clientX, y: e.clientY };
      return;
    }
    drag = e.pointerId;
    stage.setPointerCapture?.(e.pointerId);
    grip.style.cursor = "grabbing";
    if (onGrip && geo) {
      const rect = svg.getBoundingClientRect();
      const k = rect.width / geo.w || 1;
      const [X2, Y2] = geo.map(e2.x, e2.y);
      grab = [(e.clientX - rect.left) / k - X2, (e.clientY - rect.top) / k - Y2];
    } else grab = [0, 0];
    moveE2(e.clientX, e.clientY);
  }, { signal });
  stage.addEventListener("pointermove", (e) => {
    if (drag !== e.pointerId) return;
    e.preventDefault();
    moveE2(e.clientX, e.clientY);
  }, { signal });
  const end = (e) => {
    if (tap && tap.id === e.pointerId) {
      grab = [0, 0];
      if (e.type === "pointerup" && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) < 10) moveE2(e.clientX, e.clientY);
      tap = null;
      describe();
    }
    if (drag !== e.pointerId) return;
    drag = null;
    grip.style.cursor = "grab";
    stage.releasePointerCapture?.(e.pointerId);
    describe();
  };
  stage.addEventListener("pointerup", end, { signal });
  stage.addEventListener("pointercancel", end, { signal });
  svg.addEventListener("keydown", (e) => {
    const k = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (!k || !geo) return;
    e.preventDefault();
    const s = (e.shiftKey ? 1 : 0.25) * geo.sp;
    const [X2, Y2] = geo.map(e2.x, e2.y);
    const [x, y] = geo.toLat(X2 + k[0] * s, Y2 + k[1] * s);
    e2.x = x;
    e2.y = y;
    clampE2();
    touched = true;
    update();
    describe();
  }, { signal });

  // ── animasjonen ──
  let raf = 0;
  let last = 0;
  let acc = 0;
  let visible = false;
  /** Elektron 1 er forbi alle ionene: start på nytt når restene i gitteret er små nok der det kommer fram. */
  function maybeRelaunch() {
    if (xOf(lat) < X_GONE) return;
    const w0 = W_M / Math.sqrt(lat.mass);
    const decay = (ZETA * w0) / V; // per a elektronet går før det når ionet
    let worst = 0;
    for (let i = 0; i < N; i++) {
      const a = Math.hypot(lat.ux[i], lat.uy[i], lat.vx[i] / w0, lat.vy[i] / w0);
      worst = Math.max(worst, a * Math.exp(-decay * (lat.X0[i] - X_START)));
    }
    if (worst < RESIDUAL * U_PEAK[lat.mass]) lat.tau = 0;
  }
  function frame(now) {
    raf = 0;
    if (signal.aborted) return;
    const dt = Math.max(0, Math.min(0.05, (now - last) / 1000 || 0));
    last = now;
    acc += dt;
    while (acc >= H) {
      step(lat, H);
      acc -= H;
    }
    maybeRelaunch();
    update();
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
