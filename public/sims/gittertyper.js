/**
 * Gittertypene i planet, for TFY4220, modulen «Krystallstruktur».
 *
 * Et todimensjonalt gitter utspent av a₁ (fast, vannrett) og a₂, der leseren
 * drar spissen av a₂ (eller trykker der spissen skal stå). Simuleringen prøver
 * hver rotasjon og hvert speil direkte: tar operasjonen a₁ og a₂ over i
 * gittervektorer, har gitteret den symmetrien. Hvert gitterpunkt tegnes som
 * symbolet for den høyeste rotasjonsaksen gjennom punktet (oval: 2, kvadrat: 4,
 * sekskant: 6), og speillinjene gjennom O tegnes stiplet. Navnet på gittertypen
 * står i tegningen. Spissen smetter inn på de stiplede hjelpelinjene, der
 * gitteret får flere symmetrier. Det sentrerte rektangulære gitteret viser den
 * konvensjonelle rektangelcellen med et punkt i midten.
 *
 * Kontrakt: default-eksporter init(api), api = { stage, controls, getSize, onResize, signal }.
 */

const MONO = "font-family:var(--font-mono);font-size:var(--text-xs)";
const HALO = "paint-order:stroke;stroke:var(--canvas-bg);stroke-width:4px;stroke-linejoin:round";
const P = (x) => x.toFixed(1);
const S3 = Math.sqrt(3);
const EPS = 1e-6;

// Spissen av a₂ i enheter av |a₁|, innenfor dette området.
const BOX = { x0: -0.72, x1: 0.72, y0: 0.4, y1: 1.45 };

export const usesMath = true;

export default function init({ stage, controls, getSize, onResize, signal, mathLabels, tex }) {
  const state = { a2: [0.32, 1.12] };

  const readout = document.createElement("p");
  readout.className = "sim-readout";
  readout.innerHTML = `Dra spissen av ${tex("\\vec a_2")}, eller trykk der den skal stå.`;
  controls.append(readout);

  // ── gitterregning ───────────────────────────────────────────────────────
  const a1 = [1, 0];
  const cross = (u, v) => u[0] * v[1] - u[1] * v[0];
  const dot = (u, v) => u[0] * v[0] + u[1] * v[1];
  const len = (u) => Math.hypot(u[0], u[1]);

  /** Er vektoren v en heltallskombinasjon av a₁ og a₂? */
  function inLattice(v, a2) {
    const det = cross(a1, a2);
    const c1 = cross(v, a2) / det;
    const c2 = cross(a1, v) / det;
    return Math.abs(c1 - Math.round(c1)) < 1e-4 && Math.abs(c2 - Math.round(c2)) < 1e-4;
  }
  const rot = (v, t) => [v[0] * Math.cos(t) - v[1] * Math.sin(t), v[0] * Math.sin(t) + v[1] * Math.cos(t)];
  const mirror = (v, phi) => {
    const c = Math.cos(2 * phi);
    const s = Math.sin(2 * phi);
    return [v[0] * c + v[1] * s, v[0] * s - v[1] * c];
  };

  function classify(a2) {
    let n = 2;
    for (const k of [6, 4, 3]) {
      const t = (2 * Math.PI) / k;
      if (inLattice(rot(a1, t), a2) && inLattice(rot(a2, t), a2)) {
        n = k;
        break;
      }
    }
    // Speillinjer går langs gitterrader, så prøv retningene til korte gittervektorer.
    const mirrors = [];
    for (let i = -3; i <= 3; i++) {
      for (let j = -3; j <= 3; j++) {
        if (!i && !j) continue;
        const v = [i + j * a2[0], j * a2[1]];
        let phi = Math.atan2(v[1], v[0]);
        if (phi < 0) phi += Math.PI;
        if (phi >= Math.PI - EPS) phi -= Math.PI;
        if (mirrors.some((m) => Math.abs(m - phi) < 1e-4)) continue;
        if (inLattice(mirror(a1, phi), a2) && inLattice(mirror(a2, phi), a2)) mirrors.push(phi);
      }
    }
    let type;
    let conv = null;
    if (n === 6) type = "heksagonalt";
    else if (n === 4) type = "kvadratisk";
    else if (mirrors.length) {
      // Rektangulært hvis de korteste gittervektorene langs og på tvers av et speil spenner ut en primitiv celle.
      const phi = mirrors[0];
      const u = [Math.cos(phi), Math.sin(phi)];
      const w = [-u[1], u[0]];
      let su = null;
      let sw = null;
      for (let i = -4; i <= 4; i++) {
        for (let j = -4; j <= 4; j++) {
          if (!i && !j) continue;
          const v = [i + j * a2[0], j * a2[1]];
          const L = len(v);
          if (Math.abs(cross(u, v)) < 1e-4 * L && (!su || L < len(su) - 1e-6)) su = v;
          if (Math.abs(dot(u, v)) < 1e-4 * L && (!sw || L < len(sw) - 1e-6)) sw = v;
        }
      }
      const area = Math.abs(cross(a1, a2));
      if (su && sw && Math.abs(Math.abs(cross(su, sw)) - area) < 1e-4) type = "rektangulært";
      else {
        type = "sentrert rektangulært";
        if (su && sw) {
          if (su[0] < -1e-9 || (Math.abs(su[0]) < 1e-9 && su[1] < 0)) su = [-su[0], -su[1]];
          if (sw[1] < -1e-9 || (Math.abs(sw[1]) < 1e-9 && sw[0] < 0)) sw = [-sw[0], -sw[1]];
          conv = [su, sw];
        }
      }
    } else type = "skjevt";
    return { n, mirrors, type, conv };
  }

  // ── smett inn på spesielle former ───────────────────────────────────────
  function snap(p, unitPx) {
    const pts = [
      [0, 1],
      [0.5, S3 / 2],
      [-0.5, S3 / 2],
    ];
    for (const q of pts) if (Math.hypot(p[0] - q[0], p[1] - q[1]) * unitPx < 11) return q.slice();
    const cands = [];
    // Sirkelen |a₂| = |a₁|.
    const r = len(p);
    cands.push([p[0] / r, p[1] / r]);
    // Linjene x = 0, x = ±½.
    for (const x of [0, 0.5, -0.5]) cands.push([x, p[1]]);
    // Sirklene |a₂ ∓ a₁| = |a₁| (rombe med a₂ − a₁ eller a₂ + a₁).
    for (const cx of [1, -1]) {
      const d = [p[0] - cx, p[1]];
      const L = len(d);
      cands.push([cx + d[0] / L, d[1] / L]);
    }
    let best = null;
    let bd = 7 / unitPx;
    for (const q of cands) {
      const d = Math.hypot(p[0] - q[0], p[1] - q[1]);
      if (d < bd) {
        bd = d;
        best = q;
      }
    }
    return best ?? p;
  }
  const clampBox = (p) => [Math.min(BOX.x1, Math.max(BOX.x0, p[0])), Math.min(BOX.y1, Math.max(BOX.y0, p[1]))];

  // ── tegning ─────────────────────────────────────────────────────────────
  let geo = null;

  function render() {
    const { w, h } = getSize();
    if (w < 60 || h < 60) return;
    mathLabels.clear();
    const math = (x, y, src, color = "var(--fg)", anchor = "middle", size = 15) =>
      mathLabels.add(x, y, src, { color, anchor, size, halo: true });
    const u = Math.min(w / 4.4, h / 3.3); // px per |a₁|
    const ox = w / 2 - u * 0.5;
    const oy = h * 0.62;
    geo = { u, ox, oy };
    const toPx = (x, y) => [ox + x * u, oy - y * u];
    const a2 = state.a2;
    const cls = classify(a2);
    let s = "";

    // Hjelpelinjer for spesielle former, rundt O, svake.
    const guide = "fill:none;stroke:var(--muted);stroke-width:1.5;stroke-dasharray:4 4;stroke-opacity:0.7";
    const [Ox, Oy] = toPx(0, 0);
    const G = { x0: BOX.x0 - 0.25, x1: BOX.x1 + 0.25, y0: BOX.y0 - 0.15, y1: BOX.y1 + 0.1 };
    const clip = `<clipPath id="gt-box"><rect x="${P(ox + G.x0 * u)}" y="${P(oy - G.y1 * u)}" width="${P((G.x1 - G.x0) * u)}" height="${P((G.y1 - G.y0) * u)}"/></clipPath>`;
    let g = "";
    g += `<circle cx="${P(Ox)}" cy="${P(Oy)}" r="${P(u)}" style="${guide}"/>`;
    for (const cx of [1, -1]) g += `<circle cx="${P(ox + cx * u)}" cy="${P(Oy)}" r="${P(u)}" style="${guide}"/>`;
    for (const x of [0, 0.5, -0.5]) g += `<line x1="${P(ox + x * u)}" y1="${P(oy - G.y0 * u)}" x2="${P(ox + x * u)}" y2="${P(oy - G.y1 * u)}" style="${guide}"/>`;
    s += `<defs>${clip}</defs><g clip-path="url(#gt-box)">${g}</g>`;

    // Konvensjonell celle (sentrert rektangulært) eller primitiv celle.
    if (cls.conv) {
      const [su, sw] = cls.conv;
      const c = [toPx(0, 0), toPx(su[0], su[1]), toPx(su[0] + sw[0], su[1] + sw[1]), toPx(sw[0], sw[1])];
      s += `<path d="M${c.map((q) => `${P(q[0])} ${P(q[1])}`).join("L")}Z" style="fill:var(--accent);fill-opacity:0.1;stroke:var(--accent);stroke-width:1.5;stroke-dasharray:6 4"/>`;
    } else {
      const c = [toPx(0, 0), toPx(1, 0), toPx(1 + a2[0], a2[1]), toPx(a2[0], a2[1])];
      s += `<path d="M${c.map((q) => `${P(q[0])} ${P(q[1])}`).join("L")}Z" style="fill:var(--accent);fill-opacity:0.1;stroke:none"/>`;
    }

    // Speillinjer gjennom O.
    const D = Math.hypot(w, h);
    for (const phi of cls.mirrors) {
      const dx = Math.cos(phi) * D;
      const dy = -Math.sin(phi) * D;
      s += `<line x1="${P(Ox - dx)}" y1="${P(Oy - dy)}" x2="${P(Ox + dx)}" y2="${P(Oy + dy)}" style="stroke:var(--violet);stroke-width:1.6;stroke-dasharray:8 5"/>`;
    }

    // Gitterpunktene som rotasjonssymboler.
    const glyph = (x, y, n, big) => {
      const r = big ? 8.5 : 6.5;
      const st = "fill:var(--accent);stroke:var(--canvas-bg);stroke-width:1.5";
      if (n === 2) return `<ellipse cx="${P(x)}" cy="${P(y)}" rx="${P(r * 0.62)}" ry="${P(r * 1.05)}" style="${st}"/>`;
      const k = n;
      const t0 = n === 4 ? Math.PI / 4 : 0;
      const pts = [];
      for (let i = 0; i < k; i++) {
        const t = t0 + (2 * Math.PI * i) / k;
        pts.push(`${P(x + r * Math.cos(t))} ${P(y - r * Math.sin(t))}`);
      }
      return `<path d="M${pts.join("L")}Z" style="${st}"/>`;
    };
    for (let i = -8; i <= 8; i++) {
      for (let j = -6; j <= 6; j++) {
        const [x, y] = toPx(i + j * a2[0], j * a2[1]);
        if (x < -10 || x > w + 10 || y < -10 || y > h + 10) continue;
        s += glyph(x, y, cls.n, i === 0 && j === 0);
      }
    }

    // a₁ og a₂.
    const arrow = (x1, y1, x2, y2, color) => {
      const L = Math.hypot(x2 - x1, y2 - y1);
      if (L < 8) return "";
      const ux = (x2 - x1) / L;
      const uy = (y2 - y1) / L;
      const bx = x2 - ux * 11;
      const by = y2 - uy * 11;
      return (
        `<line x1="${P(x1)}" y1="${P(y1)}" x2="${P(bx)}" y2="${P(by)}" style="stroke:${color};stroke-width:2.6;stroke-linecap:round"/>` +
        `<path d="M${P(x2)} ${P(y2)}L${P(bx - uy * 5.5)} ${P(by + ux * 5.5)}L${P(bx + uy * 5.5)} ${P(by - ux * 5.5)}Z" style="fill:${color}"/>`
      );
    };
    const [X1, Y1] = toPx(1, 0);
    const [X2, Y2] = toPx(a2[0], a2[1]);
    s += arrow(Ox, Oy, X1, Y1, "var(--fg)");
    s += arrow(Ox, Oy, X2, Y2, "var(--fg)");
    const label = (x, y, t, color = "var(--fg)", anchor = "middle", size = "var(--text-sm)") =>
      `<text x="${P(x)}" y="${P(y)}" text-anchor="${anchor}" style="font-family:var(--font-mono);font-size:${size};fill:${color};${HALO}">${t}</text>`;
    math((Ox + X1) / 2, Oy + 16, "\\vec a_1");
    {
      const L = Math.hypot(X2 - Ox, Y2 - Oy);
      const nx = -(Y2 - Oy) / L;
      const ny = (X2 - Ox) / L;
      math((Ox + X2) / 2 - nx * 16 * Math.sign(a2[0] || 1), (Oy + Y2) / 2 - ny * 16 * Math.sign(a2[0] || 1), "\\vec a_2");
    }
    // Håndtaket på spissen av a₂.
    s += `<circle cx="${P(X2)}" cy="${P(Y2)}" r="9" style="fill:var(--canvas-bg);fill-opacity:0.6;stroke:var(--fg);stroke-width:1.8"/>`;
    s += `<circle data-handle="1" cx="${P(X2)}" cy="${P(Y2)}" r="20" style="fill:transparent;cursor:grab;touch-action:none"/>`;
    math(Ox - 10, Oy + 14, "O");

    // Navnet på gittertypen.
    const name = cls.type.charAt(0).toUpperCase() + cls.type.slice(1);
    s += label(12, h - 12, name, "var(--fg)", "start", "var(--text-sm)");

    stage.innerHTML =
      `<svg width="100%" height="100%" viewBox="0 0 ${P(w)} ${P(h)}" role="img" ` +
      `aria-label="Todimensjonalt gitter, ${cls.type}, med symmetrielementene tegnet inn" style="display:block;user-select:none;-webkit-user-select:none">${s}</svg>`;
  }

  // ── dra og trykk ────────────────────────────────────────────────────────
  function moveTo(clientX, clientY) {
    const r = stage.getBoundingClientRect();
    const p = [(clientX - r.left - geo.ox) / geo.u, (geo.oy - (clientY - r.top)) / geo.u];
    state.a2 = snap(clampBox(p), geo.u);
    render();
  }
  let drag = null;
  stage.addEventListener(
    "pointerdown",
    (e) => {
      if (!geo) return;
      const onHandle = e.target?.dataset?.handle === "1";
      if (e.pointerType === "touch" && !onHandle) return; // et sveip ruller siden; et trykk flytter spissen
      drag = e.pointerId;
      stage.setPointerCapture?.(e.pointerId);
      moveTo(e.clientX, e.clientY);
      e.preventDefault();
    },
    { signal },
  );
  stage.addEventListener(
    "pointermove",
    (e) => {
      if (drag !== e.pointerId) return;
      moveTo(e.clientX, e.clientY);
    },
    { signal },
  );
  const end = (e) => {
    if (drag !== e.pointerId) return;
    drag = null;
    stage.releasePointerCapture?.(e.pointerId);
  };
  stage.addEventListener("pointerup", end, { signal });
  stage.addEventListener("pointercancel", end, { signal });
  stage.addEventListener(
    "click",
    (e) => {
      if (e.pointerType === "touch" || e.pointerType === "") moveTo(e.clientX, e.clientY);
    },
    { signal },
  );

  onResize(render);
  render();
}
