/**
 * Kronig-Penney-modellen, for TFY4220, modulen «Energibånd».
 *
 * Elektroner i en endimensjonal krystall med gitterkonstant a = 3 Å og en tynn, høy barriere ved hvert
 * ion (deltafunksjonsgrensen av Kronig og Penneys brønner). Bloch-tilstandene finnes der
 *
 *   f(ε) = (P/Ka) sin Ka + cos Ka = cos ka,   ε = ħ²K²/2m,
 *
 * og P måler hvor sterke barrierene er. En energi har en tilstand bare når −1 ≤ f(ε) ≤ 1.
 *
 * Øverst: potensialet, en rad barrierer med høyde etter P. Til venstre (øverst på smal scene) f(ε) med
 * ε på den loddrette aksen og stripa −1 ≤ f ≤ 1 skyggelagt; der kurven er utenfor stripa, er den
 * oransje. Til høyre (nederst): båndene ε(k) i utvidet soneskjema fra 0 til 3π/a, med den frie parabelen
 * stiplet. Gapene er oransje striper over begge grafene. En vannrett linje for energien ε kan dras
 * opp og ned; den merker f(ε) til venstre og tilstanden til høyre, eller sier at det ikke finnes noen k.
 *
 * Laget for PC: fra 600 px bredde står de to grafene side om side i høyden fra <Simulation height>.
 * Smalere scener stabler dem og setter scenen til STACK_H.
 *
 * Kontrakt: default-eksporter init(api), api = { stage, controls, getSize, onResize, signal }.
 */
import { fmt } from "./_controls.js";

const HB2M = 3.81; // ħ²/2m i eV Å²
const A = 3; // Å
const E1 = (HB2M * Math.PI * Math.PI) / (A * A); // fri energi ved k = π/a, 4,18 eV
const E_MAX = 40; // eV
const F_MAX = 3; // f-aksen går fra −F_MAX til F_MAX
const P_MAX = 10;
const WIDE = 600;
const STACK_H = 700;

const HALO = "paint-order:stroke;stroke:var(--canvas-bg);stroke-width:4px;stroke-linejoin:round";
const P_ = (x) => x.toFixed(1);
const TXT = (fill = "var(--fg)") => `font-family:var(--font-mono);font-size:var(--text-xs);fill:${fill};${HALO}`;

const Ka = (e) => A * Math.sqrt(Math.max(0, e) / HB2M);
const f = (e, P) => {
  const x = Ka(e);
  if (x < 1e-9) return 1 + P; // grensen når K → 0
  return (P / x) * Math.sin(x) + Math.cos(x);
};

/**
 * De tillatte energiintervallene for P ≥ 0. Bånd n ligger mellom Ka = (n − 1)π og Ka = nπ: toppen er
 * alltid ved Ka = nπ, der sin Ka = 0 og f = ±1, og bunnen er der |f| først kommer innenfor 1.
 */
function allowed(P) {
  const eOf = (x) => HB2M * (x / A) ** 2;
  const out = [];
  for (let n = 1; n <= 6; n++) {
    const x0 = (n - 1) * Math.PI;
    const x1 = n * Math.PI;
    if (eOf(x0) >= E_MAX) break;
    let lo = x0;
    if (P > 1e-9) {
      // skann fra x1 og nedover til |f| blir større enn 1, og halver
      const N = 400;
      let inside = x1;
      for (let i = N - 1; i >= 0; i--) {
        const x = x0 + ((x1 - x0) * i) / N;
        if (Math.abs(f(eOf(Math.max(x, 1e-6)), P)) <= 1) inside = x;
        else {
          let o = x;
          let ii = inside;
          for (let it = 0; it < 50; it++) {
            const m = (o + ii) / 2;
            if (Math.abs(f(eOf(m), P)) <= 1) ii = m;
            else o = m;
          }
          inside = ii;
          break;
        }
      }
      lo = inside;
    }
    if (eOf(lo) >= E_MAX) break;
    out.push([eOf(lo), Math.min(E_MAX, eOf(x1))]);
  }
  return out;
}
/** Utvidet k (i π/a) for energien e i bånd n, fra cos ka = f. */
function kOf(e, n, P) {
  const ac = Math.acos(Math.max(-1, Math.min(1, f(e, P)))) / Math.PI; // i [0, 1]
  return n % 2 === 1 ? n - 1 + ac : n - ac;
}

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
  const state = { P: (3 * Math.PI) / 2, e: 10 };
  let dragged = false;

  const slider = (nameTex, aria, min, max, step, value, onInput) => {
    const label = document.createElement("label");
    const name = document.createElement("span");
    name.innerHTML = tex(nameTex);
    label.append(name, " ");
    const out = document.createElement("output");
    const input = document.createElement("input");
    input.type = "range";
    input.min = String(min);
    input.max = String(max);
    input.step = String(step);
    input.value = String(value);
    input.setAttribute("aria-label", aria);
    input.addEventListener("input", () => onInput(Number(input.value)), { signal });
    label.append(out, input);
    return { label, out, input };
  };
  const pS = slider("P", "Styrken P til barrierene", 0, P_MAX, 0.05, state.P, (v) => {
    state.P = v;
    syncP();
    recompute();
    render();
  });
  const eS = slider("\\varepsilon", "Energien ε i eV", 0.2, E_MAX - 0.2, 0.1, state.e, (v) => {
    state.e = v;
    dragged = true;
    syncE();
    render();
  });
  const syncP = () => (pS.out.textContent = fmt(state.P, 2));
  const syncE = () => {
    eS.out.textContent = `${fmt(state.e, 1)} eV`;
    eS.input.value = String(state.e);
  };
  controls.append(pS.label, eS.label);
  syncP();
  syncE();

  let bands = [];
  const recompute = () => (bands = allowed(state.P));
  recompute();

  let geo = null;
  function render() {
    const { w, h: hDesk } = getSize();
    const wide = w >= WIDE;
    const h = wide ? hDesk : STACK_H;
    if (stage.style.height !== `${h}px`) stage.style.height = stage.style.minHeight = `${h}px`;
    if (w < 200 || h < 300) return;
    const P = state.P;
    let g = "";
    mathLabels.clear();
    // KaTeX-etiketter; y er grunnlinjen en SVG-tekst ville hatt, midten av etiketten ligger 4 px over.
    const math = (x, y, src, color = "var(--fg)", anchor = "start", size = 12) =>
      mathLabels.add(x, y - 4, src, { color, anchor, size, halo: true });
    // Ord i SVG og symboler i KaTeX etter hverandre.
    const seq = (x, y, parts, color = "var(--fg)", anchor = "start") => {
      const wOf = (p) => (p.m ? mathLabels.width(p.m, 12) : wordWidth(p.t));
      const total = parts.reduce((s, p) => s + wOf(p), 0);
      let xx = anchor === "middle" ? x - total / 2 : anchor === "end" ? x - total : x;
      for (const p of parts) {
        if (p.m) math(xx, y, p.m, color);
        else g += `<text x="${P_(xx)}" y="${P_(y)}" style="${TXT(color)}">${p.t.replace(/ /g, "\u00a0")}</text>`;
        xx += wOf(p);
      }
    };

    // ── oppsett ──
    const stripTop = 8;
    const stripBot = 58;
    let fx0, fx1, fTop, fBot, kx0, kx1, kTop, kBot;
    if (wide) {
      fx0 = 52;
      fx1 = Math.round(w * 0.42);
      kx0 = fx1 + 46;
      kx1 = w - 16;
      fTop = kTop = stripBot + 32;
      fBot = kBot = h - 40;
    } else {
      fx0 = 46;
      fx1 = w - 14;
      kx0 = 46;
      kx1 = w - 14;
      fTop = stripBot + 32;
      fBot = fTop + 270;
      kTop = fBot + 56;
      kBot = h - 40;
    }

    // ── potensialet øverst ──
    const yBase = stripBot - 6;
    const cells = wide ? 10 : 6;
    const sx0 = 14;
    const sx1 = w - 14;
    const cw = (sx1 - sx0) / cells;
    g += `<line x1="${P_(sx0)}" y1="${P_(yBase)}" x2="${P_(sx1)}" y2="${P_(yBase)}" style="stroke:var(--fg);stroke-width:1.4"/>`;
    const hBar = (P / P_MAX) * (yBase - stripTop - 12);
    for (let i = 0; i <= cells; i++) {
      const x = sx0 + i * cw;
      if (hBar > 0.5) g += `<rect x="${P_(x - 2)}" y="${P_(yBase - hBar)}" width="4" height="${P_(hBar)}" style="fill:var(--fg)"/>`;
      else g += `<circle cx="${P_(x)}" cy="${P_(yBase)}" r="2" style="fill:var(--fg)"/>`;
    }
    g += `<path d="M${P_(sx0 + cw)} ${P_(yBase + 6)}V${P_(yBase + 12)}M${P_(sx0 + cw)} ${P_(yBase + 9)}H${P_(sx0 + 2 * cw)}M${P_(sx0 + 2 * cw)} ${P_(yBase + 6)}V${P_(yBase + 12)}" style="fill:none;stroke:var(--muted);stroke-width:1"/>`;
    math(sx0 + 1.5 * cw, yBase + 22, "a", "var(--muted)", "middle");
    math(sx1, stripTop + 8, "U(x)", "var(--fg)", "end");

    // ── felles energiakse ──
    const EYf = (e) => fBot - (e / E_MAX) * (fBot - fTop);
    const EYk = (e) => kBot - (e / E_MAX) * (kBot - kTop);
    const FX = (v) => fx0 + ((v + F_MAX) / (2 * F_MAX)) * (fx1 - fx0);
    const KX = (q) => kx0 + (q / 3) * (kx1 - kx0); // q = ka/π

    // gapene: alt mellom de tillatte intervallene
    const gaps = [];
    let prev = 0;
    for (const [lo, hi] of bands) {
      if (lo > prev + 1e-6) gaps.push([prev, lo]);
      prev = hi;
    }
    if (prev < E_MAX) gaps.push([prev, E_MAX]);
    const drawGaps = (x0, x1, EY) => {
      for (const [lo, hi] of gaps) {
        if (hi - lo < 0.03) continue;
        g += `<rect x="${P_(x0)}" y="${P_(EY(hi))}" width="${P_(x1 - x0)}" height="${P_(EY(lo) - EY(hi))}" style="fill:var(--orange);fill-opacity:0.2"/>`;
      }
    };
    drawGaps(fx0, fx1, EYf);
    drawGaps(kx0, kx1, EYk);

    // ── f(ε) ──
    g += `<rect x="${P_(FX(-1))}" y="${P_(fTop)}" width="${P_(FX(1) - FX(-1))}" height="${P_(fBot - fTop)}" style="fill:var(--accent);fill-opacity:0.1"/>`;
    for (const v of [-1, 1]) g += `<line x1="${P_(FX(v))}" y1="${P_(fTop)}" x2="${P_(FX(v))}" y2="${P_(fBot)}" style="stroke:var(--accent);stroke-width:1;stroke-dasharray:4 3;stroke-opacity:0.7"/>`;
    g += `<line x1="${P_(fx0)}" y1="${P_(fBot)}" x2="${P_(fx1)}" y2="${P_(fBot)}" style="stroke:var(--border-strong);stroke-width:1"/>`;
    g += `<line x1="${P_(fx0)}" y1="${P_(fTop)}" x2="${P_(fx0)}" y2="${P_(fBot)}" style="stroke:var(--border-strong);stroke-width:1"/>`;
    for (const v of [-3, -2, -1, 0, 1, 2, 3]) {
      g += `<line x1="${P_(FX(v))}" y1="${P_(fBot)}" x2="${P_(FX(v))}" y2="${P_(fBot + 4)}" style="stroke:var(--border-strong);stroke-width:1"/>`;
      g += `<text x="${P_(FX(v))}" y="${P_(fBot + 17)}" text-anchor="middle" style="${TXT("var(--muted)")}">${v < 0 ? "−" + -v : v}</text>`;
    }
    math(fx1, fBot + 35, "f(\\varepsilon)", "var(--muted)", "end");
    const eTicks = (x0, EY) => {
      for (let e = 0; e <= E_MAX; e += 10) {
        g += `<line x1="${P_(x0 - 4)}" y1="${P_(EY(e))}" x2="${P_(x0)}" y2="${P_(EY(e))}" style="stroke:var(--border-strong);stroke-width:1"/>`;
        g += `<text x="${P_(x0 - 7)}" y="${P_(EY(e) + 4)}" text-anchor="end" style="${TXT("var(--muted)")}">${e}</text>`;
      }
    };
    eTicks(fx0, EYf);
    math(4, fTop - 11, "\\varepsilon\\;(\\mathrm{eV})", "var(--muted)");
    // kurven, klippet til aksen, fylt aksent der |f| ≤ 1 og oransje ellers
    g += `<defs><clipPath id="kp-f"><rect x="${P_(fx0)}" y="${P_(fTop)}" width="${P_(fx1 - fx0)}" height="${P_(fBot - fTop)}"/></clipPath></defs>`;
    const NS = 900;
    let segs = [];
    let cur = null;
    for (let i = 0; i <= NS; i++) {
      const e = (E_MAX * i) / NS;
      const v = f(e, P);
      const ok = Math.abs(v) <= 1;
      const pt = `${P_(FX(Math.max(-F_MAX - 1, Math.min(F_MAX + 1, v))))} ${P_(EYf(e))}`;
      if (!cur || cur.ok !== ok) {
        if (cur) cur.pts.push(pt);
        cur = { ok, pts: [pt] };
        segs.push(cur);
      } else cur.pts.push(pt);
    }
    g += `<g clip-path="url(#kp-f)">`;
    for (const s of segs) {
      g += `<path d="M${s.pts.join("L")}" style="fill:none;stroke:${s.ok ? "var(--fg)" : "var(--orange)"};stroke-width:${s.ok ? 2 : 2.2}"/>`;
    }
    g += `</g>`;

    // ── båndene ──
    g += `<line x1="${P_(kx0)}" y1="${P_(kBot)}" x2="${P_(kx1)}" y2="${P_(kBot)}" style="stroke:var(--border-strong);stroke-width:1"/>`;
    g += `<line x1="${P_(kx0)}" y1="${P_(kTop)}" x2="${P_(kx0)}" y2="${P_(kBot)}" style="stroke:var(--border-strong);stroke-width:1"/>`;
    for (const [q, t] of [[0, "0"], [1, "\\pi/a"], [2, "2\\pi/a"], [3, "3\\pi/a"]]) {
      g += `<line x1="${P_(KX(q))}" y1="${P_(kBot)}" x2="${P_(KX(q))}" y2="${P_(kBot + 4)}" style="stroke:var(--border-strong);stroke-width:1"/>`;
      if (q > 0) g += `<line x1="${P_(KX(q))}" y1="${P_(kTop)}" x2="${P_(KX(q))}" y2="${P_(kBot)}" style="stroke:var(--border);stroke-width:1;stroke-dasharray:3 4"/>`;
      math(KX(q), kBot + 18, t, "var(--muted)", q === 3 ? "end" : "middle");
    }
    math(kx1, kBot + 35, "k", "var(--muted)", "end");
    if (!wide) {
      eTicks(kx0, EYk);
      math(4, kTop - 11, "\\varepsilon\\;(\\mathrm{eV})", "var(--muted)");
    }
    g += `<defs><clipPath id="kp-k"><rect x="${P_(kx0)}" y="${P_(kTop)}" width="${P_(kx1 - kx0)}" height="${P_(kBot - kTop)}"/></clipPath></defs><g clip-path="url(#kp-k)">`;
    let pf = "";
    for (let i = 0; i <= 200; i++) {
      const q = (3 * i) / 200;
      pf += `${i ? "L" : "M"}${P_(KX(q))} ${P_(EYk(E1 * q * q))}`;
    }
    g += `<path d="${pf}" style="fill:none;stroke:var(--muted);stroke-width:1.2;stroke-dasharray:4 4"/>`;
    bands.forEach(([lo, hi], i) => {
      const n = i + 1;
      if (n > 3) return;
      let pb = "";
      const M = 160;
      for (let j = 0; j <= M; j++) {
        const e = lo + ((hi - lo) * j) / M;
        pb += `${j ? "L" : "M"}${P_(KX(kOf(e, n, P)))} ${P_(EYk(e))}`;
      }
      g += `<path d="${pb}" style="fill:none;stroke:var(--fg);stroke-width:2"/>`;
    });
    g += `</g>`;

    // ── energilinja ──
    const e = state.e;
    const band = bands.findIndex(([lo, hi]) => e >= lo && e <= hi);
    const ok = band >= 0;
    const yE1 = EYf(e);
    const yE2 = EYk(e);
    g += `<line x1="${P_(fx0)}" y1="${P_(yE1)}" x2="${P_(fx1)}" y2="${P_(yE1)}" style="stroke:var(--accent);stroke-width:1.4;stroke-dasharray:6 4"/>`;
    g += `<line x1="${P_(kx0)}" y1="${P_(yE2)}" x2="${P_(kx1)}" y2="${P_(yE2)}" style="stroke:var(--accent);stroke-width:1.4;stroke-dasharray:6 4"/>`;
    const v = f(e, P);
    if (Math.abs(v) <= F_MAX) {
      g += `<circle cx="${P_(FX(v))}" cy="${P_(yE1)}" r="6" style="fill:${ok ? "var(--accent)" : "var(--orange)"};stroke:var(--canvas-bg);stroke-width:2"/>`;
    } else {
      const xs = v > 0 ? fx1 - 8 : fx0 + 8;
      g += `<path d="M${P_(xs + (v > 0 ? 6 : -6))} ${P_(yE1)}l${v > 0 ? -9 : 9} -5v10z" style="fill:var(--orange)"/>`;
    }
    if (ok && band < 3) {
      const q = kOf(e, band + 1, P);
      g += `<circle cx="${P_(KX(q))}" cy="${P_(yE2)}" r="11" style="fill:var(--accent);fill-opacity:0.18"/>`;
      g += `<circle cx="${P_(KX(q))}" cy="${P_(yE2)}" r="6.5" style="fill:var(--accent);stroke:var(--canvas-bg);stroke-width:2"/>`;
    } else if (!ok) {
      seq((kx0 + kx1) / 2, yE2 + 17, [{ t: "ingen " }, { m: "k" }], "var(--orange)", "middle");
    }
    // håndtak til å dra energilinja
    const hx = kx1 - 2;
    g += `<rect x="${P_(hx - 12)}" y="${P_(yE2 - 9)}" width="14" height="18" rx="4" style="fill:var(--accent);cursor:ns-resize"/>`;
    g += `<path d="M${P_(hx - 5)} ${P_(yE2 - 4)}l-3 3h6zM${P_(hx - 5)} ${P_(yE2 + 4)}l-3 -3h6z" style="fill:var(--canvas-bg)"/>`;
    if (!dragged) g += `<text x="${P_(hx - 18)}" y="${P_(yE2 + 4)}" text-anchor="end" style="${TXT("var(--accent)")}">dra</text>`;

    geo = { wide, fTop, fBot, kTop, kBot, fx0, kx1 };
    const nGap = gaps.filter(([lo, hi]) => hi - lo >= 0.03 && hi < E_MAX).length;
    stage.innerHTML =
      `<svg width="100%" height="100%" viewBox="0 0 ${P_(w)} ${P_(h)}" role="img" ` +
      `aria-label="Kronig-Penney-modellen med P = ${fmt(P, 2)}: ${nGap} gap under ${E_MAX} eV. Ved ε = ${fmt(e, 1)} eV er f(ε) = ${fmt(v, 2)}, ${ok ? "så energien har en tilstand" : "utenfor −1 til 1, så energien har ingen tilstand"}." ` +
      `style="display:block;user-select:none;-webkit-user-select:none;touch-action:none">${g}</svg>`;
  }

  // ── dra energilinja ──
  let dragging = false;
  function pick(ev) {
    if (!geo) return;
    const r = stage.getBoundingClientRect();
    const y = ev.clientY - r.top;
    const inK = geo.wide || y > (geo.fBot + geo.kTop) / 2;
    const top = inK ? geo.kTop : geo.fTop;
    const bot = inK ? geo.kBot : geo.fBot;
    const e = ((bot - Math.max(top, Math.min(bot, y))) / (bot - top)) * E_MAX;
    state.e = Math.max(0.2, Math.min(E_MAX - 0.2, Math.round(e * 10) / 10));
    dragged = true;
    syncE();
    render();
  }
  stage.addEventListener("pointerdown", (ev) => {
    if (!geo) return;
    const r = stage.getBoundingClientRect();
    const y = ev.clientY - r.top;
    if (y < geo.fTop - 10) return;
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

  onResize(render);
  render();
}
