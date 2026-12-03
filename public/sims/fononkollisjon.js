/**
 * To fononer blir til ett, for TFY4220, modulen «Fononer og varmekapasitet».
 *
 * Første Brillouin-sone for et kvadratisk gitter med gitterkonstant a: kvadratet med sider 2π/a, med
 * nabosonene tegnet svakt rundt. Leseren drar spissene til bølgevektorene k₁ og k₂ (begge i sonen).
 * Summen k₁ + k₂ er tegnet som en grå stiplet pil fra origo, satt sammen av k₁ og en prikket kopi av k₂.
 * Ligger summen i sonen, er det nye fononet k₃ = k₁ + k₂ (en normalprosess). Ligger den utenfor, er
 * k₃ = k₁ + k₂ − G i sonen, og G (oransje) går fra spissen av k₃ til spissen av summen (en
 * Umklapp-prosess). Ved siden av sonen (under den på smale skjermer) er x-komponenten av den samlede
 * bølgevektoren før kollisjonen (k₁ₓ + k₂ₓ) og etter (k₃ₓ), som piler langs en tallinje med sonegrensene
 * ±π/a markert.
 *
 * Utformet for PC: med scenen minst 600 px bred står sonen til venstre i hele høyden (Simulation-høyden)
 * og tallinja til høyre. Smalere scener får sonen øverst og tallinja under, med en egen høyde.
 *
 * Tegningen viser bare krystallimpulsen. Om energien er bevart, avhenger av dispersjonsrelasjonen, og
 * den er ikke tegnet.
 *
 * Kontrakt: default-eksporter init(api), api = { stage, controls, getSize, onResize, signal }.
 */

const HALO = "paint-order:stroke;stroke:var(--canvas-bg);stroke-width:4px;stroke-linejoin:round";
const P = (x) => x.toFixed(1);
const TXT = (size = "var(--text-xs)") => `font-family:var(--font-mono);font-size:${size};fill:var(--fg);${HALO}`;
const SUB = (s) => `<tspan baseline-shift="sub" font-size="75%">${s}</tspan>`;

/** Brett en vektor (enheter av π/a) inn i første sone, (−1, 1]. */
const fold = (x) => {
  let r = x - 2 * Math.round(x / 2);
  if (r <= -1 + 1e-9) r += 2;
  return r;
};

export const usesMath = true;

export default function init({ stage, controls, getSize, onResize, signal, mathLabels }) {
  // Bølgevektorer i enheter av π/a.
  const k = { 1: [0.5, 0.45], 2: [0.35, -0.55] };
  let geo = null;
  let dragged = false;

  const reset = document.createElement("button");
  reset.type = "button";
  reset.className = "sim-btn";
  reset.textContent = "Start på nytt";
  reset.addEventListener("click", () => {
    k[1] = [0.5, 0.45];
    k[2] = [0.35, -0.55];
    render();
  }, { signal });
  controls.append(reset);

  function arrow(x0, y0, x1, y1, style, head = 9) {
    const L = Math.hypot(x1 - x0, y1 - y0);
    if (L < 3) return "";
    const ux = (x1 - x0) / L, uy = (y1 - y0) / L;
    const hh = Math.min(head, L * 0.45);
    const bx = x1 - ux * hh, by = y1 - uy * hh;
    return `<line x1="${P(x0)}" y1="${P(y0)}" x2="${P(bx)}" y2="${P(by)}" style="${style};stroke-linecap:round"/>` +
      `<path d="M${P(x1)} ${P(y1)}L${P(bx - uy * hh * 0.5)} ${P(by + ux * hh * 0.5)}L${P(bx + uy * hh * 0.5)} ${P(by - ux * hh * 0.5)}Z" style="fill:${style.match(/stroke:([^;]+)/)[1]}"/>`;
  }

  function render() {
    const w = getSize().w;
    if (w < 200) return;
    mathLabels.clear();
    // KaTeX-etiketter; y er grunnlinja til en SVG-tekst på samme sted, så midten ligger 4 px over.
    const math = (x, y, src, color, anchor = "middle", size = 12) => mathLabels.add(x, y - 4, src, { color, anchor, size, halo: true });
    const barH = 92; // tallinja: to piler, aksen og merkene for sonegrensene
    // Bred scene: sonen til venstre i hele høyden (mindre hvis tallinja trenger plassen), tallinja til høyre
    // med minst PANEL px. Blir sonen da mindre enn 280 px, står sonen øverst og tallinja under.
    const PANEL = 320;
    const sideWide = Math.min(getSize().h - 20, w - 10 - 36 - PANEL - 12);
    const wide = w >= 600 && sideWide >= 280;
    const h = wide ? getSize().h : Math.round(10 + Math.min(w - 20, 360) + 22 + barH);
    if (stage.style.height !== h + "px") { stage.style.height = h + "px"; stage.style.minHeight = h + "px"; }
    let g = "";
    const side = wide ? sideWide : Math.min(w - 20, h - barH - 32); // bredden av tegningen: fra −2π/a til 2π/a
    const s = side / 3.8; // px per π/a
    const cx = wide ? 10 + side / 2 : w / 2;
    const cy = wide ? h / 2 : 10 + side / 2;
    const X = (u) => cx + u * s;
    const Y = (v) => cy - v * s;
    geo = { X, Y, s, cx, cy };

    // Nabosonene og første sone, klippet til tegningen.
    g += `<defs><clipPath id="fk-clip"><rect x="${P(X(-1.9))}" y="${P(Y(1.9))}" width="${P(3.8 * s)}" height="${P(3.8 * s)}"/></clipPath></defs><g clip-path="url(#fk-clip)">`;
    for (const i of [-2, 0, 2]) for (const j of [-2, 0, 2]) {
      if (i === 0 && j === 0) continue;
      g += `<rect x="${P(X(i - 1))}" y="${P(Y(j + 1))}" width="${P(2 * s)}" height="${P(2 * s)}" style="fill:none;stroke:var(--border);stroke-width:1"/>`;
    }
    g += `</g>`;
    g += `<rect x="${P(X(-1))}" y="${P(Y(1))}" width="${P(2 * s)}" height="${P(2 * s)}" style="fill:var(--accent);fill-opacity:0.07;stroke:var(--muted);stroke-width:1.6"/>`;
    g += `<line x1="${P(X(-1.9))}" y1="${P(cy)}" x2="${P(X(1.9))}" y2="${P(cy)}" style="stroke:var(--muted);stroke-width:0.8;opacity:0.5"/>`;
    g += `<line x1="${P(cx)}" y1="${P(Y(-1.9))}" x2="${P(cx)}" y2="${P(Y(1.9))}" style="stroke:var(--muted);stroke-width:0.8;opacity:0.5"/>`;
    math(X(1) + 3, Y(-1) + 15, "\\pi/a", "var(--muted)", "start");
    g += `<line x1="${P(X(1))}" y1="${P(Y(-1))}" x2="${P(X(1))}" y2="${P(Y(-1) + 5)}" style="stroke:var(--muted);stroke-width:1"/>`;
    math(X(1.9) - 3, cy - 6, "k_x", "var(--muted)", "end");
    math(cx + 5, Y(1.9) + 13, "k_y", "var(--muted)", "start");
    g += `<text x="${P(X(-1) + 4)}" y="${P(Y(1) + 14)}" style="${TXT()};fill:var(--muted)">første sone</text>`;

    const [a1, b1] = k[1];
    const [a2, b2] = k[2];
    const sx = a1 + a2, sy = b1 + b2;
    const k3 = [fold(sx), fold(sy)];
    const umk = Math.abs(k3[0] - sx) > 1e-9 || Math.abs(k3[1] - sy) > 1e-9;

    // Pilene først, så merkene: hvert merke prøver noen plasser og tar den første som ikke dekker et merke
    // eller en håndtak som alt er tegnet.
    const occ = [];
    const box = (x, y, w, h) => ({ x0: x, y0: y, x1: x + w, y1: y + h });
    const hits = (bx) => occ.some((o) => bx.x0 < o.x1 && bx.x1 > o.x0 && bx.y0 < o.y1 && bx.y1 > o.y0) || bx.x0 < X(-1.9) || bx.x1 > X(1.9) || bx.y0 < Y(1.9) || bx.y1 > Y(-1.9);
    // Et merke i KaTeX på den første ledige kandidatplassen; (x, y) er midten av merket.
    const label = (src, cands, color, size = 12) => {
      const w = mathLabels.width(src, size), h = size * 1.4;
      let pick = cands[0];
      for (const [x, y] of cands) { if (!hits(box(x - w / 2, y - h / 2, w, h))) { pick = [x, y]; break; } }
      occ.push(box(pick[0] - w / 2, pick[1] - h / 2, w, h));
      mathLabels.add(pick[0], pick[1], src, { color, size, halo: true });
    };
    const around = (x, y, r, dirx, diry) => {
      // Kandidater rundt et punkt, først i retningen (dirx, diry), så rundt.
      const base = Math.atan2(diry, dirx);
      return [0, 0.8, -0.8, 1.6, -1.6, 2.4, -2.4, Math.PI].map((d) => [x + r * Math.cos(base + d), y + r * Math.sin(base + d)]);
    };
    // Summen: k₁ og en prikket kopi av k₂ fra spissen av k₁, og den stiplede summen.
    g += arrow(X(a1), Y(b1), X(sx), Y(sy), "stroke:var(--accent);stroke-width:1.6;stroke-dasharray:2 3;opacity:0.7", 7);
    if (umk) {
      g += arrow(cx, cy, X(sx), Y(sy), "stroke:var(--muted);stroke-width:1.8;stroke-dasharray:6 4", 8);
      g += arrow(X(k3[0]), Y(k3[1]), X(sx), Y(sy), "stroke:var(--orange);stroke-width:2.4", 9);
    }
    g += arrow(cx, cy, X(k3[0]), Y(k3[1]), "stroke:var(--fg);stroke-width:2.8", 11);
    for (const i of [1, 2]) {
      const [a, b] = k[i];
      g += arrow(cx, cy, X(a), Y(b), "stroke:var(--accent);stroke-width:2.6", 10);
      g += `<circle cx="${P(X(a))}" cy="${P(Y(b))}" r="9" style="fill:var(--accent);fill-opacity:0.18;stroke:var(--accent);stroke-width:1.4"/>`;
      g += `<circle cx="${P(X(a))}" cy="${P(Y(b))}" r="20" style="fill:transparent;cursor:grab;touch-action:none"/>`;
      occ.push(box(X(a) - 10, Y(b) - 10, 20, 20));
    }
    occ.push(box(X(k3[0]) - 6, Y(k3[1]) - 6, 12, 12));
    if (!wide) occ.push(box(X(-1.9), Y(1.9), 16 * 13 * 0.62, 18)); // navnet på prosessen
    // Akse- og sonemerkene.
    occ.push(box(X(1.9) - 3 - mathLabels.width("k_x", 12), cy - 19, mathLabels.width("k_x", 12), 18)); // k_x
    occ.push(box(cx + 3, Y(1.9) + 1, mathLabels.width("k_y", 12) + 2, 18)); // k_y
    occ.push(box(X(1) + 1, Y(-1) + 2, mathLabels.width("\\pi/a", 12) + 2, 18)); // π/a
    occ.push(box(X(-1) + 2, Y(1) + 2, 11.5 * 12 * 0.62, 16)); // første sone
    for (const i of [1, 2]) {
      const [a, b] = k[i];
      label(`\\vec k_${i}`, around(X(a), Y(b), 20, a || 0.01, -b), "var(--accent)", 14);
    }
    label("\\vec k_3", around(X(k3[0]), Y(k3[1]), 18, k3[0] || 0.01, -k3[1]), "var(--fg)", 14);
    if (umk) {
      label("\\vec k_1 + \\vec k_2", around(X(sx), Y(sy), 24, sx, -sy), "var(--muted)", 12);
      const gx = (X(k3[0]) + X(sx)) / 2, gy = (Y(k3[1]) + Y(sy)) / 2;
      const gl = Math.hypot(X(sx) - X(k3[0]), Y(sy) - Y(k3[1])) || 1;
      const nx = -(Y(sy) - Y(k3[1])) / gl, ny = (X(sx) - X(k3[0])) / gl;
      const cands = [[gx + nx * 13, gy + ny * 13], [gx - nx * 13, gy - ny * 13]];
      for (const f of [0.3, 0.7]) {
        const px = X(k3[0]) + f * (X(sx) - X(k3[0])), py = Y(k3[1]) + f * (Y(sy) - Y(k3[1]));
        cands.push([px + nx * 13, py + ny * 13], [px - nx * 13, py - ny * 13]);
      }
      label("\\vec G", cands, "var(--orange)", 14);
    }
    // ── x-komponenten før og etter: ved siden av sonen, eller under den på en smal scene ──
    const px0 = wide ? 10 + side + 36 : X(-1.9), px1 = wide ? w - 12 : X(1.9);
    const pcx = (px0 + px1) / 2;
    const sp = wide ? (px1 - px0 - 16) / 3.8 : s; // px per π/a på tallinja
    const XB = (u) => pcx + u * sp;
    const yb = wide ? cy - 34 : 10 + side + 22;
    // Radene på tallinja: før-pila, aksen, etter-pila, merkene under. Mer luft på en bred scene.
    const R = wide ? { pre: 10, ax: 38, post: 66, top: -8, bot: 80, tick: 98 } : { pre: 8, ax: 24, post: 40, top: -4, bot: 52, tick: 68 };
    const RS = wide ? TXT("var(--text-sm)") : TXT();
    // Navnet på prosessen: øverst over tallinja på en bred scene, øverst til venstre i sonen på en smal.
    const name = umk ? "Umklapp-prosess" : "normalprosess";
    const nameStyle = `${TXT("var(--text-sm)")};fill:${umk ? "var(--orange)" : "var(--fg)"};font-weight:700`;
    if (wide) {
      g += `<text x="${P(px0)}" y="${P(yb - 62)}" style="${nameStyle}">${name}</text>`;
      math(px0, yb - 34, "x", "var(--muted)", "start");
      g += `<text x="${P(px0 + mathLabels.width("x", 12) - 1)}" y="${P(yb - 34)}" style="${TXT()};fill:var(--muted)">-komponenten av den samlede bølgevektoren</text>`;
    } else {
      g += `<text x="${P(X(-1.9) + 2)}" y="${P(Y(1.9) + 14)}" style="${nameStyle}">${name}</text>`;
    }
    if (!dragged) g += `<text x="${P(X(1.9) - 2)}" y="${P(Y(-1.9) - 6)}" text-anchor="end" style="${TXT()};fill:var(--muted)">dra spissene</text>`;

    // Sonegrensene ±π/a som stiplede streker, aksen, null og de to pilene.
    for (const e of [-1, 1]) {
      g += `<line x1="${P(XB(e))}" y1="${P(yb + R.top)}" x2="${P(XB(e))}" y2="${P(yb + R.bot)}" style="stroke:var(--muted);stroke-width:1;stroke-dasharray:3 3;opacity:0.7"/>`;
      math(XB(e), yb + R.tick, e < 0 ? "-\\pi/a" : "\\pi/a", "var(--muted)");
    }
    g += `<line x1="${P(XB(-1.9))}" y1="${P(yb + R.ax)}" x2="${P(XB(1.9))}" y2="${P(yb + R.ax)}" style="stroke:var(--border-strong);stroke-width:1"/>`;
    g += `<line x1="${P(pcx)}" y1="${P(yb + R.top)}" x2="${P(pcx)}" y2="${P(yb + R.bot)}" style="stroke:var(--muted);stroke-width:1"/>`;
    g += `<text x="${P(pcx)}" y="${P(yb + R.tick)}" text-anchor="middle" style="${TXT()};fill:var(--muted)">0</text>`;
    const aw = wide ? 3.6 : 3, ah = wide ? 11 : 9;
    g += arrow(pcx, yb + R.pre, XB(sx), yb + R.pre, `stroke:var(--accent);stroke-width:${aw}`, ah);
    g += arrow(pcx, yb + R.post, XB(k3[0]), yb + R.post, `stroke:var(--fg);stroke-width:${aw}`, ah);
    const lab = (u, y, t, col) => `<text x="${P(u >= 0 ? pcx - 8 : pcx + 8)}" y="${P(y + 4)}" text-anchor="${u >= 0 ? "end" : "start"}" style="${RS};fill:${col}">${t}</text>`;
    g += lab(sx, yb + R.pre, "før", "var(--accent)");
    g += lab(k3[0], yb + R.post, "etter", "var(--fg)");

    stage.innerHTML =
      `<svg width="100%" height="100%" viewBox="0 0 ${P(w)} ${P(h)}" role="img" ` +
      `aria-label="${umk ? "Umklapp-prosess" : "Normalprosess"}: k₁ + k₂ har x-komponent ${sx.toFixed(2)} π/a, k₃ har ${k3[0].toFixed(2)} π/a." ` +
      `style="display:block;user-select:none;-webkit-user-select:none;touch-action:pan-y">${g}</svg>`;
  }

  // ── dra spissene ──
  let drag = null;
  function toK(e) {
    const rect = stage.getBoundingClientRect();
    return [(e.clientX - rect.left - geo.cx) / geo.s, -(e.clientY - rect.top - geo.cy) / geo.s];
  }
  stage.addEventListener("pointerdown", (e) => {
    if (!geo) return;
    const [u, v] = toK(e);
    let best = null, bd = Infinity;
    for (const i of [1, 2]) {
      const d = Math.hypot(k[i][0] - u, k[i][1] - v) * geo.s;
      if (d < bd) { bd = d; best = i; }
    }
    if (bd > 36) return;
    drag = { id: e.pointerId, i: best };
    stage.setPointerCapture?.(e.pointerId);
    e.preventDefault();
  }, { signal });
  stage.addEventListener("pointermove", (e) => {
    if (!drag || drag.id !== e.pointerId) return;
    const [u, v] = toK(e);
    const c = (x) => Math.max(-0.95, Math.min(0.95, x));
    k[drag.i] = [c(u), c(v)];
    dragged = true;
    render();
  }, { signal });
  const end = (e) => {
    if (!drag || drag.id !== e.pointerId) return;
    drag = null;
    stage.releasePointerCapture?.(e.pointerId);
  };
  stage.addEventListener("pointerup", end, { signal });
  stage.addEventListener("pointercancel", end, { signal });
  stage.tabIndex = 0;
  stage.setAttribute("aria-label", "To fononer i første Brillouin-sone. Piltastene flytter k₂.");
  stage.addEventListener("keydown", (e) => {
    const d = { ArrowRight: [0.05, 0], ArrowLeft: [-0.05, 0], ArrowUp: [0, 0.05], ArrowDown: [0, -0.05] }[e.key];
    if (!d) return;
    e.preventDefault();
    const c = (x) => Math.max(-0.95, Math.min(0.95, x));
    k[2] = [c(k[2][0] + d[0]), c(k[2][1] + d[1])];
    dragged = true;
    render();
  }, { signal });

  onResize(render);
  render();
}
