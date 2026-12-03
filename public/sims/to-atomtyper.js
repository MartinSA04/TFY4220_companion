/**
 * Kjeden med to atomtyper, for TFY4220, modulen «Gittersvingninger og fononer».
 *
 * Kjeden har annethvert tungt atom (masse M₁, stort, aksentfarge, «−») og lett atom (M₂, lite,
 * oransje, «+»), med samme fjær C mellom alle naboer. a er avstanden mellom to like atomer, så en
 * celle har ett atom av hver. Leseren velger k og gren ved å dra langs en av de to grenene
 * nederst, og masseforholdet M₁/M₂ med glidebryteren.
 *
 * Øverst er utsvingene tegnet på tvers: aksentprikker for de tunge atomene, oransje for de lette,
 * hver serie bundet sammen av en tynn linje. I midten svinger kjeden langs seg selv, og en liten
 * strek under hver celle (et tungt atom og det lette til høyre for det) står på
 * massesenteret til cellen. Nederst er dispersjonsrelasjonen for k fra 0 til π/a: den akustiske
 * grenen under, den optiske over og gapet mellom √(2C/M₁) og √(2C/M₂) tonet.
 *
 * Svingemønsteret er løsningen av de to bevegelsesligningene: (u, v) er nullvektoren til
 * matrisen [[2C − M₁ω², −C(1 + e^{−ika})], [−C(1 + e^{ika}), 2C − M₂ω²]], så forholdet v/u er
 * komplekst og gir både amplitude og faseforskyvning.
 *
 * Kontrakt: default-eksporter init(api), api = { stage, controls, getSize, onResize, signal }.
 */

const HALO = "paint-order:stroke;stroke:var(--canvas-bg);stroke-width:4px;stroke-linejoin:round";
const P = (x) => x.toFixed(1);
const TXT = (size = "var(--text-xs)") => `font-family:var(--font-mono);font-size:${size};fill:var(--fg);${HALO}`;
const PI = Math.PI;
const HEAVY = "var(--accent)";
const LIGHT = "var(--orange)";

/** ω² for begge grenene, med C = 1, M₂ = 1 og M₁ = m. k i enheter av 1/a. */
function omega2(k, m) {
  const s = 1 + 1 / m; // (M₁ + M₂)/(M₁M₂)
  const disc = Math.sqrt(Math.max(0, s * s - (4 / m) * Math.sin(k / 2) ** 2));
  return { ak: Math.max(0, s - disc), op: s + disc };
}

/** Amplitudene (u, v) som komplekse tall [re, im], normert så den største er 1. */
function mode(k, m, w2, br) {
  // Rad 1: (2 − mω²) u = (1 + e^{−ik}) v  ⇒  (u, v) ∝ (1 + e^{−ik}, 2 − mω²)
  const r1 = [[1 + Math.cos(k), -Math.sin(k)], [2 - m * w2, 0]];
  // Rad 2: (2 − ω²) v = (1 + e^{ik}) u  ⇒  (u, v) ∝ (2 − ω², 1 + e^{ik})
  const r2 = [[2 - w2, 0], [1 + Math.cos(k), Math.sin(k)]];
  const nrm = (r) => Math.hypot(...r[0], ...r[1]);
  const r = nrm(r1) >= nrm(r2) ? r1 : r2;
  const big = Math.max(Math.hypot(...r[0]), Math.hypot(...r[1]));
  // M₁ = M₂ på sonegrensen: grenene møtes, og hvert undergitter kan svinge alene.
  if (big < 1e-6) return br === "ak" ? [[1, 0], [0, 0]] : [[0, 0], [1, 0]];
  return [[r[0][0] / big, r[0][1] / big], [r[1][0] / big, r[1][1] / big]];
}

export const usesMath = true;

export default function init({ stage, controls, getSize, onResize, signal, mathLabels, tex }) {
  const state = { k: 0.4 * PI, branch: "ak", m: 2 };
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let playing = !reduceMotion;
  let t = 0;
  let geo = null;
  let dragged = false;

  // ── kontroller ──
  const label = document.createElement("label");
  const name = document.createElement("span");
  name.innerHTML = tex("M_1/M_2");
  label.append(name, " ");
  const out = document.createElement("output");
  const input = document.createElement("input");
  input.type = "range";
  input.min = "1";
  input.max = "4";
  input.step = "0.1";
  input.value = String(state.m);
  input.setAttribute("aria-label", "Masseforholdet M₁/M₂");
  label.append(out, input);
  const syncM = () => (out.textContent = state.m.toFixed(1).replace(".", ","));
  syncM();
  input.addEventListener("input", () => {
    state.m = Number(input.value);
    syncM();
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

  function zig(x0, x1, y, n, amp) {
    const L = x1 - x0;
    const e = Math.min(3, L * 0.15);
    let d = `M${P(x0)} ${P(y)}L${P(x0 + e)} ${P(y)}`;
    const zl = L - 2 * e;
    for (let i = 0; i < n; i++) {
      d += `L${P(x0 + e + zl * ((i + 0.25) / n))} ${P(y - amp)}L${P(x0 + e + zl * ((i + 0.75) / n))} ${P(y + amp)}`;
    }
    return d + `L${P(x1 - e)} ${P(y)}L${P(x1)} ${P(y)}`;
  }

  function render() {
    const { w, h } = getSize();
    if (w < 200 || h < 300) return;
    mathLabels.clear();
    // KaTeX-etiketter; y er grunnlinja til en SVG-tekst på samme sted, så midten ligger 4 px over.
    const math = (x, y, src, color, anchor = "middle", size = 12, valign = "middle") =>
      mathLabels.add(x, valign === "middle" ? y - 4 : y, src, { color, anchor, valign, size, halo: true });
    const { k, m } = state;
    const w2 = omega2(k, m)[state.branch];
    const om = Math.sqrt(w2);
    const [U, V] = mode(k, m, w2, state.branch);
    const phase = om * 2.5 * t;
    // Re[A e^{i(kn − ωt)}] for kompleks A = [re, im].
    const disp = (A, n) => A[0] * Math.cos(k * n - phase) - A[1] * Math.sin(k * n - phase);

    const NC = w < 480 ? 5 : 8; // antall celler
    const cell = Math.min(96, (w - 36) / NC);
    const x0 = (w - cell * NC) / 2 + cell * 0.25; // likevektsplassen til det første tunge atomet
    const XH = (n) => x0 + n * cell;
    const XL = (n) => x0 + (n + 0.5) * cell;
    let g = "";

    // ── utsvingene på tvers ──
    const pTop = 12;
    const pAmp = Math.min(28, h * 0.065);
    const y1 = pTop + 14 + pAmp;
    g += `<line x1="${P(XH(-0.25))}" y1="${P(y1)}" x2="${P(XH(NC - 0.25))}" y2="${P(y1)}" style="stroke:var(--border-strong);stroke-width:1"/>`;
    for (const [A, X, col] of [[U, XH, HEAVY], [V, XL, LIGHT]]) {
      let d = "";
      for (let n = 0; n < NC; n++) d += `${n ? "L" : "M"}${P(X(n))} ${P(y1 - pAmp * disp(A, n))}`;
      g += `<path d="${d}" style="fill:none;stroke:${col};stroke-width:1.4;opacity:0.6"/>`;
      for (let n = 0; n < NC; n++) {
        g += `<circle cx="${P(X(n))}" cy="${P(y1 - pAmp * disp(A, n))}" r="${X === XH ? 4.2 : 3.2}" style="fill:${col}"/>`;
      }
    }
    g += `<text x="${P(XH(-0.25))}" y="${P(pTop + 2)}" style="${TXT()};fill:var(--muted)">utsvingene</text>`;

    // ── kjeden ──
    const yc = y1 + pAmp + 30;
    const rH = Math.min(12, cell * 0.17);
    const rL = rH * Math.cbrt(1 / m); // like store atomer når massene er like
    const A2 = cell * 0.13;
    const atoms = []; // i rekkefølge langs kjeden, med én ekstra i hver ende
    for (let n = -1; n <= NC; n++) {
      atoms.push({ x: XH(n) + A2 * disp(U, n), r: rH, heavy: true, n });
      atoms.push({ x: XL(n) + A2 * disp(V, n), r: rL, heavy: false, n });
    }
    for (let i = 0; i < atoms.length - 1; i++) {
      const a = atoms[i];
      const b = atoms[i + 1];
      const xa = Math.max(a.x + a.r, 4);
      const xb = Math.min(b.x - b.r, w - 4);
      if (xb - xa < 5) continue;
      const fade = a.n < 0 || b.n >= NC;
      g += `<path d="${zig(xa, xb, yc, 3, Math.min(4.5, cell * 0.05))}" style="fill:none;stroke:var(--muted);stroke-width:1.2;stroke-linejoin:round${fade ? ";opacity:0.35" : ""}"/>`;
    }
    for (const a of atoms) {
      if (a.n < 0 || a.n >= NC) continue;
      const col = a.heavy ? HEAVY : LIGHT;
      g += `<circle cx="${P(a.x)}" cy="${P(yc)}" r="${P(a.r)}" style="fill:${col};stroke:var(--canvas-bg);stroke-width:1.2"/>`;
      g += `<text x="${P(a.x)}" y="${P(yc + (a.heavy ? 4 : 3.5))}" text-anchor="middle" style="font-family:var(--font-mono);font-size:${a.r > 9 ? "var(--text-sm)" : "var(--text-xs)"};font-weight:700;fill:var(--canvas-bg)">${a.heavy ? "−" : "+"}</text>`;
    }
    // Massesenteret i hver celle.
    const ym = yc + rH + 7;
    for (let n = 0; n < NC; n++) {
      const xh = atoms[2 * (n + 1)].x;
      const xl = atoms[2 * (n + 1) + 1].x;
      const xcm = (m * xh + xl) / (m + 1);
      g += `<line x1="${P(xcm)}" y1="${P(ym)}" x2="${P(xcm)}" y2="${P(ym + 9)}" style="stroke:var(--fg);stroke-width:2.4;stroke-linecap:round"/>`;
    }
    // a og navn.
    const ya = ym + 22;
    const na = Math.max(0, Math.floor(NC / 2) - 1);
    g += `<line x1="${P(XH(na))}" y1="${P(ya)}" x2="${P(XH(na + 1))}" y2="${P(ya)}" style="stroke:var(--muted);stroke-width:1"/>`;
    for (const n of [na, na + 1]) g += `<line x1="${P(XH(n))}" y1="${P(ya - 3)}" x2="${P(XH(n))}" y2="${P(ya + 3)}" style="stroke:var(--muted);stroke-width:1"/>`;
    math(XH(na + 0.5), ya + 13, "a", "var(--muted)");
    // Navnene på atomtypene: prikken i SVG, massen i KaTeX rett etter.
    {
      const xR = XH(NC - 0.25);
      const wM = mathLabels.width("M_2", 12);
      for (const [xe, src, col] of [[xR - 56, "M_1", HEAVY], [xR, "M_2", LIGHT]]) {
        math(xe, pTop + 2, src, col, "end");
        g += `<text x="${P(xe - wM - 4)}" y="${P(pTop + 2)}" text-anchor="end" style="${TXT()};fill:${col}">●</text>`;
      }
    }
    g += `<text x="${P(XH(NC - 0.25))}" y="${P(ya + 13)}" text-anchor="end" style="${TXT()};fill:var(--fg)">▮ massesenter</text>`;

    // ── dispersjonsrelasjonen, k fra 0 til π/a ──
    const gTop = ya + 30;
    const gBot = h - 28;
    const gx0 = 24;
    const gx1 = w - 20;
    const top = Math.sqrt(omega2(0, 1).op) * 1.08; // 2·1,08: plass over den høyeste toppen
    const X = (kk) => gx0 + (kk / PI) * (gx1 - gx0);
    const Y = (o) => gBot - (o / top) * (gBot - gTop);
    geo = { X, Y, gx0, gx1, gTop, gBot };
    // Gapet.
    const wA = Math.sqrt(omega2(PI, m).ak);
    const wO = Math.sqrt(omega2(PI, m).op);
    if (wO - wA > 1e-3) {
      g += `<rect x="${P(gx0)}" y="${P(Y(wO))}" width="${P(gx1 - gx0)}" height="${P(Y(wA) - Y(wO))}" style="fill:var(--muted);fill-opacity:0.16"/>`;
      if (Y(wA) - Y(wO) > 14) g += `<text x="${P((gx0 + gx1) / 2)}" y="${P((Y(wA) + Y(wO)) / 2 + 4)}" text-anchor="middle" style="${TXT()};fill:var(--muted)">gap</text>`;
    }
    g += `<line x1="${P(gx0)}" y1="${P(gBot)}" x2="${P(gx1)}" y2="${P(gBot)}" style="stroke:var(--muted);stroke-width:1"/>`;
    g += `<line x1="${P(gx0)}" y1="${P(gTop)}" x2="${P(gx0)}" y2="${P(gBot)}" style="stroke:var(--muted);stroke-width:1"/>`;
    g += `<text x="${P(gx0)}" y="${P(gBot + 16)}" text-anchor="middle" style="${TXT()};fill:var(--muted)">0</text>`;
    math(gx1, gBot + 16, "\\pi/a", "var(--muted)", "end");
    math((gx0 + gx1) / 2, gBot + 16, "k", "var(--muted)");
    math(gx0 + 6, gTop + 10, "\\omega", "var(--muted)", "start");
    for (const br of ["ak", "op"]) {
      let d = "";
      for (let i = 0; i <= 200; i++) {
        const kk = (PI * i) / 200;
        d += `${i ? "L" : "M"}${P(X(kk))} ${P(Y(Math.sqrt(omega2(kk, m)[br])))}`;
      }
      const on = br === state.branch;
      g += `<path d="${d}" style="fill:none;stroke:var(--fg);stroke-width:${on ? 2.4 : 1.8};opacity:${on ? 1 : 0.7}"/>`;
    }
    // Navn og grenseverdier.
    const wO0 = Math.sqrt(omega2(0, m).op);
    // «optisk» over grenen, eller under den når grenen går helt opp mot ω-merket.
    const yOpt = Y(wO0) - 7 < gTop + 24 ? Y(Math.sqrt(omega2(0.1 * PI, m).op)) + 18 : Y(wO0) - 7;
    g += `<text x="${P(X(0.1 * PI))}" y="${P(yOpt)}" style="${TXT()}">optisk</text>`;
    g += `<text x="${P(X(0.42 * PI) + 8)}" y="${P(Y(Math.sqrt(omega2(0.42 * PI, m).ak)) + 4)}" style="${TXT()}">akustisk</text>`;
    // Grenseverdiene ved ω-aksen: nær π/a går grenene langs kantene av gapet. Den nederste står
    // under gapet, der den akustiske grenen er lav. Den øverste står inne i gapet når det er
    // plass, ellers over det: et smalt gap betyr at den optiske grenen starter høyt over.
    const gapH = Y(wA) - Y(wO);
    if (gapH >= 26) math(gx0 + 8, Y(wO) + 3, "\\sqrt{2C/M_2}", "var(--muted)", "start", 12, "top");
    else math(gx0 + 8, Y(wO) - 3, "\\sqrt{2C/M_2}", "var(--muted)", "start", 12, "bottom");
    if (gapH > 16) math(gx0 + 8, Y(wA) + 3, "\\sqrt{2C/M_1}", "var(--muted)", "start", 12, "top");
    // Merket.
    g += `<circle cx="${P(X(k))}" cy="${P(Y(om))}" r="7.5" style="fill:var(--fg);stroke:var(--canvas-bg);stroke-width:2"/>`;
    if (!dragged) g += `<text x="${P(gx1 - 4)}" y="${P(gTop + 10)}" text-anchor="end" style="${TXT()};fill:var(--muted)">dra langs en gren</text>`;
    g += `<rect x="0" y="${P(gTop - 12)}" width="${P(w)}" height="${P(h - gTop + 12)}" style="fill:transparent;cursor:pointer;touch-action:pan-y"/>`;

    const name = state.branch === "ak" ? "akustisk" : "optisk";
    stage.innerHTML =
      `<svg width="100%" height="100%" viewBox="0 0 ${P(w)} ${P(h)}" role="img" ` +
      `aria-label="Kjede med to atomtyper, M₁/M₂ = ${state.m.toFixed(1)}, ${name} gren ved k = ${(k / PI).toFixed(2)} π/a." ` +
      `style="display:block;user-select:none;-webkit-user-select:none;touch-action:pan-y">${g}</svg>`;
  }

  // ── dra langs en gren ──
  stage.tabIndex = 0;
  stage.setAttribute("aria-label", "Kjede med to atomtyper. Piltastene endrer k, opp og ned bytter gren.");
  let drag = null;
  function moveTo(clientX, clientY, pick) {
    if (!geo) return;
    const rect = stage.getBoundingClientRect();
    let k = ((clientX - rect.left - geo.gx0) / (geo.gx1 - geo.gx0)) * PI;
    k = Math.max(0, Math.min(PI, k));
    if (k < 0.03 * PI) k = 0;
    if (k > 0.97 * PI) k = PI;
    if (pick) {
      const y = clientY - rect.top;
      const o = omega2(k, state.m);
      const da = Math.abs(y - geo.Y(Math.sqrt(o.ak)));
      const dp = Math.abs(y - geo.Y(Math.sqrt(o.op)));
      state.branch = da <= dp ? "ak" : "op";
    }
    state.k = k;
    dragged = true;
    render();
  }
  stage.addEventListener("pointerdown", (e) => {
    if (!geo) return;
    const rect = stage.getBoundingClientRect();
    if (e.clientY - rect.top < geo.gTop - 12) return;
    drag = e.pointerId;
    stage.setPointerCapture?.(e.pointerId);
    moveTo(e.clientX, e.clientY, true);
  }, { signal });
  stage.addEventListener("pointermove", (e) => {
    if (drag !== e.pointerId) return;
    e.preventDefault();
    moveTo(e.clientX, e.clientY, false);
  }, { signal });
  const end = (e) => {
    if (drag !== e.pointerId) return;
    drag = null;
    stage.releasePointerCapture?.(e.pointerId);
  };
  stage.addEventListener("pointerup", end, { signal });
  stage.addEventListener("pointercancel", end, { signal });
  stage.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") state.k = Math.min(PI, state.k + 0.05 * PI);
    else if (e.key === "ArrowLeft") state.k = Math.max(0, state.k - 0.05 * PI);
    else if (e.key === "ArrowUp") state.branch = "op";
    else if (e.key === "ArrowDown") state.branch = "ak";
    else return;
    e.preventDefault();
    dragged = true;
    render();
  }, { signal });

  // ── animasjonen ──
  let raf = 0;
  let last = 0;
  let visible = false;
  function frame(now) {
    raf = 0;
    if (signal.aborted) return;
    const dt = Math.max(0, Math.min(0.05, (now - last) / 1000 || 0));
    last = now;
    t += dt;
    render();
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
