/**
 * Krystallstrukturer, TFY4220, modulen «Krystallstruktur».
 *
 * Den konvensjonelle kuben for natrium (bcc-gitter, ett Na-atom i basisen),
 * CsCl (sc-gitter, Cs i 0 0 0 og Cl i ½ ½ ½),
 * NaCl (fcc-gitter, Na i 0 0 0 og Cl i ½ ½ ½) og diamant (fcc-gitter, C i
 * 0 0 0 og C i ¼ ¼ ¼, med bindingene mellom nærmeste naboer). Med «Vis gitteret»
 * tegnes gitterpunktene som prikker i aksentfargen og en strek fra hvert
 * gitterpunkt til det andre atomet i basisen, for de parene som ligger i kuben,
 * og navnet øverst sier hvilket gitter og hvilken basis strukturen har.
 *
 * Radiene er ikke i skala: atomene og ionene er tegnet mindre enn de er, så alle
 * posisjonene i kuben synes, men i riktig forhold til hverandre (Na⁺ 1,02 Å,
 * Cs⁺ 1,74 Å og Cl⁻ 1,81 Å).
 * Dra for å dreie kuben.
 *
 * Kontrakt: default-eksporter init(api), api = { stage, controls, getSize,
 * onResize, signal }.
 */
import { choiceRow } from "./_controls.js";
import { createView, cubeEdges, paint, halo, svg } from "./_kubisk3d.js";

const FCC = [[0, 0, 0], [0.5, 0.5, 0], [0.5, 0, 0.5], [0, 0.5, 0.5]];
const STRUCT = {
  na: {
    label: "Na",
    lattice: [[0, 0, 0], [0.5, 0.5, 0.5]],
    basis: [{ d: [0, 0, 0], kind: "Na" }],
    name: "bcc-gitter, basis Na",
  },
  cscl: {
    label: "CsCl",
    lattice: [[0, 0, 0]],
    basis: [
      { d: [0, 0, 0], kind: "Cs" },
      { d: [0.5, 0.5, 0.5], kind: "Cl" },
    ],
    name: "sc-gitter, basis Cs + Cl",
  },
  nacl: {
    label: "NaCl",
    lattice: FCC,
    basis: [
      { d: [0, 0, 0], kind: "Na" },
      { d: [0.5, 0.5, 0.5], kind: "Cl" },
    ],
    name: "fcc-gitter, basis Na + Cl",
  },
  diamant: {
    label: "Diamant",
    lattice: FCC,
    basis: [
      { d: [0, 0, 0], kind: "C" },
      { d: [0.25, 0.25, 0.25], kind: "C" },
    ],
    name: "fcc-gitter, basis C + C",
    bonds: Math.sqrt(3) / 4,
  },
};
const KINDS = {
  Cs: { fill: "var(--orange)", r: 0.125 },
  Cl: { fill: "var(--yellow)", r: 0.13 },
  Na: { fill: "var(--violet)", r: 0.075 },
  C: { fill: "var(--muted)", r: 0.075 },
};

const inCube = (p) => p.every((c) => c > -1e-9 && c < 1 + 1e-9);
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/** Alle atomene i kuben [0, 1]³, med gitterpunktet hvert atom hører til. */
function atoms(st) {
  const out = [];
  for (let i = -1; i <= 1; i++) {
    for (let j = -1; j <= 1; j++) {
      for (let k = -1; k <= 1; k++) {
        for (const l of st.lattice) {
          const R = add([i, j, k], l);
          st.basis.forEach((b, n) => {
            const p = add(R, b.d);
            if (inCube(p)) out.push({ p, kind: b.kind, R, n });
          });
        }
      }
    }
  }
  return out;
}

export default function init({ stage, controls, getSize, onResize, signal }) {
  const state = { s: "na", lat: false };

  const pick = choiceRow({
    ariaLabel: "Struktur",
    items: Object.entries(STRUCT).map(([value, s]) => ({ value, label: s.label })),
    onPick: (v) => {
      state.s = v;
      sync();
      render();
    },
    signal,
  });
  const latBtn = document.createElement("button");
  latBtn.type = "button";
  latBtn.className = "sim-btn";
  latBtn.textContent = "Vis gitteret";
  latBtn.addEventListener("click", () => {
    state.lat = !state.lat;
    sync();
    render();
  }, { signal });
  const row = document.createElement("div");
  row.style.cssText = "display:flex;flex-wrap:wrap;gap:6px";
  row.append(latBtn);
  controls.append(pick.el, row);
  const sync = () => {
    pick.sync(state.s);
    latBtn.setAttribute("aria-pressed", String(state.lat));
  };

  const view = createView({ stage, signal, yaw: 0.5, pitch: 0.36, onRotate: () => render() });

  function render() {
    const { w, h } = getSize();
    if (w < 60 || h < 60) return;
    const st = STRUCT[state.s];
    view.frame([0.5, 0.5, 0.5], w / 2, h / 2 + 8, Math.min(w, h - 40) / 1.9, 6);
    const items = [];
    // Kantene kuttes ved hjørneatomene, så de ikke ligger over dem.
    const rc = KINDS[st.basis[0].kind].r;
    for (const e of cubeEdges(view, [0, 0, 0], 1)) items.push({ kind: "line", a: e.a, b: e.b, stroke: "var(--border-strong)", sw: 1.3, dash: e.back ? "3 4" : undefined, lift: -0.3, ra: rc, rb: rc });

    const list = atoms(st);
    const lat = state.lat;
    for (const a of list) {
      const k = KINDS[a.kind];
      items.push({ kind: "atom", p: a.p, r: k.r, fill: k.fill, op: lat && a.n !== 0 ? 0.9 : 1 });
    }
    if (st.bonds) {
      for (const a of list) {
        if (a.n !== 1) continue;
        for (const b of list) {
          if (b.n !== 0 || Math.abs(dist(a.p, b.p) - st.bonds) > 1e-6) continue;
          items.push({ kind: "line", a: a.p, b: b.p, stroke: "var(--muted)", sw: 3, ra: KINDS.C.r, rb: KINDS.C.r, op: 0.75 });
        }
      }
    }
    if (lat) {
      // Gitterpunktene som prikker i aksentfargen, og streken til det andre atomet i basisen.
      const pts = [];
      for (const a of list) if (a.n === 0) pts.push(a.R);
      for (const R of pts) {
        items.push({ kind: "atom", p: R, r: 0.034, fill: "var(--accent)", stroke: "var(--canvas-bg)", sw: 1.5, lift: 0.03 });
        if (st.basis[1]) {
          const q = add(R, st.basis[1].d);
          if (inCube(q)) items.push({ kind: "line", a: R, b: q, stroke: "var(--accent)", sw: 2.6, ra: 0.034, rb: KINDS[st.basis[1].kind].r, lift: 0.05 });
        }
      }
    }

    let body = paint(view, items);
    body += halo(10, 22, lat ? st.name : st.label, "var(--fg)", "start");
    // Hvilke slag som er hvilke, nederst til venstre.
    const kinds = [...new Set(st.basis.map((b) => b.kind))];
    let x = 10;
    for (const kd of kinds) {
      body += `<circle cx="${x + 6}" cy="${h - 13}" r="6" fill="${KINDS[kd].fill}"/>`;
      body += halo(x + 16, h - 8, kd, "var(--fg)", "start");
      x += 50;
    }
    stage.innerHTML = svg(w, h, body, `${st.label}: ${st.name}`);
  }

  sync();
  onResize(render);
  render();
}
