/**
 * Flytt krystallen, for TFY4220, modulen «Krystallstruktur».
 *
 * Ett lag atomer, tegnet ovenfra: et tettpakket lag kobberatomer, sideflaten
 * på et saltkorn (natrium og klor annenhver) eller grafen. Leseren trykker på
 * et atom, og en kopi av hele laget glir langs pilen fra O til atomet. Hvert
 * atom i kopien er en ring med atomets størrelse: grønn når den lander på et
 * atom av samme slag, rød når den lander på et annet slag eller i et tomrom.
 * En forskyvning der alle ringene er grønne, er en gittervektor, og spissen
 * dens blir et gitterpunkt (en prikk i aksentfargen). «Vis gitteret» tegner
 * alle gitterpunktene og de to primitive vektorene a₁ og a₂, og skriver den
 * siste forskyvningen som n₁a₁ + n₂a₂.
 *
 * Kontrakt: default-eksporter init(api), api = { stage, controls, getSize, onResize, signal }.
 */
import { choiceRow } from "./_controls.js";

const MONO = "font-family:var(--font-mono);font-size:var(--text-xs)";
const P = (x) => x.toFixed(1);
const S3 = Math.sqrt(3);

// Lagene, i ångström. Atomene ligger i basis + n₁a₁ + n₂a₂.
const LAYERS = {
  kobber: {
    label: "Kobberlag",
    a1: [2.56, 0],
    a2: [1.28, 1.28 * S3],
    basis: [{ kind: "Cu", at: [0, 0] }],
    kinds: { Cu: { r: 0.88, fill: "var(--orange)", name: "kobber" } },
    span: 7.2, // gitteravstander over bredden
  },
  salt: {
    label: "Saltflaten",
    a1: [2.82, 2.82],
    a2: [-2.82, 2.82],
    basis: [
      { kind: "Na", at: [0, 0] },
      { kind: "Cl", at: [2.82, 0] },
    ],
    kinds: {
      Na: { r: 0.62, fill: "var(--violet)", name: "natrium" },
      Cl: { r: 1.0, fill: "var(--yellow)", name: "klor" },
    },
    span: 4.6,
  },
  grafen: {
    label: "Grafen",
    a1: [2.46, 0],
    a2: [1.23, 1.23 * S3],
    basis: [
      { kind: "C", at: [0, 0] },
      { kind: "C", at: [1.23, 1.23 / S3] },
    ],
    kinds: { C: { r: 0.42, fill: "var(--muted)", name: "karbon" } },
    bonds: 1.42,
    span: 7.2,
  },
};

export const usesMath = true;

export default function init({ stage, controls, getSize, onResize, signal, mathLabels }) {
  const state = {
    layer: "kobber",
    shift: null, // [dx, dy] i Å, den siste forskyvningen
    anim: 1, // 0 → 1 mens kopien glir
    found: new Map(), // "n1,n2" → true
    showLattice: false,
  };
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ── kontroller ──────────────────────────────────────────────────────────
  const pick = choiceRow({
    ariaLabel: "Velg lag",
    items: Object.entries(LAYERS).map(([value, L]) => ({ value, label: L.label })),
    onPick(v) {
      state.layer = v;
      state.shift = null;
      state.found.clear();
      sync();
      render();
    },
    signal,
  });
  const latBtn = document.createElement("button");
  latBtn.type = "button";
  latBtn.className = "sim-btn";
  latBtn.textContent = "Vis gitteret";
  latBtn.addEventListener(
    "click",
    () => {
      state.showLattice = !state.showLattice;
      sync();
      render();
    },
    { signal },
  );
  const resetBtn = document.createElement("button");
  resetBtn.type = "button";
  resetBtn.className = "sim-btn";
  resetBtn.textContent = "Nullstill";
  resetBtn.addEventListener(
    "click",
    () => {
      state.shift = null;
      state.found.clear();
      state.showLattice = false;
      sync();
      render();
    },
    { signal },
  );
  const btnRow = document.createElement("div");
  btnRow.style.cssText = "display:flex;flex-wrap:wrap;gap:6px";
  btnRow.append(latBtn, resetBtn);
  const readout = document.createElement("p");
  readout.className = "sim-readout";
  controls.append(pick.el, btnRow, readout);

  function sync() {
    pick.sync(state.layer);
    latBtn.setAttribute("aria-pressed", String(state.showLattice));
    readout.textContent = state.shift ? "Trykk på et annet atom." : "Trykk på et atom.";
  }

  // ── geometri ────────────────────────────────────────────────────────────
  let view = null; // { s, ox, oy, w, h, atoms, x0, x1, y0, y1 }

  function layout() {
    const { w, h } = getSize();
    const L = LAYERS[state.layer];
    const len = Math.hypot(...L.a1);
    const s = w / (L.span * len); // px per Å
    const ox = w / 2;
    const oy = h / 2;
    // Verdensvinduet, med en margin på en hel stagebredde, så kopien dekker stagen også etter en lang forskyvning.
    const mx = w / s;
    const my = h / s;
    const x0 = -ox / s - mx;
    const x1 = (w - ox) / s + mx;
    const y0 = -(h - oy) / s - my;
    const y1 = oy / s + my;
    const atoms = [];
    const N = 40;
    for (let n1 = -N; n1 <= N; n1++) {
      for (let n2 = -N; n2 <= N; n2++) {
        for (const b of L.basis) {
          const x = n1 * L.a1[0] + n2 * L.a2[0] + b.at[0];
          const y = n1 * L.a1[1] + n2 * L.a2[1] + b.at[1];
          if (x < x0 || x > x1 || y < y0 || y > y1) continue;
          atoms.push({ x, y, kind: b.kind });
        }
      }
    }
    const index = new Map();
    for (const a of atoms) index.set(key(a.x, a.y), a.kind);
    view = { s, ox, oy, w, h, atoms, index, L };
  }

  const toPx = (x, y) => [view.ox + x * view.s, view.oy - y * view.s];

  const key = (x, y) => `${Math.round(x * 20)},${Math.round(y * 20)}`;
  /** Atomet (slag) i punktet, eller null. */
  function atomAt(x, y) {
    return view.index.get(key(x, y)) ?? null;
  }

  /** Forskyvningen i enheter av a₁ og a₂ (kan være brøk). */
  function coeffs(v) {
    const { a1, a2 } = view.L;
    const det = a1[0] * a2[1] - a1[1] * a2[0];
    return [(v[0] * a2[1] - v[1] * a2[0]) / det, (a1[0] * v[1] - a1[1] * v[0]) / det];
  }
  const isInt = (c) => Math.abs(c - Math.round(c)) < 1e-6;

  /** Treffer kopien laget overalt i det synlige vinduet? */
  function matches(v) {
    const { w, h } = view;
    let ok = true;
    for (const a of view.atoms) {
      const [px, py] = toPx(a.x + v[0], a.y + v[1]);
      if (px < -10 || px > w + 10 || py < -10 || py > h + 10) continue;
      if (atomAt(a.x + v[0], a.y + v[1]) !== a.kind) ok = false;
    }
    return ok;
  }

  // ── tegning ─────────────────────────────────────────────────────────────
  function render() {
    const { w, h } = getSize();
    if (w < 60 || h < 60) return;
    mathLabels.clear();
    const math = (x, y, src, color = "var(--fg)", anchor = "middle", size = 14) =>
      mathLabels.add(x, y, src, { color, anchor, size, halo: true });
    layout();
    const L = view.L;
    let s = "";
    const halo = "paint-order:stroke;stroke:var(--canvas-bg);stroke-width:4px;stroke-linejoin:round";
    const text = (x, y, t, color = "var(--fg)", anchor = "middle") =>
      `<text x="${P(x)}" y="${P(y)}" text-anchor="${anchor}" style="${MONO};fill:${color};${halo}">${t}</text>`;

    // Bindinger i grafen.
    if (L.bonds) {
      for (let i = 0; i < view.atoms.length; i++) {
        for (let j = i + 1; j < view.atoms.length; j++) {
          const a = view.atoms[i];
          const b = view.atoms[j];
          if (Math.abs(Math.hypot(a.x - b.x, a.y - b.y) - L.bonds) > 0.05) continue;
          const [x1, y1] = toPx(a.x, a.y);
          const [x2, y2] = toPx(b.x, b.y);
          s += `<line x1="${P(x1)}" y1="${P(y1)}" x2="${P(x2)}" y2="${P(y2)}" style="stroke:var(--border-strong);stroke-width:2"/>`;
        }
      }
    }

    // Atomene.
    for (const a of view.atoms) {
      const k = L.kinds[a.kind];
      const [x, y] = toPx(a.x, a.y);
      if (x < -20 || x > w + 20 || y < -20 || y > h + 20) continue;
      s += `<circle cx="${P(x)}" cy="${P(y)}" r="${P(k.r * view.s)}" style="fill:${k.fill};stroke:var(--canvas-bg);stroke-width:1"/>`;
    }

    // Gitterpunktene: funnet, eller alle.
    const dot = (x, y) => `<circle cx="${P(x)}" cy="${P(y)}" r="4" style="fill:var(--accent);stroke:var(--canvas-bg);stroke-width:1.5"/>`;
    for (const a of view.atoms) {
      const [px0, py0] = toPx(a.x, a.y);
      if (px0 < -10 || px0 > w + 10 || py0 < -10 || py0 > h + 10) continue;
      const [c1, c2] = coeffs([a.x, a.y]);
      if (!isInt(c1) || !isInt(c2)) continue;
      const key = `${Math.round(c1)},${Math.round(c2)}`;
      if (state.showLattice || state.found.has(key)) s += dot(...toPx(a.x, a.y));
    }

    // Kopien, med ringer.
    if (state.shift) {
      const t = state.anim;
      const v = [state.shift[0] * t, state.shift[1] * t];
      const done = t >= 1;
      for (const a of view.atoms) {
        const k = L.kinds[a.kind];
        const [x, y] = toPx(a.x + v[0], a.y + v[1]);
        if (x < -20 || x > w + 20 || y < -20 || y > h + 20) continue;
        let col = "var(--fg)";
        let op = 0.45;
        if (done) {
          col = atomAt(a.x + v[0], a.y + v[1]) === a.kind ? "var(--green)" : "var(--red)";
          op = 1;
        }
        s += `<circle cx="${P(x)}" cy="${P(y)}" r="${P(k.r * view.s + 2)}" style="fill:none;stroke:${col};stroke-width:2.5;stroke-opacity:${op}"/>`;
      }
    }

    // a₁ og a₂ når gitteret vises.
    const arrow = (x1, y1, x2, y2, color, sw = 2.6) => {
      const L2 = Math.hypot(x2 - x1, y2 - y1);
      if (L2 < 6) return "";
      const ux = (x2 - x1) / L2;
      const uy = (y2 - y1) / L2;
      const bx = x2 - ux * 10;
      const by = y2 - uy * 10;
      return (
        `<line x1="${P(x1)}" y1="${P(y1)}" x2="${P(bx)}" y2="${P(by)}" style="stroke:${color};stroke-width:${sw};stroke-linecap:round"/>` +
        `<path d="M${P(x2)} ${P(y2)}L${P(bx - uy * 5)} ${P(by + ux * 5)}L${P(bx + uy * 5)} ${P(by - ux * 5)}Z" style="fill:${color}"/>`
      );
    };
    const [Ox, Oy] = toPx(0, 0);
    if (state.showLattice) {
      for (const [vec, name] of [
        [L.a1, "\\vec a_1"],
        [L.a2, "\\vec a_2"],
      ]) {
        const [x2, y2] = toPx(...vec);
        s += arrow(Ox, Oy, x2, y2, "var(--accent)", 2);
        const nx = (x2 - Ox) / Math.hypot(x2 - Ox, y2 - Oy);
        const ny = (y2 - Oy) / Math.hypot(x2 - Ox, y2 - Oy);
        math((Ox + x2) / 2 + ny * 14, (Oy + y2) / 2 - nx * 14, name, "var(--accent)");
      }
    }

    // Forskyvningspilen.
    if (state.shift) {
      const t = state.anim;
      const [x2, y2] = toPx(state.shift[0] * t, state.shift[1] * t);
      s += arrow(Ox, Oy, x2, y2, "var(--fg)", 2.6);
      if (t >= 1 && state.showLattice) {
        const [c1, c2] = coeffs(state.shift);
        const isBasic = (Math.round(c1) === 1 && Math.round(c2) === 0) || (Math.round(c1) === 0 && Math.round(c2) === 1);
        if (isInt(c1) && isInt(c2) && !isBasic) {
          const lbl = combo(Math.round(c1), Math.round(c2));
          const ux = (x2 - Ox) / Math.hypot(x2 - Ox, y2 - Oy);
          const uy = (y2 - Oy) / Math.hypot(x2 - Ox, y2 - Oy);
          // Hold merket inne på stagen.
          const half = mathLabels.width(lbl, 14) / 2;
          const lx = Math.min(w - half - 4, Math.max(half + 4, x2 + ux * 18));
          const ly = Math.min(h - 12, Math.max(12, y2 + uy * 18));
          math(lx, ly, lbl);
        }
      }
    }

    // O.
    s += `<circle cx="${P(Ox)}" cy="${P(Oy)}" r="3" style="fill:var(--fg)"/>`;
    math(Ox - 11, Oy - 13, "O");

    // Hvilket slag som er hvilket, nederst til venstre.
    let lx = 10;
    for (const [kd, k] of Object.entries(L.kinds)) {
      s += `<circle cx="${P(lx + 6)}" cy="${P(h - 13)}" r="6" style="fill:${k.fill};stroke:var(--canvas-bg);stroke-width:1"/>`;
      s += `<text x="${P(lx + 16)}" y="${P(h - 8)}" style="${MONO};font-size:var(--text-sm);fill:var(--fg);${halo}">${kd}</text>`;
      lx += 50;
    }

    stage.innerHTML =
      `<svg width="100%" height="100%" viewBox="0 0 ${P(w)} ${P(h)}" role="img" ` +
      `aria-label="${L.label} sett ovenfra, med en flyttbar kopi" style="display:block;cursor:pointer;user-select:none;-webkit-user-select:none">${s}</svg>`;
  }

  function combo(n1, n2) {
    const term = (n, v, first) => {
      if (n === 0) return "";
      const sign = n < 0 ? "-" : first ? "" : " + ";
      const m = Math.abs(n) === 1 ? "" : String(Math.abs(n));
      return `${sign}${m}${v}`;
    };
    const s = term(n1, "\\vec a_1", true) + term(n2, "\\vec a_2", n1 === 0);
    return s || "0";
  }

  // ── trykk ───────────────────────────────────────────────────────────────
  let raf = 0;
  stage.addEventListener(
    "click",
    (e) => {
      if (!view) return;
      const r = stage.getBoundingClientRect();
      const px = e.clientX - r.left;
      const py = e.clientY - r.top;
      let best = null;
      let bd = Infinity;
      for (const a of view.atoms) {
        const [x, y] = toPx(a.x, a.y);
        const d = Math.hypot(x - px, y - py);
        const reach = Math.max(view.L.kinds[a.kind].r * view.s + 6, 14);
        if (d < reach && d < bd) {
          bd = d;
          best = a;
        }
      }
      if (!best) return;
      if (Math.hypot(best.x, best.y) < 0.05) {
        state.shift = null;
        sync();
        render();
        return;
      }
      state.shift = [best.x, best.y];
      if (matches(state.shift)) {
        const [c1, c2] = coeffs(state.shift);
        if (isInt(c1) && isInt(c2)) state.found.set(`${Math.round(c1)},${Math.round(c2)}`, true);
      }
      sync();
      cancelAnimationFrame(raf);
      if (reduce) {
        state.anim = 1;
        render();
        return;
      }
      const t0 = performance.now();
      const step = (now) => {
        state.anim = Math.min(1, Math.max(0, (now - t0) / 450));
        render();
        if (state.anim < 1 && !signal.aborted) raf = requestAnimationFrame(step);
      };
      state.anim = 0;
      raf = requestAnimationFrame(step);
    },
    { signal },
  );
  signal.addEventListener("abort", () => cancelAnimationFrame(raf));

  onResize(render);
  sync();
  render();
}
