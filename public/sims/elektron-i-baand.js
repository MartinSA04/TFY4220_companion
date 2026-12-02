/**
 * Et elektron i et bånd, for TFY4220, modulen «Halvledere».
 *
 * Ett bånd ε(k) = (W/2)(1 − cos ka) i en endimensjonal krystall med a = 4 Å, med båndbredden W = 4 eV (bredt) eller
 * 1 eV (smalt). Elektronet er en bølgepakke med bølgevektor k. En kraft F endrer k med ħ dk/dt = F, og pakken
 * beveger seg med farten v = (1/ħ) dε/dk. Den effektive massen er m* = ħ²/(d²ε/dk²) = 0,95 m/(W cos ka) med W i eV:
 * 0,24 m i bunnen av det brede båndet og 0,95 m i bunnen av det smale, uendelig der båndet skifter krumning
 * (ka = ±π/2) og negativ nær toppen.
 *
 * Til venstre (øverst på smal scene): båndet ε(k) med elektronet som en prikk som kan dras, og under det m*(k)/m
 * med samme k-akse. Til høyre (nederst): krystallen, en rad med ioner, og elektronet som beveger seg langs den med
 * farten v, med et spor av prikker tegnet med like lange tidsmellomrom. Et trykk på «Skyv» virker med kraften F
 * i 0,4 s og flytter k med 0,1 π/a. Farten i krystallen er skalert likt for begge båndene; ingen kollisjoner.
 *
 * Laget for PC: fra 600 px bredde står båndet og krystallen side om side i høyden fra <Simulation height>.
 * Smalere scener stabler dem og setter scenen til STACK_H.
 *
 * Kontrakt: default-eksporter init(api), api = { stage, controls, getSize, onResize, signal }.
 */
import { choiceRow, fmt } from "./_controls.js";

const HB2M = 7.62; // ħ²/m i eV Å²
const A_LAT = 4; // Å
const KB = Math.PI / A_LAT;
const PUSH_T = 0.4; // s per trykk
const PUSH_DK = 0.1 * KB; // k-endring per trykk
const PX_PER_VMAX = 95; // px/s i krystallen når v er størst i det brede båndet
const WIDE = 600;
const STACK_H = 620;
const N_ION = 13;
const M_LIM = 2.2; // m*/m-aksen går fra −M_LIM til M_LIM

const HALO = "paint-order:stroke;stroke:var(--canvas-bg);stroke-width:4px;stroke-linejoin:round";
const P = (x) => x.toFixed(1);
const TXT = (fill = "var(--fg)") => `font-family:var(--font-mono);font-size:var(--text-xs);fill:${fill};${HALO}`;
const SUB = (s) => `<tspan baseline-shift="sub" font-size="75%">${s}</tspan>`;

const BANDS = { bredt: 4, smalt: 1 };
const eps = (k, W) => (W / 2) * (1 - Math.cos(k * A_LAT));
const velRel = (k, W) => (W / 4) * Math.sin(k * A_LAT); // v relativt til v_max i det brede båndet
const mStar = (k, W) => (2 * HB2M) / (W * A_LAT * A_LAT * Math.cos(k * A_LAT)); // m*/m
const wrapK = (k) => {
  let q = (k + KB) % (2 * KB);
  if (q < 0) q += 2 * KB;
  return q - KB;
};

export default function init({ stage, controls, getSize, onResize, signal }) {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const state = { band: "bredt", k: 0, x: 0.2, push: 0, pushDir: 0 };
  let playing = !reduceMotion;
  let dragged = false;
  let t = 0;
  let trail = []; // [t, x] med x i andeler av krystallens lengde
  let lastTrail = -1;

  // ── kontroller ──
  const band = choiceRow({
    ariaLabel: "Båndbredden",
    label: "Båndet",
    items: [{ value: "bredt", label: "Bredt" }, { value: "smalt", label: "Smalt" }],
    onPick: (v) => {
      state.band = v;
      band.sync(v);
      render();
    },
    signal,
  });
  band.sync(state.band);
  band.el.style.flexBasis = "auto";

  const mkBtn = (text, aria, onClick) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "sim-btn";
    b.textContent = text;
    b.setAttribute("aria-label", aria);
    b.addEventListener("click", onClick, { signal });
    return b;
  };
  const push = (dir) => {
    if (playing) {
      state.push = PUSH_T;
      state.pushDir = dir;
      start();
    } else {
      // uten animasjon: hele støtet med én gang
      state.k = wrapK(state.k + dir * PUSH_DK);
      render();
    }
  };
  const leftBtn = mkBtn("← Skyv", "Skyv elektronet mot venstre", () => push(-1));
  const rightBtn = mkBtn("Skyv →", "Skyv elektronet mot høyre", () => push(1));
  const resetBtn = mkBtn("Til bunnen", "Sett elektronet i ro i bunnen av båndet", () => {
    state.k = 0;
    state.push = 0;
    state.x = 0.2;
    trail = [];
    render();
  });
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
  controls.append(band.el, leftBtn, rightBtn, resetBtn, playBtn);

  let geo = null;

  function step(dt) {
    const W = BANDS[state.band];
    if (state.push > 0) {
      const d = Math.min(dt, state.push);
      state.k = wrapK(state.k + state.pushDir * (PUSH_DK / PUSH_T) * d);
      state.push -= d;
    }
    const v = velRel(state.k, W); // andel av v_max
    // krystallens lengde i px er ukjent her; flytt i andeler, skalert i render
    state.x += (v * PX_PER_VMAX * dt) / (geo ? geo.cLen : 300);
    state.x -= Math.floor(state.x);
    t += dt;
    if (t - lastTrail >= 0.25) {
      trail.push([t, state.x]);
      lastTrail = t;
    }
    while (trail.length && t - trail[0][0] > 3.0) trail.shift();
  }

  function render() {
    const { w, h: hDesk } = getSize();
    const wide = w >= WIDE;
    const h = wide ? hDesk : STACK_H;
    if (stage.style.height !== `${h}px`) stage.style.height = stage.style.minHeight = `${h}px`;
    if (w < 200 || h < 300) return;
    const W = BANDS[state.band];
    let g = "";

    // ── oppsett ──
    let bx0, bx1, eTop, eBot, mTop, mBot, cx0, cx1, cy;
    if (wide) {
      bx0 = 58;
      bx1 = Math.round(w * 0.56);
      eTop = 22;
      eBot = Math.round(h * 0.5);
      mTop = eBot + 34;
      mBot = h - 34;
      cx0 = bx1 + 36;
      cx1 = w - 14;
      cy = Math.round(h * 0.5);
    } else {
      bx0 = 52;
      bx1 = w - 14;
      eTop = 22;
      eBot = 220;
      mTop = 256;
      mBot = 410;
      cx0 = 14;
      cx1 = w - 14;
      cy = 520;
    }
    const KX = (k) => bx0 + ((k + KB) / (2 * KB)) * (bx1 - bx0);
    const E_MAX = 4.3;
    const EY = (e) => eBot - (e / E_MAX) * (eBot - eTop);
    const MY = (m) => (mTop + mBot) / 2 - (m / M_LIM) * ((mBot - mTop) / 2);

    // akser for ε(k)
    g += `<line x1="${P(bx0)}" y1="${P(eBot)}" x2="${P(bx1)}" y2="${P(eBot)}" style="stroke:var(--border-strong);stroke-width:1"/>`;
    g += `<line x1="${P(bx0)}" y1="${P(eTop)}" x2="${P(bx0)}" y2="${P(eBot)}" style="stroke:var(--border-strong);stroke-width:1"/>`;
    for (let e = 0; e <= 4; e += 1) {
      g += `<line x1="${P(bx0 - 4)}" y1="${P(EY(e))}" x2="${P(bx0)}" y2="${P(EY(e))}" style="stroke:var(--border-strong);stroke-width:1"/>`;
      g += `<text x="${P(bx0 - 7)}" y="${P(EY(e) + 4)}" text-anchor="end" style="${TXT("var(--muted)")}">${e}</text>`;
    }
    g += `<text x="${P(bx0 - 7)}" y="${P(eTop - 8)}" text-anchor="end" style="${TXT("var(--muted)")}">ε (eV)</text>`;
    // akser for m*(k)
    const y0 = MY(0);
    g += `<line x1="${P(bx0)}" y1="${P(y0)}" x2="${P(bx1)}" y2="${P(y0)}" style="stroke:var(--border-strong);stroke-width:1"/>`;
    g += `<line x1="${P(bx0)}" y1="${P(mTop)}" x2="${P(bx0)}" y2="${P(mBot)}" style="stroke:var(--border-strong);stroke-width:1"/>`;
    for (const m of [-2, -1, 1, 2]) {
      g += `<line x1="${P(bx0 - 4)}" y1="${P(MY(m))}" x2="${P(bx0)}" y2="${P(MY(m))}" style="stroke:var(--border-strong);stroke-width:1"/>`;
      g += `<text x="${P(bx0 - 7)}" y="${P(MY(m) + 4)}" text-anchor="end" style="${TXT("var(--muted)")}">${m < 0 ? "−" + -m : m}</text>`;
    }
    g += `<text x="${P(bx0 - 7)}" y="${P(y0 + 4)}" text-anchor="end" style="${TXT("var(--muted)")}">0</text>`;
    g += `<text x="${P(bx0 - 7)}" y="${P(mTop - 8)}" text-anchor="end" style="${TXT("var(--muted)")}">m*/m</text>`;
    // k-merker på begge
    for (const [q, tx] of [[-1, "−π/a"], [-0.5, "−π/2a"], [0, "0"], [0.5, "π/2a"], [1, "π/a"]]) {
      const x = KX(q * KB);
      g += `<line x1="${P(x)}" y1="${P(eBot)}" x2="${P(x)}" y2="${P(eBot + 4)}" style="stroke:var(--border-strong);stroke-width:1"/>`;
      if (Math.abs(q) === 1 || q === 0) g += `<text x="${P(x)}" y="${P(eBot + 16)}" text-anchor="middle" style="${TXT("var(--muted)")}">${tx}</text>`;
      if (Math.abs(q) === 0.5) {
        // der båndet skifter krumning er m* uendelig
        g += `<line x1="${P(x)}" y1="${P(mTop)}" x2="${P(x)}" y2="${P(mBot)}" style="stroke:var(--border);stroke-width:1;stroke-dasharray:3 4"/>`;
        g += `<line x1="${P(x)}" y1="${P(eTop + 10)}" x2="${P(x)}" y2="${P(eBot)}" style="stroke:var(--border);stroke-width:1;stroke-dasharray:3 4"/>`;
      }
      if (Math.abs(q) === 1 || q === 0) g += `<text x="${P(x)}" y="${P(mBot + 16)}" text-anchor="middle" style="${TXT("var(--muted)")}">${tx}</text>`;
    }
    g += `<text x="${P(bx1)}" y="${P(mBot + 30)}" text-anchor="end" style="${TXT("var(--muted)")}">k</text>`;

    // båndet, det andre båndet svakt
    for (const [name, Wb] of Object.entries(BANDS)) {
      let pb = "";
      for (let i = 0; i <= 240; i++) {
        const k = -KB + (2 * KB * i) / 240;
        pb += `${i ? "L" : "M"}${P(KX(k))} ${P(EY(eps(k, Wb)))}`;
      }
      const on = name === state.band;
      g += `<path d="${pb}" style="fill:none;stroke:${on ? "var(--fg)" : "var(--muted)"};stroke-width:${on ? 1.8 : 1};stroke-opacity:${on ? 1 : 0.45}"/>`;
    }
    // m*(k) for det valgte båndet, brutt ved asymptotene
    let pm = "";
    let pen = false;
    for (let i = 0; i <= 480; i++) {
      const k = -KB + (2 * KB * i) / 480;
      const m = mStar(k, W);
      if (!Number.isFinite(m) || Math.abs(m) > M_LIM * 1.05) {
        pen = false;
        continue;
      }
      pm += `${pen ? "L" : "M"}${P(KX(k))} ${P(MY(m))}`;
      pen = true;
    }
    g += `<path d="${pm}" style="fill:none;stroke:var(--fg);stroke-width:1.8"/>`;

    // elektronet på båndet, med tangenten (farten)
    const xd = KX(state.k);
    const yd = EY(eps(state.k, W));
    const slope = ((W / 2) * A_LAT * Math.sin(state.k * A_LAT)); // dε/dk i eV Å
    const dxPx = 34;
    const dk = (dxPx / (bx1 - bx0)) * 2 * KB;
    const dyPx = (slope * dk / E_MAX) * (eBot - eTop);
    g += `<clipPath id="eib-clip"><rect x="${P(bx0)}" y="${P(eTop)}" width="${P(bx1 - bx0)}" height="${P(eBot - eTop)}"/></clipPath>`;
    g += `<line x1="${P(xd - dxPx)}" y1="${P(yd + dyPx)}" x2="${P(xd + dxPx)}" y2="${P(yd - dyPx)}" clip-path="url(#eib-clip)" style="stroke:var(--accent);stroke-width:1.4;stroke-dasharray:4 3"/>`;
    g += `<circle cx="${P(xd)}" cy="${P(yd)}" r="11" style="fill:var(--accent);fill-opacity:0.18"/>`;
    g += `<circle cx="${P(xd)}" cy="${P(yd)}" r="6.5" style="fill:var(--accent);stroke:var(--canvas-bg);stroke-width:2;cursor:grab"/>`;
    if (!dragged) g += `<text x="${P(xd)}" y="${P(yd - 16)}" text-anchor="middle" style="${TXT("var(--accent)")}">dra</text>`;
    // samme k på m*-grafen
    const mNow = mStar(state.k, W);
    const xm = xd;
    let mLab;
    if (!Number.isFinite(mNow) || Math.abs(mNow) > M_LIM) {
      const yEdge = mNow > 0 ? mTop + 6 : mBot - 6;
      g += `<path d="M${P(xm)} ${P(yEdge + (mNow > 0 ? 8 : -8))}V${P(yEdge)}m-4 ${mNow > 0 ? 6 : -6}l4 ${mNow > 0 ? -6 : 6}l4 ${mNow > 0 ? 6 : -6}" style="fill:none;stroke:var(--accent);stroke-width:1.8"/>`;
      mLab = `m* ${mNow > 0 ? "&gt; " + fmt(M_LIM, 1) : "&lt; −" + fmt(M_LIM, 1)} m`;
      g += `<text x="${P(xm + (state.k > 0 ? -10 : 10))}" y="${P(mNow > 0 ? mTop + 12 : mBot - 4)}" text-anchor="${state.k > 0 ? "end" : "start"}" style="${TXT("var(--accent)")}">${mLab}</text>`;
    } else {
      const ym = MY(mNow);
      g += `<circle cx="${P(xm)}" cy="${P(ym)}" r="5.5" style="fill:var(--accent);stroke:var(--canvas-bg);stroke-width:1.5"/>`;
      mLab = `m* = ${fmt(mNow, 2)} m`;
      const right = state.k <= 0.25 * KB;
      g += `<text x="${P(xm + (right ? 10 : -10))}" y="${P(ym + (mNow >= 0 ? -10 : 18))}" text-anchor="${right ? "start" : "end"}" style="${TXT("var(--accent)")}">${mLab.replace("−0,00", "0,00")}</text>`;
    }

    // ── krystallen ──
    const cLen = cx1 - cx0;
    const sp = cLen / N_ION;
    for (let i = 0; i < N_ION; i++) {
      const x = cx0 + sp * (i + 0.5);
      g += `<circle cx="${P(x)}" cy="${P(cy)}" r="${P(Math.min(9, sp * 0.26))}" style="fill:var(--fg);fill-opacity:0.8"/>`;
    }
    g += `<line x1="${P(cx0)}" y1="${P(cy)}" x2="${P(cx1)}" y2="${P(cy)}" style="stroke:var(--border-strong);stroke-width:1"/>`;
    const ye = cy - 30;
    // sporet, med like lange tidsmellomrom
    for (let i = 0; i < trail.length; i++) {
      const age = (t - trail[i][0]) / 3.0;
      g += `<circle cx="${P(cx0 + trail[i][1] * cLen)}" cy="${P(ye)}" r="3" style="fill:var(--accent);fill-opacity:${(0.55 * (1 - age)).toFixed(2)}"/>`;
    }
    const xe = cx0 + state.x * cLen;
    g += `<circle cx="${P(xe)}" cy="${P(ye)}" r="16" style="fill:var(--accent);fill-opacity:0.15"/>`;
    g += `<circle cx="${P(xe)}" cy="${P(ye)}" r="7.5" style="fill:var(--accent);stroke:var(--canvas-bg);stroke-width:1.2"/>`;
    // farten
    const v = velRel(state.k, W);
    const Lv = v * Math.min(140, cLen * 0.36);
    if (Math.abs(Lv) > 2) {
      const s = Math.sign(Lv);
      const yv = ye - 26;
      g += `<path d="M${P(xe)} ${P(yv)}H${P(xe + Lv)}M${P(xe + Lv)} ${P(yv)}l${P(-6 * s)} -4M${P(xe + Lv)} ${P(yv)}l${P(-6 * s)} 4" style="fill:none;stroke:var(--accent);stroke-width:2;stroke-linecap:round"/>`;
      g += `<text x="${P(xe + Lv + s * 8)}" y="${P(yv + 4)}" text-anchor="${s > 0 ? "start" : "end"}" style="${TXT("var(--accent)")}">v</text>`;
    } else {
      g += `<text x="${P(xe)}" y="${P(ye - 20)}" text-anchor="middle" style="${TXT("var(--muted)")}">v = 0</text>`;
    }
    // kraften
    if (state.push > 0) {
      const s = state.pushDir;
      const yf = cy + 30;
      g += `<path d="M${P(xe)} ${P(yf)}H${P(xe + s * 46)}M${P(xe + s * 46)} ${P(yf)}l${P(-8 * s)} -5M${P(xe + s * 46)} ${P(yf)}l${P(-8 * s)} 5" style="fill:none;stroke:var(--fg);stroke-width:2.5;stroke-linecap:round"/>`;
      g += `<text x="${P(xe + s * 54)}" y="${P(yf + 4)}" text-anchor="${s > 0 ? "start" : "end"}" style="${TXT()}">F</text>`;
    }
    g += `<text x="${P((cx0 + cx1) / 2)}" y="${P(cy + 62)}" text-anchor="middle" style="${TXT("var(--muted)")}">krystallen</text>`;

    geo = { bx0, bx1, eTop, eBot, KX, cLen };
    const kq = Math.round((state.k / KB) * 100) / 100;
    stage.innerHTML =
      `<svg width="100%" height="100%" viewBox="0 0 ${P(w)} ${P(h)}" role="img" ` +
      `aria-label="Et elektron i et ${state.band} bånd ved k = ${fmt(kq, 2)} π/a. ${Number.isFinite(mNow) && Math.abs(mNow) < 50 ? `Den effektive massen er ${fmt(mNow, 2)} m.` : "Den effektive massen er uendelig her."} ${Math.abs(v) < 0.01 ? "Elektronet står i ro." : v > 0 ? "Elektronet beveger seg mot høyre." : "Elektronet beveger seg mot venstre."}" ` +
      `style="display:block;user-select:none;-webkit-user-select:none;touch-action:none">${g}</svg>`;
  }

  // ── dra elektronet langs båndet ──
  let dragging = false;
  function pick(ev) {
    if (!geo) return;
    const r = stage.getBoundingClientRect();
    const px = ev.clientX - r.left;
    const { bx0, bx1 } = geo;
    const k = -KB + ((Math.max(bx0, Math.min(bx1, px)) - bx0) / (bx1 - bx0)) * 2 * KB;
    state.k = Math.max(-KB, Math.min(KB, k));
    state.push = 0;
    dragged = true;
    render();
  }
  stage.addEventListener("pointerdown", (ev) => {
    if (!geo) return;
    const r = stage.getBoundingClientRect();
    const px = ev.clientX - r.left;
    const py = ev.clientY - r.top;
    if (px < geo.bx0 - 12 || px > geo.bx1 + 12 || py < geo.eTop - 12 || py > geo.eBot + 12) return;
    dragging = true;
    stage.setPointerCapture(ev.pointerId);
    pick(ev);
  }, { signal });
  stage.addEventListener("pointermove", (ev) => {
    if (dragging) pick(ev);
  }, { signal });
  const stop = () => (dragging = false);
  stage.addEventListener("pointerup", stop, { signal });
  stage.addEventListener("pointercancel", stop, { signal });

  // ── animasjonen ──
  let raf = 0;
  let last = 0;
  let visible = false;
  function frame(now) {
    raf = 0;
    if (signal.aborted) return;
    const dt = Math.max(0, Math.min(0.05, (now - last) / 1000 || 0));
    last = now;
    step(dt);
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
