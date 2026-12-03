/**
 * De tre kubiske gitrene, TFY4220 modul 01.
 *
 * Enkel kubisk (sc), romsentrert (bcc) og flatesentrert (fcc), med kanten a
 * som lengdeenhet. Fire visninger:
 *   kube           én konvensjonell kube med gitterpunktene sine
 *   naboer         en blokk på 2 × 2 × 2 kuber, punktet i midten og de nærmeste
 *                  naboene, med avstanden skrevet på én av linjene
 *   primitiv celle de primitive vektorene fra forelesningen og romboederet de
 *                  spenner ut, i og ved én kube: for fcc fra et hjørne til tre
 *                  flatesentre, for bcc fra romsenteret til tre hjørner
 *   kuler          harde kuler; kulene langs linja der de berører, er tegnet
 *                  fulle, de andre svake
 * Dra for å dreie krystallen.
 *
 * Kontrakt: default-eksporter init(api), api = { stage, controls, getSize,
 * onResize, signal }.
 */
import { choiceRow } from "./_controls.js";
import { createView, cubeEdges, paint, halo, svg } from "./_kubisk3d.js";

const SQ2 = Math.SQRT2;
const SQ3 = Math.sqrt(3);

/** Gitterpunktene i én kube [0, 1]³. */
const CELL = {
  sc: [[0, 0, 0]],
  bcc: [[0, 0, 0], [0.5, 0.5, 0.5]],
  fcc: [[0, 0, 0], [0.5, 0.5, 0], [0.5, 0, 0.5], [0, 0.5, 0.5]],
};
/** Primitive vektorer som i forelesningen. */
const PRIM = {
  sc: [[1, 0, 0], [0, 1, 0], [0, 0, 1]],
  bcc: [[0.5, 0.5, -0.5], [-0.5, 0.5, 0.5], [0.5, -0.5, 0.5]],
  fcc: [[0.5, 0.5, 0], [0, 0.5, 0.5], [0.5, 0, 0.5]],
};
/** Hvor de primitive vektorene starter, så romboederet ligger i og ved én kube. */
const PRIM_O = { sc: [0, 0, 0], bcc: [0.5, 0.5, 0.5], fcc: [0, 0, 0] };
/** Kulene langs linja der de berører. */
const TOUCHING = {
  sc: [[0, 0, 0], [1, 0, 0]],
  bcc: [[0, 0, 0], [0.5, 0.5, 0.5], [1, 1, 1]],
  fcc: [[0, 0, 0], [0.5, 0, 0.5], [1, 0, 1]],
};
const INFO = {
  sc: { count: "8 · ⅛ = 1", nn: 6, dist: "a", vol: "V = a³", r: 0.5, touch: [[0, 0, 0], [1, 0, 0]], touchTxt: "2r = a", f: "0,52" },
  bcc: { count: "8 · ⅛ + 1 = 2", nn: 8, dist: "a√3/2", vol: "V = a³/2", r: SQ3 / 4, touch: [[0, 0, 0], [1, 1, 1]], touchTxt: "4r = a√3", f: "0,68" },
  fcc: { count: "8 · ⅛ + 6 · ½ = 4", nn: 12, dist: "a/√2", vol: "V = a³/4", r: SQ2 / 4, touch: [[0, 0, 0], [1, 0, 1]], touchTxt: "4r = a√2", f: "0,74" },
};
/** De samme uttrykkene i TeX, til etikettene i KaTeX (tekstene over går til aria-label). */
const TEX = {
  sc: { count: "8 \\cdot \\tfrac18 = 1", dist: "a", vol: "V = a^3", touch: "2r = a" },
  bcc: { count: "8 \\cdot \\tfrac18 + 1 = 2", dist: "a\\sqrt3/2", vol: "V = a^3/2", touch: "4r = a\\sqrt3" },
  fcc: { count: "8 \\cdot \\tfrac18 + 6 \\cdot \\tfrac12 = 4", dist: "a/\\sqrt2", vol: "V = a^3/4", touch: "4r = a\\sqrt2" },
};

/** Alle gitterpunkter i [lo, hi]³ (enheter av a). */
function points(lattice, lo, hi) {
  const out = [];
  const eps = 1e-9;
  for (let i = Math.floor(lo) - 1; i <= hi; i++) {
    for (let j = Math.floor(lo) - 1; j <= hi; j++) {
      for (let k = Math.floor(lo) - 1; k <= hi; k++) {
        for (const b of CELL[lattice]) {
          const p = [i + b[0], j + b[1], k + b[2]];
          if (p.every((c) => c >= lo - eps && c <= hi + eps)) out.push(p);
        }
      }
    }
  }
  return out;
}
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

export const usesMath = true;

export default function init({ stage, controls, getSize, onResize, signal, mathLabels }) {
  const state = { lattice: "bcc", mode: "kube" };

  const lat = choiceRow({
    ariaLabel: "Gitter",
    items: [
      { value: "sc", label: "sc" },
      { value: "bcc", label: "bcc" },
      { value: "fcc", label: "fcc" },
    ],
    onPick: (v) => {
      state.lattice = v;
      sync();
      render();
    },
    signal,
  });
  const mode = choiceRow({
    ariaLabel: "Visning",
    items: [
      { value: "kube", label: "Kube" },
      { value: "naboer", label: "Naboer" },
      { value: "primitiv", label: "Primitiv celle" },
      { value: "kuler", label: "Kuler" },
    ],
    onPick: (v) => {
      state.mode = v;
      sync();
      render();
    },
    signal,
  });
  controls.append(lat.el, mode.el);
  const sync = () => {
    lat.sync(state.lattice);
    mode.sync(state.mode);
  };

  const view = createView({ stage, signal, yaw: 0.5, pitch: 0.36, onRotate: () => render() });

  function render() {
    const { w, h } = getSize();
    if (w < 60 || h < 60) return;
    mathLabels.clear();
    const L = state.lattice;
    const info = INFO[L];
    const tx = TEX[L];
    // Etiketter i KaTeX over tegningen, ved et punkt i krystallen eller et punkt på skjermen.
    // (y er midten av etiketten; SVG-tekstene hadde grunnlinjen ~5 px lavere.)
    const maths = [];
    const mathAt = (where, src, color, dy = 0) => maths.push({ where, src, color, dy });
    const block = state.mode === "naboer";
    const size = block ? 2 : 1;
    // Romboederet til bcc stikker en halv kant ut av kuben, så den visningen sentreres litt ut.
    const c = state.mode === "primitiv" && L === "bcc" ? 0.7 : size / 2;
    const span = state.mode === "primitiv" && L === "bcc" ? 1.4 : size;
    // Skala: kuben (eller blokken) skal fylle det meste av stagen uansett dreining.
    // Med kuler stikker hjørnekulene en radius ut av kuben på hver side.
    const scale = state.mode === "kuler" ? Math.min(w, h - 30) / ((1 + 2 * info.r) * 1.7) : Math.min(w, h - 30) / (span * 1.85);
    view.frame([c, c, c], w / 2, h / 2 + 10, scale, state.mode === "kuler" ? 9 : size * 4);
    // Atomradius i kube-visningen; kantene kuttes ved atomkanten så de ikke ligger over hjørneatomene.
    const rPt = 0.075;
    const items = [];
    const edge = "var(--border-strong)";

    // Kantene: én kube, eller blokken med de indre kantene svakere.
    if (block) {
      for (let i = 0; i <= 1; i++) {
        for (let j = 0; j <= 1; j++) {
          for (let k = 0; k <= 1; k++) {
            for (const e of cubeEdges(view, [i, j, k], 1)) items.push({ kind: "line", a: e.a, b: e.b, stroke: edge, sw: 1, op: 0.35, dash: e.back ? "3 4" : undefined, lift: -0.02 });
          }
        }
      }
    } else {
      const cut = state.mode === "kuler" ? 0 : rPt;
      for (const e of cubeEdges(view, [0, 0, 0], 1)) items.push({ kind: "line", a: e.a, b: e.b, stroke: edge, sw: 1.4, dash: e.back ? "3 4" : undefined, lift: state.mode === "kuler" ? 3 : -0.02, ra: cut, rb: cut, op: state.mode === "kuler" ? 0.7 : 1 });
    }

    let label = "";
    let note = "";
    if (state.mode === "kube") {
      for (const p of points(L, 0, 1)) items.push({ kind: "atom", p, r: rPt, fill: "var(--accent)" });
      label = `${info.count} ${L === "sc" ? "gitterpunkt" : "gitterpunkter"}`;
      mathAt({ p: [0.5, 0, 0] }, "a", "var(--muted)", 12);
    } else if (state.mode === "naboer") {
      const mid = [1, 1, 1];
      const all = points(L, 0, 2);
      const nnDist = Math.min(...all.filter((p) => dist(p, mid) > 1e-6).map((p) => dist(p, mid)));
      let first = null;
      for (const p of all) {
        const d = dist(p, mid);
        if (d < 1e-6) {
          items.push({ kind: "atom", p, r: 0.11, fill: "var(--orange)" });
        } else if (Math.abs(d - nnDist) < 1e-6) {
          items.push({ kind: "atom", p, r: 0.09, fill: "var(--accent)" });
          items.push({ kind: "line", a: mid, b: p, stroke: "var(--orange)", sw: 2, ra: 0.11, rb: 0.09 });
          // Avstanden skrives på linjen som er lengst på skjermen, så den ikke dekker midtpunktet.
          const pl = (q) => { const [x1, y1] = view.project(mid); const [x2, y2] = view.project(q); return Math.hypot(x2 - x1, y2 - y1); };
          if (!first || pl(p) > pl(first)) first = p;
        } else {
          items.push({ kind: "atom", p, r: 0.06, fill: "var(--accent)", op: 0.22, strokeOp: 0.3 });
        }
      }
      label = `${info.nn} nærmeste naboer`;
      if (first) {
        // Til siden for linjen, normalt på den på skjermen.
        const [x1, y1] = view.project(mid);
        const [x2, y2] = view.project(first);
        const L = Math.hypot(x2 - x1, y2 - y1) || 1;
        const nx = -(y2 - y1) / L;
        const ny = (x2 - x1) / L;
        const sgn = ny > 0 ? -1 : 1;
        mathAt({ screen: [x1 + 0.7 * (x2 - x1) + sgn * nx * 18, y1 + 0.7 * (y2 - y1) + sgn * ny * 18] }, tx.dist, "var(--orange)");
      }
    } else if (state.mode === "primitiv") {
      const O = PRIM_O[L];
      const [v1, v2, v3] = PRIM[L];
      const corners = [];
      for (const i of [0, 1]) for (const j of [0, 1]) for (const k of [0, 1]) {
        corners.push(add(O, [i * v1[0] + j * v2[0] + k * v3[0], i * v1[1] + j * v2[1] + k * v3[1], i * v1[2] + j * v2[2] + k * v3[2]]));
      }
      const onCell = (p) => corners.some((q) => dist(p, q) < 1e-6);
      // Punktene i kuben, og hjørnene av romboederet som ligger utenfor den.
      const pts = points(L, 0, 1);
      for (const q of corners) if (!pts.some((p) => dist(p, q) < 1e-6)) pts.push(q);
      for (const p of pts) {
        if (onCell(p)) items.push({ kind: "atom", p, r: 0.07, fill: "var(--accent)" });
        else items.push({ kind: "atom", p, r: 0.055, fill: "var(--accent)", op: 0.3, strokeOp: 0.3 });
      }
      // Romboederets flater og kanter. Hjørne-indeks: 4i + 2j + k.
      const C = (i, j, k) => corners[4 * i + 2 * j + k];
      const faces = [
        [C(0, 0, 0), C(1, 0, 0), C(1, 1, 0), C(0, 1, 0)],
        [C(0, 0, 1), C(1, 0, 1), C(1, 1, 1), C(0, 1, 1)],
        [C(0, 0, 0), C(1, 0, 0), C(1, 0, 1), C(0, 0, 1)],
        [C(0, 1, 0), C(1, 1, 0), C(1, 1, 1), C(0, 1, 1)],
        [C(0, 0, 0), C(0, 1, 0), C(0, 1, 1), C(0, 0, 1)],
        [C(1, 0, 0), C(1, 1, 0), C(1, 1, 1), C(1, 0, 1)],
      ];
      for (const f of faces) items.push({ kind: "poly", pts: f, fill: "var(--orange)", op: 0.1, stroke: "var(--orange)", sw: 1.3, lift: -0.05 });
      const tips = [v1, v2, v3].map((v) => add(O, v));
      tips.forEach((t, i) => {
        items.push({ kind: "arrow", a: O, b: t, color: "var(--orange)", sw: 2.6, lift: 0.3 });
        mathAt({ p: add(O, [0.6 * PRIM[L][i][0], 0.6 * PRIM[L][i][1], 0.6 * PRIM[L][i][2]]) }, `\\vec a_${i + 1}`, "var(--orange)", -13);
      });
      label = info.vol;
    } else {
      // Harde kuler. Kulene tegnes ugjennomsiktige; linja der de berører, øverst.
      const touching = (p) => TOUCHING[L].some((q) => dist(p, q) < 1e-6);
      for (const p of points(L, 0, 1)) {
        if (touching(p)) items.push({ kind: "atom", p, r: info.r, fill: "var(--accent)", op: 0.9, stroke: "var(--canvas-bg)", sw: 1.5 });
        else items.push({ kind: "atom", p, r: info.r, fill: "var(--accent)", op: 0.1, stroke: "var(--accent)", sw: 1, strokeOp: 0.35 });
      }
      const [a, b] = info.touch;
      items.push({ kind: "line", a, b, stroke: "var(--orange)", sw: 2.6, lift: 5 });
      // Merket står like utenfor kula på midten, normalt på linja på skjermen: over de
      // mørke kulene forsvinner rottegnet (KaTeX tegner det som SVG, uten kant).
      {
        const [x1, y1] = view.project(a);
        const [x2, y2] = view.project(b);
        const [xm, ym, , fm] = view.project([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]);
        const len = Math.hypot(x2 - x1, y2 - y1) || 1;
        let nx = -(y2 - y1) / len;
        let ny = (x2 - x1) / len;
        if (ny > 0) [nx, ny] = [-nx, -ny];
        const rs = info.r * view.scale * fm;
        const ext = Math.abs(nx) * (mathLabels.width(tx.touch, 15) / 2) + Math.abs(ny) * 10;
        mathAt({ screen: [xm + nx * (rs + 8 + ext), ym + ny * (rs + 8 + ext)] }, tx.touch, "var(--orange)");
      }
      label = `pakningsgrad ${info.f}`;
    }

    let body = paint(view, items);
    for (const m of maths) {
      const [x, y] = m.where.screen ?? view.project(m.where.p);
      mathLabels.add(x, y + m.dy, m.src, { color: m.color, size: 15, halo: true });
    }
    // Overskriften: regnestykket eller volumet i KaTeX, ordene i SVG etter.
    const head = state.mode === "kube" ? tx.count : state.mode === "primitiv" ? tx.vol : null;
    if (head) {
      mathLabels.add(10, 17, head, { anchor: "start", size: 15, halo: true });
      if (state.mode === "kube") body += halo(10 + mathLabels.width(head, 15) + 8, 22, L === "sc" ? "gitterpunkt" : "gitterpunkter", "var(--fg)", "start");
    } else body += halo(10, 22, label, "var(--fg)", "start");
    if (note) body += halo(10, 40, note, "var(--muted)", "start");
    stage.innerHTML = svg(w, h, body, `${L}-gitteret: ${label}`);
  }

  sync();
  onResize(render);
  render();
}
