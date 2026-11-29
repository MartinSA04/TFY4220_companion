/**
 * Tettpakking av like kuler, TFY4220 modul 01.
 *
 * Lag av kuler som berører hverandre, hvert lag et heksagonalt mønster.
 * Kulediameteren er lengdeenheten. Et lag kan ligge i tre posisjoner over
 * hverandre: A (rett over origo), B og C (over de to slagene hulrom i et
 * A-lag). Hulrommene i det øverste laget er merket med en prikk i fargen til
 * laget som kan ligge der, og leseren trykker på en prikk for å legge på neste
 * lag. «Fjern lag» tar av det øverste. Lagavstanden er √(2/3) ganger diameteren.
 *
 * Med «fcc-kuben» (når de fire nederste lagene er A B C A eller A C B A)
 * tegnes de 14 kulene som danner en konvensjonell fcc-kube, med kanten
 * a = √2 ganger diameteren og romdiagonalen loddrett. Dra for å dreie stabelen.
 *
 * Kontrakt: default-eksporter init(api), api = { stage, controls, getSize,
 * onResize, signal }.
 */
import { createView, paint, halo, svg } from "./_kubisk3d.js";

const S3 = Math.sqrt(3);
const H = Math.sqrt(2 / 3); // lagavstand
const OFF = { A: [0, 0], B: [0.5, S3 / 6], C: [0, S3 / 3] };
const COLOR = { A: "var(--orange)", B: "var(--green)", C: "var(--violet)" };
const RADIUS = 2.05; // hvor stort hvert lag er, målt fra aksen gjennom origo
const MAX = 5;

/** Kulene i ett lag i posisjon `pos` og høyde z. */
function layer(pos, z) {
  const out = [];
  const [ox, oy] = OFF[pos];
  for (let i = -5; i <= 5; i++) {
    for (let j = -5; j <= 5; j++) {
      const x = ox + i + j / 2;
      const y = oy + (j * S3) / 2;
      if (Math.hypot(x, y) <= RADIUS) out.push([x, y, z]);
    }
  }
  return out;
}

/** De 14 punktene i fcc-kuben med hjørnet i origo og romdiagonalen langs z, i én av to speilvendte orienteringer. */
function cubePoints(mirror) {
  const a = Math.SQRT2;
  const hor = a * Math.sqrt(2 / 3);
  const angles = (mirror ? [30, 150, 270] : [-30, 90, 210]).map((d) => (d * Math.PI) / 180);
  const e = angles.map((t) => [hor * Math.cos(t), hor * Math.sin(t), a / S3]);
  const lin = (c) => [0, 1, 2].map((d) => c[0] * e[0][d] + c[1] * e[1][d] + c[2] * e[2][d]);
  const pts = [];
  for (const i of [0, 1]) for (const j of [0, 1]) for (const k of [0, 1]) pts.push(lin([i, j, k]));
  for (const [u, v, w] of [[0.5, 0.5, 0], [0.5, 0, 0.5], [0, 0.5, 0.5]]) {
    pts.push(lin([u, v, w]));
    pts.push(lin([u === 0 ? 1 : u, v === 0 ? 1 : v, w === 0 ? 1 : w]));
  }
  const edges = [];
  for (const i of [0, 1]) for (const j of [0, 1]) for (const k of [0, 1]) {
    if (!i) edges.push([lin([i, j, k]), lin([1, j, k])]);
    if (!j) edges.push([lin([i, j, k]), lin([i, 1, k])]);
    if (!k) edges.push([lin([i, j, k]), lin([i, j, 1])]);
  }
  return { pts, edges };
}

export default function init({ stage, controls, getSize, onResize, signal }) {
  const state = { layers: ["A", "B"], cube: false };
  let hollows = [];

  // ── kontroller ──────────────────────────────────────────────────────────
  const row = document.createElement("div");
  row.style.cssText = "flex-basis:100%;display:flex;flex-wrap:wrap;gap:6px;align-items:center";
  const mk = (txt, aria, fn) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "sim-btn";
    b.textContent = txt;
    b.setAttribute("aria-label", aria);
    b.addEventListener("click", fn, { signal });
    row.append(b);
    return b;
  };
  const addLayer = (p) => {
    if (state.layers.length >= MAX || state.layers.at(-1) === p) return;
    state.layers.push(p);
    update();
  };
  const removeBtn = mk("Fjern lag", "Fjern det øverste laget", () => {
    if (state.layers.length > 1) state.layers.pop();
    update();
  });
  const cubeBtn = mk("fcc-kuben", "Vis fcc-kuben i stabelen", () => {
    state.cube = !state.cube;
    // Kuben vises først sett langs en av kantene, så den ser ut som et kvadrat
    // med et punkt i midten. Dra for å se at det er en kube.
    if (state.cube) {
      const m = cubeMirror();
      const t = ((m ? 30 : -30) * Math.PI) / 180;
      const u = [Math.cos(t) * Math.sqrt(2 / 3), Math.sin(t) * Math.sqrt(2 / 3), 1 / S3];
      view.pitch = Math.asin(u[2]);
      view.yaw = Math.atan2(-u[0], -u[1]);
    }
    update();
  });
  const readout = document.createElement("p");
  readout.className = "sim-readout";
  controls.append(row, readout);

  /** Orienteringen til fcc-kuben når de fire nederste lagene er A B C A eller A C B A, ellers null. */
  function cubeMirror() {
    const s = state.layers.slice(0, 4).join("");
    if (s === "ABCA") return false;
    if (s === "ACBA") return true;
    return null;
  }

  function update() {
    const top = state.layers.at(-1);
    readout.textContent = state.layers.length >= MAX ? "Stabelen er full. «Fjern lag» tar av det øverste." : "Trykk på en prikk for å legge på neste lag.";
    removeBtn.disabled = state.layers.length <= 1;
    const m = cubeMirror();
    if (m === null) state.cube = false;
    cubeBtn.disabled = m === null;
    cubeBtn.setAttribute("aria-pressed", String(state.cube));
    render();
  }

  const view = createView({ stage, signal, yaw: 0.35, pitch: 0.62, pitchRange: [0, 1.5], onRotate: () => render() });

  function render() {
    const { w, h } = getSize();
    if (w < 60 || h < 60) return;
    const n = state.layers.length;
    view.frame([0, 0, ((n - 1) * H) / 2], w / 2, h / 2 + 12, Math.min(w, h) / 6.2, 14);
    const items = [];
    const mirror = cubeMirror();
    const cube = state.cube && mirror !== null ? cubePoints(mirror) : null;
    const inCube = (p) => cube && cube.pts.some((q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) < 1e-6);

    state.layers.forEach((pos, i) => {
      for (const p of layer(pos, i * H)) {
        if (!cube) {
          items.push({ kind: "atom", p, r: 0.5, fill: COLOR[pos], op: 0.95, stroke: "var(--canvas-bg)", sw: 1.3 });
        } else if (inCube(p)) {
          // Med kuben tegnes kulene i den mindre, så kantene og flatesentrene synes.
          items.push({ kind: "atom", p, r: 0.17, fill: COLOR[pos], stroke: "var(--canvas-bg)", sw: 1.3 });
        } else {
          items.push({ kind: "atom", p, r: 0.5, fill: COLOR[pos], op: 0.05, stroke: COLOR[pos], sw: 0.8, strokeOp: 0.18 });
        }
      }
    });

    // Hulrommene i det øverste laget der neste lag kan ligge, i fargen til det laget.
    const top = state.layers.at(-1);
    hollows = [];
    if (!cube && n < MAX) {
      for (const pos of ["A", "B", "C"]) {
        if (pos === top) continue;
        for (const p of layer(pos, n * H - H * 0.5)) {
          if (Math.hypot(p[0], p[1]) > 1.25) continue;
          items.push({ kind: "atom", p, r: 0.15, fill: COLOR[pos], stroke: "var(--canvas-bg)", sw: 1.5, lift: 0.6 });
          const [x, y] = view.project(p);
          hollows.push({ pos, x, y });
        }
      }
    }

    if (cube) {
      for (const [a, b] of cube.edges) items.push({ kind: "line", a, b, stroke: "var(--fg)", sw: 1.8, ra: 0.17, rb: 0.17 });
    }

    let body = paint(view, items);
    const seq = state.layers.join(" ");
    let name = "";
    if (n >= 3) {
      const s = state.layers.join("");
      const ab = [...s].every((c, i) => c === s[i % 2]);
      const abc = s[0] !== s[2] && [...s].every((c, i) => c === s[i % 3]);
      if (ab) name = " = hcp";
      else if (abc) name = " = fcc";
    }
    body += halo(10, 22, `lag: ${seq}${name}`, "var(--fg)", "start");
    if (!cube && n < MAX) {
      // Forklaring av hulrommerkene, nederst.
      let x = 10;
      body += halo(x, h - 9, "neste lag:", "var(--muted)", "start", "var(--text-xs)");
      x += 82;
      for (const pos of ["A", "B", "C"]) {
        if (pos === top) continue;
        body += `<circle cx="${x + 5}" cy="${h - 13}" r="5" fill="${COLOR[pos]}"/>`;
        body += halo(x + 14, h - 9, pos, "var(--fg)", "start", "var(--text-xs)");
        x += 34;
      }
    }
    stage.innerHTML = svg(w, h, body, `En stabel av lag ${seq}${name}`);
  }

  // Et trykk på en prikk legger på et lag; et drag dreier stabelen og teller ikke som trykk.
  let down = null;
  stage.addEventListener("pointerdown", (e) => (down = [e.clientX, e.clientY]), { signal });
  stage.addEventListener("click", (e) => {
    if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return;
    const r = stage.getBoundingClientRect();
    const px = e.clientX - r.left;
    const py = e.clientY - r.top;
    let best = null;
    let bd = 16;
    for (const q of hollows) {
      const d = Math.hypot(q.x - px, q.y - py);
      if (d < bd) {
        bd = d;
        best = q;
      }
    }
    if (best) addLayer(best.pos);
  }, { signal });

  onResize(render);
  update();
}
