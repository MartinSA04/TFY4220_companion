/**
 * Fasen rundt en ring, for TFY4220, modulen «Superledning».
 *
 * Modellen: en superledende ring sett ovenfra, delt i N = 160 punkter. Hvert punkt har fasen φ_i og amplituden
 * a_i ∈ {0, 1} (1 superledende, 0 normal). Fasen slapper av mot den laveste energien
 * E = −Σ a_i a_{i+1} cos(φ_{i+1} − φ_i), overdempet: dφ_i/dt = Γ (J_i − J_{i−1}), der
 * J_i = a_i a_{i+1} sin(φ_{i+1} − φ_i) er strømmen i bindingen fra punkt i til i + 1. Γ = 450 s⁻¹, Euler med
 * steg 0,35/Γ (stabilt). Ringens strøm I er snittet av J_i, regnet i enheter av strømmen for n = 4. Antall
 * omdreininger er n = Σ wrap(φ_{i+1} − φ_i)/2π. «Omdreininger» (0 … 4, start 4) setter φ_i = 2πn·(i − i_bunn)/N,
 * hele ringen superledende, så en topp står nederst. Hjelpelinjene i grafen står på nivåene
 * sin(2πn/N)/sin(8π/N) = 0,2525, 0,5037, 0,7525 og 1, altså n/4 med under 1 % avvik.
 *
 * «Gi et støt» legger en lokal bule δφ_i = A exp(−d²/2σ²) på fasen, σ = 12 punkter, d avstanden langs ringen
 * fra et tilfeldig superledende punkt (med et normalt stykke minst 3σ fra det), A tilfeldig i ±(0,6 … 1,2)π.
 * Bulen har ingen netto omdreining. Støtet skaleres ned om noen binding da ville fått |φ_{i+1} − φ_i| > 1 rad;
 * så lenge alle bindinger er under π/2, vokser ingen av dem under avslappingen (strømmen J følger en
 * diffusjonslikning), og fasen kan aldri hoppe en hel omdreining: et støt endrer aldri n, heller ikke 40 støt
 * etter hverandre. Ved n = 4 og A = 1,2π blir fasegradienten på det meste dobbelt så stor på den ene siden av
 * støtet (toppene står tett) og null eller bakover på den andre; det er halvert etter 0,2 s, og etter 2 s står
 * toppene jevnt igjen (under 3 punkter, 5°, fra jevn avstand). Strømmen dupper under 0,5 %. Like etter et
 * kraftig støt kan bølgen få en liten ekstra krusning der fasen går fram og tilbake; den retter seg ut.
 *
 * «Gjør et stykke normalt» setter a_i = 0 for NP = 10 punkter øverst. Strømmen går da gjennom det normale
 * stykket som vanlig strøm I_p (lik snittstrømmen i den superledende buen; endene av buen får I_p inn og ut),
 * og motstanden der lar den jevne fasegradienten i buen falle eksponentielt med tidskonstanten τ_R = 1,2 s,
 * slik strømmen i en spole faller gjennom en motstand: buen vris om midtpunktet sitt nederst, toppene glir ut i
 * det normale stykket én etter én, og hele faseforskjellen samler seg der. Etter 5 s er strømmen 1,6 % av det
 * den var. «Gjør det superledende igjen» fyller det normale stykket med en jevn fase fra den ene enden av buen
 * til den andre, med det hele tallet n′ = round(G/2π) nærmest buens samlede fase G, så strømmen hopper til
 * nivået for n′ (0 etter et helt forfall) og bindingene jevner seg ut på 1–2 s. «Omdreininger» viser n′; mens
 * et stykke er normalt, er ingen n valgt (telefonens liste viser «–»).
 *
 * Ikke i skala: tidene (en virkelig ring med et normalt stykke mister strømmen på langt under et sekund, en
 * helt superledende ring beholder den i år), antall punkter og bølgens utslag. Re Ψ = a_i cos φ_i tegnes som
 * en bølge rundt midtlinjen til tråden med utslaget 0,33 av trådbredden; i tegningen (ikke i modellen) faller
 * amplituden til null over de tre punktene nærmest et normalt stykke, slik |Ψ| gjør over koherenslengden.
 *
 * Tegningen: ringen som en tykk ring (superledende med aksentfarge, normalt stykke uten), Re Ψ i aksentfarge,
 * og 12 fiolette piler rett utenfor ringen, positiv strøm mot klokka, med lengde ∝ den lokale strømmen (snitt
 * over fem bindinger; gjennom det normale stykket den vanlige strømmen I_p). En pil kortere enn 7 px tegnes
 * 7 px lang og svakere i forhold, og under 1 px ingen pil. Ved siden av (under på smal scene) I mot tiden de
 * siste 12 s, med stiplede hjelpelinjer for n = 1 … 4 og ingen tall på tidsaksen. Animasjonen går bare mens
 * noe endrer seg og 12 s etter, så grafen rekker å bli flat. Med redusert bevegelse vises støtet i 1,5 s og
 * deretter den avslappede ringen, og forfall og tilheling hopper rett til sluttilstanden (grafen får hele
 * forløpet med en gang).
 *
 * Laget for PC: fra 600 px bredde står ringen (ytre radius 178 px) og grafen side om side i høyden fra
 * <Simulation height> (400), kontrollene på én rad. Smalere scener stabler dem og setter scenen til STACK_H.
 *
 * Kontrakt: default-eksporter init(api), api = { stage, controls, getSize, onResize, signal, mathLabels }.
 */
import { choiceRow } from "./_controls.js";

const N = 160; // punkter rundt ringen
const NP = 10; // punkter i det normale stykket (indeks 0 … NP − 1, øverst)
const I_BOTTOM = NP + (N - NP - 1) / 2; // midten av den superledende buen, nederst
const GAMMA = 450; // s⁻¹
const SIGMA = 12; // punkter
const TAU_R = 1.2; // s
const DMAX = 1.0; // rad, største fasesprang i en binding etter et støt
const H = 0.35 / GAMMA; // tidssteg
const WINDOW = 12; // s i grafen
const SAMPLE = 1 / 30; // s mellom punktene i grafen
const EPS = 2e-3; // rad/s: under dette står fasen stille
const HOLD = 1.5; // s med redusert bevegelse: så lenge vises støtet før ringen er avslappet
const N_ARROWS = 12;
const MIN_ARROW = 7; // px
const WIDE = 600;
const STACK_H = 560;
const TWO_PI = 2 * Math.PI;
const Y_MAX = 1.13; // toppen av grafen, i enheter av I for n = 4

const wrap = (x) => x - TWO_PI * Math.round(x / TWO_PI);
const I4 = Math.sin((TWO_PI * 4) / N);
/** Strømmen for n hele omdreininger, i enheter av strømmen for n = 4. */
const level = (n) => Math.sin((TWO_PI * n) / N) / I4;
const WORD = ["ingen", "én", "to", "tre", "fire", "fem", "seks"];

const HALO = "paint-order:stroke;stroke:var(--canvas-bg);stroke-width:4px;stroke-linejoin:round";
const P = (x) => x.toFixed(1);
const TXT = (fill = "var(--fg)") => `font-family:var(--font-mono);font-size:var(--text-xs);fill:${fill};${HALO}`;

export const usesMath = true;

export default function init({ stage, controls, getSize, onResize, signal, mathLabels }) {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const uid = `fr${Math.random().toString(36).slice(2, 8)}`;

  // ── modellen ──
  const phi = new Float64Array(N);
  const a = new Uint8Array(N).fill(1);
  const J = new Float64Array(N);
  const dphi = new Float64Array(N);
  let normal = false;
  let nNow = 4; // n når hele ringen er superledende, ellers n før stykket ble normalt
  let simT = 0;
  let quietSince = 0;
  const hist = { t: [], I: [] };
  let nextSample = 0;
  let lastKick = -1e9; // tiden for det siste støtet (bare for aria-teksten)

  function prepare(n) {
    for (let i = 0; i < N; i++) phi[i] = (TWO_PI * n * (i - I_BOTTOM)) / N;
    a.fill(1);
    normal = false;
    nNow = n;
    lastKick = -1e9;
  }

  function bondCurrents() {
    for (let i = 0; i < N; i++) {
      const j = i + 1 === N ? 0 : i + 1;
      J[i] = a[i] && a[j] ? Math.sin(phi[j] - phi[i]) : 0;
    }
  }
  /** Strømmen gjennom det normale stykket: snittet i den superledende buen (bindingene NP … N − 2). */
  function arcMean() {
    let s = 0;
    for (let i = NP; i < N - 1; i++) s += J[i];
    return s / (N - 1 - NP);
  }
  /** Ringens strøm I, i enheter av strømmen for n = 4. */
  function ringCurrent() {
    bondCurrents();
    if (normal) return arcMean() / I4;
    let s = 0;
    for (let i = 0; i < N; i++) s += J[i];
    return s / N / I4;
  }

  /** Ett tidssteg h; gir den største |dφ/dt|. */
  function step(h) {
    bondCurrents();
    let maxRate = 0;
    if (!normal) {
      for (let i = 0; i < N; i++) dphi[i] = GAMMA * (J[i] - J[i === 0 ? N - 1 : i - 1]);
    } else {
      const Ip = arcMean();
      let g = 0;
      for (let i = NP; i < N - 1; i++) g += wrap(phi[i + 1] - phi[i]);
      g /= N - 1 - NP;
      const kc = (NP + N - 1) / 2;
      for (let i = 0; i < NP; i++) dphi[i] = 0;
      for (let i = NP; i < N; i++) {
        const left = i === NP ? Ip : J[i - 1];
        const right = i === N - 1 ? Ip : J[i];
        dphi[i] = GAMMA * (right - left) - (g / TAU_R) * (i - kc);
      }
    }
    for (let i = 0; i < N; i++) {
      phi[i] += h * dphi[i];
      const r = Math.abs(dphi[i]);
      if (r > maxRate) maxRate = r;
    }
    return maxRate;
  }

  function sample(force = false) {
    if (!force && simT < nextSample) return;
    hist.t.push(simT);
    hist.I.push(ringCurrent());
    nextSample = simT + SAMPLE;
    while (hist.t.length > 2 && hist.t[1] < simT - WINDOW - 1) {
      hist.t.shift();
      hist.I.shift();
    }
  }

  /** Kjør modellen fram tiden dt. */
  function advance(dt) {
    const end = simT + dt;
    while (simT < end - 1e-9) {
      const h = Math.min(H, end - simT);
      const rate = step(h);
      simT += h;
      if (rate > EPS) quietSince = simT;
      sample();
    }
  }

  function kick() {
    // et tilfeldig superledende punkt, minst 3σ fra et normalt stykke
    const cand = [];
    for (let i = 0; i < N; i++) {
      if (!normal) cand.push(i);
      else if (i >= NP + 3 * SIGMA && i <= N - 1 - 3 * SIGMA) cand.push(i);
    }
    const i0 = cand[Math.floor(Math.random() * cand.length)];
    const A = (0.6 + 0.6 * Math.random()) * Math.PI * (Math.random() < 0.5 ? -1 : 1);
    const b = new Float64Array(N);
    for (let i = 0; i < N; i++) {
      if (!a[i]) continue;
      let d = i - i0;
      d -= N * Math.round(d / N);
      b[i] = A * Math.exp(-(d * d) / (2 * SIGMA * SIGMA));
    }
    // skaler ned så ingen binding får |Δφ| > DMAX
    let s = 1;
    for (let i = 0; i < N; i++) {
      const j = i + 1 === N ? 0 : i + 1;
      if (!a[i] || !a[j]) continue;
      const db = b[j] - b[i];
      if (Math.abs(db) < 1e-12) continue;
      const D = wrap(phi[j] - phi[i]);
      const lim = db > 0 ? (DMAX - D) / db : (-DMAX - D) / db;
      if (lim < s) s = Math.max(0, lim);
    }
    for (let i = 0; i < N; i++) phi[i] += s * b[i];
    lastKick = simT;
  }

  function makeNormal() {
    for (let i = 0; i < NP; i++) a[i] = 0;
    normal = true;
    lastKick = -1e9;
  }
  /** Det normale stykket blir superledende igjen; gir den nye n. */
  function heal() {
    let G = 0;
    for (let i = NP; i < N - 1; i++) G += wrap(phi[i + 1] - phi[i]);
    const n = Math.round(G / TWO_PI);
    const adv = TWO_PI * n - G;
    for (let k = 0; k < NP; k++) phi[k] = phi[N - 1] + (adv * (k + 1)) / (NP + 1);
    a.fill(1);
    normal = false;
    nNow = n;
    lastKick = -1e9;
    return n;
  }
  function winding() {
    let s = 0;
    for (let i = 0; i < N; i++) s += wrap(phi[i + 1 === N ? 0 : i + 1] - phi[i]);
    return Math.round(s / TWO_PI);
  }

  prepare(4);
  // grafen starter flat på nivået for n = 4
  simT = WINDOW + 1;
  hist.t.push(0);
  hist.I.push(ringCurrent());
  sample(true);
  quietSince = -1e9;

  // ── kontroller ──
  const nRow = choiceRow({
    ariaLabel: "Omdreininger",
    label: "Omdreininger",
    items: [0, 1, 2, 3, 4].map((k) => ({ value: String(k), label: String(k) })),
    onPick: (v) => {
      sample(true); // det gamle nivået helt fram til nå og det nye fra nå, så grafen får et loddrett sprang
      prepare(Number(v));
      sample(true);
      syncControls();
      changed();
    },
    signal,
  });
  nRow.el.style.flexBasis = "auto";
  // Mens et stykke er normalt, finnes ingen n: ingen knapp er trykket, og telefonens liste viser «–».
  const none = document.createElement("option");
  none.value = "";
  none.textContent = "–";
  none.disabled = none.hidden = true;
  nRow.el.querySelector("select")?.prepend(none);

  const kickBtn = document.createElement("button");
  kickBtn.type = "button";
  kickBtn.className = "sim-btn";
  kickBtn.textContent = "Gi et støt";
  kickBtn.addEventListener("click", () => {
    kick();
    changed(true);
  }, { signal });

  const normBtn = document.createElement("button");
  normBtn.type = "button";
  normBtn.className = "sim-btn";
  normBtn.addEventListener("click", () => {
    sample(true);
    if (normal) heal();
    else makeNormal();
    sample(true);
    syncControls();
    changed();
  }, { signal });

  function syncControls() {
    nRow.sync(!normal ? String(nNow) : "");
    normBtn.textContent = normal ? "Gjør det superledende igjen" : "Gjør et stykke normalt";
    normBtn.setAttribute("aria-pressed", String(normal));
  }
  syncControls();
  controls.append(nRow.el, kickBtn, normBtn);

  // ── tegningen ──
  let geo = null;
  let els = null;
  let hadCurrent = true;
  let holdTimer = 0;

  /** Vinkelen til punkt i (mot klokka, 0 = mot høyre); det normale stykket står midt øverst. */
  const theta = (i) => Math.PI / 2 + (TWO_PI * (i + 0.5 - NP / 2)) / N;
  const pos = (th, r) => [geo.cx + r * Math.cos(th), geo.cy - r * Math.sin(th)];

  /** Amplituden i tegningen: 0 i et normalt stykke, stigende over tre punkter inn i den superledende delen. */
  function drawAmp(i) {
    if (!normal) return 1;
    if (i < NP) return 0;
    const d = Math.min(i - (NP - 1), N - i);
    return Math.min(1, d / 3);
  }

  function annulus(th0, th1, r0, r1) {
    const M = Math.max(8, Math.ceil(((th1 - th0) / TWO_PI) * 160));
    let d = "";
    for (let k = 0; k <= M; k++) {
      const [x, y] = pos(th0 + ((th1 - th0) * k) / M, r1);
      d += `${k ? "L" : "M"}${P(x)} ${P(y)}`;
    }
    for (let k = M; k >= 0; k--) {
      const [x, y] = pos(th0 + ((th1 - th0) * k) / M, r0);
      d += `L${P(x)} ${P(y)}`;
    }
    return d + "Z";
  }

  function wavePath() {
    const { R, amp } = geo;
    const am = new Float64Array(N);
    for (let i = 0; i < N; i++) am[i] = drawAmp(i);
    let d = "";
    for (let i = 0; i < N; i++) {
      const j = i + 1 === N ? 0 : i + 1;
      for (const s of [0, 0.5]) {
        let ph;
        if (s === 0) ph = phi[i];
        else if (!a[i]) ph = phi[j];
        else if (!a[j]) ph = phi[i];
        else ph = phi[i] + 0.5 * wrap(phi[j] - phi[i]);
        const A = (1 - s) * am[i] + s * am[j];
        const r = R + amp * A * Math.cos(ph);
        const [x, y] = pos(theta(i + s), r);
        d += `${d ? "L" : "M"}${P(x)} ${P(y)}`;
      }
    }
    return d + "Z";
  }

  /** Den lokale strømmen ved vinkelen th, snittet over fem bindinger, i enheter av strømmen for n = 4. */
  function localCurrent(th, Ip) {
    const c = Math.round(((th - Math.PI / 2) / TWO_PI) * N + NP / 2 - 1);
    let s = 0;
    for (let k = -2; k <= 2; k++) {
      const i = (((c + k) % N) + N) % N;
      const j = i + 1 === N ? 0 : i + 1;
      s += normal && (i < NP || j < NP) ? Ip : J[i];
    }
    return s / 5 / I4;
  }

  /**
   * Pilene for strømmen, lengde ∝ den lokale strømmen. En pil som ville vært kortere enn MIN_ARROW px, tegnes
   * MIN_ARROW lang og svakere (opasitet len/MIN_ARROW), så retningen kan leses til strømmen er borte.
   */
  function arrowsSvg() {
    bondCurrents();
    const Ip = normal ? arcMean() : 0;
    const { rA, lMax } = geo;
    let out = "";
    for (let k = 0; k < N_ARROWS; k++) {
      const th = Math.PI / 2 + (TWO_PI * k) / N_ARROWS;
      const I = localCurrent(th, Ip);
      const len0 = lMax * Math.abs(I);
      if (len0 < 1) continue;
      const len = Math.max(len0, MIN_ARROW);
      const op = Math.min(1, len0 / MIN_ARROW);
      let shafts = "";
      let heads = "";
      const sg = I > 0 ? 1 : -1; // positiv strøm går mot klokka
      const half = len / 2 / rA;
      const tip = th + sg * half;
      const tail = th - sg * half;
      const hl = Math.min(9, 0.62 * len); // smal spiss, så retningen leses også på en kort pil
      const hw = 0.5 * hl;
      const baseTh = tip - (sg * hl) / rA;
      const shaftEnd = baseTh + (sg * 1) / rA; // skaftet går 1 px inn i spissen
      const M = 6;
      for (let m = 0; m <= M; m++) {
        const [x, y] = pos(tail + ((shaftEnd - tail) * m) / M, rA);
        shafts += `${m ? "L" : "M"}${P(x)} ${P(y)}`;
      }
      const [tx, ty] = pos(tip, rA);
      const [bx, by] = pos(baseTh, rA);
      const nx = Math.cos(baseTh);
      const ny = -Math.sin(baseTh);
      heads += `M${P(tx)} ${P(ty)}L${P(bx + hw * nx)} ${P(by + hw * ny)}L${P(bx - hw * nx)} ${P(by - hw * ny)}Z`;
      out +=
        `<g${op < 1 ? ` opacity="${op.toFixed(2)}"` : ""}><path d="${shafts}" style="fill:none;stroke:var(--violet);stroke-width:2;stroke-linecap:round"/>` +
        `<path d="${heads}" style="fill:var(--violet);stroke:var(--violet);stroke-width:0.8;stroke-linejoin:round"/></g>`;
    }
    return out;
  }

  function curvePath() {
    const { gx0, gx1, gTop, gBot } = geo;
    const t0 = simT - WINDOW;
    const X = (t) => gx0 + ((t - t0) / WINDOW) * (gx1 - gx0);
    const Y = (I) => gBot - (Math.max(-0.05, Math.min(Y_MAX, I)) / Y_MAX) * (gBot - gTop);
    let d = "";
    for (let k = 0; k < hist.t.length; k++) d += `${k ? "L" : "M"}${P(X(hist.t[k]))} ${P(Y(hist.I[k]))}`;
    const Inow = hist.I[hist.I.length - 1];
    return { d, dot: [X(hist.t[hist.t.length - 1]), Y(Inow)] };
  }

  function ariaText() {
    const I = ringCurrent();
    if (normal) {
      const pct = Math.round(Math.abs(I / level(nNow)) * 100);
      return pct > 1
        ? `Et stykke øverst i ringen er normalt. Fasen løser seg opp der, toppene i bølgen glir ut i det normale stykket, og strømmen I har falt til ${pct} % av det den var.`
        : "Et stykke øverst i ringen er normalt. Fasen har løst seg helt opp: bølgen har ingen topper igjen, og strømmen I er null.";
    }
    const n = winding();
    if (n === 0) return "Ringen er superledende, men fasen går ingen omdreininger rundt ringen: bølgen har ingen topper, og det går ingen strøm.";
    const tops = `${WORD[n] ?? n} ${n === 1 ? "topp" : "topper"}`;
    if (simT - lastKick < 2.5) return `Et støt har bøyd fasen på ett sted, så toppene står tettere der. Fasen retter seg ut igjen med de samme n = ${n} omdreiningene, og strømmen I er den samme.`;
    return `Ringen sett ovenfra. Fasen går n = ${n} hele omdreininger rundt ringen, så bølgen Re Ψ har ${tops}, og strømmen I er like stor hele veien rundt.`;
  }

  function render() {
    const { w, h: hDesk } = getSize();
    const wide = w >= WIDE;
    const h = wide ? hDesk : STACK_H;
    if (stage.style.height !== `${h}px`) stage.style.height = stage.style.minHeight = `${h}px`;
    if (w < 200 || h < 300) return;
    mathLabels.clear();

    // ── oppsett ──
    let cx, cy, Rout, gx0, gx1, gTop, gBot;
    if (wide) {
      Rout = Math.min(h / 2 - 22, 178);
      cx = 22 + Rout;
      cy = h / 2;
      gx0 = cx + Rout + 64;
      gx1 = w - 56;
      gTop = 40;
      gBot = h - 44;
    } else {
      Rout = Math.min((w - 40) / 2, 170);
      cx = w / 2;
      cy = 20 + Rout;
      gx0 = 34;
      gx1 = w - 54;
      gTop = cy + Rout + 52;
      gBot = h - 40;
    }
    const W = Math.round(Rout * 0.29); // trådbredden
    const Rin = Rout - W;
    const R = (Rout + Rin) / 2;
    geo = { cx, cy, R, amp: 0.33 * W, rA: Rout + 10, lMax: wide ? 46 : 34, gx0, gx1, gTop, gBot };

    let g = "";
    // ── ringen ──
    const SC = "fill:var(--accent);fill-opacity:0.16;stroke:var(--border-strong);stroke-width:1";
    const NORM = "fill:var(--bg-elevated);stroke:var(--border-strong);stroke-width:1";
    if (!normal) {
      g += `<path d="${annulus(0, TWO_PI, Rin, Rout)}" style="${SC};stroke:none"/>`;
      g += `<circle cx="${P(cx)}" cy="${P(cy)}" r="${P(Rout)}" style="fill:none;stroke:var(--border-strong);stroke-width:1"/>`;
      g += `<circle cx="${P(cx)}" cy="${P(cy)}" r="${P(Rin)}" style="fill:none;stroke:var(--border-strong);stroke-width:1"/>`;
    } else {
      g += `<path d="${annulus(theta(NP - 0.5), theta(N - 0.5), Rin, Rout)}" style="${SC}"/>`;
      g += `<path d="${annulus(theta(-0.5), theta(NP - 0.5), Rin, Rout)}" style="${NORM}"/>`;
      g += `<text x="${P(cx)}" y="${P(cy - Rin + 18)}" text-anchor="middle" style="${TXT()}">normal</text>`;
    }
    g += `<path class="fr-wave" style="fill:none;stroke:var(--accent);stroke-width:2;stroke-linejoin:round"/>`;
    g += `<g class="fr-arrows"></g>`;
    // navnet på bølgen inne i ringen, nede til venstre
    const [lx, ly] = pos((5 * Math.PI) / 4, Rin - 20);
    mathLabels.add(lx + 4, ly - 4, "\\operatorname{Re}\\Psi", { color: "var(--accent)", anchor: "middle", size: 15, halo: true });
    // navnet på strømmen ved pilen nede til høyre
    hadCurrent = Math.abs(hist.I[hist.I.length - 1]) > 0.05;
    if (hadCurrent) {
      const thI = Math.PI / 2 + (TWO_PI * 8) / N_ARROWS;
      const [ix, iy] = pos(thI, geo.rA + 16);
      mathLabels.add(ix, iy, "I", { color: "var(--violet)", anchor: "middle", size: 15, halo: true });
    }

    // ── grafen ──
    const Y = (I) => gBot - (I / Y_MAX) * (gBot - gTop);
    g += `<defs><clipPath id="${uid}-c"><rect x="${P(gx0)}" y="${P(gTop - 8)}" width="${P(gx1 - gx0 + 8)}" height="${P(gBot - gTop + 12)}"/></clipPath></defs>`;
    for (let n = 1; n <= 4; n++) {
      const y = Y(level(n));
      g += `<line x1="${P(gx0)}" y1="${P(y)}" x2="${P(gx1)}" y2="${P(y)}" style="stroke:var(--border);stroke-width:1;stroke-dasharray:4 4"/>`;
      mathLabels.add(gx1 + 7, y, `n = ${n}`, { color: "var(--muted)", anchor: "start", size: 13, halo: true });
    }
    g += `<line x1="${P(gx0)}" y1="${P(gBot)}" x2="${P(gx1)}" y2="${P(gBot)}" style="stroke:var(--border-strong);stroke-width:1"/>`;
    g += `<line x1="${P(gx0)}" y1="${P(gTop - 10)}" x2="${P(gx0)}" y2="${P(gBot)}" style="stroke:var(--border-strong);stroke-width:1"/>`;
    g += `<text x="${P(gx0 - 7)}" y="${P(gBot + 4)}" text-anchor="end" style="${TXT("var(--muted)")}">0</text>`;
    g += `<text x="${P(gx1)}" y="${P(gBot + 18)}" text-anchor="end" style="${TXT("var(--muted)")}">tid</text>`;
    mathLabels.add(gx0 - 9, gTop - 10, "I", { color: "var(--fg)", anchor: "end", size: 15, halo: true });
    g += `<g clip-path="url(#${uid}-c)"><path class="fr-curve" style="fill:none;stroke:var(--violet);stroke-width:1.8;stroke-linejoin:round"/>`;
    g += `<circle class="fr-dot" r="4.5" style="fill:var(--violet);stroke:var(--canvas-bg);stroke-width:1.5"/></g>`;

    stage.innerHTML =
      `<svg width="100%" height="100%" viewBox="0 0 ${P(w)} ${P(h)}" role="img" aria-label="${ariaText()}" ` +
      `style="display:block;user-select:none;-webkit-user-select:none">${g}</svg>`;
    els = {
      svg: stage.querySelector("svg"),
      wave: stage.querySelector(".fr-wave"),
      arrows: stage.querySelector(".fr-arrows"),
      curve: stage.querySelector(".fr-curve"),
      dot: stage.querySelector(".fr-dot"),
    };
    drawDynamic();
  }

  function drawDynamic() {
    if (!els || !geo) return;
    els.wave.setAttribute("d", wavePath());
    els.arrows.innerHTML = arrowsSvg();
    const { d, dot } = curvePath();
    els.curve.setAttribute("d", d);
    els.dot.setAttribute("cx", P(dot[0]));
    els.dot.setAttribute("cy", P(dot[1]));
    // navnet I ved pilene følger med på om det går strøm
    if (Math.abs(hist.I[hist.I.length - 1]) > 0.05 !== hadCurrent) render();
  }

  // ── animasjonen ──
  let raf = 0;
  let last = 0;
  let nextAria = 0;
  let visible = false;
  const active = () => simT - quietSince < WINDOW + 0.5;

  function frame(now) {
    raf = 0;
    if (signal.aborted) return;
    const dt = Math.max(0, Math.min(0.05, (now - last) / 1000 || 0));
    last = now;
    advance(dt);
    drawDynamic();
    if (simT >= nextAria) {
      els?.svg.setAttribute("aria-label", ariaText());
      nextAria = simT + 0.5;
    }
    if (visible && active()) raf = requestAnimationFrame(frame);
    else els?.svg.setAttribute("aria-label", ariaText());
  }
  function start() {
    if (raf || reduceMotion || !visible || !active()) return;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  }

  /** Noe er endret av leseren. Med redusert bevegelse hopper modellen rett til sluttilstanden. */
  function changed(isKick = false) {
    quietSince = simT;
    if (!reduceMotion) {
      render();
      start();
      return;
    }
    clearTimeout(holdTimer);
    if (isKick) {
      // støtet står i HOLD s, så hopper ringen til den avslappede tilstanden
      advance(0.02);
      render();
      holdTimer = setTimeout(() => {
        advance(4);
        render();
      }, HOLD * 1000);
    } else {
      advance(normal ? 7 : 3);
      render();
    }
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
    clearTimeout(holdTimer);
    if (raf) cancelAnimationFrame(raf);
  }, { once: true });

  onResize(render);
  render();
}
