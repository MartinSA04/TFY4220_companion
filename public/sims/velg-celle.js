/**
 * Velg en celle, for TFY4220, modulen «Krystallstruktur».
 *
 * Et skjevt todimensjonalt gitter. Leseren drar spissene av a₁ og a₂ fra O til
 * andre gitterpunkter (spissene smetter inn på punktene). Parallellogrammet de
 * spenner ut, er cellen; kopier av den tegnes som et svakt rutenett som dekker
 * planet. Gitterpunktene som ligger inni cellen eller på kantene, er tegnet
 * større, og tegningen sier hvor mange gitterpunkter cellen har, regnet som
 * arealet delt på arealet til den minste cellen. «Wigner-Seitz» tegner
 * Wigner-Seitz-cellen rundt hvert gitterpunkt, med midtnormalene mot de
 * nærmeste naboene til O stiplet.
 *
 * Kontrakt: default-eksporter init(api), api = { stage, controls, getSize, onResize, signal }.
 */

const HALO = "paint-order:stroke;stroke:var(--canvas-bg);stroke-width:4px;stroke-linejoin:round";
const P = (x) => x.toFixed(1);

// Gitteret, i enheter av |b₁|.
const B1 = [1, 0];
const B2 = [0.34, 0.86];
const A0 = Math.abs(B1[0] * B2[1] - B1[1] * B2[0]);
const START = { a1: [1, 0], a2: [1, 1] }; // i heltall (n₁, n₂) langs b₁, b₂

export const usesMath = true;

export default function init({ stage, controls, getSize, onResize, signal, mathLabels, tex }) {
  const state = { a1: START.a1.slice(), a2: START.a2.slice(), ws: false };

  const wsBtn = document.createElement("button");
  wsBtn.type = "button";
  wsBtn.className = "sim-btn";
  wsBtn.textContent = "Wigner-Seitz";
  wsBtn.addEventListener("click", () => {
    state.ws = !state.ws;
    sync();
    render();
  }, { signal });
  const resetBtn = document.createElement("button");
  resetBtn.type = "button";
  resetBtn.className = "sim-btn";
  resetBtn.textContent = "Nullstill";
  resetBtn.addEventListener("click", () => {
    state.a1 = START.a1.slice();
    state.a2 = START.a2.slice();
    state.ws = false;
    sync();
    render();
  }, { signal });
  const row = document.createElement("div");
  row.style.cssText = "display:flex;flex-wrap:wrap;gap:6px";
  row.append(wsBtn, resetBtn);
  const readout = document.createElement("p");
  readout.className = "sim-readout";
  readout.innerHTML = `Dra spissen av ${tex("\\vec a_1")} eller ${tex("\\vec a_2")} til et annet gitterpunkt.`;
  controls.append(row, readout);
  const sync = () => wsBtn.setAttribute("aria-pressed", String(state.ws));

  const vec = (n) => [n[0] * B1[0] + n[1] * B2[0], n[0] * B1[1] + n[1] * B2[1]];
  const cross = (u, v) => u[0] * v[1] - u[1] * v[0];

  let geo = null;

  function render() {
    const { w, h } = getSize();
    if (w < 60 || h < 60) return;
    mathLabels.clear();
    const math = (x, y, src, anchor = "middle") => mathLabels.add(x, y, src, { anchor, size: 15, halo: true });
    const u = Math.min(w / 4.6, h / 3.6);
    const ox = w * 0.38;
    const oy = h * 0.66;
    geo = { u, ox, oy, w, h };
    const toPx = (p) => [ox + p[0] * u, oy - p[1] * u];
    const v1 = vec(state.a1);
    const v2 = vec(state.a2);
    const det = cross(v1, v2);
    const nPts = Math.round(Math.abs(det) / A0);
    let s = "";

    // Alle gitterpunkter i vinduet.
    const pts = [];
    for (let i = -10; i <= 10; i++) {
      for (let j = -8; j <= 8; j++) {
        const p = vec([i, j]);
        const [x, y] = toPx(p);
        if (x < -20 || x > w + 20 || y < -20 || y > h + 20) continue;
        pts.push({ p, x, y, n: [i, j] });
      }
    }

    // Wigner-Seitz-cellene.
    if (state.ws) {
      const poly = wsCell();
      for (const q of pts) {
        const d = poly.map((c) => toPx([c[0] + q.p[0], c[1] + q.p[1]]));
        const isO = q.n[0] === 0 && q.n[1] === 0;
        s += `<path d="M${d.map((c) => `${P(c[0])} ${P(c[1])}`).join("L")}Z" style="fill:${isO ? "var(--violet)" : "none"};fill-opacity:0.16;stroke:var(--violet);stroke-width:${isO ? 2 : 1};stroke-opacity:${isO ? 1 : 0.45}"/>`;
      }
      // Midtnormalene mot de nærmeste naboene til O.
      for (const nb of wsNeighbours()) {
        const m = [nb[0] / 2, nb[1] / 2];
        const L = Math.hypot(nb[0], nb[1]);
        const t = [-nb[1] / L, nb[0] / L];
        const [x1, y1] = toPx([m[0] - t[0] * 0.9, m[1] - t[1] * 0.9]);
        const [x2, y2] = toPx([m[0] + t[0] * 0.9, m[1] + t[1] * 0.9]);
        s += `<line x1="${P(x1)}" y1="${P(y1)}" x2="${P(x2)}" y2="${P(y2)}" style="stroke:var(--violet);stroke-width:1;stroke-dasharray:3 3;stroke-opacity:0.8"/>`;
        const [nx, ny] = toPx(nb);
        const [Ox, Oy] = toPx([0, 0]);
        s += `<line x1="${P(Ox)}" y1="${P(Oy)}" x2="${P(nx)}" y2="${P(ny)}" style="stroke:var(--violet);stroke-width:1;stroke-opacity:0.5"/>`;
      }
    }

    // Cellen, og kopiene av den som et rutenett.
    if (Math.abs(det) > 1e-9) {
      const grid = [];
      for (let i = -12; i <= 12; i++) {
        // Linjer parallelle med v2 gjennom i·v1, og med v1 gjennom i·v2.
        for (const [a, b] of [[v1, v2], [v2, v1]]) {
          const p0 = [a[0] * i - b[0] * 12, a[1] * i - b[1] * 12];
          const p1 = [a[0] * i + b[0] * 12, a[1] * i + b[1] * 12];
          const [x1, y1] = toPx(p0);
          const [x2, y2] = toPx(p1);
          grid.push(`<line x1="${P(x1)}" y1="${P(y1)}" x2="${P(x2)}" y2="${P(y2)}"/>`);
        }
      }
      s += `<g style="stroke:var(--orange);stroke-width:1;stroke-opacity:0.35">${grid.join("")}</g>`;
      const c = [[0, 0], v1, [v1[0] + v2[0], v1[1] + v2[1]], v2].map(toPx);
      s += `<path d="M${c.map((q) => `${P(q[0])} ${P(q[1])}`).join("L")}Z" style="fill:var(--orange);fill-opacity:0.16;stroke:var(--orange);stroke-width:2"/>`;
    }

    // Gitterpunktene; de i cellen større.
    const inCell = (p) => {
      if (Math.abs(det) < 1e-9) return false;
      const c1 = cross(p, v2) / det;
      const c2 = cross(v1, p) / det;
      return c1 > -1e-6 && c1 < 1 + 1e-6 && c2 > -1e-6 && c2 < 1 + 1e-6;
    };
    for (const q of pts) {
      const big = inCell(q.p);
      s += `<circle cx="${P(q.x)}" cy="${P(q.y)}" r="${big ? 6 : 4}" style="fill:var(--accent);stroke:var(--canvas-bg);stroke-width:1.5"/>`;
    }

    // a₁ og a₂ med håndtak.
    const [Ox, Oy] = toPx([0, 0]);
    const arrow = (x2, y2) => {
      const L = Math.hypot(x2 - Ox, y2 - Oy);
      if (L < 8) return "";
      const ux = (x2 - Ox) / L;
      const uy = (y2 - Oy) / L;
      const bx = x2 - ux * 11;
      const by = y2 - uy * 11;
      return (
        `<line x1="${P(Ox)}" y1="${P(Oy)}" x2="${P(bx)}" y2="${P(by)}" style="stroke:var(--fg);stroke-width:2.6;stroke-linecap:round"/>` +
        `<path d="M${P(x2)} ${P(y2)}L${P(bx - uy * 5.5)} ${P(by + ux * 5.5)}L${P(bx + uy * 5.5)} ${P(by - ux * 5.5)}Z" style="fill:var(--fg)"/>`
      );
    };
    const label = (x, y, t, anchor = "middle") =>
      `<text x="${P(x)}" y="${P(y)}" text-anchor="${anchor}" style="font-family:var(--font-mono);font-size:var(--text-sm);fill:var(--fg);${HALO}">${t}</text>`;
    for (const [v, name, key] of [[v1, "\\vec a_1", "a1"], [v2, "\\vec a_2", "a2"]]) {
      const [x2, y2] = toPx(v);
      s += arrow(x2, y2);
      const L = Math.hypot(x2 - Ox, y2 - Oy) || 1;
      // Navnet på den siden av pila som vender bort fra den andre vektoren.
      const other = toPx(key === "a1" ? v2 : v1);
      let nx = -(y2 - Oy) / L;
      let ny = (x2 - Ox) / L;
      if (nx * (other[0] - Ox) + ny * (other[1] - Oy) > 0) {
        nx = -nx;
        ny = -ny;
      }
      math((Ox + x2) / 2 + nx * 16, (Oy + y2) / 2 + ny * 16, name);
      s += `<circle cx="${P(x2)}" cy="${P(y2)}" r="10" style="fill:none;stroke:var(--fg);stroke-width:1.8"/>`;
      s += `<circle data-handle="${key}" cx="${P(x2)}" cy="${P(y2)}" r="20" style="fill:transparent;cursor:grab;touch-action:none"/>`;
    }
    math(Ox - 11, Oy + 14, "O");

    const txt = Math.abs(det) < 1e-9 ? "a₁ og a₂ er parallelle" : `${nPts} ${nPts === 1 ? "gitterpunkt" : "gitterpunkter"} per celle`;
    if (Math.abs(det) < 1e-9) {
      // Ordene i SVG og vektorene i KaTeX etter hverandre; IBM Plex Mono går 0,6 em per tegn.
      const ch = 0.6 * 0.84 * (parseFloat(getComputedStyle(document.documentElement).fontSize) || 16);
      let x = 12;
      for (const part of ["\\vec a_1", " og ", "\\vec a_2", " er parallelle"]) {
        if (part.startsWith("\\")) {
          math(x, h - 17, part, "start");
          x += mathLabels.width(part, 15);
        } else {
          s += label(x, h - 12, part.replace(/ /g, " "), "start");
          x += part.length * ch;
        }
      }
    } else s += label(12, h - 12, txt, "start");

    stage.innerHTML =
      `<svg width="100%" height="100%" viewBox="0 0 ${P(w)} ${P(h)}" role="img" ` +
      `aria-label="Et skjevt gitter med en celle utspent av a₁ og a₂: ${txt}" style="display:block;user-select:none;-webkit-user-select:none">${s}</svg>`;
  }

  /** Nabopunktene som avgrenser Wigner-Seitz-cellen til O. */
  function wsNeighbours() {
    const cands = [];
    for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) if (i || j) cands.push(vec([i, j]));
    return cands.filter((nb) => {
      const m = [nb[0] / 2, nb[1] / 2];
      // Med på kanten hvis midtpunktet ikke ligger nærmere et annet gitterpunkt enn O.
      return cands.every((q) => Math.hypot(m[0] - q[0], m[1] - q[1]) >= Math.hypot(m[0], m[1]) - 1e-9);
    });
  }
  /** Wigner-Seitz-cellen til O som polygon (halvplan-snitt). */
  function wsCell() {
    let poly = [[-3, -3], [3, -3], [3, 3], [-3, 3]];
    for (const nb of wsNeighbours()) {
      const n = nb;
      const c = (nb[0] * nb[0] + nb[1] * nb[1]) / 2; // n·r ≤ c
      const out = [];
      for (let i = 0; i < poly.length; i++) {
        const a = poly[i];
        const b = poly[(i + 1) % poly.length];
        const fa = n[0] * a[0] + n[1] * a[1] - c;
        const fb = n[0] * b[0] + n[1] * b[1] - c;
        if (fa <= 0) out.push(a);
        if (fa * fb < 0) {
          const t = fa / (fa - fb);
          out.push([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]);
        }
      }
      poly = out;
    }
    return poly;
  }

  // ── dra spissene ────────────────────────────────────────────────────────
  let drag = null;
  function nearestPoint(clientX, clientY) {
    const r = stage.getBoundingClientRect();
    const p = [(clientX - r.left - geo.ox) / geo.u, (geo.oy - (clientY - r.top)) / geo.u];
    // Løs p = n₁b₁ + n₂b₂ og rund av, sjekk naboene.
    const det = cross(B1, B2);
    const c1 = cross(p, B2) / det;
    const c2 = cross(B1, p) / det;
    let best = null;
    let bd = Infinity;
    for (let i = Math.floor(c1) - 1; i <= Math.ceil(c1) + 1; i++) {
      for (let j = Math.floor(c2) - 1; j <= Math.ceil(c2) + 1; j++) {
        const q = vec([i, j]);
        const d = Math.hypot(q[0] - p[0], q[1] - p[1]);
        if (d < bd) {
          bd = d;
          best = [i, j];
        }
      }
    }
    return best;
  }
  stage.addEventListener("pointerdown", (e) => {
    const key = e.target?.dataset?.handle;
    if (!key || !geo) return;
    drag = { id: e.pointerId, key };
    stage.setPointerCapture?.(e.pointerId);
    e.preventDefault();
  }, { signal });
  stage.addEventListener("pointermove", (e) => {
    if (!drag || drag.id !== e.pointerId) return;
    const n = nearestPoint(e.clientX, e.clientY);
    if (!n || (n[0] === 0 && n[1] === 0)) return;
    const vis = (() => {
      const [x, y] = [geo.ox + vec(n)[0] * geo.u, geo.oy - vec(n)[1] * geo.u];
      return x > 8 && x < geo.w - 8 && y > 8 && y < geo.h - 8;
    })();
    if (!vis) return;
    if (state[drag.key][0] === n[0] && state[drag.key][1] === n[1]) return;
    state[drag.key] = n;
    render();
  }, { signal });
  const end = (e) => {
    if (!drag || drag.id !== e.pointerId) return;
    drag = null;
    stage.releasePointerCapture?.(e.pointerId);
  };
  stage.addEventListener("pointerup", end, { signal });
  stage.addEventListener("pointercancel", end, { signal });

  onResize(render);
  sync();
  render();
}
