/**
 * Miller-plan i en kubisk krystall, TFY4220 modul 01.
 *
 * Kuben med kant a (lengdeenheten) og aksene x, y og z langs kantene, ut fra
 * hjørnet O. For indeksene (h k l) tegnes planfamilien h x + k y + l z = m a,
 * m heltall, der den skjærer kuben. Pila står normalt på planene: den starter i
 * hjørnet av kuben der h x + k y + l z er minst (O når ingen indeks er negativ)
 * og ender på neste plan, som er tegnet sterkere, så lengden er planavstanden d.
 * Den stiplede forlengelsen er retningen [h k l]. Skjæringspunktene til det
 * sterke planet er merket på aksene.
 *
 * Gitterpunktene i kuben (sc, bcc eller fcc) som ligger på et av planene, er
 * tegnet fulle, de som ligger mellom planene, svake.
 * Dra for å dreie kuben.
 *
 * Kontrakt: default-eksporter init(api), api = { stage, controls, getSize,
 * onResize, signal }.
 */
import { choiceRow, textField, parseHkl, hklTex } from "./_controls.js";
import { createView, cubeEdges, paint, svg } from "./_kubisk3d.js";

const CELL = {
  sc: [[0, 0, 0]],
  bcc: [[0, 0, 0], [0.5, 0.5, 0.5]],
  fcc: [[0, 0, 0], [0.5, 0.5, 0], [0.5, 0, 0.5], [0, 0.5, 0.5]],
};
const CORNERS = [];
for (const i of [0, 1]) for (const j of [0, 1]) for (const k of [0, 1]) CORNERS.push([i, j, k]);
const EDGES = [];
for (const c of CORNERS) {
  for (let ax = 0; ax < 3; ax++) {
    if (c[ax] === 0) {
      const d = c.slice();
      d[ax] = 1;
      EDGES.push([c, d]);
    }
  }
}

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** Skjæringen mellom planet n·r = m og kuben [0, 1]³, som et sortert mangekant. */
function slice(n, m) {
  const pts = [];
  for (const [a, b] of EDGES) {
    const fa = dot(n, a) - m;
    const fb = dot(n, b) - m;
    if (Math.abs(fa) < 1e-9) pts.push(a);
    if ((fa < -1e-9 && fb > 1e-9) || (fa > 1e-9 && fb < -1e-9)) {
      const t = fa / (fa - fb);
      pts.push([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1]), a[2] + t * (b[2] - a[2])]);
    }
  }
  if (Math.abs(dot(n, [1, 1, 1]) - m) < 1e-9) pts.push([1, 1, 1]);
  // Fjern like punkter og sorter rundt midtpunktet i planet.
  const uniq = [];
  for (const p of pts) if (!uniq.some((q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) < 1e-7)) uniq.push(p);
  if (uniq.length < 3) return null;
  const c = [0, 1, 2].map((d) => uniq.reduce((s, p) => s + p[d], 0) / uniq.length);
  const L = Math.hypot(...n);
  const nn = n.map((x) => x / L);
  const ref = [uniq[0][0] - c[0], uniq[0][1] - c[1], uniq[0][2] - c[2]];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const ref2 = cross(nn, ref);
  return uniq
    .map((p) => {
      const v = [p[0] - c[0], p[1] - c[1], p[2] - c[2]];
      return { p, t: Math.atan2(dot(v, ref2), dot(v, ref)) };
    })
    .sort((x, y) => x.t - y.t)
    .map((x) => x.p);
}

/** «a/√3», «a/2» eller «a» for planavstanden a/√s. */
function dText(s) {
  const r = Math.round(Math.sqrt(s));
  if (r * r === s) return r === 1 ? "a" : `a/${r}`;
  return `a/√${s}`;
}
/** Planavstanden i TeX. */
function dTex(s) {
  const r = Math.round(Math.sqrt(s));
  if (r * r === s) return r === 1 ? "a" : `a/${r}`;
  return `a/\\sqrt{${s}}`;
}

export const usesMath = true;

export default function init({ stage, controls, getSize, onResize, signal, mathLabels, tex }) {
  const state = { hkl: [1, 1, 1], lattice: "sc" };

  const field = textField({
    labelHtml: tex("(hkl)"),
    ariaLabel: "Miller-indeksene h, k og l, hver mellom −3 og 3, for eksempel 111 eller 1 -1 0",
    value: "111",
    width: "5em",
    mode: "text",
    onInput: (v) => {
      const p = parseHkl(v);
      const ok = p && p.some((x) => x !== 0) && p.every((x) => Math.abs(x) <= 3);
      field.input.style.borderColor = ok ? "var(--border)" : "var(--red)";
      note.hidden = ok;
      if (!ok) return;
      state.hkl = p;
      render();
    },
    signal,
  });
  const lat = choiceRow({
    ariaLabel: "Gitter",
    items: [
      { value: "sc", label: "sc" },
      { value: "bcc", label: "bcc" },
      { value: "fcc", label: "fcc" },
    ],
    onPick: (v) => {
      state.lattice = v;
      lat.sync(v);
      render();
    },
    signal,
  });
  lat.el.style.flexBasis = "auto";
  const note = document.createElement("p");
  note.className = "sim-readout";
  note.textContent = "Tre heltall mellom −3 og 3, ikke alle null, for eksempel 1 1 0.";
  note.hidden = true;
  controls.append(field.el, lat.el, note);

  const view = createView({ stage, signal, yaw: 0.62, pitch: 0.42, onRotate: () => render() });

  function render() {
    const { w, h } = getSize();
    if (w < 60 || h < 60) return;
    mathLabels.clear();
    // Etiketter i KaTeX ved et punkt i kuben; dx/dy som for SVG-tekstene, y er midten (grunnlinjen var ~5 px lavere).
    const maths = [];
    const mathAt = (p, src, color, dx = 0, dy = 0) => maths.push({ p, src, color, dx, dy: dy - 5 });
    const n = state.hkl;
    view.frame([0.45, 0.45, 0.45], w / 2 + 6, h / 2 + 12, Math.min(w, h - 40) / 2.25, 5);
    const items = [];

    for (const e of cubeEdges(view, [0, 0, 0], 1)) items.push({ kind: "line", a: e.a, b: e.b, stroke: "var(--border-strong)", sw: 1.2, dash: e.back ? "3 4" : undefined, op: 0.8, lift: -0.4 });

    // Aksene, med en kort stiplet stump bakover for negative skjæringspunkter.
    const axes = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
    axes.forEach((u, i) => {
      items.push({ kind: "arrow", a: [0, 0, 0], b: u.map((x) => x * 1.32), color: "var(--muted)", sw: 1.6, lift: 2 });
      items.push({ kind: "line", a: [0, 0, 0], b: u.map((x) => -x * 0.4), stroke: "var(--muted)", sw: 1, dash: "3 4", op: 0.7, lift: 2 });
      mathAt(u.map((x) => x * 1.43), "xyz"[i], "var(--muted)", 0, 5);
    });

    // Planfamilien.
    const vals = CORNERS.map((c) => dot(n, c));
    const mMin = Math.round(Math.min(...vals));
    const mMax = Math.round(Math.max(...vals));
    // Pila starter i hjørnet der h x + k y + l z er minst, og ender på neste plan.
    const start = CORNERS[vals.indexOf(Math.min(...vals))];
    const mMain = mMin + 1;
    for (let m = mMin; m <= mMax; m++) {
      const poly = slice(n, m);
      if (!poly) continue;
      const main = m === mMain;
      items.push({ kind: "poly", pts: poly, fill: "var(--orange)", op: main ? 0.28 : 0.09, stroke: "var(--orange)", sw: main ? 2 : 1, lift: main ? 0.05 : 0 });
    }

    // Skjæringspunktene for det sterke planet.
    n.forEach((x, i) => {
      if (x === 0 || mMain === 0) return;
      const p = [0, 0, 0];
      p[i] = mMain / x;
      if (p[i] < -0.45 || p[i] > 1.05) return;
      items.push({ kind: "atom", p, r: 0.03, fill: "var(--orange)", stroke: "var(--canvas-bg)", sw: 1.5, lift: 3 });
      // Navnet droppes når skjæringspunktet ligger for nær O til å kunne leses.
      const [ox, oy] = view.project([0, 0, 0]);
      const [px, py] = view.project(p);
      if (Math.hypot(px - ox, py - oy) < 22) return;
      const q = Math.abs(mMain / x);
      const num = Math.abs(q - 1) < 1e-9 ? "a" : Math.abs(1 / q - Math.round(1 / q)) < 1e-9 ? `a/${Math.round(1 / q)}` : `${String(Math.round(q * 100) / 100).replace(".", "{,}")}a`;
      mathAt(p, (p[i] < 0 ? "-" : "") + num, "var(--orange)", i === 2 ? -18 : 0, i === 2 ? 4 : 17);
    });

    // Gitterpunktene, fulle på planene og svake mellom dem.
    for (const c of CORNERS) {
      for (const b of CELL[state.lattice]) {
        const p = [c[0] + b[0], c[1] + b[1], c[2] + b[2]];
        if (p.some((x) => x > 1 + 1e-9)) continue;
        const v = dot(n, p);
        const on = Math.abs(v - Math.round(v)) < 1e-9;
        items.push({ kind: "atom", p, r: on ? 0.055 : 0.045, fill: "var(--accent)", op: on ? 1 : 0.28, strokeOp: on ? 1 : 0.4 });
      }
    }

    // Normalen fra O til planet m = 1, med lengde d, og retningen [hkl] videre.
    const s = dot(n, n);
    const foot = n.map((x, i) => start[i] + x / s);
    const unit = n.map((x) => x / Math.sqrt(s));
    items.push({ kind: "arrow", a: start, b: foot, color: "var(--fg)", sw: 2.4, lift: 4 });
    items.push({ kind: "line", a: foot, b: unit.map((x, i) => foot[i] + x * 0.5), stroke: "var(--fg)", sw: 1.6, dash: "4 4", lift: 4 });
    mathAt(foot.map((x, i) => (x + start[i]) / 2), "d", "var(--fg)", -9, -6);
    mathAt([0, 0, 0], "O", "var(--fg)", -12, 16);

    const body = paint(view, items);
    for (const m of maths) {
      const [x, y] = view.project(m.p);
      mathLabels.add(x + m.dx, y + m.dy, m.src, { color: m.color, size: 15, halo: true });
    }
    // Navnet på planet og planavstanden, med strek over negative indekser.
    mathLabels.add(10, 17, `(${hklTex(n)})\\text{: }d = ${dTex(s)}`, { anchor: "start", size: 15, halo: true });
    stage.innerHTML = svg(w, h, body, `Planene (${n.join(" ")}) i en kubisk krystall, med planavstand ${dText(s)}`);
  }

  lat.sync(state.lattice);
  onResize(render);
  render();
}
