/**
 * Sonegrensene, for TFY4220, modulen «Ewald-kulen, strukturfaktoren og Brillouin-sonen».
 *
 * Det resiproke gitteret til et plant gitter (kvadratisk, rektangulært, heksagonalt eller skjevt),
 * med origo O i midten. Tynne linjer går fra O til nabopunktene, og de stiplede linjene halverer
 * dem normalt. Det skyggelagte området er den første Brillouin-sonen: det minste området linjene
 * lukker om O.
 *
 * Leseren drar spissen av bølgevektoren k fra O. Når spissen kommer inn på en av linjene som
 * halverer en G, smetter den inn på linjen. Da tegnes G fra O, linjen framheves, og den
 * reflekterte bølgevektoren k − G tegnes fra O. Den prikkede sirkelen om O har radius |k|, så
 * leseren ser at k − G er like lang som k. Spissen når høyst |k| = GMAX/2, så hver halveringslinje
 * den kan treffe, er tegnet og fanger den.
 *
 * Kontrakt: default-eksporter init(api), api = { stage, controls, getSize, onResize, signal }.
 */
import { choiceRow } from "./_controls.js";

const HALO = "paint-order:stroke;stroke:var(--canvas-bg);stroke-width:4px;stroke-linejoin:round";
const P = (x) => x.toFixed(1);
const TXT = (size = "var(--text-sm)") => `font-family:var(--font-mono);font-size:${size};fill:var(--fg);${HALO}`;

// Primitive resiproke vektorer, med den korteste lengde 1.
const LATTICES = {
  kvad: { label: "Kvadratisk", b1: [1, 0], b2: [0, 1] },
  rekt: { label: "Rektangulært", b1: [1, 0], b2: [0, 0.62] },
  heks: { label: "Heksagonalt", b1: [1, 0], b2: [0.5, Math.sqrt(3) / 2] },
  skjev: { label: "Skjevt", b1: [1, 0], b2: [0.32, 0.86] },
};
const GMAX = 1.75; // halveringslinjer tegnes for |G| ≤ GMAX (de to nærmeste skallene)
const dot = (u, v) => u[0] * v[0] + u[1] * v[1];
const len = (u) => Math.hypot(u[0], u[1]);

/** Den første sonen: et stort kvadrat klippet av halvplanene k·Ĝ ≤ |G|/2. */
function zone(Gs) {
  let poly = [[-5, -5], [5, -5], [5, 5], [-5, 5]];
  for (const G of Gs) {
    const g2 = dot(G, G) / 2;
    const inside = (p) => dot(p, G) <= g2 + 1e-12;
    const out = [];
    for (let i = 0; i < poly.length; i++) {
      const A = poly[i];
      const B = poly[(i + 1) % poly.length];
      const ia = inside(A);
      const ib = inside(B);
      if (ia) out.push(A);
      if (ia !== ib) {
        const t = (g2 - dot(A, G)) / (dot(B, G) - dot(A, G));
        out.push([A[0] + t * (B[0] - A[0]), A[1] + t * (B[1] - A[1])]);
      }
    }
    poly = out;
  }
  return poly;
}

export const usesMath = true;

export default function init({ stage, controls, getSize, onResize, signal, mathLabels }) {
  const state = { lat: "kvad", k: [0.22, 0.14] };
  let geo = null;
  let hit = null; // G-en som har linjen spissen ligger på
  let L = null;
  const setLattice = (key) => {
    state.lat = key;
    const { b1, b2 } = LATTICES[key];
    const Gs = [];
    for (let i = -4; i <= 4; i++)
      for (let j = -4; j <= 4; j++) {
        if (!i && !j) continue;
        const G = [i * b1[0] + j * b2[0], i * b1[1] + j * b2[1]];
        if (len(G) <= GMAX + 1e-9) Gs.push(G);
      }
    const Z = zone(Gs);
    // G-ene som danner en kant av sonen: midtpunktet ligger på sonens rand.
    const edgeG = Gs.filter((G) => Z.some((p, i) => {
      const q = Z[(i + 1) % Z.length];
      const m = [G[0] / 2, G[1] / 2];
      const d1 = Math.abs(dot(p, G) - dot(G, G) / 2);
      const d2 = Math.abs(dot(q, G) - dot(G, G) / 2);
      return d1 < 1e-6 && d2 < 1e-6 && len([p[0] - q[0], p[1] - q[1]]) > 1e-6 && m;
    }));
    L = { b1, b2, Gs, Z, edgeG };
    state.k = [0.22, 0.14];
    hit = null;
  };

  const choice = choiceRow({
    ariaLabel: "Gitteret til krystallen",
    items: Object.entries(LATTICES).map(([value, l]) => ({ value, label: l.label })),
    onPick: (v) => {
      setLattice(v);
      sync();
      render();
    },
    signal,
  });
  controls.append(choice.el);
  const sync = () => choice.sync(state.lat);


  const arrow = (from, to, color, width = 2.2, dash = "") => {
    const L2 = Math.hypot(to[0] - from[0], to[1] - from[1]);
    if (L2 < 10) return "";
    const ux = (to[0] - from[0]) / L2;
    const uy = (to[1] - from[1]) / L2;
    const bx = to[0] - ux * 9;
    const by = to[1] - uy * 9;
    return `<line x1="${P(from[0])}" y1="${P(from[1])}" x2="${P(bx)}" y2="${P(by)}" style="stroke:${color};stroke-width:${width};stroke-linecap:round${dash ? `;stroke-dasharray:${dash}` : ""}"/>` +
      `<path d="M${P(to[0])} ${P(to[1])}L${P(bx - uy * 4.5)} ${P(by + ux * 4.5)}L${P(bx + uy * 4.5)} ${P(by - ux * 4.5)}Z" style="fill:${color}"/>`;
  };

  function render() {
    const { w, h } = getSize();
    if (w < 80 || h < 80) return;
    mathLabels.clear();
    const math = (x, y, src, color = "var(--fg)", anchor = "middle") => mathLabels.add(x, y, src, { color, anchor, size: 15, halo: true });
    const u = Math.min(w, h) / 4.4; // px per enhet
    const O = [w / 2, h / 2];
    geo = { O, u };
    const toS = (p) => [O[0] + p[0] * u, O[1] - p[1] * u];
    const R = Math.hypot(w, h) / 2 / u + 0.5;
    let s = "";

    // Sonen.
    const Zs = L.Z.map(toS);
    s += `<path d="${Zs.map((p, i) => `${i ? "L" : "M"}${P(p[0])} ${P(p[1])}`).join("")}Z" style="fill:var(--accent);fill-opacity:0.13;stroke:none"/>`;
    // Halveringslinjene.
    for (const G of L.Gs) {
      const g = len(G);
      const e = [G[0] / g, G[1] / g];
      const t = [-e[1], e[0]];
      const m = [G[0] / 2, G[1] / 2];
      const A = toS([m[0] - t[0] * R, m[1] - t[1] * R]);
      const B = toS([m[0] + t[0] * R, m[1] + t[1] * R]);
      const on = hit && hit[0] === G[0] && hit[1] === G[1];
      s += `<line x1="${P(A[0])}" y1="${P(A[1])}" x2="${P(B[0])}" y2="${P(B[1])}" style="stroke:${on ? "var(--orange)" : "var(--muted)"};stroke-width:${on ? 2.2 : 1};${on ? "" : "stroke-dasharray:4 4;"}opacity:${on ? 1 : 0.7}"/>`;
    }
    // Sonens rand.
    s += `<path d="${Zs.map((p, i) => `${i ? "L" : "M"}${P(p[0])} ${P(p[1])}`).join("")}Z" style="fill:none;stroke:var(--accent);stroke-width:2"/>`;
    // Linjer fra O til nabopunktene som danner sonen.
    for (const G of L.edgeG) {
      const T = toS(G);
      s += `<line x1="${P(O[0])}" y1="${P(O[1])}" x2="${P(T[0])}" y2="${P(T[1])}" style="stroke:var(--fg);stroke-width:1;opacity:0.35"/>`;
    }
    // Gitterpunktene.
    const n = Math.ceil(R / Math.min(len(L.b1), len(L.b2))) + 2;
    for (let i = -n; i <= n; i++)
      for (let j = -n; j <= n; j++) {
        const G = [i * L.b1[0] + j * L.b2[0], i * L.b1[1] + j * L.b2[1]];
        const [x, y] = toS(G);
        if (x < -6 || x > w + 6 || y < -6 || y > h + 6) continue;
        if (!i && !j) continue;
        s += `<circle cx="${P(x)}" cy="${P(y)}" r="4" style="fill:var(--violet);stroke:var(--violet);stroke-width:1.2"/>`;
      }

    // k, og ved treff G og k − G.
    const k = state.k;
    const T = toS(k);
    const kl = len(k);
    if (hit) {
      s += `<circle cx="${P(O[0])}" cy="${P(O[1])}" r="${P(kl * u)}" style="fill:none;stroke:var(--fg);stroke-width:1;stroke-dasharray:2 4;opacity:0.6"/>`;
      const Gs = toS(hit);
      s += arrow(O, Gs, "var(--violet)", 2.2);
      const kp = [k[0] - hit[0], k[1] - hit[1]];
      const Tp = toS(kp);
      s += arrow(O, Tp, "var(--fg)", 2.2, "6 4");
      // Navn: G ved spissen, k − G ved sin spiss.
      const gl = len(hit);
      math(Gs[0] + (hit[0] / gl) * 15, Gs[1] - (hit[1] / gl) * 15, "\\vec G", "var(--violet)");
      const pl = len(kp) || 1;
      math(Tp[0] + (kp[0] / pl) * 24, Tp[1] - (kp[1] / pl) * 20, "\\vec k - \\vec G");
    }
    s += arrow(O, T, "var(--fg)", 2.6);
    s += `<circle cx="${P(T[0])}" cy="${P(T[1])}" r="9" style="fill:var(--fg);fill-opacity:0.12;stroke:var(--fg);stroke-width:1.6"/>`;
    const tl = kl || 1;
    math(T[0] + (k[0] / tl) * 19, T[1] - (k[1] / tl) * 19, "\\vec k");
    s += `<circle cx="${P(O[0])}" cy="${P(O[1])}" r="3.5" style="fill:var(--fg)"/>`;
    math(O[0] - 8, O[1] + 13, "O", "var(--fg)", "end");
    s += `<rect x="0" y="0" width="${P(w)}" height="${P(h)}" style="fill:transparent;cursor:crosshair;touch-action:none"/>`;
    s += `<text x="10" y="20" style="${TXT("var(--text-xs)")};fill:var(--muted)">dra spissen av</text>`;
    {
      // Vektoren i KaTeX rett etter ordene; IBM Plex Mono går 0,6 em per tegn.
      const ch = 0.6 * 0.72 * (parseFloat(getComputedStyle(document.documentElement).fontSize) || 16);
      mathLabels.add(10 + 14 * ch + 6, 16, "\\vec k", { color: "var(--muted)", anchor: "start", size: 14, halo: true });
    }

    const msg = hit ? "Spissen av k ligger på en linje som halverer en G, og bølgen reflekteres til k − G." : "Spissen av k ligger ikke på noen av linjene.";
    stage.innerHTML =
      `<svg width="100%" height="100%" viewBox="0 0 ${P(w)} ${P(h)}" role="img" ` +
      `aria-label="Det resiproke gitteret med den første Brillouin-sonen skyggelagt og bølgevektoren k fra origo. ${msg}" ` +
      `style="display:block;user-select:none;-webkit-user-select:none;touch-action:none">${s}</svg>`;
  }

  // ── dra spissen ────────────────────────────────────────────────────────
  let drag = null;
  function moveTo(clientX, clientY) {
    const rect = stage.getBoundingClientRect();
    const { O, u } = geo;
    let k = [(clientX - rect.left - O[0]) / u, (O[1] - (clientY - rect.top)) / u];
    // Spissen når bare så langt at hver halveringslinje den kan treffe, er tegnet: |k| ≤ GMAX/2.
    const kl0 = len(k);
    if (kl0 > GMAX / 2) k = [(k[0] * GMAX) / 2 / kl0, (k[1] * GMAX) / 2 / kl0];
    const tol = 10 / u;
    let best = null;
    for (const G of L.Gs) {
      const g = len(G);
      const d = Math.abs(dot(k, G) / g - g / 2);
      if (d < tol && (!best || d < best.d)) best = { G, d };
    }
    hit = null;
    if (best) {
      const G = best.G;
      const g = len(G);
      const shift = dot(k, G) / g - g / 2;
      k = [k[0] - (G[0] / g) * shift, k[1] - (G[1] / g) * shift];
      hit = G;
    }
    state.k = k;
    render();
  }
  stage.addEventListener("pointerdown", (e) => {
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

  setLattice("kvad");
  onResize(render);
  sync();
  render();
}
