/**
 * Naboskallene, for TFY4220, modulen «Krystallbinding».
 *
 * To bilder av samme sum. Øverst (til venstre på brede skjermer) en fcc-krystall av argon rundt ett
 * atom i midten, sett i perspektiv: to ganger to ganger to konvensjonelle kuber, med kantene tegnet.
 * Leseren velger med en glider hvor mange naboskall som er med i summen over parene (1 til 4, eller
 * alle). Atomene i skallene som er med, er fylte, det sist lagte skallet oransje og med linjer fra
 * atomet i midten; resten er svake. Atomene er tegnet små, så atomet i midten synes; de er ikke i
 * skala. Dra for å dreie krystallen.
 *
 * Under (til høyre) er energien per atom i krystallen tegnet mot naboavstanden R, med argons ε og σ:
 * U_tot/N = 2ε[A₁₂(σ/R)¹² − A₆(σ/R)⁶], der A_n er summen av p_j^(−n) over skallene som er med.
 * «alle» bruker hele krystallens summer, 12,13 og 14,45. Den prikkede kurven er ett atompar alene,
 * U(r) med r = R. Bunnen av krystallkurven er merket med R₀ på aksen og dybden på energiaksen.
 *
 * Kontrakt: default-eksporter init(api), api = { stage, controls, getSize, onResize, signal }.
 */
import { createView, cubeEdges, paint, halo, svg } from "./_kubisk3d.js";

const P = (x) => x.toFixed(1);
const fmt = (x, n) => x.toFixed(n).replace(".", ",").replace("-", "−");
const TXT = (size = "var(--text-xs)") =>
  `font-family:var(--font-mono);font-size:${size};fill:var(--fg);paint-order:stroke;stroke:var(--canvas-bg);stroke-width:4px;stroke-linejoin:round`;

const EPS = 10.4; // meV, argon
const SIG = 3.4; // Å
const SUM12 = 12.13188;
const SUM6 = 14.45392;
const NSHELL = 4;
const R_LO = 3.0;
const R_HI = 6.0;
const U_LO = -120;
const U_HI = 40;

// fcc med nærmeste naboavstand 1: punktene (i, j, k)/√2 med i + j + k partall, skall n har i² + j² + k² = 2n.
// Tegnet: kuben |i|, |j|, |k| ≤ 2, som holder skall 1–4 helt (12, 6, 24 og 12 atomer) og skall 6.
const ATOMS = [];
const COUNT = [0, 0, 0, 0, 0];
for (let i = -2; i <= 2; i++)
  for (let j = -2; j <= 2; j++)
    for (let k = -2; k <= 2; k++) {
      const s2 = i * i + j * j + k * k;
      if (((i + j + k) & 1) !== 0 || s2 === 0) continue;
      const n = s2 / 2;
      ATOMS.push({ p: [i / Math.SQRT2, j / Math.SQRT2, k / Math.SQRT2], n });
      if (n <= NSHELL) COUNT[n]++;
    }
const ROOT_TEX = ["", "R", "\\sqrt2\\,R", "\\sqrt3\\,R", "2R"];
const HALF = Math.SQRT2; // halv kubekant

/** Gittersummene A₁₂ og A₆ for de første m skallene (m > NSHELL: hele krystallen). */
function sums(m) {
  if (m > NSHELL) return [SUM12, SUM6];
  let a12 = 0;
  let a6 = 0;
  for (let n = 1; n <= m; n++) {
    a12 += COUNT[n] * n ** -6; // p = √n, p⁻¹² = n⁻⁶
    a6 += COUNT[n] * n ** -3;
  }
  return [a12, a6];
}

export const usesMath = true;

export default function init({ stage, controls, getSize, onResize, signal, mathLabels }) {
  const state = { m: 1 };
  const view = createView({ stage, signal, yaw: 0.5, pitch: 0.32, onRotate: () => render() });

  // ── glideren ───────────────────────────────────────────────────────────
  const label = document.createElement("label");
  label.append("Naboskall ");
  const out = document.createElement("output");
  const input = document.createElement("input");
  input.type = "range";
  input.min = "1";
  input.max = String(NSHELL + 1);
  input.step = "1";
  input.value = String(state.m);
  input.setAttribute("aria-label", "Hvor mange naboskall som er med i summen");
  label.append(out, input);
  controls.append(label);
  const sync = () => {
    out.textContent = state.m > NSHELL ? "alle" : String(state.m);
    input.setAttribute("aria-valuetext", state.m > NSHELL ? "hele krystallen" : `${state.m} skall`);
  };
  input.addEventListener("input", () => {
    state.m = Number(input.value);
    sync();
    render();
  }, { signal });

  function render() {
    const { w, h } = getSize();
    if (w < 120 || h < 160) return;
    mathLabels.clear();
    const math = (x, y, src, color = "var(--fg)", anchor = "middle", size = 14) => mathLabels.add(x, y, src, { color, anchor, size, halo: true });
    const chW = 0.6 * 0.72 * (parseFloat(getComputedStyle(document.documentElement).fontSize) || 16); // IBM Plex Mono: 0,6 em per tegn
    const wide = w > 620;
    // Krystallpanelet og grafpanelet.
    const cw = wide ? w * 0.48 : w;
    const ch = wide ? h : h * 0.5;
    const gx0 = wide ? cw + 44 : 46;
    const gx1 = w - 14;
    const gy0 = wide ? 22 : ch + 16;
    const gy1 = h - 30;

    // ── krystallen ──
    const reach = HALF * Math.sqrt(3) + 0.15;
    const scale = Math.min(cw, ch - 26) / (2 * reach) * 0.92;
    view.frame([0, 0, 0], cw / 2, ch / 2 + 10, scale, 9);
    const items = [];
    for (const e of cubeEdges(view, [-HALF, -HALF, -HALF], 2 * HALF))
      items.push({ kind: "line", a: e.a, b: e.b, stroke: "var(--muted)", sw: 1, op: e.back ? 0.35 : 0.6, dash: e.back ? "3 3" : "" });
    for (const a of ATOMS) {
      const on = state.m > NSHELL || a.n <= state.m;
      const last = state.m <= NSHELL && a.n === state.m;
      items.push({
        kind: "atom",
        p: a.p,
        r: on ? 0.13 : 0.09,
        fill: last ? "var(--orange)" : on ? "var(--accent)" : "var(--muted)",
        op: on ? 1 : 0.28,
      });
      if (last) items.push({ kind: "line", a: [0, 0, 0], b: a.p, stroke: "var(--orange)", sw: 1.2, op: 0.7, ra: 0.2, rb: 0.13 });
    }
    items.push({ kind: "atom", p: [0, 0, 0], r: 0.24, fill: "var(--fg)" });
    let body = paint(view, items);
    if (state.m > NSHELL) body += halo(10, 18, "hele krystallen", "var(--accent)", "start", "var(--text-xs)");
    else {
      // Ordene i SVG, avstanden i KaTeX rett etter.
      const words = `skall ${state.m}: ${COUNT[state.m]} atomer i avstand`;
      body += halo(10, 18, words, "var(--orange)", "start", "var(--text-xs)");
      math(10 + (words.length + 0.5) * chW, 14, ROOT_TEX[state.m], "var(--orange)", "start", 13);
    }

    // ── grafen ──
    const X = (R) => gx0 + ((R - R_LO) / (R_HI - R_LO)) * (gx1 - gx0);
    const Y = (u) => gy0 + ((U_HI - u) / (U_HI - U_LO)) * (gy1 - gy0);
    const [a12, a6] = sums(state.m);
    const crys = (R) => 2 * EPS * (a12 * (SIG / R) ** 12 - a6 * (SIG / R) ** 6);
    const pair = (R) => 4 * EPS * ((SIG / R) ** 12 - (SIG / R) ** 6);
    const curve = (fn) => {
      let d = "";
      let pen = false;
      for (let i = 0; i <= 300; i++) {
        const R = R_LO + ((R_HI - R_LO) * i) / 300;
        const u = fn(R);
        if (u > U_HI || u < U_LO) {
          pen = false;
          continue;
        }
        d += `${pen ? "L" : "M"}${P(X(R))} ${P(Y(u))}`;
        pen = true;
      }
      return d;
    };
    let g = "";
    // Akser.
    const y0 = Y(0);
    g += `<line x1="${P(gx0)}" y1="${P(y0)}" x2="${P(gx1)}" y2="${P(y0)}" style="stroke:var(--muted);stroke-width:1"/>`;
    g += `<line x1="${P(gx0)}" y1="${P(gy0)}" x2="${P(gx0)}" y2="${P(gy1)}" style="stroke:var(--muted);stroke-width:1"/>`;
    g += `<line x1="${P(gx0)}" y1="${P(gy1)}" x2="${P(gx1)}" y2="${P(gy1)}" style="stroke:var(--muted);stroke-width:1;opacity:0.5"/>`;
    for (const u of [-120, -80, -40, 0]) {
      g += `<line x1="${P(gx0 - 4)}" y1="${P(Y(u))}" x2="${P(gx0)}" y2="${P(Y(u))}" style="stroke:var(--muted);stroke-width:1"/>`;
      g += `<text x="${P(gx0 - 6)}" y="${P(Y(u) + 4)}" text-anchor="end" style="${TXT()};fill:var(--muted)">${u < 0 ? "−" : ""}${Math.abs(u)}</text>`;
    }
    for (const R of [3, 4, 5]) {
      g += `<line x1="${P(X(R))}" y1="${P(gy1)}" x2="${P(X(R))}" y2="${P(gy1 + 4)}" style="stroke:var(--muted);stroke-width:1"/>`;
      g += `<text x="${P(X(R))}" y="${P(gy1 + 16)}" text-anchor="middle" style="${TXT()};fill:var(--muted)">${R}</text>`;
    }
    math(gx1, gy1 + 12, "R\\ (\\text{\\AA})", "var(--muted)", "end", 13);
    {
      const words = "per atom (meV)";
      g += `<text x="${P(gx1)}" y="${P(gy0 + 12)}" text-anchor="end" style="${TXT()};fill:var(--muted)">${words}</text>`;
      math(gx1 - (words.length + 0.5) * chW, gy0 + 8, "U", "var(--muted)", "end", 13);
    }

    // Paret alene og krystallen.
    g += `<path d="${curve(pair)}" style="fill:none;stroke:var(--fg);stroke-width:1.4;stroke-dasharray:2 3;opacity:0.8"/>`;
    g += `<path d="${curve(crys)}" style="fill:none;stroke:var(--accent);stroke-width:2.6"/>`;
    const rp = SIG * 2 ** (1 / 6);
    g += `<text x="${P(X(rp) + 8)}" y="${P(Y(-EPS) + 14)}" style="${TXT()}">ett par</text>`;

    // Bunnen av krystallkurven.
    const R0 = SIG * ((2 * a12) / a6) ** (1 / 6);
    const u0 = -EPS * a6 * a6 / (2 * a12);
    const x0 = X(R0);
    const yb = Y(u0);
    g += `<line x1="${P(x0)}" y1="${P(yb)}" x2="${P(x0)}" y2="${P(gy1)}" style="stroke:var(--accent);stroke-width:1;stroke-dasharray:2 3"/>`;
    g += `<line x1="${P(gx0)}" y1="${P(yb)}" x2="${P(x0)}" y2="${P(yb)}" style="stroke:var(--accent);stroke-width:1;stroke-dasharray:2 3"/>`;
    g += `<circle cx="${P(x0)}" cy="${P(yb)}" r="5" style="fill:var(--accent);stroke:var(--canvas-bg);stroke-width:2"/>`;
    g += `<text x="${P(gx0 + 6)}" y="${P(yb - 6)}" style="${TXT()};fill:var(--accent)">${fmt(u0, 0)} meV</text>`;
    math(x0 + 6, gy1 - 11, `R_0 = ${R0.toFixed(2).replace(".", "{,}")}\\ \\text{\\AA}`, "var(--accent)", "start", 13);

    const who = state.m > NSHELL ? "hele krystallen" : `de ${state.m} nærmeste naboskallene`;
    stage.innerHTML = svg(w, h, body + g,
      `En fcc-krystall av argon rundt ett atom, med ${who} i summen. Energien per atom har bunnen ${fmt(-u0, 0)} meV under null ved R₀ = ${fmt(R0, 2)} ångström.`);
  }

  onResize(render);
  sync();
  render();
}
