/**
 * Spinnbølger, for TFY4220, modulen «Ferromagnetisme og antiferromagnetisme».
 *
 * Modellen (Kittel kap. 12, likn. 12–23): en ferromagnetisk kjede av 12 klassiske spinn med avstand a,
 * S_p = S(sin θ₀ cos φ_p, sin θ₀ sin φ_p, cos θ₀) med φ_p = pka − ωt, og ħω = 2JS(1 − cos ka). Hvert spinn
 * er vippet θ₀ = 25° fra z-aksen og går rundt på en kjegle, en fast fase ka foran spinnet før. θ₀ er mye
 * større enn i en virkelig spinnbølge, så vippen synes. Kontrolltall: ka = π/6 gir ħω = 0,268 JS, ka = π
 * gir 4 JS, og den lange bølgen JSa²k² ligger over kurven og møter den ved k = 0.
 *
 * Tiden går med ω: vinkelfarten på skjermen er (π/4)·ħω/JS rad/s, så ka = π går rundt én gang på 2 s,
 * ka = π/6 på 30 s og ka = π/24 (bølgelengden 48a) på nesten 8 minutter. Ved ka = 0 står alle spinnene
 * vippet likt og stille. Fasen legges sammen bilde for bilde, så den hopper ikke når k endres. Med
 * prefers-reduced-motion står bildet stille ved t = 0 til leseren trykker «Spill av».
 *
 * Til venstre (øverst på smal scene) kjeden i to visninger. «Fra siden» er sett skrått ovenfra (kameraet
 * EL = 30° over vannplanet, parallellprojeksjon): hvert spinn en pil fra ionet til kanten av kjeglen,
 * kjeglen som to tynne linjer og en ellipse med en svak flate. Den bakre halvdelen av ellipsen er stiplet.
 * Peker spinnet bakover, ligger pilen under flaten og blir svakere der; peker det fremover, ligger pilen
 * over kanten i full farge. «Ovenfra» er de samme spinnene sett rett ovenfra: kjeglekantene som sirkler,
 * hvert spinn som en kort pil fra midten, og en oransje kurve gjennom spissene (en sentripetal Catmull–
 * Rom-spline, så den aldri får løkker når naboene peker hver sin vei), klippet en halv avstand ut forbi
 * endene. Begge visningene har samme målestokk (kjeglekanten har radius 0,45a), spinn p står rett over
 * hverandre, og «bakover» i sidevisningen er oppover i visningen ovenfra. Til høyre (nederst)
 * dispersjonsrelasjonen ħω mot k fra 0 til π/a: 2JS(1 − cos ka) heltrukket, JSa²k² stiplet (klippet i
 * toppen), og k nå som en oransje prikk med hjelpelinjer til aksene.
 *
 * Laget for PC: fra 600 px bredde står visningene (2/3 av bredden, høyst 540 px) og grafen side om side i
 * høyden fra <Simulation height>, og kontrollene ligger på én rad. Visningene er bundet av bredden (12
 * spinn), så de bruker om lag 200 px av høyden; resten går til luft over og under. Smalere scener stabler
 * dem og setter scenen til STACK_H.
 *
 * Kontrakt: default-eksporter init(api), api = { stage, controls, getSize, onResize, signal, mathLabels, tex }.
 */
import { fmt } from "./_controls.js";

const PI = Math.PI;
const N = 12; // spinn i kjeden
const P0 = 6; // avstanden a er merket mellom spinn P0 − 1 og P0
const TH = (25 * PI) / 180; // vippen θ₀
const EL = (30 * PI) / 180; // kameraets høyde over vannplanet i sidevisningen
const STEPS = 48; // glideren: ka = nπ/48
const K0 = 8; // ka = π/6: én bølgelengde over de 12 spinnene
const SPEED = PI / 4; // rad/s per enhet av ħω/JS
const Y_MAX = 4.2; // grafens topp i enheter av JS
const WIDE = 600;
const STACK_H = 440;

const HALO = "paint-order:stroke;stroke:var(--canvas-bg);stroke-width:4px;stroke-linejoin:round";
const P = (x) => x.toFixed(1);
const TXT = (fill = "var(--fg)") => `font-family:var(--font-mono);font-size:var(--text-xs);fill:${fill};${HALO}`;
/** ħω/JS for en spinnbølge med bølgevektor k (ka i radianer). */
const hw = (ka) => 2 * (1 - Math.cos(ka));
const kaOf = (n) => (n * PI) / STEPS;
const kaTex = (n) => (n === 0 ? "0" : n === STEPS ? "\\pi" : fmt(kaOf(n), 2).replace(",", "{,}"));
const kaText = (n) => (n === 0 ? "0" : n === STEPS ? "π" : fmt(kaOf(n), 2));

/** En pil fra (x0, y0) til (x1, y1) med fylt hode av lengden hl. */
function arrow(x0, y0, x1, y1, hl) {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const len = Math.hypot(dx, dy);
  if (len < 0.5) return "";
  const ux = dx / len;
  const uy = dy / len;
  const h = Math.min(hl, 0.6 * len);
  const bx = x1 - ux * h;
  const by = y1 - uy * h;
  const w = h * 0.6;
  return `M${P(x0)} ${P(y0)}L${P(bx)} ${P(by)}M${P(x1)} ${P(y1)}L${P(bx - uy * w)} ${P(by + ux * w)}L${P(bx + uy * w)} ${P(by - ux * w)}Z`;
}

/** Sentripetal Catmull–Rom fra p1 til p2 (p0 og p3 er naboene), som punkter for u ∈ [ua, ub]. */
function crSegment(p0, p1, p2, p3, ua, ub, n) {
  const d = (a, b) => Math.max(1e-3, Math.sqrt(Math.hypot(b[0] - a[0], b[1] - a[1])));
  const t0 = 0;
  const t1 = t0 + d(p0, p1);
  const t2 = t1 + d(p1, p2);
  const t3 = t2 + d(p2, p3);
  const lerp = (a, b, ta, tb, t) => [
    ((tb - t) / (tb - ta)) * a[0] + ((t - ta) / (tb - ta)) * b[0],
    ((tb - t) / (tb - ta)) * a[1] + ((t - ta) / (tb - ta)) * b[1],
  ];
  const out = [];
  for (let i = 0; i <= n; i++) {
    const t = t1 + (ua + ((ub - ua) * i) / n) * (t2 - t1);
    const a1 = lerp(p0, p1, t0, t1, t);
    const a2 = lerp(p1, p2, t1, t2, t);
    const a3 = lerp(p2, p3, t2, t3, t);
    const b1 = lerp(a1, a2, t0, t2, t);
    const b2 = lerp(a2, a3, t1, t3, t);
    out.push(lerp(b1, b2, t1, t2, t));
  }
  return out;
}

export const usesMath = true;

export default function init({ stage, controls, getSize, onResize, signal, mathLabels, tex }) {
  const state = { n: K0 };
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let playing = !reduceMotion;
  let phase = 0; // ωt, lagt sammen bilde for bilde

  // ── kontroller ──
  const label = document.createElement("label");
  const head = document.createElement("span");
  head.innerHTML = `Bølgevektor `;
  const out = document.createElement("output");
  head.append(out);
  const input = document.createElement("input");
  input.type = "range";
  input.min = "0";
  input.max = String(STEPS);
  input.step = "1";
  input.value = String(state.n);
  input.setAttribute("aria-label", "Bølgevektoren k, som ka fra 0 til π");
  label.append(head, input);
  function syncOut() {
    out.innerHTML = tex(`ka = ${kaTex(state.n)}`);
    input.setAttribute("aria-valuetext", `ka = ${kaText(state.n)}`);
  }
  syncOut();
  input.addEventListener("input", () => {
    state.n = Number(input.value);
    syncOut();
    render();
  }, { signal });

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
  controls.append(label, playBtn);

  // ── tegningen ──
  let geo = null;
  let dynEl = null;
  const clipId = `spinnbolge-${Math.random().toString(36).slice(2, 9)}`;

  /** Spinnene i begge visningene ved fasen nå; tegnes på nytt hvert bilde. */
  function spins() {
    if (!geo) return "";
    const { xs, pitch, R, hc, b, yB, yT, rIon, rIonTop } = geo;
    const ka = kaOf(state.n);
    const phi = (p) => p * ka - phase;
    const as = Math.asin(Math.min(0.95, b / hc)); // tangentpunktene for kjeglens sidelinjer
    const tA = -as;
    const tB = PI + as;
    const ARC = "fill:none;stroke:var(--muted);stroke-width:1.1";
    let g = "";

    // ── fra siden ──
    for (let p = 0; p < N; p++) {
      const X = xs[p];
      const cy = yB - hc;
      const E = (t) => [X + R * Math.cos(t), cy - b * Math.sin(t)];
      const arc = (ta, tb, n = 28) => {
        let d = "";
        for (let i = 0; i <= n; i++) {
          const [x, y] = E(ta + ((tb - ta) * i) / n);
          d += `${i ? "L" : "M"}${P(x)} ${P(y)}`;
        }
        return d;
      };
      // aksen kjeglen går rundt, og sidelinjene
      g += `<line x1="${P(X)}" y1="${P(yB)}" x2="${P(X)}" y2="${P(cy)}" style="stroke:var(--border);stroke-width:1;stroke-dasharray:2 3"/>`;
      const [ax, ay] = E(tA);
      const [bx, by] = E(tB);
      g += `<path d="M${P(ax)} ${P(ay)}L${P(X)} ${P(yB)}L${P(bx)} ${P(by)}" style="${ARC};opacity:0.55;stroke-linejoin:round"/>`;
      // den bakre halvdelen av kanten, stiplet
      g += `<path d="${arc(tA, tB)}" style="${ARC};opacity:0.6;stroke-dasharray:3 3"/>`;
      // ionet
      g += `<circle cx="${P(X)}" cy="${P(yB)}" r="${rIon}" style="fill:var(--bg-elevated);stroke:var(--border-strong);stroke-width:1"/>`;
      const f = phi(p);
      const fn = ((f % (2 * PI)) + 2 * PI) % (2 * PI);
      const behind = fn < tB || fn > 2 * PI + tA; // spissen på den bakre halvdelen
      const [tx, ty] = E(f);
      const A = arrow(X, yB, tx, ty, geo.head);
      const ARR = `<path d="${A}" style="fill:var(--accent);stroke:var(--accent);stroke-width:2.3;stroke-linejoin:round"/>`;
      // Flaten kanten omslutter ligger mellom kameraet og den bakre siden av kjeglen. Den tegnes
      // halvgjennomsiktig over en pil som peker bakover, så pilen blir svakere der den går under flaten;
      // en pil som peker fremover ligger utenfor ellipsen og tegnes over alt.
      const disk =
        `<ellipse cx="${P(X)}" cy="${P(cy)}" rx="${P(R)}" ry="${P(b)}" style="fill:var(--canvas-bg);fill-opacity:0.6;stroke:none"/>` +
        `<ellipse cx="${P(X)}" cy="${P(cy)}" rx="${P(R)}" ry="${P(b)}" style="fill:var(--muted);fill-opacity:0.07;stroke:none"/>`;
      const front = `<path d="${arc(tB, tA + 2 * PI)}" style="${ARC};opacity:0.85"/>`;
      g += behind ? ARR + disk + front : disk + front + ARR;
    }

    // ── ovenfra ──
    for (let p = 0; p < N; p++) {
      g += `<circle cx="${P(xs[p])}" cy="${P(yT)}" r="${P(R)}" style="fill:none;stroke:var(--muted);stroke-width:1.1;opacity:0.6"/>`;
    }
    // Bølgen gjennom spissene. Kjeden fortsetter forbi endene, så kurven går videre til spissene der
    // og klippes en halv avstand ut forbi det første og det siste spinnet.
    const tip = (p) => [geo.X0 + p * pitch + R * Math.cos(phi(p)), yT - R * Math.sin(phi(p))];
    const pts = [];
    for (let p = -2; p <= N + 1; p++) pts.push(tip(p));
    let d = "";
    for (let p = -1; p < N; p++) {
      const i = p + 2; // pts[i] er spissen til spinn p
      const seg = crSegment(pts[i - 1], pts[i], pts[i + 1], pts[i + 2], 0, 1, 10);
      seg.forEach(([x, y], j) => {
        if (j === 0 && d) return;
        d += `${d ? "L" : "M"}${P(x)} ${P(y)}`;
      });
    }
    g += `<path d="${d}" clip-path="url(#${clipId})" style="fill:none;stroke:var(--orange);stroke-width:2;stroke-linejoin:round"/>`;
    for (let p = 0; p < N; p++) {
      const [tx, ty] = tip(p);
      g += `<circle cx="${P(xs[p])}" cy="${P(yT)}" r="${rIonTop}" style="fill:var(--bg-elevated);stroke:var(--border-strong);stroke-width:1"/>`;
      g += `<path d="${arrow(xs[p], yT, tx, ty, geo.headTop)}" style="fill:var(--accent);stroke:var(--accent);stroke-width:2.1;stroke-linejoin:round"/>`;
    }
    return g;
  }

  function render() {
    const { w, h: hDesk } = getSize();
    const wide = w >= WIDE;
    const h = wide ? hDesk : STACK_H;
    if (stage.style.height !== `${h}px`) stage.style.height = stage.style.minHeight = `${h}px`;
    if (w < 200 || h < 300) return;
    const n = state.n;
    const ka = kaOf(n);
    const om = hw(ka);
    mathLabels.clear();
    // KaTeX-etiketter; y er grunnlinjen en SVG-tekst ville hatt, midten av etiketten ligger 4 px over.
    const math = (xx, yy, src, color = "var(--muted)", anchor = "middle", size = 12) =>
      mathLabels.add(xx, yy - 4, src, { color, anchor, size, halo: true });

    // ── oppsett ──
    let vx0, vx1, ySideLab, yB, yTopLab, yT, gx0, gx1, gTop, gBot;
    if (wide) {
      vx0 = 6;
      vx1 = Math.round(Math.min(540, w * 0.67));
      gx0 = vx1 + 52;
      gx1 = w - 18;
      gTop = 30;
      gBot = h - 34;
    } else {
      vx0 = 4;
      vx1 = w - 4;
      gx0 = 50;
      gx1 = w - 16;
    }
    const pitch = (vx1 - vx0) / N;
    const R = 0.45 * pitch;
    const L = R / Math.sin(TH);
    const hc = L * Math.cos(TH) * Math.cos(EL);
    const b = R * Math.sin(EL);
    const X0 = vx0 + pitch / 2;
    const xs = Array.from({ length: N }, (_, p) => X0 + p * pitch);
    const coneUp = hc + b; // fra ionet til toppen av ellipsen
    if (wide) {
      // De to visningene midt i høyden, med god luft mellom.
      const block = 18 + coneUp + 40 + 46 + 18 + 2 * R;
      const top = Math.max(10, Math.round((h - block) / 2) - 6);
      ySideLab = top + 12;
      yB = ySideLab + 14 + coneUp;
      yTopLab = yB + 66;
      yT = yTopLab + 12 + R;
    } else {
      ySideLab = 16;
      yB = ySideLab + 12 + coneUp;
      yTopLab = yB + 48;
      yT = yTopLab + 10 + R;
      gTop = yT + R + 44;
      gBot = h - 34;
    }
    geo = {
      xs, X0, pitch, R, hc, b, yB, yT,
      rIon: wide ? 4.5 : 3.6,
      rIonTop: wide ? 3 : 2.5,
      head: wide ? 8 : 6.5,
      headTop: wide ? 6.5 : 5.5,
    };

    let g = "";
    // ── fra siden: kjeden og avstanden a ──
    g += `<text x="${P(vx0 + 2)}" y="${P(ySideLab)}" style="${TXT("var(--muted)")}">fra siden</text>`;
    g += `<line x1="${P(vx0)}" y1="${P(yB)}" x2="${P(vx1)}" y2="${P(yB)}" style="stroke:var(--border-strong);stroke-width:1"/>`;
    const pa = P0 - 1;
    const ya = yB + (wide ? 15 : 12);
    g += `<line x1="${P(xs[pa])}" y1="${P(ya)}" x2="${P(xs[pa + 1])}" y2="${P(ya)}" style="stroke:var(--muted);stroke-width:1"/>`;
    for (const p of [pa, pa + 1]) g += `<line x1="${P(xs[p])}" y1="${P(ya - 3)}" x2="${P(xs[p])}" y2="${P(ya + 3)}" style="stroke:var(--muted);stroke-width:1"/>`;
    math((xs[pa] + xs[pa + 1]) / 2, ya + 15, "a");
    // ── ovenfra ──
    g += `<text x="${P(vx0 + 2)}" y="${P(yTopLab)}" style="${TXT("var(--muted)")}">ovenfra</text>`;
    g += `<clipPath id="${clipId}"><rect x="${P(X0 - pitch / 2)}" y="${P(yT - R - 8)}" width="${P(N * pitch)}" height="${P(2 * R + 16)}"/></clipPath>`;
    g += `<g data-dyn="1"></g>`;

    // ── grafen ──
    const X = (k) => gx0 + (k / PI) * (gx1 - gx0);
    const Y = (v) => gBot - (v / Y_MAX) * (gBot - gTop);
    g += `<line x1="${P(gx0)}" y1="${P(gBot)}" x2="${P(gx1)}" y2="${P(gBot)}" style="stroke:var(--border-strong);stroke-width:1"/>`;
    g += `<line x1="${P(gx0)}" y1="${P(gTop - 6)}" x2="${P(gx0)}" y2="${P(gBot)}" style="stroke:var(--border-strong);stroke-width:1"/>`;
    for (const [k, lab] of [[0, null], [PI / 2, "\\pi/2a"], [PI, "\\pi/a"]]) {
      g += `<line x1="${P(X(k))}" y1="${P(gBot)}" x2="${P(X(k))}" y2="${P(gBot + 4)}" style="stroke:var(--border-strong);stroke-width:1"/>`;
      if (lab) math(X(k), gBot + 18, lab);
      else g += `<text x="${P(X(k))}" y="${P(gBot + 17)}" text-anchor="middle" style="${TXT("var(--muted)")}">0</text>`;
    }
    for (const [v, lab] of [[0, null], [2, "2JS"], [4, "4JS"]]) {
      g += `<line x1="${P(gx0 - 4)}" y1="${P(Y(v))}" x2="${P(gx0)}" y2="${P(Y(v))}" style="stroke:var(--border-strong);stroke-width:1"/>`;
      if (lab) math(gx0 - 7, Y(v) + 4, lab, "var(--muted)", "end");
      else g += `<text x="${P(gx0 - 7)}" y="${P(Y(v) + 4)}" text-anchor="end" style="${TXT("var(--muted)")}">0</text>`;
    }
    math(gx0 + 8, gTop - 2, "\\hbar\\omega", "var(--muted)", "start");
    math(X(0.75 * PI), gBot + 18, "k");
    // den lange bølgen JSa²k², klippet i toppen
    const kTop = Math.sqrt(Y_MAX);
    let dp = "";
    for (let i = 0; i <= 60; i++) {
      const k = (kTop * i) / 60;
      dp += `${i ? "L" : "M"}${P(X(k))} ${P(Y(k * k))}`;
    }
    g += `<path d="${dp}" style="fill:none;stroke:var(--muted);stroke-width:1.3;stroke-dasharray:6 4"/>`;
    // 2JS(1 − cos ka)
    let dc = "";
    for (let i = 0; i <= 120; i++) {
      const k = (PI * i) / 120;
      dc += `${i ? "L" : "M"}${P(X(k))} ${P(Y(hw(k)))}`;
    }
    g += `<path d="${dc}" style="fill:none;stroke:var(--fg);stroke-width:1.8;stroke-linejoin:round"/>`;
    // navnene: JSa²k² til venstre for parabelen nær toppen, 2JS(1 − cos ka) til høyre for kurven
    const vP = 3.5;
    math(X(Math.sqrt(vP)) - 8, Y(vP) + 4, "JSa^2k^2", "var(--muted)", "end");
    const vC = 0.9;
    math(X(Math.acos(1 - vC / 2)) + 12, Y(vC) + 4, "2JS(1-\\cos ka)", "var(--fg)", "start");
    // k nå, med hjelpelinjer til aksene
    const dx = X(ka);
    const dy = Y(om);
    g += `<line x1="${P(dx)}" y1="${P(dy)}" x2="${P(dx)}" y2="${P(gBot)}" style="stroke:var(--fg);stroke-width:1;stroke-dasharray:2 4;opacity:0.5"/>`;
    g += `<line x1="${P(gx0)}" y1="${P(dy)}" x2="${P(dx)}" y2="${P(dy)}" style="stroke:var(--fg);stroke-width:1;stroke-dasharray:2 4;opacity:0.5"/>`;
    g += `<circle cx="${P(dx)}" cy="${P(dy)}" r="6" style="fill:var(--orange);stroke:var(--canvas-bg);stroke-width:2"/>`;

    const deg = Math.round((ka * 180) / PI);
    const look =
      n === 0
        ? "alle spinnene er vippet likt og står stille"
        : n === STEPS
          ? "naboene peker til hver sin side av kjeglene"
          : `hvert spinn er dreid ${deg}° lenger enn spinnet før`;
    const omS = n === 0 ? "0" : om < 0.995 ? fmt(om, 2) : fmt(om, 1);
    stage.innerHTML =
      `<svg width="100%" height="100%" viewBox="0 0 ${P(w)} ${P(h)}" role="img" ` +
      `aria-label="En kjede av 12 spinn, hvert vippet på en kjegle, sett fra siden og ovenfra, med ka = ${kaText(n)}: ${look}. Energien er ħω = ${omS} JS." ` +
      `style="display:block;user-select:none;-webkit-user-select:none">${g}</svg>`;
    dynEl = stage.querySelector("g[data-dyn]");
    dynEl.innerHTML = spins();
  }

  // ── animasjonen ──
  let raf = 0;
  let last = 0;
  let visible = false;
  function frame(now) {
    raf = 0;
    if (signal.aborted) return;
    const dt = Math.max(0, Math.min(0.05, (now - last) / 1000 || 0));
    last = now;
    const om = hw(kaOf(state.n));
    if (om > 0) {
      phase = (phase + SPEED * om * dt) % (2 * PI);
      if (dynEl) dynEl.innerHTML = spins();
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
