/**
 * Madelung-summen, for TFY4220, modulen «Krystallbinding».
 *
 * To bilder av samme sum. Øverst (til venstre på brede skjermer) NaCl rundt ett Cl⁻-ion i midten
 * (svart ring), sett i perspektiv: Na⁺ små og fiolette, Cl⁻ store og grønne, i avstand R langs
 * kubeaksene. Under (til høyre) er delsummen α = Σ (±)/p_j tegnet mot hvor mye av krystallen som
 * er med, med pluss for ioner med motsatt ladning av ionet i midten. Den stiplede linjen er verdien
 * for hele krystallen, 1,748, merket 1,75 på aksen.
 *
 * To måter å legge til ioner på:
 *  - «Hele naboskall»: alle ionene i samme avstand på én gang. Et skall har bare én ladning, så
 *    delsummen hopper opp og ned og roer seg ikke.
 *  - «Nøytrale kuber»: kuben med kant 2nR om ionet i midten. Et ion på en flate er delt med
 *    nabokuben og teller ½, et på en kant ¼ og et i et hjørne ⅛, så hver kube er nøytral.
 *    Delsummen er 1,456 for den første kuben og ligger på 1,75 fra den andre.
 * Bare ionene som er med, er tegnet, med vekten som fyllgrad, og bildet skaleres så de fyller
 * panelet. Det sist lagte skallet har oransje kant. Dra for å dreie.
 *
 * Kontrakt: default-eksporter init(api), api = { stage, controls, getSize, onResize, signal }.
 */
import { createView, cubeEdges, paint, halo, svg } from "./_kubisk3d.js";
import { choiceRow } from "./_controls.js";

const P = (x) => x.toFixed(1);
const fmt = (x, n) => x.toFixed(n).replace(".", ",").replace("-", "−");
const TXT = (size = "var(--text-xs)") =>
  `font-family:var(--font-mono);font-size:${size};fill:var(--fg);paint-order:stroke;stroke:var(--canvas-bg);stroke-width:4px;stroke-linejoin:round`;
const ALPHA = 1.747565;
const N = 3; // ionene med |i|, |j|, |k| ≤ N er tegnet

const IONS = [];
for (let i = -N; i <= N; i++)
  for (let j = -N; j <= N; j++)
    for (let k = -N; k <= N; k++) {
      if (!i && !j && !k) continue;
      const r2 = i * i + j * j + k * k;
      // Motsatt ladning av Cl⁻ i midten når i + j + k er odde: Na⁺, og pluss i α.
      const sgn = (i + j + k) & 1 ? 1 : -1;
      IONS.push({ p: [i, j, k], r2, sgn, m: Math.max(Math.abs(i), Math.abs(j), Math.abs(k)), onFace: [i, j, k] });
    }
const SHELLS = [...new Set(IONS.map((x) => x.r2))].filter((r2) => r2 <= 9).sort((a, b) => a - b); // 1 2 3 4 5 6 8 9
const ROOT = { 1: "R", 2: "√2 R", 3: "√3 R", 4: "2R", 5: "√5 R", 6: "√6 R", 8: "√8 R", 9: "3R" };
const ROOT_TEX = { 1: "R", 2: "\\sqrt2\\,R", 3: "\\sqrt3\\,R", 4: "2R", 5: "\\sqrt5\\,R", 6: "\\sqrt6\\,R", 8: "\\sqrt8\\,R", 9: "3R" };
/** Tall med desimalkomma i TeX. */
const fmtTex = (x, n) => x.toFixed(n).replace(".", "{,}");

/** Vekten til et ion i kuben med halv kant n: 1 inni, ½ på en flate, ¼ på en kant, ⅛ i et hjørne. */
function weight(p, n) {
  let w = 1;
  for (const c of p) {
    if (Math.abs(c) > n) return 0;
    if (Math.abs(c) === n) w /= 2;
  }
  return w;
}
function shellSum(m) {
  let s = 0;
  for (const x of IONS) if (x.r2 <= SHELLS[m - 1]) s += x.sgn / Math.sqrt(x.r2);
  return s;
}
function cubeSum(n) {
  let s = 0;
  for (const x of IONS) s += (weight(x.p, n) * x.sgn) / Math.sqrt(x.r2);
  return s;
}
const SHELL_SUMS = SHELLS.map((_, i) => shellSum(i + 1));
const CUBE_SUMS = [1, 2, 3].map(cubeSum);

export const usesMath = true;

export default function init({ stage, controls, getSize, onResize, signal, mathLabels }) {
  const state = { mode: "kube", step: 1 };
  const view = createView({ stage, signal, yaw: 0.55, pitch: 0.34, onRotate: () => render() });

  const choice = choiceRow({
    ariaLabel: "Hvordan ionene legges til",
    items: [
      { value: "skall", label: "Hele naboskall" },
      { value: "kube", label: "Nøytrale kuber" },
    ],
    onPick: (v) => {
      state.mode = v;
      state.step = 1;
      syncAll();
      render();
    },
    signal,
  });
  const label = document.createElement("label");
  const name = document.createTextNode("");
  const out = document.createElement("output");
  const input = document.createElement("input");
  input.type = "range";
  input.min = "1";
  input.step = "1";
  label.append(name, out, input);
  controls.append(choice.el, label);
  const steps = () => (state.mode === "kube" ? 3 : SHELLS.length);
  function syncAll() {
    choice.sync(state.mode);
    name.textContent = state.mode === "kube" ? "Kuber " : "Naboskall ";
    input.max = String(steps());
    input.value = String(state.step);
    out.textContent = String(state.step);
    input.setAttribute("aria-label", state.mode === "kube" ? "Hvor stor kuben er" : "Hvor mange naboskall som er med");
  }
  input.addEventListener("input", () => {
    state.step = Number(input.value);
    out.textContent = String(state.step);
    render();
  }, { signal });

  function render() {
    const { w, h } = getSize();
    if (w < 120 || h < 160) return;
    mathLabels.clear();
    const math = (x, y, src, color = "var(--fg)", anchor = "middle", size = 14) => mathLabels.add(x, y, src, { color, anchor, size, halo: true });
    const wide = w > 620;
    const cw = wide ? w * 0.5 : w;
    const ch = wide ? h : h * 0.54;
    const gx0 = wide ? cw + 40 : 40;
    const gx1 = w - 16;
    const gy0 = wide ? 26 : ch + 14;
    const gy1 = h - 30;

    // ── krystallen ──
    const kube = state.mode === "kube";
    const n = state.step;
    const reach = (kube ? n * Math.sqrt(3) : Math.sqrt(SHELLS[n - 1])) + 0.35;
    const scale = (Math.min(cw, ch - 24) / (2 * reach)) * 0.96;
    view.frame([0, 0, 0], cw / 2, ch / 2 + 10, scale, reach * 4);
    const items = [];
    if (kube) for (const e of cubeEdges(view, [-n, -n, -n], 2 * n))
      items.push({ kind: "line", a: e.a, b: e.b, stroke: "var(--muted)", sw: 1, op: e.back ? 0.4 : 0.7, dash: e.back ? "3 3" : "" });
    // Overskriften som ord (SVG) og symboler ({ m: TeX }) etter hverandre.
    let head;
    let newest = 0;
    if (kube) head = n === 1 ? ["kube med kant ", { m: "2R" }, ": én enhetscelle"] : ["kube med kant ", { m: `${2 * n}R` }];
    else {
      const r2 = SHELLS[n - 1];
      const ions = IONS.filter((x) => x.r2 === r2);
      newest = r2;
      const opp = ions[0].sgn > 0;
      head = [`naboskall ${n}: ${ions.length} ${opp ? "Na⁺" : "Cl⁻"} i avstand `, { m: ROOT_TEX[r2] }];
    }
    for (const x of IONS) {
      const wgt = kube ? weight(x.p, n) : x.r2 <= SHELLS[n - 1] ? 1 : 0;
      if (!wgt) continue;
      const na = x.sgn > 0;
      const isNew = !kube && x.r2 === newest;
      items.push({
        kind: "atom",
        p: x.p,
        r: na ? 0.15 : 0.24,
        fill: na ? "var(--violet)" : "var(--green)",
        op: 0.25 + 0.75 * wgt,
        stroke: isNew ? "var(--orange)" : "var(--canvas-bg)",
        sw: isNew ? 2 : 1,
      });
    }
    items.push({ kind: "atom", p: [0, 0, 0], r: 0.24, fill: "var(--green)", stroke: "var(--fg)", sw: 2.4 });
    // Vektene på den første kuben: ved ett ion på en flate, en kant og et hjørne, skjøvet utover fra
    // midten i skjermplanet, så merket står utenfor kuben ved siden av sitt ion.
    if (kube && n === 1) {
      const c0 = view.project([0, 0, 0]);
      const V = view.toViewer();
      // Velg de tre ionene som vender mest mot leseren, så merkene ikke står bak kuben.
      const facing = (cands) => cands.sort((a, b) => (b[0] * V[0] + b[1] * V[1] + b[2] * V[2]) - (a[0] * V[0] + a[1] * V[1] + a[2] * V[2]))[0];
      const faces = [], edges = [], corners = [];
      for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) for (const k of [-1, 0, 1]) {
        const m = [i, j, k].filter((c) => c !== 0).length;
        if (m === 1) faces.push([i, j, k]); else if (m === 2) edges.push([i, j, k]); else if (m === 3) corners.push([i, j, k]);
      }
      for (const [p, src] of [[facing(faces), "\\tfrac12"], [facing(edges), "\\tfrac14"], [facing(corners), "\\tfrac18"]]) {
        const [x, y] = view.project(p);
        const dx = x - c0[0], dy = y - c0[1];
        const L = Math.hypot(dx, dy) || 1;
        math(x + (dx / L) * 28, y + (dy / L) * 28, src, "var(--fg)", "middle", 16);
      }
    }
    let body = paint(view, items);
    {
      const color = kube ? "var(--accent)" : "var(--orange)";
      const ch = 0.6 * 0.72 * (parseFloat(getComputedStyle(document.documentElement).fontSize) || 16); // IBM Plex Mono: 0,6 em per tegn
      let x = 10;
      for (const part of head) {
        if (typeof part === "string") {
          body += halo(x, 18, part.replace(/ /g, " "), color, "start", "var(--text-xs)");
          x += (part.endsWith(" ") ? part.trimEnd().length + 0.5 : part.length) * ch;
        } else {
          math(x, 14, part.m, color, "start", 13);
          x += mathLabels.width(part.m, 13);
        }
      }
    }

    // ── grafen: delsummen ──
    const vals = kube ? CUBE_SUMS : SHELL_SUMS;
    const lo = kube ? 0 : -5;
    const hi = kube ? 2.5 : 10;
    const cnt = vals.length;
    const X = (i) => gx0 + 16 + (i / Math.max(1, cnt - 1)) * (gx1 - gx0 - 32);
    const Y = (a) => gy0 + ((hi - a) / (hi - lo)) * (gy1 - gy0);
    let g = "";
    g += `<line x1="${P(gx0)}" y1="${P(gy0)}" x2="${P(gx0)}" y2="${P(gy1)}" style="stroke:var(--muted);stroke-width:1"/>`;
    g += `<line x1="${P(gx0)}" y1="${P(gy1)}" x2="${P(gx1)}" y2="${P(gy1)}" style="stroke:var(--muted);stroke-width:1;opacity:0.5"/>`;
    const ticks = kube ? [0, 1] : [-5, 0, 5, 10];
    for (const t of ticks) {
      g += `<line x1="${P(gx0 - 4)}" y1="${P(Y(t))}" x2="${P(gx0)}" y2="${P(Y(t))}" style="stroke:var(--muted);stroke-width:1"/>`;
      g += `<text x="${P(gx0 - 6)}" y="${P(Y(t) + 4)}" text-anchor="end" style="${TXT()};fill:var(--muted)">${t < 0 ? "−" : ""}${Math.abs(t)}</text>`;
    }
    if (!kube) g += `<line x1="${P(gx0)}" y1="${P(Y(0))}" x2="${P(gx1)}" y2="${P(Y(0))}" style="stroke:var(--muted);stroke-width:1;opacity:0.6"/>`;
    g += `<line x1="${P(gx0)}" y1="${P(Y(ALPHA))}" x2="${P(gx1)}" y2="${P(Y(ALPHA))}" style="stroke:var(--fg);stroke-width:1.2;stroke-dasharray:5 4;opacity:0.7"/>`;
    g += `<text x="${P(gx0 - 6)}" y="${P(Y(ALPHA) + 4)}" text-anchor="end" style="${TXT()}">1,75</text>`;
    for (let i = 0; i < cnt; i++) {
      g += `<text x="${P(X(i))}" y="${P(gy1 + 16)}" text-anchor="middle" style="${TXT()};fill:var(--muted)">${i + 1}</text>`;
    }
    math(gx0 + 6, gy0 + 8, "\\alpha", "var(--muted)", "start");
    let d = "";
    for (let i = 0; i < n; i++) d += `${i ? "L" : "M"}${P(X(i))} ${P(Y(vals[i]))}`;
    const col = kube ? "var(--accent)" : "var(--orange)";
    g += `<path d="${d}" style="fill:none;stroke:${col};stroke-width:2"/>`;
    for (let i = 0; i < n; i++)
      g += `<circle cx="${P(X(i))}" cy="${P(Y(vals[i]))}" r="${i === n - 1 ? 5.5 : 3.5}" style="fill:${col};stroke:var(--canvas-bg);stroke-width:1.5"/>`;
    const v = vals[n - 1];
    const lx = X(n - 1);
    const above = kube || v > ALPHA;
    math(lx + (n === cnt ? -8 : 8), Y(v) + (above ? -14 : 14), `\\alpha = ${fmtTex(v, 3)}`, col, n === cnt ? "end" : "start");

    stage.innerHTML = svg(w, h, body + g,
      `NaCl rundt ett Cl⁻-ion. ${kube ? `Den nøytrale kuben med kant ${2 * n}R` : `De ${n} nærmeste skallene`} gir delsummen ${fmt(v, 3)}; hele krystallen gir 1,748.`);
  }

  onResize(render);
  syncAll();
  render();
}
