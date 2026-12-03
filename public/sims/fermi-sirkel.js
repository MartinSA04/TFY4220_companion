/**
 * Fermi-sirkelen og sonene, for TFY4220, modulen «Fermi-flater».
 *
 * Frie elektroner i et kvadratisk gitter med gitterkonstant a og ν elektroner per primitiv celle. Bølgevektoren skrives
 * i enheter av π/a, så første Brillouin-sone er kvadratet |k_x|, |k_y| ≤ 1, de resiproke gitterpunktene ligger i
 * 2(m, l), og Fermi-sirkelen har radius k_F = √(2ν/π) (πk_F² = ν/2 ganger arealet 4 av sonen).
 *
 * Venstre (øverst på smal scene): k-planet i utvidet soneskjema, ±2,4 π/a. Halveringslinjene til alle G deler planet i
 * biter, og hver bit tilhører én sone: sonenummeret er 1 pluss antallet gitterpunkter som ligger nærmere enn Γ. Bitene
 * regnes ut eksakt ved å dele et stort kvadrat langs hver linje (alle bitene er konvekse), og hver bit flyttes inn i
 * første sone med G = gitterpunktet nærmest biten. Leseren drar punktet k. Linjestykket fra Γ til k får en prikk der det
 * krysser en halveringslinje, og antallet prikker er sonenummeret minus 1. Bitene i sonen til k er tonet og merket med
 * bokstaver, og en fiolett pil går fra k til bildet k − G i første sone.
 *
 * Høyre (nederst): båndet med samme nummer som sonen til k. «Redusert» viser første sone forstørret med bitene av sonen
 * flyttet inn (samme bokstaver), de fylte tilstandene og Fermi-flaten. «Periodisk» gjentar båndet i hele planet i
 * samme skala som til venstre, med stiplede sirkler med radius k_F om hvert gitterpunkt (Harrisons konstruksjon): et
 * punkt inne i minst n sirkler er fylt i bånd n.
 *
 * Laget for PC: fra 600 px bredde står de to bildene side om side i høyden fra <Simulation height>. Smalere scener
 * stabler dem og setter høyden selv.
 *
 * Kontrakt: default-eksporter init(api), api = { stage, controls, getSize, onResize, signal, mathLabels }.
 */
import { choiceRow } from "./_controls.js";

const HALO = "paint-order:stroke;stroke:var(--canvas-bg);stroke-width:4px;stroke-linejoin:round";
const P = (x) => x.toFixed(1);
const TXT = (fill = "var(--fg)", size = "var(--text-xs)") =>
  `font-family:var(--font-mono);font-size:${size};fill:${fill};${HALO}`;
const WIDE = 600;
const RL = 2.4; // halv bredde av det utvidede bildet, i π/a (sone 4 når 2,33)
const RR = 1.16; // halv bredde av første sone forstørret
const R0 = 4.2; // området bitene regnes ut i
const ZMAX = 4; // høyeste sone som tegnes og kan velges
const kFree = (nu) => Math.sqrt((2 * nu) / Math.PI);
const LETTERS = "abcdefghijklmnop";

/** Sonenummeret til K: 1 + antallet gitterpunkter 2(m, l) nærmere K enn Γ. */
function zoneOf(x, y) {
  const r0 = x * x + y * y;
  let n = 1;
  for (let m = -4; m <= 4; m++)
    for (let l = -4; l <= 4; l++) {
      if (!m && !l) continue;
      const dx = x - 2 * m, dy = y - 2 * l;
      if (dx * dx + dy * dy < r0 - 1e-9) n++;
    }
  return n;
}

/** Del en konveks mangekant langs linjen n·p = c. */
function split(poly, nx, ny, c) {
  const neg = [], pos = [];
  for (let i = 0; i < poly.length; i++) {
    const A = poly[i], B = poly[(i + 1) % poly.length];
    const fa = nx * A[0] + ny * A[1] - c, fb = nx * B[0] + ny * B[1] - c;
    if (fa <= 1e-12) neg.push(A);
    if (fa >= -1e-12) pos.push(A);
    if ((fa < -1e-12 && fb > 1e-12) || (fa > 1e-12 && fb < -1e-12)) {
      const t = fa / (fa - fb);
      const X = [A[0] + t * (B[0] - A[0]), A[1] + t * (B[1] - A[1])];
      neg.push(X);
      pos.push(X);
    }
  }
  return [neg, pos];
}
const area = (p) => {
  let a = 0;
  for (let i = 0; i < p.length; i++) {
    const A = p[i], B = p[(i + 1) % p.length];
    a += A[0] * B[1] - B[0] * A[1];
  }
  return a / 2;
};
const centroid = (p) => {
  let cx = 0, cy = 0, a = 0;
  for (let i = 0; i < p.length; i++) {
    const A = p[i], B = p[(i + 1) % p.length];
    const cr = A[0] * B[1] - B[0] * A[1];
    a += cr;
    cx += (A[0] + B[0]) * cr;
    cy += (A[1] + B[1]) * cr;
  }
  return [cx / (3 * a), cy / (3 * a)];
};

// Halveringslinjene: G = 2(m, l), linjen G·k = |G|²/2.
const LINES = [];
for (let m = -3; m <= 3; m++)
  for (let l = -3; l <= 3; l++) {
    if (!m && !l) continue;
    const gx = 2 * m, gy = 2 * l;
    LINES.push({ gx, gy, c: (gx * gx + gy * gy) / 2 });
  }

// Bitene: et stort kvadrat delt langs alle linjene, hver bit med sone og G.
const CELLS = (() => {
  let cells = [[[-R0, -R0], [R0, -R0], [R0, R0], [-R0, R0]]];
  for (const L of LINES) {
    const next = [];
    for (const p of cells) {
      let lo = Infinity, hi = -Infinity;
      for (const v of p) {
        const f = L.gx * v[0] + L.gy * v[1] - L.c;
        if (f < lo) lo = f;
        if (f > hi) hi = f;
      }
      if (lo >= -1e-12 || hi <= 1e-12) next.push(p);
      else for (const q of split(p, L.gx, L.gy, L.c)) if (q.length >= 3 && Math.abs(area(q)) > 1e-9) next.push(q);
    }
    cells = next;
  }
  const out = [];
  for (const p of cells) {
    const c = centroid(p);
    const zone = zoneOf(c[0], c[1]);
    if (zone > ZMAX) continue;
    out.push({ poly: p, c, zone, G: [2 * Math.round(c[0] / 2), 2 * Math.round(c[1] / 2)] });
  }
  return out;
})();

// Bitene i hver sone, ordnet etter vinkelen fra +k_x mot klokka, med bokstaver.
const BYZONE = {};
for (let n = 1; n <= ZMAX; n++) {
  const list = CELLS.filter((c) => c.zone === n);
  list.sort((a, b) => {
    const ta = (Math.atan2(a.c[1], a.c[0]) + 2 * Math.PI + 1e-6) % (2 * Math.PI);
    const tb = (Math.atan2(b.c[1], b.c[0]) + 2 * Math.PI + 1e-6) % (2 * Math.PI);
    return ta - tb;
  });
  list.forEach((c, i) => (c.letter = LETTERS[i] ?? ""));
  BYZONE[n] = list;
}

export const usesMath = true;

export default function init({ stage, controls, getSize, onResize, signal, mathLabels, tex }) {
  const uid = `fs${Math.random().toString(36).slice(2, 8)}`;
  const state = { nu: 1, view: "red", k: [0.42, 0.52] };
  let geoL = null; // { ox, oy, s }

  const nuRow = choiceRow({
    ariaLabel: "Elektroner per primitiv celle",
    label: "Elektroner per celle",
    items: [1, 2, 3, 4].map((n) => ({ value: String(n), label: String(n) })),
    onPick: (v) => {
      state.nu = Number(v);
      sync();
      render();
    },
    signal,
  });
  const viewRow = choiceRow({
    ariaLabel: "Soneskjema for båndet",
    items: [
      { value: "red", label: "Redusert" },
      { value: "per", label: "Periodisk" },
    ],
    onPick: (v) => {
      state.view = v;
      sync();
      render();
    },
    signal,
  });
  nuRow.el.style.flexBasis = "auto";
  viewRow.el.style.flexBasis = "auto";
  controls.append(nuRow.el, viewRow.el);
  const sync = () => {
    nuRow.sync(String(state.nu));
    viewRow.sync(state.view);
  };

  const poly = (pts, tr) => pts.map((p, i) => `${i ? "L" : "M"}${P(tr(p)[0])} ${P(tr(p)[1])}`).join("") + "Z";

  function arrow(x1, y1, x2, y2, color, width = 2) {
    const L = Math.hypot(x2 - x1, y2 - y1);
    if (L < 12) return "";
    const ux = (x2 - x1) / L, uy = (y2 - y1) / L;
    const bx = x2 - ux * 9, by = y2 - uy * 9;
    return (
      `<line x1="${P(x1)}" y1="${P(y1)}" x2="${P(bx)}" y2="${P(by)}" style="stroke:${color};stroke-width:${width};stroke-linecap:round"/>` +
      `<path d="M${P(x2)} ${P(y2)}L${P(bx - uy * 4.5)} ${P(by + ux * 4.5)}L${P(bx + uy * 4.5)} ${P(by - ux * 4.5)}Z" style="fill:${color}"/>`
    );
  }

  function render() {
    const { w, h: hDesk } = getSize();
    const wide = w >= WIDE;
    // Panelene: kvadrater. Side om side på bred scene, ellers over hverandre.
    let sideL, sideR, xL, yL, xR, yR, h;
    if (wide) {
      const side = Math.min((w - 36) / 2, hDesk - 34);
      sideL = sideR = side;
      xL = Math.max(4, (w - 2 * side - 28) / 2);
      xR = xL + side + 28;
      yL = yR = 26;
      h = hDesk;
    } else {
      const side = Math.min(w - 8, 420);
      sideL = sideR = side;
      xL = xR = (w - side) / 2;
      yL = 26;
      yR = yL + side + 34;
      h = yR + side + 6;
    }
    if (stage.style.height !== `${h}px`) stage.style.height = stage.style.minHeight = `${h}px`;
    if (w < 200 || sideL < 120) return;

    mathLabels.clear();
    const math = (x, y, src, color = "var(--fg)", anchor = "middle", size = 14) =>
      mathLabels.add(x, y, src, { color, anchor, size, halo: true });

    const nu = state.nu;
    const kF = kFree(nu);
    const k = state.k;
    const zk = zoneOf(k[0], k[1]);
    const band = zk; // båndet til høyre har samme nummer som sonen til k
    const Gk = [2 * Math.round(k[0] / 2), 2 * Math.round(k[1] / 2)];
    const img = [k[0] - Gk[0], k[1] - Gk[1]];

    let s = `<defs>`;
    // ── venstre: utvidet soneskjema ──
    const sL = sideL / (2 * RL);
    const oxL = xL + sideL / 2, oyL = yL + sideL / 2;
    geoL = { ox: oxL, oy: oyL, s: sL };
    const trL = (p) => [oxL + p[0] * sL, oyL - p[1] * sL];
    s += `<clipPath id="${uid}-L"><rect x="${P(xL)}" y="${P(yL)}" width="${P(sideL)}" height="${P(sideL)}"/></clipPath>`;
    s += `<clipPath id="${uid}-dL"><circle cx="${P(oxL)}" cy="${P(oyL)}" r="${P(kF * sL)}"/></clipPath>`;

    // ── høyre ──
    const RRv = state.view === "red" ? RR : RL;
    const sR = sideR / (2 * RRv);
    const oxR = xR + sideR / 2, oyR = yR + sideR / 2;
    const trR = (p) => [oxR + p[0] * sR, oyR - p[1] * sR];
    s += `<clipPath id="${uid}-R"><rect x="${P(xR)}" y="${P(yR)}" width="${P(sideR)}" height="${P(sideR)}"/></clipPath>`;
    s += `<clipPath id="${uid}-dR"><circle cx="${P(oxR)}" cy="${P(oyR)}" r="${P(kF * sR)}"/></clipPath>`;
    const cellsN = BYZONE[band] || [];
    cellsN.forEach((c, i) => {
      s += `<clipPath id="${uid}-c${i}"><path d="${poly(c.poly, trR)}"/></clipPath>`;
    });
    s += `</defs>`;

    // ── venstre bilde ──
    s += `<g clip-path="url(#${uid}-L)">`;
    s += `<rect x="${P(xL)}" y="${P(yL)}" width="${P(sideL)}" height="${P(sideL)}" style="fill:none"/>`;
    // sonen til k tonet
    for (const c of BYZONE[zk] || []) s += `<path d="${poly(c.poly, trL)}" style="fill:var(--fg);fill-opacity:0.07"/>`;
    // de fylte tilstandene: hele disken svakt, sonen til k sterkere
    s += `<circle cx="${P(oxL)}" cy="${P(oyL)}" r="${P(kF * sL)}" style="fill:var(--accent);fill-opacity:0.2"/>`;
    s += `<g clip-path="url(#${uid}-dL)">`;
    for (const c of BYZONE[zk] || []) s += `<path d="${poly(c.poly, trL)}" style="fill:var(--accent);fill-opacity:0.38"/>`;
    s += `</g>`;
    // sonegrensene: kantene til bitene i sone 1–4 (hver kant ligger på en halveringslinje)
    for (const c of CELLS) s += `<path d="${poly(c.poly, trL)}" style="fill:none;stroke:var(--muted);stroke-width:1;stroke-linejoin:round;opacity:0.8"/>`;
    // første sone
    s += `<path d="${poly([[-1, -1], [1, -1], [1, 1], [-1, 1]], trL)}" style="fill:none;stroke:var(--orange);stroke-width:2"/>`;
    // Fermi-sirkelen
    s += `<circle cx="${P(oxL)}" cy="${P(oyL)}" r="${P(kF * sL)}" style="fill:none;stroke:var(--fg);stroke-width:2"/>`;
    // gitterpunktene
    for (let m = -2; m <= 2; m++)
      for (let l = -2; l <= 2; l++) {
        if (!m && !l) continue;
        const [x, y] = trL([2 * m, 2 * l]);
        s += `<circle cx="${P(x)}" cy="${P(y)}" r="3.5" style="fill:var(--violet)"/>`;
      }
    s += `</g>`;
    s += `<rect x="${P(xL)}" y="${P(yL)}" width="${P(sideL)}" height="${P(sideL)}" style="fill:none;stroke:var(--border);stroke-width:1"/>`;

    // sonenummer og bokstaver
    const inL = (p) => Math.abs(p[0]) < RL - 0.12 && Math.abs(p[1]) < RL - 0.12;
    for (const c of CELLS) {
      if (!inL(c.c)) continue;
      // sone 1 er én bit med midtpunkt i Γ; tallet står i øvre venstre fjerdedel, unna Γ
      const at = c.zone === 1 ? [-0.62, 0.62] : c.c;
      const [x, y] = trL(at);
      if (c.zone === zk && zk > 1 && Math.hypot(k[0] - c.c[0], k[1] - c.c[1]) > 0.22) {
        s += `<text x="${P(x)}" y="${P(y + 4)}" text-anchor="middle" style="${TXT("var(--fg)")};font-weight:600">${c.letter}</text>`;
      } else if (Math.hypot(k[0] - at[0], k[1] - at[1]) > 0.28) {
        s += `<text x="${P(x)}" y="${P(y + 4)}" text-anchor="middle" style="${TXT("var(--muted)")}">${c.zone}</text>`;
      }
    }

    // linjestykket Γ → k med prikker der det krysser en halveringslinje
    const K = trL(k), O = trL([0, 0]);
    s += `<line x1="${P(O[0])}" y1="${P(O[1])}" x2="${P(K[0])}" y2="${P(K[1])}" style="stroke:var(--fg);stroke-width:1.4"/>`;
    for (const Ln of LINES) {
      const f = Ln.gx * k[0] + Ln.gy * k[1];
      if (f > Ln.c + 1e-9) {
        const t = Ln.c / f;
        const X = trL([k[0] * t, k[1] * t]);
        s += `<circle cx="${P(X[0])}" cy="${P(X[1])}" r="3.6" style="fill:var(--orange);stroke:var(--canvas-bg);stroke-width:1.2"/>`;
      }
    }
    // pilen fra k til bildet k − G
    if (Gk[0] || Gk[1]) {
      const I = trL(img);
      s += arrow(K[0], K[1], I[0], I[1], "var(--violet)", 1.8);
      s += `<circle cx="${P(I[0])}" cy="${P(I[1])}" r="5" style="fill:var(--canvas-bg);stroke:var(--violet);stroke-width:2"/>`;
    }
    s += `<circle cx="${P(O[0])}" cy="${P(O[1])}" r="3" style="fill:var(--fg)"/>`;
    s += `<circle cx="${P(K[0])}" cy="${P(K[1])}" r="9" style="fill:var(--fg);fill-opacity:0.12;stroke:var(--fg);stroke-width:1.8;cursor:grab"/>`;
    s += `<circle cx="${P(K[0])}" cy="${P(K[1])}" r="2.6" style="fill:var(--fg)"/>`;
    // etiketter ved k
    {
      const kl = Math.hypot(k[0], k[1]) || 1;
      const ux = k[0] / kl, uy = -k[1] / kl;
      // \vec k og «sone n» utenfor punktet, bort fra Γ, så linjestykket aldri krysser dem
      const lx = K[0] + ux * 21, ly = K[1] + uy * 21;
      math(lx, ly, "\\vec k");
      // «sone n» på siden av punktet, motsatt av linjestykket fra Γ
      let tx = K[0] + (ux >= 0 ? 13 : -13);
      let ty = K[1] + (uy < 0 ? 25 : -15);
      ty = Math.min(yL + sideL - 6, Math.max(yL + 14, ty));
      const tAnchor = ux >= 0 ? (tx > xL + sideL - 56 ? "end" : "start") : tx < xL + 56 ? "start" : "end";
      s += `<text x="${P(tx)}" y="${P(ty)}" text-anchor="${tAnchor}" style="${TXT()};font-weight:600">sone ${zk}</text>`;
    }
    math(O[0] - 9, O[1] + 12, "\\Gamma", "var(--fg)", "end", 13);
    s += `<text x="${P(xL)}" y="${P(yL - 9)}" style="${TXT("var(--muted)")}">utvidet soneskjema</text>`;
    // bare det venstre bildet fanger fingeren, så siden kan rulles over resten
    s += `<rect x="${P(xL)}" y="${P(yL)}" width="${P(sideL)}" height="${P(sideL)}" style="fill:transparent;cursor:crosshair;touch-action:none"/>`;

    // ── høyre bilde ──
    s += `<g clip-path="url(#${uid}-R)">`;
    if (state.view === "red") {
      const sq = poly([[-1, -1], [1, -1], [1, 1], [-1, 1]], trR);
      cellsN.forEach((c, i) => {
        const dx = -c.G[0] * sR, dy = c.G[1] * sR;
        s += `<g transform="translate(${P(dx)} ${P(dy)})">`;
        s += `<path d="${poly(c.poly, trR)}" clip-path="url(#${uid}-dR)" style="fill:var(--accent);fill-opacity:0.38"/>`;
        s += `<circle cx="${P(oxR)}" cy="${P(oyR)}" r="${P(kF * sR)}" clip-path="url(#${uid}-c${i})" style="fill:none;stroke:var(--fg);stroke-width:2.2"/>`;
        s += `<path d="${poly(c.poly, trR)}" style="fill:none;stroke:var(--muted);stroke-width:1;stroke-dasharray:4 3"/>`;
        s += `</g>`;
      });
      s += `<path d="${sq}" style="fill:none;stroke:var(--orange);stroke-width:2"/>`;
    } else {
      // periodisk: båndet gjentatt, med Harrison-sirklene
      for (let m = -2; m <= 2; m++)
        for (let l = -2; l <= 2; l++) {
          const T = [2 * m, 2 * l];
          if (Math.abs(T[0]) > RL + 1 || Math.abs(T[1]) > RL + 1) continue;
          cellsN.forEach((c, i) => {
            const dx = (T[0] - c.G[0]) * sR, dy = -(T[1] - c.G[1]) * sR;
            s += `<g transform="translate(${P(dx)} ${P(dy)})">`;
            s += `<path d="${poly(c.poly, trR)}" clip-path="url(#${uid}-dR)" style="fill:var(--accent);fill-opacity:0.38"/>`;
            s += `<circle cx="${P(oxR)}" cy="${P(oyR)}" r="${P(kF * sR)}" clip-path="url(#${uid}-c${i})" style="fill:none;stroke:var(--fg);stroke-width:2"/>`;
            s += `</g>`;
          });
        }
      // sonegrensene til første sone i hver celle
      for (let m = -2; m <= 2; m++) {
        const a = trR([2 * m + 1, 0])[0];
        s += `<line x1="${P(a)}" y1="${P(yR)}" x2="${P(a)}" y2="${P(yR + sideR)}" style="stroke:var(--orange);stroke-width:1.2;opacity:0.7"/>`;
        const b = trR([0, 2 * m + 1])[1];
        s += `<line x1="${P(xR)}" y1="${P(b)}" x2="${P(xR + sideR)}" y2="${P(b)}" style="stroke:var(--orange);stroke-width:1.2;opacity:0.7"/>`;
      }
      s += `<path d="${poly([[-1, -1], [1, -1], [1, 1], [-1, 1]], trR)}" style="fill:none;stroke:var(--orange);stroke-width:2.2"/>`;
      // Harrison: sirkler med radius k_F om hvert gitterpunkt
      for (let m = -2; m <= 2; m++)
        for (let l = -2; l <= 2; l++) {
          const [x, y] = trR([2 * m, 2 * l]);
          s += `<circle cx="${P(x)}" cy="${P(y)}" r="${P(kF * sR)}" style="fill:none;stroke:var(--muted);stroke-width:1;stroke-dasharray:3 4"/>`;
          if (m || l) s += `<circle cx="${P(x)}" cy="${P(y)}" r="3.5" style="fill:var(--violet)"/>`;
        }
    }
    s += `</g>`;
    s += `<rect x="${P(xR)}" y="${P(yR)}" width="${P(sideR)}" height="${P(sideR)}" style="fill:none;stroke:var(--border);stroke-width:1"/>`;

    // bokstavene og punktene Γ, X, M i redusert skjema
    const Or = trR([0, 0]);
    {
      // X og M merkes i begge visningene, på kanten av første sone
      const X = trR([1, 0]), M = trR([1, 1]);
      s += `<circle cx="${P(X[0])}" cy="${P(X[1])}" r="3" style="fill:var(--fg)"/>`;
      s += `<circle cx="${P(M[0])}" cy="${P(M[1])}" r="3" style="fill:var(--fg)"/>`;
      math(X[0] + 11, X[1] + 1, "\\mathrm{X}", "var(--fg)", "start", 13);
      math(M[0] + 11, M[1] - 9, "\\mathrm{M}", "var(--fg)", "start", 13);
    }
    if (state.view === "red") {
      if (band > 1)
        for (const c of cellsN) {
          const lp = [c.c[0] - c.G[0], c.c[1] - c.G[1]];
          // ingen bokstav der bildet k − G og etiketten står
          if (Math.hypot(lp[0] - img[0], lp[1] - img[1] - (img[1] < 0.7 ? 0.14 : -0.15)) < 0.2) continue;
          const [x, y] = trR(lp);
          s += `<text x="${P(x)}" y="${P(y + 4)}" text-anchor="middle" style="${TXT("var(--fg)")};font-weight:600">${c.letter}</text>`;
        }
    }
    s += `<circle cx="${P(Or[0])}" cy="${P(Or[1])}" r="3" style="fill:var(--fg)"/>`;
    math(Or[0] - 9, Or[1] + 12, "\\Gamma", "var(--fg)", "end", 13);
    // bildet av k
    {
      const I = trR(img);
      s += `<circle cx="${P(I[0])}" cy="${P(I[1])}" r="5.5" style="fill:var(--canvas-bg);stroke:var(--violet);stroke-width:2.2"/>`;
      const lbl = Gk[0] || Gk[1] ? "\\vec k - \\vec G" : "\\vec k";
      const up = img[1] < 0.7;
      math(I[0], I[1] + (up ? -17 : 19), lbl, "var(--violet)", "middle", 14);
    }
    s += `<text x="${P(xR)}" y="${P(yR - 9)}" style="${TXT("var(--muted)")}">bånd ${band}, ${state.view === "red" ? "redusert" : "periodisk"} soneskjema</text>`;

    const nTxt = `${nu} elektron${nu > 1 ? "er" : ""} per celle`;
    stage.innerHTML =
      `<svg width="100%" height="100%" viewBox="0 0 ${P(w)} ${P(h)}" role="img" ` +
      `aria-label="Frie elektroner i et kvadratisk gitter med ${nTxt}. Til venstre k-planet med sonegrensene og Fermi-sirkelen; ` +
      `punktet k ligger i sone ${zk}. Til høyre bånd ${band} i ${state.view === "red" ? "redusert" : "periodisk"} soneskjema." ` +
      `style="display:block;user-select:none;-webkit-user-select:none">${s}</svg>`;
  }

  // ── dra punktet k ──
  let drag = null;
  function moveTo(clientX, clientY) {
    if (!geoL) return;
    const rect = stage.getBoundingClientRect();
    const { ox, oy, s } = geoL;
    let x = (clientX - rect.left - ox) / s, y = (oy - (clientY - rect.top)) / s;
    const lim = RL - 0.08;
    x = Math.max(-lim, Math.min(lim, x));
    y = Math.max(-lim, Math.min(lim, y));
    // ikke legg punktet på en linje: da er sonen ikke entydig
    for (const Ln of LINES) {
      const g = Math.hypot(Ln.gx, Ln.gy);
      const d = (Ln.gx * x + Ln.gy * y - Ln.c) / g;
      if (Math.abs(d) < 0.012) {
        const sh = (d >= 0 ? 0.012 : -0.012) - d;
        x += (Ln.gx / g) * sh;
        y += (Ln.gy / g) * sh;
      }
    }
    if (zoneOf(x, y) > ZMAX) return; // bare sone 1–4 kan velges
    state.k = [x, y];
    render();
  }
  const onLeft = (e) => {
    if (!geoL) return false;
    const rect = stage.getBoundingClientRect();
    const px = e.clientX - rect.left, py = e.clientY - rect.top;
    const half = RL * geoL.s;
    return Math.abs(px - geoL.ox) <= half && Math.abs(py - geoL.oy) <= half;
  };
  stage.addEventListener("pointerdown", (e) => {
    if (!onLeft(e)) return;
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

  onResize(render);
  sync();
  render();
}
