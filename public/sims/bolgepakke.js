/**
 * En bølgepakke på kjeden, for TFY4220, modulen «Gittersvingninger og fononer».
 *
 * Samme kjede som i «Bølger på kjeden», men nå med mange atomer i en ring og en bølgepakke i
 * stedet for én bølge: en sum av bølger med k nær den valgte k₀, hver med sin egen frekvens
 * ω(k) = 2√(C/M)|sin(ka/2)|. Øverst er utsvinget til hvert atom tegnet på tvers, som prikker,
 * og omhyllingen til pakken stiplet. Små trekanter over pakken merker toppene til bølgen; de går
 * med fasehastigheten ω/k. Den oransje ruten merker midten av pakken, der energien er; den går med
 * gruppehastigheten dω/dk. Nederst er dispersjonsrelasjonen i første sone, med k₀ som et merke
 * leseren drar. Den stiplede linja fra origo til merket har stigningen ω/k, og den oransje
 * tangenten har stigningen dω/dk.
 *
 * Utregningen er eksakt for den lineære kjeden: hver komponent går med sin egen ω(k), så pakken
 * flyter ut der ω(k) krummer. «Start på nytt» setter pakken tilbake til midten. Kurven gjennom prikkene
 * er den samme summen regnet mellom atomene, så toppene trekantene merker, er toppene i den kurven.
 * k₀ går fra −0,95π/a til 0,95π/a: helt på sonegrensen er pakken en stående bølge, og toppene i
 * kurven mellom atomene sier ikke lenger noe om hvordan atomene beveger seg.
 *
 * Kontrakt: default-eksporter init(api), api = { stage, controls, getSize, onResize, signal }.
 */

const HALO = "paint-order:stroke;stroke:var(--canvas-bg);stroke-width:4px;stroke-linejoin:round";
const P = (x) => x.toFixed(1);
const TXT = (size = "var(--text-xs)") => `font-family:var(--font-mono);font-size:${size};fill:var(--fg);${HALO}`;
const PI = Math.PI;
const W = (k) => 2 * Math.abs(Math.sin(k / 2));
const DW = (k) => Math.sign(k) * Math.cos(k / 2); // dω/dk for k ≠ 0
const SPEED = 7; // tidsenheter (1/√(C/M)) per sekund
const KLIM = 0.95 * PI; // k₀ stopper like før sonegrensen; der står pakken nesten stille

function kText(k) {
  const q = k / PI;
  if (Math.abs(q) < 1e-6) return "0";
  const r = Math.round(q * 100) / 100;
  const s = Math.abs(r - Math.round(r)) < 1e-6 ? String(Math.abs(Math.round(r))) : Math.abs(r).toFixed(2).replace(".", ",");
  return `${r < 0 ? "−" : ""}${s === "1" ? "" : s}π/a`;
}

export const usesMath = true;

export default function init({ stage, controls, getSize, onResize, signal, mathLabels }) {
  const state = { k0: 0.3 * PI };
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let playing = !reduceMotion;
  let t = 0; // i enheter av 1/√(C/M)
  let geo = null;
  let dragged = false;
  let comps = [];
  let N = 0;
  const SIG = 9; // bredden av pakken i atomavstander

  /** Komponentene i pakken: tillatte k = 2πj/N nær k₀ med gaussiske vekter. */
  function build(n) {
    N = n;
    comps = [];
    const sk = 1 / SIG;
    const j0 = Math.round((state.k0 * N) / (2 * PI));
    for (let j = j0 - 40; j <= j0 + 40; j++) {
      const k = (2 * PI * j) / N;
      const wgt = Math.exp(-((k - state.k0) ** 2) / (2 * sk * sk));
      if (wgt < 1e-3) continue;
      comps.push({ k, w: W(k), a: wgt });
    }
    const norm = comps.reduce((s, c) => s + c.a, 0);
    for (const c of comps) c.a /= norm;
  }

  // ── kontroller ──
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
  resetBtn.textContent = "Start på nytt";
  resetBtn.addEventListener("click", () => {
    t = 0;
    render();
  }, { signal });
  controls.append(playBtn, resetBtn);

  function render() {
    const { w, h } = getSize();
    if (w < 200 || h < 240) return;
    mathLabels.clear();
    // KaTeX-etiketter; y er grunnlinja til en SVG-tekst på samme sted, så midten ligger 4 px over.
    const math = (x, y, src, color, anchor = "middle", size = 12) => mathLabels.add(x, y - 4, src, { color, anchor, size, halo: true });
    const n = w < 480 ? 72 : 110;
    if (n !== N) build(n);
    const k0 = state.k0;
    const w0 = W(k0);
    const sp = (w - 32) / N;
    const XA = (x) => 16 + (x + 0.5) * sp;
    const c0 = N / 2; // midten av pakken ved t = 0

    // Utsvinget og omhyllingen: Z_n = Σ a e^{i(k(n − c0) − ωt)}.
    const re = new Float64Array(N);
    const ab = new Float64Array(N);
    for (let m = 0; m < N; m++) {
      let zr = 0;
      let zi = 0;
      for (const c of comps) {
        const ph = c.k * (m - c0) - c.w * t;
        zr += c.a * Math.cos(ph);
        zi += c.a * Math.sin(ph);
      }
      re[m] = zr;
      ab[m] = Math.hypot(zr, zi);
    }

    let g = "";
    const pTop = 26;
    const pAmp = Math.min(46, h * 0.13);
    const y1 = pTop + 14 + pAmp;
    g += `<line x1="${P(XA(-0.5))}" y1="${P(y1)}" x2="${P(XA(N - 0.5))}" y2="${P(y1)}" style="stroke:var(--border-strong);stroke-width:1"/>`;
    // Omhyllingen, stiplet over og under.
    for (const sgn of [1, -1]) {
      let d = "";
      for (let m = 0; m < N; m++) d += `${m ? "L" : "M"}${P(XA(m))} ${P(y1 - sgn * pAmp * ab[m])}`;
      g += `<path d="${d}" style="fill:none;stroke:var(--muted);stroke-width:1.2;stroke-dasharray:3 3"/>`;
    }
    {
      // Bølgen mellom atomene, med de samme komponentene: den glatte kurven gjennom prikkene.
      let d = "";
      const M4 = 4 * N;
      for (let i = 0; i <= M4; i++) {
        const x = -0.5 + (N * i) / M4;
        let zr = 0;
        for (const c of comps) zr += c.a * Math.cos(c.k * (x - c0) - c.w * t);
        d += `${i ? "L" : "M"}${P(XA(x))} ${P(y1 - pAmp * zr)}`;
      }
      g += `<path d="${d}" style="fill:none;stroke:var(--accent);stroke-width:1.4;stroke-linejoin:round;opacity:0.6"/>`;
    }
    for (let m = 0; m < N; m++) {
      g += `<circle cx="${P(XA(m))}" cy="${P(y1 - pAmp * re[m])}" r="${P(Math.min(2.6, sp * 0.42))}" style="fill:var(--accent)"/>`;
    }
    // Midten av pakken: der omhyllingen er størst (kontinuerlig, fra gruppehastigheten).
    const vg = k0 === 0 ? 1 : DW(k0);
    const wrap = (x) => ((x % N) + N) % N;
    const xcU = c0 + vg * t; // midten uten å bli brettet rundt ringen
    const xc = wrap(xcU);
    // Toppene: bølgen med k₀ har topper der k₀(x − c0) − ω₀t = 2πm.
    if (Math.abs(k0) > 1e-6) {
      const lam = (2 * PI) / Math.abs(k0);
      const first = c0 + (w0 * t) / k0;
      // Står toppene tettere enn 14 px, merkes bare hver andre (eller tredje …).
      const every = Math.max(1, Math.ceil(14 / (lam * sp)));
      const m0 = every * Math.round((xcU - first) / lam / every);
      for (let m = m0 - 12; m <= m0 + 12; m += every) {
        const dx = first + m * lam - xcU;
        if (Math.abs(dx) > 2.2 * SIG) continue;
        const x = wrap(xc + dx);
        const env = Math.exp(-(dx * dx) / (2 * SIG * SIG));
        const yy = pTop + 2;
        g += `<path d="M${P(XA(x))} ${P(yy + 8)}L${P(XA(x) - 5)} ${P(yy)}L${P(XA(x) + 5)} ${P(yy)}Z" style="fill:var(--fg);opacity:${(0.25 + 0.75 * env).toFixed(2)}"/>`;
      }
    }
    // Ruten for energien.
    const yd = y1 + pAmp + 14;
    g += `<path d="M${P(XA(xc))} ${P(yd - 7)}L${P(XA(xc) + 7)} ${P(yd)}L${P(XA(xc))} ${P(yd + 7)}L${P(XA(xc) - 7)} ${P(yd)}Z" style="fill:var(--orange);stroke:var(--canvas-bg);stroke-width:1.5"/>`;
    g += `<text x="${P(XA(-0.5))}" y="${P(pTop - 10)}" style="${TXT()};fill:var(--muted)">▼ topper</text>`;
    g += `<text x="${P(XA(N - 0.5))}" y="${P(pTop - 10)}" text-anchor="end" style="${TXT()};fill:var(--orange)">◆ energien</text>`;

    // ── dispersjonsrelasjonen i første sone ──
    const gTop = yd + 28;
    const gBot = h - 28;
    const gx0 = 24;
    const gx1 = w - 24;
    const X = (k) => gx0 + ((k + PI) / (2 * PI)) * (gx1 - gx0);
    const Y = (o) => gBot - (o / 2.3) * (gBot - gTop);
    geo = { gx0, gx1, gTop };
    g += `<rect x="${P(gx0)}" y="${P(gTop)}" width="${P(gx1 - gx0)}" height="${P(gBot - gTop)}" style="fill:var(--accent);fill-opacity:0.08"/>`;
    g += `<line x1="${P(gx0)}" y1="${P(gBot)}" x2="${P(gx1)}" y2="${P(gBot)}" style="stroke:var(--muted);stroke-width:1"/>`;
    g += `<line x1="${P(X(0))}" y1="${P(gTop)}" x2="${P(X(0))}" y2="${P(gBot)}" style="stroke:var(--muted);stroke-width:1"/>`;
    for (const m of [-1, -0.5, 0, 0.5, 1]) {
      const xk = X(m * PI);
      g += `<line x1="${P(xk)}" y1="${P(gBot)}" x2="${P(xk)}" y2="${P(gBot + 4)}" style="stroke:var(--muted);stroke-width:1"/>`;
      if (m === 0) g += `<text x="${P(xk)}" y="${P(gBot + 16)}" text-anchor="middle" style="${TXT()};fill:var(--muted)">0</text>`;
      else if (Math.abs(m) === 1) math(xk, gBot + 16, `${m < 0 ? "-" : ""}\\pi/a`, "var(--muted)", m === -1 ? "start" : "end");
    }
    math(X(0) + 6, gTop + 13, "\\omega", "var(--muted)", "start");
    let d = "";
    for (let i = 0; i <= 300; i++) {
      const k = -PI + (2 * PI * i) / 300;
      d += `${i ? "L" : "M"}${P(X(k))} ${P(Y(W(k)))}`;
    }
    // Linja fra origo (stigning ω/k) og tangenten (stigning dω/dk), klippet til grafen.
    const clipLine = (x0, y0, slope, color, dash, label, anchorAt) => {
      // Linja o = y0 + slope (k − x0), tegnet for k i sonen og 0 ≤ o ≤ 2,3.
      const pts = [];
      for (let i = 0; i <= 200; i++) {
        const k = -PI + (2 * PI * i) / 200;
        const o = y0 + slope * (k - x0);
        if (o >= 0 && o <= 2.3) pts.push([k, o]);
      }
      if (pts.length < 2) return "";
      const [ka, oa] = pts[0];
      const [kb, ob] = pts[pts.length - 1];
      let s = `<line x1="${P(X(ka))}" y1="${P(Y(oa))}" x2="${P(X(kb))}" y2="${P(Y(ob))}" style="stroke:${color};stroke-width:1.6${dash ? ";stroke-dasharray:5 4" : ""}"/>`;
      if (!label) return s;
      const [kl, ol] = anchorAt(pts);
      math(X(kl), Y(ol) - 6, label, color);
      return s;
    };
    if (Math.abs(k0) > 1e-6) {
      g += clipLine(0, 0, w0 / k0, "var(--muted)", true, "", () => [0, 0]);
      // ω/k under linja, 40 % av veien fra origo til merket, der det er tomt mellom linja og k-aksen.
      const kl = 0.4 * k0;
      math(X(kl) + (k0 > 0 ? 8 : -8), Y(0.4 * w0) + 15, "\\omega/k", "var(--muted)", k0 > 0 ? "start" : "end");
    }
    g += `<path d="${d}" style="fill:none;stroke:var(--fg);stroke-width:2"/>`;
    const tang = Math.abs(k0) < 1e-6 ? 1 : DW(k0);
    // Tangenten: et kort stykke på hver side av merket.
    const tl = 0.8;
    const kA = Math.max(-PI, k0 - tl);
    const kB = Math.min(PI, k0 + tl);
    g += `<line x1="${P(X(kA))}" y1="${P(Y(w0 + tang * (kA - k0)))}" x2="${P(X(kB))}" y2="${P(Y(w0 + tang * (kB - k0)))}" style="stroke:var(--orange);stroke-width:2.2"/>`;
    // dω/dk over tangenten, i den enden som ligger lengst fra origo, eller i den andre når tangenten er kuttet av sonegrensen.
    const outer = k0 > 0 ? kB : kA;
    const inner = k0 > 0 ? kA : kB;
    const tx = Math.abs(outer - k0) >= 0.5 ? outer : inner;
    const ta = X(tx) > gx1 - 30 ? "end" : X(tx) < gx0 + 30 ? "start" : "middle";
    math(X(tx), Y(w0 + tang * (tx - k0)) - 8, "\\mathrm d\\omega/\\mathrm dk", "var(--orange)", ta);
    g += `<circle cx="${P(X(k0))}" cy="${P(Y(w0))}" r="7.5" style="fill:var(--accent);stroke:var(--canvas-bg);stroke-width:2"/>`;
    if (!dragged) g += `<text x="${P(gx1 - 4)}" y="${P(gTop + 13)}" text-anchor="end" style="${TXT()};fill:var(--muted)">dra merket</text>`;
    g += `<rect x="0" y="${P(gTop - 10)}" width="${P(w)}" height="${P(h - gTop + 10)}" style="fill:transparent;cursor:ew-resize;touch-action:pan-y"/>`;

    stage.innerHTML =
      `<svg width="100%" height="100%" viewBox="0 0 ${P(w)} ${P(h)}" role="img" ` +
      `aria-label="Bølgepakke med k₀ = ${kText(k0)}. Gruppehastigheten er ${(vg).toFixed(2).replace(".", ",")} ganger lydhastigheten." ` +
      `style="display:block;user-select:none;-webkit-user-select:none;touch-action:pan-y">${g}</svg>`;
  }

  // ── dra merket ──
  stage.tabIndex = 0;
  stage.setAttribute("aria-label", "Bølgepakke på kjeden. Piltastene endrer k₀.");
  let drag = null;
  function setK(k) {
    k = Math.max(-KLIM, Math.min(KLIM, k));
    if (Math.abs(k) < 0.08 * PI) k = Math.sign(k || 1) * 0.08 * PI; // en pakke trenger noen topper
    dragged = true;
    if (k !== state.k0) {
      state.k0 = k;
      build(N);
      t = 0;
    }
    render();
  }
  function moveTo(clientX) {
    if (!geo) return;
    const rect = stage.getBoundingClientRect();
    setK(-PI + ((clientX - rect.left - geo.gx0) / (geo.gx1 - geo.gx0)) * 2 * PI);
  }
  stage.addEventListener("pointerdown", (e) => {
    if (!geo) return;
    const rect = stage.getBoundingClientRect();
    if (e.clientY - rect.top < geo.gTop - 10) return;
    drag = e.pointerId;
    stage.setPointerCapture?.(e.pointerId);
    moveTo(e.clientX);
  }, { signal });
  stage.addEventListener("pointermove", (e) => {
    if (drag !== e.pointerId) return;
    e.preventDefault();
    moveTo(e.clientX);
  }, { signal });
  const end = (e) => {
    if (drag !== e.pointerId) return;
    drag = null;
    stage.releasePointerCapture?.(e.pointerId);
  };
  stage.addEventListener("pointerup", end, { signal });
  stage.addEventListener("pointercancel", end, { signal });
  stage.addEventListener("keydown", (e) => {
    const step = 0.05 * PI;
    if (e.key === "ArrowRight" || e.key === "ArrowUp") setK(state.k0 + step);
    else if (e.key === "ArrowLeft" || e.key === "ArrowDown") setK(state.k0 - step);
    else return;
    e.preventDefault();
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
    t += dt * SPEED;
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
