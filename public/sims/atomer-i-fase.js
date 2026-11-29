/**
 * Atomene i fase, for TFY4220, modulen «Diffraksjon og det resiproke gitteret».
 *
 * To bilder av samme spredning. I krystallen (et todimensjonalt gitter med ett
 * atom per gitterpunkt) er hvert atom fylt etter fasen bølgen fra det har ved
 * detektoren, regnet mot atomet i O: fullt når fasen er den samme, tomt når den
 * er motsatt. De oransje linjene er stedene der Q·r er et helt antall 2π, altså
 * der et atom ville sende bølgen i fase med atomet i O. Linjene står normalt på
 * Q og ligger 2π/|Q| fra hverandre.
 *
 * I Q-rommet drar leseren spissen av Q. Når alle atomene havner på linjene,
 * smetter spissen inn, og punktet merkes. Punktene som merkes, er det resiproke
 * gitteret. «Vis gitteret» tegner alle punktene, b₁ og b₂, og retningene til a₁
 * og a₂ med rette vinkler mot b₂ og b₁. Når spissen står på et punkt, er linjene
 * i krystallen en familie av gitterlinjer, og avstanden d mellom dem er merket.
 *
 * Kontrakt: default-eksporter init(api), api = { stage, controls, getSize, onResize, signal }.
 */
import { choiceRow } from "./_controls.js";

const HALO = "paint-order:stroke;stroke:var(--canvas-bg);stroke-width:4px;stroke-linejoin:round";
const P = (x) => x.toFixed(1);
const TXT = (size = "var(--text-sm)") => `font-family:var(--font-mono);font-size:${size};fill:var(--fg);${HALO}`;
const SUB = (t) => `<tspan dy="4" style="font-size:75%">${t}</tspan>`;

// Gittervektorer i Å.
const LATTICES = {
  skjevt: { label: "Skjevt", a1: [3.0, 0], a2: [3.4 * Math.cos((70 * Math.PI) / 180), 3.4 * Math.sin((70 * Math.PI) / 180)] },
  rekt: { label: "Rektangulært", a1: [3.0, 0], a2: [0, 4.5] },
  heks: { label: "Heksagonalt", a1: [3.0, 0], a2: [-1.5, 1.5 * Math.sqrt(3)] },
};
const NSUM = 4; // atomene med |n₁|, |n₂| ≤ 4 summeres for intensiteten

const dot = (u, v) => u[0] * v[0] + u[1] * v[1];
const len = (u) => Math.hypot(u[0], u[1]);

function recip(a1, a2) {
  const det = a1[0] * a2[1] - a1[1] * a2[0];
  const k = (2 * Math.PI) / det;
  return { b1: [k * a2[1], -k * a2[0]], b2: [-k * a1[1], k * a1[0]] };
}

export default function init({ stage, controls, getSize, onResize, signal }) {
  const state = { lat: "skjevt", show: false, found: new Set(["0,0"]), q: null };
  let L = null; // aktivt gitter med b₁, b₂
  const setLattice = (key) => {
    state.lat = key;
    const { a1, a2 } = LATTICES[key];
    L = { a1, a2, ...recip(a1, a2) };
    state.found = new Set(["0,0"]);
    state.q = add(scale(L.b1, 0.62), scale(L.b2, 0.43));
  };
  const scale = (u, s) => [u[0] * s, u[1] * s];
  const add = (u, v) => [u[0] + v[0], u[1] + v[1]];

  const choice = choiceRow({
    ariaLabel: "Gitter",
    items: Object.entries(LATTICES).map(([value, l]) => ({ value, label: l.label })),
    onPick: (v) => {
      setLattice(v);
      sync();
      render();
    },
    signal,
  });
  const showBtn = document.createElement("button");
  showBtn.type = "button";
  showBtn.className = "sim-btn";
  showBtn.textContent = "Vis gitteret";
  showBtn.addEventListener("click", () => {
    state.show = !state.show;
    sync();
    render();
  }, { signal });
  const resetBtn = document.createElement("button");
  resetBtn.type = "button";
  resetBtn.className = "sim-btn";
  resetBtn.textContent = "Nullstill";
  resetBtn.addEventListener("click", () => {
    setLattice(state.lat);
    state.show = false;
    sync();
    render();
  }, { signal });
  const row = document.createElement("div");
  row.style.cssText = "display:flex;flex-wrap:wrap;gap:6px";
  row.append(showBtn, resetBtn);
  controls.append(choice.el, row);
  const sync = () => {
    choice.sync(state.lat);
    showBtn.setAttribute("aria-pressed", String(state.show));
  };

  let geo = null;

  /** Nærmeste resiproke gitterpunkt (m₁, m₂) til Q. */
  function nearestG(q) {
    // Løs q = m₁b₁ + m₂b₂ og rund av; sjekk naboene.
    const det = L.b1[0] * L.b2[1] - L.b1[1] * L.b2[0];
    const m1 = (q[0] * L.b2[1] - q[1] * L.b2[0]) / det;
    const m2 = (L.b1[0] * q[1] - L.b1[1] * q[0]) / det;
    let best = null;
    for (let i = Math.floor(m1) - 1; i <= Math.ceil(m1) + 1; i++)
      for (let j = Math.floor(m2) - 1; j <= Math.ceil(m2) + 1; j++) {
        const G = add(scale(L.b1, i), scale(L.b2, j));
        const d = len([G[0] - q[0], G[1] - q[1]]);
        if (!best || d < best.d) best = { m: [i, j], G, d };
      }
    return best;
  }

  function render() {
    const { w, h } = getSize();
    if (w < 80 || h < 80) return;
    const side = w >= 560;
    const gap = 10;
    const pr = side ? { x: 0, y: 0, w: (w - gap) / 2, h } : { x: 0, y: 0, w, h: (h - gap) / 2 };
    const pq = side ? { x: pr.w + gap, y: 0, w: pr.w, h } : { x: 0, y: pr.h + gap, w, h: pr.h };
    const a = len(L.a1);
    const ur = Math.min(pr.w, pr.h) / (5.4 * a); // px per Å
    const bmax = Math.max(len(L.b1), len(L.b2));
    const uq = Math.min(pq.w, pq.h) / (5.6 * bmax); // px per Å⁻¹
    const O = [pr.x + pr.w / 2, pr.y + pr.h / 2];
    const OQ = [pq.x + pq.w / 2, pq.y + pq.h / 2];
    geo = { pq, OQ, uq };
    const toR = (r) => [O[0] + r[0] * ur, O[1] - r[1] * ur];
    const toQ = (q) => [OQ[0] + q[0] * uq, OQ[1] - q[1] * uq];

    const q = state.q;
    const near = nearestG(q);
    const snapped = near.d < 1e-9;
    const qn = len(q);

    let s = "";
    s += `<defs><clipPath id="aif-r"><rect x="${P(pr.x)}" y="${P(pr.y)}" width="${P(pr.w)}" height="${P(pr.h)}"/></clipPath>` +
      `<clipPath id="aif-q"><rect x="${P(pq.x)}" y="${P(pq.y)}" width="${P(pq.w)}" height="${P(pq.h)}"/></clipPath></defs>`;
    // Rammene rundt de to bildene.
    for (const p of [pr, pq])
      s += `<rect x="${P(p.x + 0.5)}" y="${P(p.y + 0.5)}" width="${P(p.w - 1)}" height="${P(p.h - 1)}" rx="6" style="fill:none;stroke:var(--border);stroke-width:1"/>`;

    // ── krystallen ──────────────────────────────────────────────────────
    let r = "";
    const Rp = Math.hypot(pr.w, pr.h) / 2 / ur + a; // Å
    if (qn > 1e-6) {
      const t = [-q[1] / qn, q[0] / qn];
      const nmax = Math.ceil((Rp * qn) / (2 * Math.PI));
      for (let n = -nmax; n <= nmax; n++) {
        const p0 = scale(q, (2 * Math.PI * n) / (qn * qn));
        const A = toR(add(p0, scale(t, -Rp)));
        const B = toR(add(p0, scale(t, Rp)));
        r += `<line x1="${P(A[0])}" y1="${P(A[1])}" x2="${P(B[0])}" y2="${P(B[1])}" style="stroke:var(--orange);stroke-width:${n === 0 ? 1.8 : 1.2};opacity:0.85"/>`;
      }
    }
    // Atomene, fylt etter fasen mot atomet i O.
    const nr = Math.ceil(Rp / Math.min(a, len(L.a2)) * 1.6) + 1;
    for (let i = -nr; i <= nr; i++)
      for (let j = -nr; j <= nr; j++) {
        const R = add(scale(L.a1, i), scale(L.a2, j));
        const [x, y] = toR(R);
        if (x < pr.x - 8 || x > pr.x + pr.w + 8 || y < pr.y - 8 || y > pr.y + pr.h + 8) continue;
        const fill = (1 + Math.cos(dot(q, R))) / 2;
        r += `<circle cx="${P(x)}" cy="${P(y)}" r="5.5" style="fill:var(--accent);fill-opacity:${fill.toFixed(3)};stroke:var(--accent);stroke-width:1.6"/>`;
      }
    // a₁ og a₂ fra O.
    const arrow = (from, to, color, width = 2.2) => {
      const L2 = Math.hypot(to[0] - from[0], to[1] - from[1]);
      if (L2 < 8) return "";
      const ux = (to[0] - from[0]) / L2;
      const uy = (to[1] - from[1]) / L2;
      const bx = to[0] - ux * 9;
      const by = to[1] - uy * 9;
      return `<line x1="${P(from[0])}" y1="${P(from[1])}" x2="${P(bx)}" y2="${P(by)}" style="stroke:${color};stroke-width:${width};stroke-linecap:round"/>` +
        `<path d="M${P(to[0])} ${P(to[1])}L${P(bx - uy * 4.5)} ${P(by + ux * 4.5)}L${P(bx + uy * 4.5)} ${P(by - ux * 4.5)}Z" style="fill:${color}"/>`;
    };
    for (const [v, nm] of [[L.a1, "a"], [L.a2, "a"]]) {
      const tip = toR(v);
      r += arrow(O, tip, "var(--fg)");
    }
    const labelAt = (from, to, other, text) => {
      const mx = (from[0] + to[0]) / 2;
      const my = (from[1] + to[1]) / 2;
      const L2 = Math.hypot(to[0] - from[0], to[1] - from[1]) || 1;
      let nx = -(to[1] - from[1]) / L2;
      let ny = (to[0] - from[0]) / L2;
      if (nx * (other[0] - from[0]) + ny * (other[1] - from[1]) > 0) {
        nx = -nx;
        ny = -ny;
      }
      return `<text x="${P(mx + nx * 13)}" y="${P(my + ny * 13 + 5)}" text-anchor="middle" style="${TXT()}">${text}</text>`;
    };
    r += labelAt(O, toR(L.a1), toR(L.a2), `a${SUB("1")}`);
    r += labelAt(O, toR(L.a2), toR(L.a1), `a${SUB("2")}`);
    // d mellom linjen gjennom O og den neste, når spissen står på et punkt.
    if (snapped && qn > 1e-6) {
      const p1 = toR(scale(q, (2 * Math.PI) / (qn * qn)));
      const t = [-q[1] / qn, q[0] / qn];
      // Forskjøvet langs linjene så merket ikke dekker atomet i O.
      const sh = scale(t, 0.5 * Math.min(a, len(L.a2)));
      const A = toR(sh);
      const B = [p1[0] + sh[0] * ur, p1[1] - sh[1] * ur];
      r += `<line x1="${P(A[0])}" y1="${P(A[1])}" x2="${P(B[0])}" y2="${P(B[1])}" style="stroke:var(--fg);stroke-width:1.4"/>`;
      for (const E of [A, B]) {
        const tx = t[0] * 5;
        const ty = -t[1] * 5;
        r += `<line x1="${P(E[0] - tx)}" y1="${P(E[1] - ty)}" x2="${P(E[0] + tx)}" y2="${P(E[1] + ty)}" style="stroke:var(--fg);stroke-width:1.4"/>`;
      }
      r += `<text x="${P((A[0] + B[0]) / 2 + t[0] * 12)}" y="${P((A[1] + B[1]) / 2 - t[1] * 12 + 5)}" text-anchor="middle" style="${TXT()};font-style:italic">d</text>`;
    }
    s += `<g clip-path="url(#aif-r)">${r}</g>`;
    s += `<text x="${P(pr.x + 10)}" y="${P(pr.y + 20)}" style="${TXT("var(--text-xs)")};fill:var(--muted)">krystallen</text>`;

    // ── Q-rommet ────────────────────────────────────────────────────────
    let k = "";
    const gm = Math.ceil((Math.hypot(pq.w, pq.h) / 2 / uq) / Math.min(len(L.b1), len(L.b2))) + 1;
    if (state.show) {
      // Retningene til a₁ og a₂ gjennom origo, og b₁, b₂ med rette vinkler.
      for (const [v, nm] of [[L.a1, "1"], [L.a2, "2"]]) {
        const e = scale(v, 1 / len(v));
        const A = toQ(scale(e, -20));
        const B = toQ(scale(e, 20));
        k += `<line x1="${P(A[0])}" y1="${P(A[1])}" x2="${P(B[0])}" y2="${P(B[1])}" style="stroke:var(--muted);stroke-width:1;stroke-dasharray:4 4"/>`;
        // Navnet på retningen et stykke ut langs linjen, litt ved siden av den.
        const rr = (0.4 * Math.min(pq.w, pq.h)) / uq;
        const T = toQ(scale(e, rr));
        k += `<text x="${P(T[0] - e[1] * 12)}" y="${P(T[1] - e[0] * 12 + 5)}" text-anchor="middle" style="${TXT("var(--text-xs)")};fill:var(--muted)">a${SUB(nm)}</text>`;
      }
      for (let i = -gm; i <= gm; i++)
        for (let j = -gm; j <= gm; j++) {
          const [x, y] = toQ(add(scale(L.b1, i), scale(L.b2, j)));
          k += `<circle cx="${P(x)}" cy="${P(y)}" r="4" style="fill:none;stroke:var(--violet);stroke-width:1.4"/>`;
        }
    }
    // Merkede punkter.
    for (const key of state.found) {
      const [i, j] = key.split(",").map(Number);
      const [x, y] = toQ(add(scale(L.b1, i), scale(L.b2, j)));
      k += `<circle cx="${P(x)}" cy="${P(y)}" r="5" style="fill:var(--violet)"/>`;
    }
    if (state.show) {
      k += arrow(OQ, toQ(L.b1), "var(--violet)", 2.4);
      k += arrow(OQ, toQ(L.b2), "var(--violet)", 2.4);
      // Rett vinkel mellom b₁ og a₂-retningen, og mellom b₂ og a₁-retningen.
      const corner = (b, aDir) => {
        const e1 = scale(b, 1 / len(b));
        const e2 = scale(aDir, 1 / len(aDir));
        // Merket legges på den siden av a-linjen som vender bort fra den andre b-en,
        // så de to merkene ikke havner oppå hverandre.
        const other = b === L.b1 ? L.b2 : L.b1;
        const sgn = dot(aDir, other) > 0 ? -1 : 1;
        const m = 16 / uq;
        const p1 = toQ(scale(e1, m));
        const p2 = toQ(add(scale(e1, m), scale(e2, sgn * m)));
        const p3 = toQ(scale(e2, sgn * m));
        return `<path d="M${P(p1[0])} ${P(p1[1])}L${P(p2[0])} ${P(p2[1])}L${P(p3[0])} ${P(p3[1])}" style="fill:none;stroke:var(--violet);stroke-width:1.6"/>`;
      };
      k += corner(L.b1, L.a2) + corner(L.b2, L.a1);
      // Navnene like utenfor spissene.
      for (const [b, nm] of [[L.b1, "1"], [L.b2, "2"]]) {
        // Ved spissen, forskjøvet til siden som vender bort fra den andre b-en, så
        // håndtaket på Q ikke dekker navnet når spissen står på b.
        const e = scale(b, 1 / len(b));
        let nrm = [-e[1], e[0]];
        const other = b === L.b1 ? L.b2 : L.b1;
        if (dot(nrm, other) > 0) nrm = scale(nrm, -1);
        const T = toQ(add(b, add(scale(e, 6 / uq), scale(nrm, 18 / uq))));
        k += `<text x="${P(T[0])}" y="${P(T[1] + 5)}" text-anchor="middle" style="${TXT()};fill:var(--violet)">b${SUB(nm)}</text>`;
      }
    }
    // Q fra origo til spissen.
    const tip = toQ(q);
    k += arrow(OQ, tip, "var(--fg)", 2.4);
    // Intensiteten fra atomene med |n₁|, |n₂| ≤ NSUM.
    let re = 0;
    let im = 0;
    let N = 0;
    for (let i = -NSUM; i <= NSUM; i++)
      for (let j = -NSUM; j <= NSUM; j++) {
        const ph = dot(q, add(scale(L.a1, i), scale(L.a2, j)));
        re += Math.cos(ph);
        im -= Math.sin(ph);
        N++;
      }
    const I = (re * re + im * im) / (N * N);
    const hr = Math.max(7, Math.min(11, 0.32 * Math.min(len(L.b1), len(L.b2)) * uq));
    k += `<circle cx="${P(tip[0])}" cy="${P(tip[1])}" r="${P(hr)}" style="fill:var(--accent);fill-opacity:${(0.08 + 0.85 * I).toFixed(3)};stroke:var(--fg);stroke-width:1.8"/>`;
    k += `<text x="${P(tip[0] + 14)}" y="${P(tip[1] - 10)}" style="${TXT()};font-weight:700">Q</text>`;
    s += `<g clip-path="url(#aif-q)">${k}</g>`;
    // Et gjennomsiktig lag over Q-rommet tar imot dra-bevegelsen; bare her stopper siden å rulle.
    s += `<rect x="${P(pq.x)}" y="${P(pq.y)}" width="${P(pq.w)}" height="${P(pq.h)}" style="fill:transparent;cursor:crosshair;touch-action:none"/>`;
    s += `<text x="${P(pq.x + 10)}" y="${P(pq.y + 20)}" style="${TXT("var(--text-xs)")};fill:var(--muted)">Q-rommet: dra spissen</text>`;

    const msg = snapped ? "Alle atomene er i fase." : "Atomene er ikke i fase.";
    stage.innerHTML =
      `<svg width="100%" height="100%" viewBox="0 0 ${P(w)} ${P(h)}" role="img" ` +
      `aria-label="Et gitter med atomer og spredningsvektoren Q. ${msg} ${state.found.size} punkter er merket i Q-rommet." ` +
      `style="display:block;user-select:none;-webkit-user-select:none">${s}</svg>`;
  }

  // ── dra i Q-rommet ────────────────────────────────────────────────────
  let drag = null;
  function moveTo(clientX, clientY) {
    const rect = stage.getBoundingClientRect();
    const { pq, OQ, uq } = geo;
    const x = Math.min(Math.max(clientX - rect.left, pq.x + 6), pq.x + pq.w - 6);
    const y = Math.min(Math.max(clientY - rect.top, pq.y + 6), pq.y + pq.h - 6);
    let q = [(x - OQ[0]) / uq, (OQ[1] - y) / uq];
    const near = nearestG(q);
    const tol = Math.max(0.15 * Math.min(len(L.b1), len(L.b2)), 10 / uq); // minst 10 px, så fingeren treffer
    if (near.d < tol) {
      q = near.G;
      state.found.add(near.m.join(","));
    }
    state.q = q;
    render();
  }
  const inQ = (e) => {
    if (!geo) return false;
    const rect = stage.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const { pq } = geo;
    return x >= pq.x && x <= pq.x + pq.w && y >= pq.y && y <= pq.y + pq.h;
  };
  stage.addEventListener("pointerdown", (e) => {
    if (!inQ(e)) return;
    drag = e.pointerId;
    stage.setPointerCapture?.(e.pointerId);
    e.preventDefault();
    moveTo(e.clientX, e.clientY);
  }, { signal });
  stage.addEventListener("pointermove", (e) => {
    if (drag !== e.pointerId) return;
    moveTo(e.clientX, e.clientY);
  }, { signal });
  const end = (e) => {
    if (drag !== e.pointerId) return;
    drag = null;
    stage.releasePointerCapture?.(e.pointerId);
  };
  stage.addEventListener("pointerup", end, { signal });
  stage.addEventListener("pointercancel", end, { signal });

  setLattice("skjevt");
  onResize(render);
  sync();
  render();
}
