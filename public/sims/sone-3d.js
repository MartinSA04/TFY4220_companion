/**
 * Brillouin-sonen i tre dimensjoner, for TFY4220, modulen «Ewald-kulen, strukturfaktoren og
 * Brillouin-sonen».
 *
 * Den første Brillouin-sonen til et kubisk krystallgitter (sc, bcc eller fcc), bygd av planene som
 * halverer de korteste resiproke gittervektorene. Punktene er det resiproke gitteret rundt Γ
 * (origo), i enheter av 2π/a: de nærmeste er fylt, og for fcc er de nest nærmeste tomme. b₁, b₂ og
 * b₃ er de primitive resiproke vektorene. For fcc tar «Nest nærmeste punkter» med eller tar bort
 * planene som kutter hjørnene av oktaederet; i sc og bcc berører de nest nærmeste planene bare sonen,
 * så knappen er av. Hvert gitter har sin egen skala; fcc har samme skala med og uten de nest nærmeste.
 *
 * Dra for å dreie. Flatene som vender mot leseren er svakt fylt, kantene bak er stiplet.
 *
 * Kontrakt: default-eksporter init(api), api = { stage, controls, getSize, onResize, signal }.
 */
import { choiceRow } from "./_controls.js";
import { createView, paint, svg } from "./_kubisk3d.js";



// Resiproke gitre i enheter av 2π/a.
const LATTICES = {
  sc: {
    label: "sc",
    recip: "sc",
    near: [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]],
    next: [],
    b: [[1, 0, 0], [0, 1, 0], [0, 0, 1]],
  },
  bcc: { label: "bcc", recip: "fcc", near: [], next: [], b: [[0, 1, 1], [1, 0, 1], [1, 1, 0]] },
  fcc: { label: "fcc", recip: "bcc", near: [], next: [], b: [[-1, 1, 1], [1, -1, 1], [1, 1, -1]] },
};
for (const sx of [1, -1])
  for (const sy of [1, -1]) {
    LATTICES.bcc.near.push([sx, sy, 0], [sx, 0, sy], [0, sx, sy]);
    for (const sz of [1, -1]) LATTICES.fcc.near.push([sx, sy, sz]);
  }
// Bare i fcc kutter planene til de nest nærmeste punktene; i sc og bcc berører de bare sonen.
for (const s of [2, -2]) LATTICES.fcc.next.push([s, 0, 0], [0, s, 0], [0, 0, s]);

const dot = (u, v) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
const cross = (u, v) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
const sub = (u, v) => [u[0] - v[0], u[1] - v[1], u[2] - v[2]];
const scl = (u, s) => [u[0] * s, u[1] * s, u[2] * s];
const nrm = (u) => scl(u, 1 / Math.hypot(...u));

/** Sonen som snittet av halvrommene G·k ≤ |G|²/2: hjørner og flater (ordnede hjørner). */
function polyhedron(Gs) {
  const planes = Gs.map((G) => ({ n: G, d: dot(G, G) / 2 }));
  const verts = [];
  for (let i = 0; i < planes.length; i++)
    for (let j = i + 1; j < planes.length; j++)
      for (let k = j + 1; k < planes.length; k++) {
        const [a, b, c] = [planes[i], planes[j], planes[k]];
        const bc = cross(b.n, c.n);
        const det = dot(a.n, bc);
        if (Math.abs(det) < 1e-9) continue;
        const p = scl(sub(sub(scl(bc, a.d), scl(cross(a.n, c.n), b.d)), scl(cross(b.n, a.n), c.d)), 1 / det);
        // p = (d_a (b×c) + d_b (c×a) + d_c (a×b)) / det
        const q = scl([
          a.d * bc[0] + b.d * cross(c.n, a.n)[0] + c.d * cross(a.n, b.n)[0],
          a.d * bc[1] + b.d * cross(c.n, a.n)[1] + c.d * cross(a.n, b.n)[1],
          a.d * bc[2] + b.d * cross(c.n, a.n)[2] + c.d * cross(a.n, b.n)[2],
        ], 1 / det);
        void p;
        if (planes.every((pl) => dot(pl.n, q) <= pl.d + 1e-7) && !verts.some((v) => Math.hypot(...sub(v, q)) < 1e-6)) verts.push(q);
      }
  const faces = [];
  for (const pl of planes) {
    const on = verts.filter((v) => Math.abs(dot(pl.n, v) - pl.d) < 1e-6);
    if (on.length < 3) continue;
    const c = scl(on.reduce((s, v) => [s[0] + v[0], s[1] + v[1], s[2] + v[2]], [0, 0, 0]), 1 / on.length);
    const n = nrm(pl.n);
    const e1 = nrm(sub(on[0], c));
    const e2 = cross(n, e1);
    on.sort((u, v) => Math.atan2(dot(sub(u, c), e2), dot(sub(u, c), e1)) - Math.atan2(dot(sub(v, c), e2), dot(sub(v, c), e1)));
    faces.push({ n, pts: on, G: pl.n });
  }
  return faces;
}

export const usesMath = true;

export default function init({ stage, controls, getSize, onResize, signal, mathLabels }) {
  const state = { lat: "fcc", next: true };
  const cache = {};
  const faces = () => {
    const key = `${state.lat}-${state.next && state.lat === "fcc"}`;
    if (!cache[key]) {
      const L = LATTICES[state.lat];
      cache[key] = polyhedron(state.next && state.lat === "fcc" ? [...L.near, ...L.next] : L.near);
    }
    return cache[key];
  };

  const choice = choiceRow({
    ariaLabel: "Gitteret til krystallen",
    items: Object.entries(LATTICES).map(([value, l]) => ({ value, label: l.label })),
    onPick: (v) => {
      state.lat = v;
      sync();
      render();
    },
    signal,
  });
  const nextBtn = document.createElement("button");
  nextBtn.type = "button";
  nextBtn.className = "sim-btn";
  nextBtn.textContent = "Nest nærmeste punkter";
  nextBtn.addEventListener("click", () => {
    state.next = !state.next;
    sync();
    render();
  }, { signal });
  const row = document.createElement("div");
  row.style.cssText = "display:flex;flex-wrap:wrap;gap:6px";
  row.append(nextBtn);
  controls.append(choice.el, row);
  const sync = () => {
    choice.sync(state.lat);
    nextBtn.disabled = state.lat !== "fcc";
    nextBtn.setAttribute("aria-pressed", String(state.lat === "fcc" && state.next));
  };

  const view = createView({ stage, signal, yaw: 0.42, pitch: 0.36, onRotate: () => render() });

  function render() {
    const { w, h } = getSize();
    if (w < 80 || h < 80) return;
    mathLabels.clear();
    const L = LATTICES[state.lat];
    // Etiketter i KaTeX ved et punkt i rommet; dx/dy som SVG-tekstene hadde, y er midten.
    const maths = [];
    const showNext = state.next && state.lat === "fcc";
    // Fcc beholder samme skala med og uten de nest nærmeste punktene, så kuttet ikke ser ut som en krymping.
    const reach = Math.max(...[...L.near, ...L.next].map((G) => Math.hypot(...G)));
    const scale = Math.min(w, h) / (2 * reach + 0.8);
    view.frame([0, 0, 0], w / 2, h / 2 + 6, scale, 9);
    const V = view.toViewer();
    const F = faces();
    const items = [];

    // Flatene og kantene.
    const edges = new Map();
    for (const f of F) {
      const front = dot(f.n, V) > 0;
      if (front) items.push({ kind: "poly", pts: f.pts, fill: "var(--accent)", op: 0.12, lift: -0.4 });
      for (let i = 0; i < f.pts.length; i++) {
        const a = f.pts[i];
        const b = f.pts[(i + 1) % f.pts.length];
        const key = [a, b].map((p) => p.map((x) => x.toFixed(4)).join(",")).sort().join("|");
        const e = edges.get(key) || { a, b, front: false };
        e.front = e.front || front;
        edges.set(key, e);
      }
    }
    for (const e of edges.values())
      items.push(e.front
        ? { kind: "line", a: e.a, b: e.b, stroke: "var(--accent)", sw: 2, lift: 0.3 }
        : { kind: "line", a: e.a, b: e.b, stroke: "var(--accent)", sw: 1.1, dash: "4 4", op: 0.7, lift: -0.6 });

    // Punktene i det resiproke gitteret.
    for (const G of L.near) items.push({ kind: "atom", p: G, r: 0.075, fill: "var(--violet)", stroke: "var(--violet)", sw: 1.2 });
    if (showNext)
      for (const G of L.next) items.push({ kind: "atom", p: G, r: 0.075, fill: "var(--violet)", op: 0, stroke: "var(--violet)", sw: 1.4 });

    // b₁, b₂, b₃ fra Γ.
    L.b.forEach((b, i) => {
      items.push({ kind: "arrow", a: [0, 0, 0], b: scl(b, 0.92), color: "var(--violet)", sw: 2 });
      maths.push({ p: scl(b, 1.0), src: `\\vec b_${i + 1}`, color: "var(--violet)", dx: 12, dy: -13 });
    });
    items.push({ kind: "atom", p: [0, 0, 0], r: 0.05, fill: "var(--fg)", lift: 0.5 });
    maths.push({ p: [0, 0, 0], src: "\\Gamma", color: "var(--fg)", dx: -10, dy: 11 });
    let body = paint(view, items);
    for (const m of maths) {
      const [x, y] = view.project(m.p);
      mathLabels.add(x + m.dx, y + m.dy, m.src, { color: m.color, size: 15, halo: true });
    }
    const shape = state.lat === "sc" ? "kube" : state.lat === "bcc" ? "rombedodekaeder" : showNext ? "avkuttet oktaeder" : "oktaeder";
    body += `<text x="10" y="20" style="font-family:var(--font-mono);font-size:var(--text-xs);fill:var(--muted)">resiprokt gitter: ${L.recip}</text>`;
    stage.innerHTML = svg(w, h, body, `Den første Brillouin-sonen til et ${L.label}-gitter, et ${shape}, med det resiproke gitteret rundt.`);
  }

  onResize(render);
  sync();
  render();
}
