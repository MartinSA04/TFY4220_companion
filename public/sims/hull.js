/**
 * Elektronet og hullet, for TFY4220, modulen «Halvledere».
 *
 * En endimensjonal krystall med N = 12 celler og periodiske grensebetingelser, så hvert bånd har tolv tillatte k
 * (ringene). Valensbåndet ε_v(k) = −(W/2)(1 − cos ka) har toppen ved k = 0, og ledningsbåndet
 * ε_c(k) = E_g + (W/2)(1 − cos ka) har bunnen der, med W = 2,6 eV og E_g = 1,2 eV (skjematisk). Valensbåndet er fullt
 * unntatt én tilstand: ett elektron er løftet rett opp i ledningsbåndet, med samme k. Den tomme tilstanden har
 * bølgevektoren k_e; summen av k for elektronene som er igjen, er −k_e = k_h. Pilene over elektronene er farten
 * v = (1/ħ) dε/dk.
 *
 * Med feltet på flytter alle elektronene seg mot −k like fort (ħ dk/dt = −eE), også den tomme tilstanden. Kollisjoner
 * med tiden τ trekker det løftede elektronet mot bunnen av ledningsbåndet og den tomme tilstanden mot toppen av
 * valensbåndet (dk/dt = −A − k/τ for begge), så de blir stående med en forskyvning −Aτ i et felt. Valensbåndet
 * tegnes som en stiv forskyvning av de fylte tilstandene; et fullt bånd er det samme uansett hvilke elektroner
 * som har hvilke k.
 *
 * Til høyre (nederst på smal scene): krystallen med hullet (rød ring) og elektronet (prikk), som beveger seg med
 * farten v_h = v(k_e) og v_e, og strømmen hver av dem fører. Et trykk på et elektron i valensbåndet løfter det.
 *
 * Laget for PC: fra 600 px bredde står båndene og krystallen side om side i høyden fra <Simulation height>.
 * Smalere scener stabler dem og setter scenen til STACK_H.
 *
 * Kontrakt: default-eksporter init(api), api = { stage, controls, getSize, onResize, signal }.
 */
import { choiceRow } from "./_controls.js";

const KB = 1; // k i enheter av π/a
const N = 12;
const DK = (2 * KB) / N;
const W_BAND = 2.6; // eV
const E_G = 1.2; // eV
const RATE = 0.12; // |dk/dt| med feltet på, i π/a per sekund
const TAU = 2.5; // s
const E_HI = 4.1;
const E_LO = -2.9;
const WIDE = 600;
const STACK_H = 680;
const N_ION = 11;
const PX_VMAX = 70; // px/s i krystallen ved største fart

const HALO = "paint-order:stroke;stroke:var(--canvas-bg);stroke-width:4px;stroke-linejoin:round";
const P = (x) => x.toFixed(1);
const TXT = (fill = "var(--fg)") => `font-family:var(--font-mono);font-size:var(--text-xs);fill:${fill};${HALO}`;

const epsV = (k) => -(W_BAND / 2) * (1 - Math.cos(Math.PI * k));
const epsC = (k) => E_G + (W_BAND / 2) * (1 - Math.cos(Math.PI * k));
const velV = (k) => -Math.sin(Math.PI * k); // i enheter av største fart
const velC = (k) => Math.sin(Math.PI * k);
const wrap = (k) => {
  let q = (k + KB) % (2 * KB);
  if (q < 0) q += 2 * KB;
  return q - KB;
};

let measureCtx = null;
/** Bredden av ord i SVG-teksten (--font-mono i --text-xs), målt med et lerret. */
function wordWidth(t) {
  const cs = getComputedStyle(document.documentElement);
  measureCtx ??= document.createElement("canvas").getContext("2d");
  measureCtx.font = `${0.72 * (parseFloat(cs.fontSize) || 16)}px ${cs.getPropertyValue("--font-mono").trim() || "monospace"}`;
  return measureCtx.measureText(t).width;
}

export const usesMath = true;

export default function init({ stage, controls, getSize, onResize, signal, mathLabels }) {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const state = { field: "av", kv: 0, kc: 0, xh: 0.38, xe: 0.62 };
  let playing = !reduceMotion;
  let picked = false;
  let t = 0;
  let flash = null; // [tid, k] for fotonet som løftet elektronet

  const field = choiceRow({
    ariaLabel: "Det elektriske feltet",
    label: "Feltet",
    items: [{ value: "av", label: "Av" }, { value: "paa", label: "På" }],
    onPick: (v) => {
      state.field = v;
      field.sync(v);
      if (!playing) state.kv = state.kc = v === "paa" ? -RATE * TAU : 0;
      render();
    },
    signal,
  });
  field.sync(state.field);
  field.el.style.flexBasis = "auto";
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
  controls.append(field.el, playBtn);

  let geo = null;

  function relax(k, dt) {
    const a = state.field === "paa" ? RATE : 0;
    const kInf = -a * TAU;
    return wrap(kInf + (wrap(k) - kInf) * Math.exp(-dt / TAU));
  }

  function step(dt) {
    state.kv = relax(state.kv, dt);
    state.kc = relax(state.kc, dt);
    if (geo) {
      state.xh += (velV(state.kv) * PX_VMAX * dt) / geo.cLen;
      state.xe += (velC(state.kc) * PX_VMAX * dt) / geo.cLen;
      state.xh -= Math.floor(state.xh);
      state.xe -= Math.floor(state.xe);
    }
    t += dt;
    if (flash && t - flash[0] > 0.8) flash = null;
  }

  // KaTeX-etiketter; y er grunnlinjen en SVG-tekst ville hatt, midten av etiketten ligger 4 px over.
  const math = (x, y, src, color = "var(--fg)", anchor = "start", size = 12) =>
    mathLabels.add(x, y - 4, src, { color, anchor, size, halo: true });
  // Etikettene på fartspilene står bare innenfor krystallen, der pilene klippes.
  let labelClip = [-Infinity, Infinity];
  const arrow = (x, y, L, color, width, label, below = false) => {
    if (Math.abs(L) < 2.5) return "";
    const s = Math.sign(L);
    let o = `<path d="M${P(x)} ${P(y)}H${P(x + L)}M${P(x + L)} ${P(y)}l${P(-6 * s)} -4M${P(x + L)} ${P(y)}l${P(-6 * s)} 4" style="fill:none;stroke:${color};stroke-width:${width};stroke-linecap:round"/>`;
    const lx = x + L + s * 7;
    if (label && lx > labelClip[0] && lx < labelClip[1]) math(lx, y + 4, label, color, s > 0 ? "start" : "end");
    return o;
  };

  function render() {
    const { w, h: hDesk } = getSize();
    const wide = w >= WIDE;
    const h = wide ? hDesk : STACK_H;
    if (stage.style.height !== `${h}px`) stage.style.height = stage.style.minHeight = `${h}px`;
    if (w < 200 || h < 300) return;
    let g = "";
    mathLabels.clear();

    let bx0, bx1, bTop, bBot, cx0, cx1, cTop, cBot;
    if (wide) {
      bx0 = 50;
      bx1 = Math.round(w * 0.57);
      bTop = 22;
      bBot = h - 40;
      cx0 = bx1 + 36;
      cx1 = w - 14;
      cTop = 40;
      cBot = h - 30;
    } else {
      bx0 = 46;
      bx1 = w - 12;
      bTop = 22;
      bBot = 380;
      cx0 = 12;
      cx1 = w - 12;
      cTop = 420;
      cBot = h - 16;
    }
    const KX = (k) => bx0 + ((k + KB) / (2 * KB)) * (bx1 - bx0);
    const EY = (e) => bBot - ((e - E_LO) / (E_HI - E_LO)) * (bBot - bTop);

    // ── båndene ──
    g += `<rect x="${P(bx0)}" y="${P(EY(E_G))}" width="${P(bx1 - bx0)}" height="${P(EY(0) - EY(E_G))}" style="fill:var(--orange);fill-opacity:0.15"/>`;
    g += `<line x1="${P(bx0)}" y1="${P(bBot)}" x2="${P(bx1)}" y2="${P(bBot)}" style="stroke:var(--border-strong);stroke-width:1"/>`;
    g += `<line x1="${P(bx0)}" y1="${P(bTop)}" x2="${P(bx0)}" y2="${P(bBot)}" style="stroke:var(--border-strong);stroke-width:1"/>`;
    for (const [q, tx] of [[-1, "-\\pi/a"], [0, "0"], [1, "\\pi/a"]]) {
      const x = KX(q);
      g += `<line x1="${P(x)}" y1="${P(bBot)}" x2="${P(x)}" y2="${P(bBot + 4)}" style="stroke:var(--border-strong);stroke-width:1"/>`;
      math(Math.min(w - 2 - mathLabels.width(tx, 12) / 2, x), bBot + 18, tx, "var(--muted)", "middle");
    }
    math(bx1, bBot + 34, "k", "var(--muted)", "end");
    math(bx0 - 6, bTop - 8, "\\varepsilon", "var(--muted)");
    // navnene inne i buene, der det ikke er elektroner eller piler: 1,4 eV fra kanten
    for (const [fn, name, eLab] of [[epsC, "ledningsbåndet", E_G + 1.4], [epsV, "valensbåndet", -1.4]]) {
      let pb = "";
      for (let i = 0; i <= 240; i++) {
        const k = -KB + (2 * KB * i) / 240;
        pb += `${i ? "L" : "M"}${P(KX(k))} ${P(EY(fn(k)))}`;
      }
      g += `<path d="${pb}" style="fill:none;stroke:var(--fg);stroke-width:1.8"/>`;
      g += `<text x="${P(KX(0))}" y="${P(EY(eLab) + 4)}" text-anchor="middle" style="${TXT()}">${name}</text>`;
    }
    g += `<text x="${P(bx1 - 4)}" y="${P(EY(E_G / 2) + 4)}" text-anchor="end" style="${TXT("var(--orange)")}">gap</text>`;
    // de tillatte k
    const rS = 4.5;
    for (let i = 0; i < N; i++) {
      const k = -KB + DK * (i + 1);
      for (const fn of [epsV, epsC]) {
        g += `<circle cx="${P(KX(k))}" cy="${P(EY(fn(k)))}" r="${rS}" style="fill:none;stroke:var(--muted);stroke-width:1;stroke-opacity:0.7"/>`;
      }
    }
    // fotonet som løftet elektronet
    if (flash && playing) {
      const age = (t - flash[0]) / 0.8;
      const x = KX(flash[1]);
      const y0 = EY(epsV(flash[1])) - 8;
      const y1 = EY(epsC(flash[1])) + 8;
      let pw = `M${P(x)} ${P(y0)}`;
      for (let y = y0; y > y1; y -= 2) pw += `L${P(x + 3.5 * Math.sin((y0 - y) / 3))} ${P(y)}`;
      g += `<path d="${pw}" style="fill:none;stroke:var(--yellow);stroke-width:2;stroke-opacity:${(1 - age).toFixed(2)}"/>`;
    }
    const arrowPx = (bx1 - bx0) * 0.075;
    const velArrow = (x, y, v) => {
      const L = v * arrowPx;
      if (Math.abs(L) < 1.5) return "";
      const ya = y - 11;
      const s = Math.sign(L);
      return `<path d="M${P(x)} ${P(ya)}H${P(x + L)}M${P(x + L)} ${P(ya)}l${P(-4 * s)} -3M${P(x + L)} ${P(ya)}l${P(-4 * s)} 3" style="fill:none;stroke:var(--accent);stroke-width:1.5;stroke-linecap:round"/>`;
    };
    // elektronene i valensbåndet: alle tilstandene unntatt den tomme, forskjøvet sammen med den
    const vbEls = [];
    for (let m = 1; m < N; m++) {
      const k = wrap(state.kv + m * DK);
      const x = KX(k);
      const y = EY(epsV(k));
      vbEls.push([k, x, y]);
      g += `<circle cx="${P(x)}" cy="${P(y)}" r="${rS + 1}" style="fill:var(--accent);stroke:var(--canvas-bg);stroke-width:1.2;cursor:pointer"/>`;
      g += velArrow(x, y, velV(k));
    }
    // den tomme tilstanden
    const xv = KX(state.kv);
    const yv = EY(epsV(state.kv));
    g += `<circle cx="${P(xv)}" cy="${P(yv)}" r="${rS + 1.5}" style="fill:var(--canvas-bg);stroke:var(--red);stroke-width:2"/>`;
    // det løftede elektronet
    const xc = KX(state.kc);
    const yc = EY(epsC(state.kc));
    g += `<circle cx="${P(xc)}" cy="${P(yc)}" r="${rS + 1}" style="fill:var(--accent);stroke:var(--canvas-bg);stroke-width:1.2"/>`;
    g += velArrow(xc, yc, velC(state.kc));
    // k_e og k_h på aksen
    if (Math.abs(state.kv) > 0.07) {
      const xe = KX(state.kv);
      const xh = KX(-state.kv);
      g += `<line x1="${P(xe)}" y1="${P(yv + 9)}" x2="${P(xe)}" y2="${P(bBot)}" style="stroke:var(--border);stroke-width:1;stroke-dasharray:3 3"/>`;
      // nær sonegrensen ligger ringene og aksen der navnene ellers ville stått: skyv navnene innover
      const inward = Math.abs(state.kv) > 0.75 ? 18 : 0;
      const sE = state.kv > 0 ? -1 : 1;
      math(xe + sE * inward, bBot - 6, "k_e", "var(--fg)", "middle");
      g += `<path d="M${P(xh)} ${P(bBot - 2)}V${P(bBot - 14)}" style="stroke:var(--red);stroke-width:2"/>`;
      math(xh - sE * inward, bBot - 19, "k_h", "var(--red)", "middle");
    }
    if (!picked) {
      g += `<text x="${P(bx0 + 8)}" y="${P(EY(0.3))}" style="${TXT("var(--muted)")}">trykk på et elektron</text>`;
    }

    // ── krystallen ──
    const cLen = cx1 - cx0;
    const gapY = wide ? 50 : 42;
    const yI = wide ? (cTop + cBot) / 2 + 6 : cTop + 50 + gapY;
    const xm = (cx0 + cx1) / 2;
    labelClip = [cx0 - 2, cx1 + 2];
    if (state.field === "paa") {
      g += arrow(xm - 40, cTop + 4, 80, "var(--fg)", 2.2, "");
      // «feltet» i SVG og E i KaTeX rett etter, sentrert sammen; ordet måles med et lerret.
      const word = "feltet ";
      const ww = wordWidth(word);
      const total = ww + mathLabels.width("\\vec E", 12);
      g += `<text x="${P(xm - total / 2)}" y="${P(cTop - 8)}" style="${TXT()}">${word.replace(/ /g, "\u00a0")}</text>`;
      math(xm - total / 2 + ww, cTop - 8, "\\vec E");
    } else {
      g += `<text x="${P(xm)}" y="${P(cTop + 8)}" text-anchor="middle" style="${TXT("var(--muted)")}">ikke noe felt</text>`;
    }
    const sp = cLen / N_ION;
    for (let i = 0; i < N_ION; i++) {
      g += `<circle cx="${P(cx0 + sp * (i + 0.5))}" cy="${P(yI)}" r="${P(Math.min(7, sp * 0.22))}" style="fill:var(--fg);fill-opacity:0.8"/>`;
    }
    g += `<line x1="${P(cx0)}" y1="${P(yI)}" x2="${P(cx1)}" y2="${P(yI)}" style="stroke:var(--border-strong);stroke-width:1"/>`;
    const vh = velV(state.kv);
    const ve = velC(state.kc);
    const L = Math.min(90, cLen * 0.28);
    // hullet over raden, elektronet under
    const yH = yI - gapY;
    const yE = yI + gapY;
    const xH = cx0 + state.xh * cLen;
    const xE = cx0 + state.xe * cLen;
    // navnene holdes inne i krystallen; partiklene og fartspilene klippes ved kantene
    const xLab = (x) => Math.max(cx0 + 34, Math.min(cx1 - 34, x));
    g += `<clipPath id="hull-krystall"><rect x="${P(cx0 - 2)}" y="${P(yH - 40)}" width="${P(cLen + 4)}" height="${P(yE - yH + 60)}"/></clipPath><g clip-path="url(#hull-krystall)">`;
    g += `<circle cx="${P(xH)}" cy="${P(yH)}" r="7" style="fill:var(--canvas-bg);stroke:var(--red);stroke-width:2.2"/>`;
    g += `<text x="${P(xH)}" y="${P(yH + 4)}" text-anchor="middle" style="font-family:var(--font-mono);font-size:var(--text-xs);fill:var(--red)">+</text>`;
    g += `<circle cx="${P(xE)}" cy="${P(yE)}" r="7" style="fill:var(--accent);stroke:var(--canvas-bg);stroke-width:1.2"/>`;
    // fart (tynn) og strøm (tykk); hullet har ladning +e, elektronet −e
    g += arrow(xH + Math.sign(vh) * 12, yH, vh * L, "var(--red)", 1.6, "v");
    g += arrow(xE + Math.sign(ve) * 12, yE, ve * L, "var(--accent)", 1.6, "v");
    g += "</g>";
    g += `<text x="${P(xLab(xH))}" y="${P(yH - 14)}" text-anchor="middle" style="${TXT("var(--red)")}">hull</text>`;
    g += `<text x="${P(xLab(xE))}" y="${P(yE - 14)}" text-anchor="middle" style="${TXT("var(--accent)")}">elektron</text>`;
    const jy = yE + (wide ? 42 : 46);
    const jH = vh;
    const jE = -ve;
    if (Math.abs(jH) * L > 2.5 || Math.abs(jE) * L > 2.5) {
      g += `<text x="${P(cx0)}" y="${P(jy - 12)}" style="${TXT("var(--muted)")}">strømmen fra</text>`;
      g += `<text x="${P(cx0)}" y="${P(jy + 6)}" style="${TXT("var(--red)")}">hullet</text>`;
      g += arrow(xm - (jH * L) / 2, jy + 2, jH * L, "var(--fg)", 2.6, "");
      g += `<text x="${P(cx0)}" y="${P(jy + 30)}" style="${TXT("var(--accent)")}">elektronet</text>`;
      g += arrow(xm - (jE * L) / 2, jy + 26, jE * L, "var(--fg)", 2.6, "");
    } else {
      g += `<text x="${P(xm)}" y="${P(jy + 12)}" text-anchor="middle" style="${TXT("var(--muted)")}">ingen strøm</text>`;
    }

    geo = { KX, bx0, bx1, bTop, bBot, vbEls, cLen };
    stage.innerHTML =
      `<svg width="100%" height="100%" viewBox="0 0 ${P(w)} ${P(h)}" role="img" ` +
      `aria-label="Et fullt valensbånd med én tom tilstand og ett elektron i ledningsbåndet. ${state.field === "paa" ? "Feltet er på" : "Feltet er av"}. ${Math.abs(vh) < 0.02 && Math.abs(ve) < 0.02 ? "Hullet og elektronet står i ro, og det går ingen strøm." : `Hullet beveger seg mot ${vh > 0 ? "høyre" : "venstre"} og elektronet mot ${ve > 0 ? "høyre" : "venstre"}.`}" ` +
      `style="display:block;user-select:none;-webkit-user-select:none">${g}</svg>`;
  }

  // ── trykk på et elektron i valensbåndet ──
  stage.addEventListener("pointerdown", (ev) => {
    if (!geo) return;
    const r = stage.getBoundingClientRect();
    const px = ev.clientX - r.left;
    const py = ev.clientY - r.top;
    let best = null;
    let bd = 16;
    for (const [k, x, y] of geo.vbEls) {
      const d = Math.hypot(px - x, py - y);
      if (d < bd) {
        bd = d;
        best = k;
      }
    }
    if (best === null) return;
    state.kv = best;
    state.kc = best;
    picked = true;
    flash = [t, best];
    render();
    start();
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
