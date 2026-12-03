/**
 * Fermi-flaten med et svakt potensial, for TFY4220, modulen «Fermi-flater».
 *
 * Nesten frie elektroner i et kvadratisk gitter med ν = 1 eller 2 elektroner per primitiv celle. Bølgevektoren i
 * enheter av π/a (første sone |k_x|, |k_y| ≤ 1), energien i ε₀ = (ħ²/2m)(π/a)², energien til et fritt elektron midt på
 * en side av sonen. Båndene regnes ut med sentralligningen og ni planbølger (`_kvadrat-baand.js`): Fourier-komponenten
 * U for de fire korteste G og U/2 for de fire diagonale, begge negative. Gapet midt på en side er da omtrent 2|U|.
 * Fermi-energien finnes ved telling: de fylte arealene i båndene er til sammen ν/2 ganger arealet av sonen.
 *
 * Kontrolltall: ν = 2 er et metall til |U| = 0,28 ε₀; fra 0,29 ε₀ ligger toppen av bånd 1 i hjørnet M under bunnen av bånd 2
 * midt på en side, X. Over det er bånd 1 fullt og bånd 2 tomt. Med ν = 1 når flaten aldri sonegrensen: ved |U| = 0,40 ε₀
 * ligger bånd 1 ved X fortsatt 0,10 ε₀ over ε_F.
 *
 * Venstre (øverst på smal scene): k-planet i utvidet soneskjema, ±2,1 π/a, med grensene til sone 1 og 2, den frie
 * Fermi-sirkelen stiplet, de fylte tilstandene i hver sone og Fermi-flaten. En tilstand i sone n er fylt når bånd n i
 * det tilsvarende punktet i første sone ligger under ε_F.
 * Høyre (nederst): bånd 1 og bånd 2 i redusert soneskjema, med Γ, X og M.
 *
 * Laget for PC: fra 600 px bredde står k-planet til venstre og de to båndene over hverandre til høyre, i høyden fra
 * <Simulation height>. Smalere scener stabler alt og setter høyden selv.
 *
 * Kontrakt: default-eksporter init(api), api = { stage, controls, getSize, onResize, signal, mathLabels, tex }.
 */
import { choiceRow, fmt } from "./_controls.js";
import { bands, bandGrid, fermiEnergy, bandAt, contour, kFree } from "./_kvadrat-baand.js";

const HALO = "paint-order:stroke;stroke:var(--canvas-bg);stroke-width:4px;stroke-linejoin:round";
const P = (x) => x.toFixed(1);
const TXT = (fill = "var(--fg)") => `font-family:var(--font-mono);font-size:var(--text-xs);fill:${fill};${HALO}`;
const WIDE = 600;
const RL = 2.1;
const NG = 64; // rutenettet i første sone
const UMAX = 0.4;

const zone12 = (x, y) => {
  // 1 i kvadratet, 2 mellom kvadratet og ruten |x| + |y| < 2, ellers 3 (tomt for ν ≤ 2)
  if (Math.abs(x) < 1 && Math.abs(y) < 1) return 1;
  if (Math.abs(x) + Math.abs(y) < 2) return 2;
  return 3;
};
const reduce = (x, y) => [x - 2 * Math.round(x / 2), y - 2 * Math.round(y / 2)];

export const usesMath = true;

export default function init({ stage, controls, getSize, onResize, signal, mathLabels, tex }) {
  const state = { nu: 1, U: 0 };
  const cache = new Map();
  const model = () => {
    const key = state.U.toFixed(2);
    let g = cache.get(key);
    if (!g) {
      g = { grid: bandGrid(NG, -state.U, -state.U / 2), eF: {} };
      cache.set(key, g);
    }
    if (g.eF[state.nu] === undefined) g.eF[state.nu] = fermiEnergy(g.grid, state.nu);
    return { grid: g.grid, eF: g.eF[state.nu] };
  };

  // ── kontroller ──
  const nuRow = choiceRow({
    ariaLabel: "Elektroner per primitiv celle",
    label: "Elektroner per celle",
    items: [1, 2].map((n) => ({ value: String(n), label: String(n) })),
    onPick: (v) => {
      state.nu = Number(v);
      nuRow.sync(v);
      render();
    },
    signal,
  });
  nuRow.sync(String(state.nu));
  nuRow.el.style.flexBasis = "auto";
  const label = document.createElement("label");
  const head = document.createElement("span");
  head.innerHTML = `Potensialet ${tex("|U|")} = `;
  const out = document.createElement("output");
  head.append(out);
  const input = document.createElement("input");
  input.type = "range";
  input.min = "0";
  input.max = String(UMAX);
  input.step = "0.01";
  input.value = String(state.U);
  input.setAttribute("aria-label", "Styrken på det periodiske potensialet, |U| i enheter av ε₀");
  label.append(head, input);
  const syncU = () => (out.innerHTML = tex(`${fmt(state.U, 2).replace(",", "{,}")}\\,\\varepsilon_0`));
  syncU();
  let pending = false;
  input.addEventListener("input", () => {
    state.U = Number(input.value);
    syncU();
    if (pending) return;
    pending = true;
    requestAnimationFrame(() => {
      pending = false;
      render();
    });
  }, { signal });
  controls.append(nuRow.el, label);

  /** Fylte områder som vannrette striper: for hver rad av piksler, sammenhengende biter der occ er sann. */
  function runs(x0, y0, wpx, hpx, step, occ) {
    let d = "";
    for (let py = 0; py < hpx; py += step) {
      let start = -1;
      for (let px = 0; px <= wpx; px += 1) {
        const on = px < wpx && occ(px + 0.5, py + step / 2);
        if (on && start < 0) start = px;
        if (!on && start >= 0) {
          d += `M${P(x0 + start)} ${P(y0 + py)}h${px - start}v${step}h${start - px}Z`;
          start = -1;
        }
      }
    }
    return d;
  }

  /** Konturen f = 0 på et rutenett, som en path. f(x, y) gir [verdi, sone]; ruter med flere soner hoppes over. */
  function march(x0, y0, x1, y1, n, f, tr) {
    const vals = [];
    const zones = [];
    for (let j = 0; j <= n; j++)
      for (let i = 0; i <= n; i++) {
        const [v, z] = f(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * j) / n);
        vals.push(v);
        zones.push(z);
      }
    let d = "";
    const M = n + 1;
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const ia = j * M + i, ib = ia + 1, ic = ia + M + 1, id = ia + M;
        const z = zones[ia];
        if (z !== zones[ib] || z !== zones[ic] || z !== zones[id] || z > 2) continue;
        const a = vals[ia], b = vals[ib], c = vals[ic], e = vals[id];
        const xa = x0 + ((x1 - x0) * i) / n, xb = x0 + ((x1 - x0) * (i + 1)) / n;
        const ya = y0 + ((y1 - y0) * j) / n, yb = y0 + ((y1 - y0) * (j + 1)) / n;
        const pts = [];
        const edge = (p, q, vp, vq) => {
          if ((vp < 0) !== (vq < 0)) {
            const t = vp / (vp - vq);
            pts.push([p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])]);
          }
        };
        edge([xa, ya], [xb, ya], a, b);
        edge([xb, ya], [xb, yb], b, c);
        edge([xb, yb], [xa, yb], c, e);
        edge([xa, yb], [xa, ya], e, a);
        for (let k = 0; k + 1 < pts.length; k += 2) {
          const A = tr(pts[k]), B = tr(pts[k + 1]);
          d += `M${P(A[0])} ${P(A[1])}L${P(B[0])} ${P(B[1])}`;
        }
      }
    return d;
  }

  function render() {
    const { w, h: hDesk } = getSize();
    const wide = w >= WIDE;
    // Tre bilder: k-planet (utvidet), båndene langs Γ–X–M–Γ og bånd 1 og 2 i første sone.
    let sideL, xL, yL, gx0, gx1, gy0, gy1, sideB, xB1, xB2, yB, h;
    if (wide) {
      sideL = Math.min(hDesk - 34, w * 0.49);
      xL = 4;
      yL = 26;
      const xR0 = xL + sideL + 30, cw = w - 6 - xR0;
      gx0 = xR0 + 26;
      gx1 = w - 34;
      gy0 = 26;
      gy1 = 26 + Math.min(150, hDesk * 0.36);
      sideB = Math.min((cw - 30) / 2, hDesk - (gy1 + 50) - 6);
      xB1 = xR0 + (cw - 2 * sideB - 30) / 2;
      xB2 = xB1 + sideB + 30;
      yB = gy1 + 50;
      h = hDesk;
    } else {
      sideL = Math.min(w - 8, 420);
      xL = (w - sideL) / 2;
      yL = 26;
      gx0 = 30;
      gx1 = w - 34;
      gy0 = yL + sideL + 34;
      gy1 = gy0 + 170;
      sideB = Math.min((w - 40) / 2, 200);
      xB1 = (w - 2 * sideB - 24) / 2;
      xB2 = xB1 + sideB + 24;
      yB = gy1 + 44;
      h = yB + sideB + 8;
    }
    if (stage.style.height !== `${h}px`) stage.style.height = stage.style.minHeight = `${h}px`;
    if (w < 200 || sideL < 120) return;

    mathLabels.clear();
    const math = (x, y, src, color = "var(--fg)", anchor = "middle", size = 13) =>
      mathLabels.add(x, y, src, { color, anchor, size, halo: true });

    const { grid, eF } = model();
    const kF0 = kFree(state.nu);
    let s = "";

    // ── venstre: utvidet soneskjema ──
    const sL = sideL / (2 * RL);
    const ox = xL + sideL / 2, oy = yL + sideL / 2;
    const tr = (p) => [ox + p[0] * sL, oy - p[1] * sL];
    const occExt = (px, py) => {
      const x = (px - sideL / 2) / sL, y = (sideL / 2 - py) / sL;
      const z = zone12(x, y);
      if (z > 2) return false;
      const [rx, ry] = reduce(x, y);
      return bandAt(grid, z - 1, rx, ry) < eF;
    };
    const step = 2;
    s += `<path d="${runs(xL, yL, Math.round(sideL), Math.round(sideL), step, occExt)}" style="fill:var(--accent);fill-opacity:0.38;shape-rendering:crispEdges"/>`;
    // sonegrensene til sone 1 og 2
    const sq = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(tr);
    const dia = [[2, 0], [0, 2], [-2, 0], [0, -2]].map(tr);
    const pathOf = (pts) => pts.map((p, i) => `${i ? "L" : "M"}${P(p[0])} ${P(p[1])}`).join("") + "Z";
    s += `<path d="${pathOf(dia)}" style="fill:none;stroke:var(--muted);stroke-width:1.2"/>`;
    s += `<path d="${pathOf(sq)}" style="fill:none;stroke:var(--orange);stroke-width:2"/>`;
    // den frie Fermi-sirkelen
    s += `<circle cx="${P(ox)}" cy="${P(oy)}" r="${P(kF0 * sL)}" style="fill:none;stroke:var(--fg);stroke-width:1.2;stroke-dasharray:5 4;opacity:0.7"/>`;
    // Fermi-flaten
    const fExt = (x, y) => {
      const z = zone12(x, y);
      if (z > 2) return [1, 3];
      const [rx, ry] = reduce(x, y);
      return [bandAt(grid, z - 1, rx, ry) - eF, z];
    };
    s += `<path d="${march(-RL, -RL, RL, RL, 220, fExt, tr)}" style="fill:none;stroke:var(--fg);stroke-width:2;stroke-linecap:round"/>`;
    // gitterpunktene
    for (let m = -1; m <= 1; m++)
      for (let l = -1; l <= 1; l++) {
        if (!m && !l) continue;
        const [x, y] = tr([2 * m, 2 * l]);
        if (x < xL - 1 || x > xL + sideL + 1 || y < yL - 1 || y > yL + sideL + 1) continue;
        s += `<circle cx="${P(x)}" cy="${P(y)}" r="3.5" style="fill:var(--violet)"/>`;
      }
    s += `<rect x="${P(xL)}" y="${P(yL)}" width="${P(sideL)}" height="${P(sideL)}" style="fill:none;stroke:var(--border);stroke-width:1"/>`;
    const O = tr([0, 0]);
    s += `<circle cx="${P(O[0])}" cy="${P(O[1])}" r="3" style="fill:var(--fg)"/>`;
    math(O[0] - 8, O[1] + 12, "\\Gamma", "var(--fg)", "end");
    {
      const [x1, y1] = tr([0.5, 0.5]);
      const [x2, y2] = tr([1.4, 0.3]);
      s += `<text x="${P(x1)}" y="${P(y1 + 4)}" text-anchor="middle" style="${TXT("var(--muted)")}">1</text>`;
      s += `<text x="${P(x2)}" y="${P(y2 + 4)}" text-anchor="middle" style="${TXT("var(--muted)")}">2</text>`;
    }
    s += `<text x="${P(xL)}" y="${P(yL - 9)}" style="${TXT("var(--muted)")}">utvidet soneskjema</text>`;

    // ── høyre: bånd 1 og bånd 2 i redusert soneskjema ──
    const bandPanel = (b, x0, y0) => {
      const sB = sideB / 2.12;
      const cx = x0 + sideB / 2, cy = y0 + sideB / 2;
      const trB = (p) => [cx + p[0] * sB, cy - p[1] * sB];
      const sx0 = cx - sB, sy0 = cy - sB, ss = 2 * sB;
      let t = "";
      const occ = (px, py) => bandAt(grid, b, (px / ss) * 2 - 1, 1 - (py / ss) * 2) < eF;
      t += `<path d="${runs(sx0, sy0, Math.round(ss), Math.round(ss), 1.5, occ)}" style="fill:var(--accent);fill-opacity:0.38;shape-rendering:crispEdges"/>`;
      const segs = contour(grid, b, eF);
      let d = "";
      for (const [ax, ay, bx, by] of segs) {
        const A = trB([ax, ay]), B = trB([bx, by]);
        d += `M${P(A[0])} ${P(A[1])}L${P(B[0])} ${P(B[1])}`;
      }
      t += `<path d="${d}" style="fill:none;stroke:var(--fg);stroke-width:2;stroke-linecap:round"/>`;
      t += `<rect x="${P(sx0)}" y="${P(sy0)}" width="${P(ss)}" height="${P(ss)}" style="fill:none;stroke:var(--orange);stroke-width:2"/>`;
      const G0 = trB([0, 0]), X = trB([1, 0]), Mp = trB([1, 1]);
      for (const p of [G0, X, Mp]) t += `<circle cx="${P(p[0])}" cy="${P(p[1])}" r="2.6" style="fill:var(--fg)"/>`;
      math(G0[0] - 7, G0[1] + 11, "\\Gamma", "var(--fg)", "end", 12);
      math(X[0] + 9, X[1], "\\mathrm{X}", "var(--fg)", "start", 12);
      math(Mp[0] + 9, Mp[1] - 7, "\\mathrm{M}", "var(--fg)", "start", 12);
      t += `<text x="${P(sx0)}" y="${P(y0 - 8)}" style="${TXT("var(--muted)")}">bånd ${b + 1}</text>`;
      return t;
    };
    s += bandPanel(0, xB1, yB);
    s += bandPanel(1, xB2, yB);

    // ── båndene langs Γ–X–M–Γ ──
    {
      const L3 = Math.SQRT2, LT = 2 + L3;
      const kp = (u) => (u <= 1 ? [u, 0] : u <= 2 ? [1, u - 1] : [1 - (u - 2) / L3, 1 - (u - 2) / L3]);
      const E0 = -0.45, E1 = 2.6;
      const X = (u) => gx0 + (u / LT) * (gx1 - gx0);
      const Y = (e) => gy1 - ((e - E0) / (E1 - E0)) * (gy1 - gy0);
      const NS = 150;
      const cur = [], free = [];
      for (let i = 0; i <= NS; i++) {
        const u = (LT * i) / NS;
        const [kx, ky] = kp(u);
        cur.push(bands(kx, ky, -state.U, -state.U / 2));
        free.push(bands(kx, ky, 0, 0));
      }
      const gid = `sp-g-${Math.random().toString(36).slice(2, 7)}`;
      s += `<defs><clipPath id="${gid}"><rect x="${P(gx0)}" y="${P(gy0)}" width="${P(gx1 - gx0)}" height="${P(gy1 - gy0)}"/></clipPath></defs>`;
      s += `<g clip-path="url(#${gid})">`;
      for (const u of [1, 2]) s += `<line x1="${P(X(u))}" y1="${P(gy0)}" x2="${P(X(u))}" y2="${P(gy1)}" style="stroke:var(--border);stroke-width:1;stroke-dasharray:3 4"/>`;
      for (let b = 0; b < 2; b++) {
        let df = "", dc = "", dfill = "";
        for (let i = 0; i <= NS; i++) {
          const u = (LT * i) / NS;
          df += `${i ? "L" : "M"}${P(X(u))} ${P(Y(free[i][b]))}`;
          dc += `${i ? "L" : "M"}${P(X(u))} ${P(Y(cur[i][b]))}`;
          if (i > 0) {
            const e0 = cur[i - 1][b], e1 = cur[i][b];
            if (e0 < eF || e1 < eF) {
              // den fylte delen av stykket, kuttet ved ε_F
              const u0 = (LT * (i - 1)) / NS;
              let ua = u0, ub = u, ea = e0, eb = e1;
              if (e0 >= eF) { const t = (eF - e0) / (e1 - e0); ua = u0 + t * (u - u0); ea = eF; }
              if (e1 >= eF) { const t = (eF - e0) / (e1 - e0); ub = u0 + t * (u - u0); eb = eF; }
              dfill += `M${P(X(ua))} ${P(Y(ea))}L${P(X(ub))} ${P(Y(eb))}`;
            }
          }
        }
        if (state.U > 0) s += `<path d="${df}" style="fill:none;stroke:var(--muted);stroke-width:1;stroke-dasharray:4 3"/>`;
        s += `<path d="${dc}" style="fill:none;stroke:var(--fg);stroke-width:1.6"/>`;
        s += `<path d="${dfill}" style="fill:none;stroke:var(--accent);stroke-width:4.5;stroke-linecap:round"/>`;
      }
      s += `<line x1="${P(gx0)}" y1="${P(Y(eF))}" x2="${P(gx1)}" y2="${P(Y(eF))}" style="stroke:var(--fg);stroke-width:1.2;stroke-dasharray:5 4"/>`;
      s += `</g>`;
      s += `<line x1="${P(gx0)}" y1="${P(gy1)}" x2="${P(gx1)}" y2="${P(gy1)}" style="stroke:var(--border-strong);stroke-width:1.2"/>`;
      s += `<line x1="${P(gx0)}" y1="${P(gy0)}" x2="${P(gx0)}" y2="${P(gy1)}" style="stroke:var(--border-strong);stroke-width:1.2"/>`;
      math(gx1 + 4, Y(eF), "\\varepsilon_F", "var(--fg)", "start", 13);
      math(gx0 - 8, gy0 + 6, "\\varepsilon", "var(--fg)", "end", 13);
      for (const [u, l] of [[0, "\\Gamma"], [1, "\\mathrm{X}"], [2, "\\mathrm{M}"], [LT, "\\Gamma"]]) math(X(u), gy1 + 13, l, "var(--fg)", "middle", 12);
      // bånd 1 og 2 merket på strekningen Γ–X, der de ligger langt fra hverandre
      {
        const i1 = Math.round((0.32 / LT) * NS), i2 = Math.round((0.7 / LT) * NS);
        s += `<text x="${P(X(0.32))}" y="${P(Y(cur[i1][0]) - 9)}" text-anchor="middle" style="${TXT("var(--muted)")}">bånd 1</text>`;
        if (cur[i2][1] < E1 - 0.15) s += `<text x="${P(X(0.7) + 8)}" y="${P(Y(cur[i2][1]) + 4)}" text-anchor="start" style="${TXT("var(--muted)")}">bånd 2</text>`;
      }
    }

    const nTxt = `${state.nu} elektron${state.nu > 1 ? "er" : ""} per celle`;
    const ins = state.nu === 2 && contour(grid, 1, eF).length === 0;
    stage.innerHTML =
      `<svg width="100%" height="100%" viewBox="0 0 ${P(w)} ${P(h)}" role="img" ` +
      `aria-label="Nesten frie elektroner i et kvadratisk gitter med ${nTxt} og potensialet |U| = ${fmt(state.U, 2)} ε₀. ` +
      `${ins ? "Bånd 1 er fullt og bånd 2 tomt: krystallen er en isolator." : "Fermi-flaten er tegnet i k-planet og i bånd 1 og 2."}" ` +
      `style="display:block">${s}</svg>`;
  }

  onResize(render);
  render();
}
