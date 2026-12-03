/**
 * Bragg-refleksjon, for TFY4220, modulen «Diffraksjon og det resiproke gitteret».
 *
 * Atomplan i grafitt (d = 3,35 Å) og røntgenstråling fra kobber (λ = 1,54 Å).
 * Parallelle stråler kommer inn under vinkelen θ og speiles av hvert sitt plan.
 * Langs hver stråle er bølgetoppene tegnet som korte streker, én per bølgelengde.
 * På vei inn ligger strekene på felles linjer (strålene er i fase). På vei ut
 * ligger de på felles linjer bare når gangforskjellen 2d·sinθ er et helt antall
 * bølgelengder. De to stykkene som strålen fra det andre planet går lenger, er
 * framhevet. Detektoren lyser med intensiteten fra 30 plan, så toppen blir smal
 * slik den blir i en ekte krystall med tusenvis av plan.
 *
 * Slideren snapper til Bragg-vinklene (13,3°, 27,4°, 43,6° og 66,8°), så treffet
 * er mulig å nå med fingeren.
 *
 * Kontrakt: default-eksporter init(api), api = { stage, controls, getSize, onResize, signal }.
 */

const D = 3.35; // Å, lagavstanden i grafitt
const LAM = 1.54; // Å, Cu Kα
const N_DET = 30; // plan detektoren summerer over
const SNAP = 0.7; // grader
const HALO = "paint-order:stroke;stroke:var(--canvas-bg);stroke-width:4px;stroke-linejoin:round";
const P = (x) => x.toFixed(1);
const fmt = (x, n) => x.toFixed(n).replace(".", ",");

/** Bragg-vinklene sinθ = nλ/2d, i grader. */
const ORDERS = [];
for (let n = 1; (n * LAM) / (2 * D) <= 1; n++) ORDERS.push((Math.asin((n * LAM) / (2 * D)) * 180) / Math.PI);

export const usesMath = true;

export default function init({ stage, controls, getSize, onResize, signal, mathLabels, tex }) {
  let theta = 35;

  const label = document.createElement("label");
  const name = document.createElement("span");
  name.innerHTML = `Vinkel ${tex("\\theta")} mellom strålen og planene`;
  label.append(name, " ");
  const out = document.createElement("output");
  const input = document.createElement("input");
  input.type = "range";
  input.min = "8";
  input.max = "80";
  input.step = "0.1";
  input.value = String(theta);
  input.setAttribute("aria-label", "Vinkelen θ mellom strålen og planene, i grader");
  label.append(out, input);
  controls.append(label);
  input.addEventListener(
    "input",
    () => {
      theta = Number(input.value);
      const hit = ORDERS.find((t) => Math.abs(t - theta) < SNAP);
      if (hit !== undefined) theta = hit;
      sync();
      render();
    },
    { signal },
  );
  const sync = () => {
    out.textContent = `${fmt(theta, 1)}°`;
  };

  function render() {
    const { w, h } = getSize();
    if (w < 60 || h < 60) return;
    mathLabels.clear();
    const rad = (theta * Math.PI) / 180;
    const c = Math.cos(rad);
    const s = Math.sin(rad);
    const wide = w >= 560;
    const nRays = wide ? 3 : 2;
    const nPlanes = 5;
    const dpx = Math.min(h * 0.095, 34, w / 11);
    const u = dpx / D; // px per Å
    const lam = LAM * u;
    const ys = h * 0.52;
    const x0 = w * 0.5;
    const uin = [c, s]; // nedover mot høyre (skjermkoordinater)
    const uout = [c, -s];
    let g = "";

    // Planene: en svak linje og atomene på den.
    const ax = 0.73 * dpx;
    for (let j = 0; j < nPlanes; j++) {
      const y = ys + j * dpx;
      const op = j === nPlanes - 1 ? 0.45 : 1;
      g += `<line x1="0" y1="${P(y)}" x2="${P(w)}" y2="${P(y)}" style="stroke:var(--border-strong);stroke-width:1;opacity:${op}"/>`;
      const off = (j % 2) * ax * 0.5;
      for (let x = (x0 % ax) - ax + off; x < w + ax; x += ax)
        g += `<circle cx="${P(x)}" cy="${P(y)}" r="3" style="fill:var(--muted);opacity:${op}"/>`;
    }

    // Detektoren langs den speilede strålen fra det øverste planet.
    const m = 24;
    const Ldet = Math.min((w - m - x0) / c, (ys - m) / s);
    const det = [x0 + uout[0] * Ldet, ys + uout[1] * Ldet];
    const Lin = Math.max(w, h) * 2.2;

    // Intensiteten fra N_DET plan.
    const delta = (2 * Math.PI * 2 * D * s) / LAM;
    const half = delta / 2;
    const sn = Math.sin(half);
    const I = Math.abs(sn) < 1e-9 ? 1 : (Math.sin(N_DET * half) / (N_DET * sn)) ** 2;
    const lit = I > 0.5;

    const pts = (a, b) => `x1="${P(a[0])}" y1="${P(a[1])}" x2="${P(b[0])}" y2="${P(b[1])}"`;
    const insideOp = 0.4;

    for (let j = 0; j < nRays; j++) {
      const Pj = [x0, ys + j * dpx];
      const start = [Pj[0] - uin[0] * Lin, Pj[1] - uin[1] * Lin];
      const end = [Pj[0] + uout[0] * Ldet, Pj[1] + uout[1] * Ldet];
      // Strålen inn: over krystallen helt, inni krystallen svak.
      const sIn = j === 0 ? 0 : (j * dpx) / s; // strekning fra overflaten ned til planet
      const surfIn = [Pj[0] - uin[0] * sIn, Pj[1] - uin[1] * sIn];
      const surfOut = [Pj[0] + uout[0] * sIn, Pj[1] + uout[1] * sIn];
      g += `<line ${pts(start, surfIn)} style="stroke:var(--fg);stroke-width:1.6"/>`;
      if (j > 0) {
        g += `<line ${pts(surfIn, Pj)} style="stroke:var(--fg);stroke-width:1.6;opacity:${insideOp}"/>`;
        g += `<line ${pts(Pj, surfOut)} style="stroke:var(--fg);stroke-width:1.6;opacity:${insideOp}"/>`;
      }
      g += `<line ${pts(surfOut, end)} style="stroke:var(--fg);stroke-width:1.6"/>`;

      // Bølgetoppene som korte streker på tvers av strålen. Veien regnes fra en
      // felles bølgefront før krystallen: τ = X·u_inn inn, P_j·u_inn + s ut.
      // Hver strek er like lang som avstanden til nabostrålen, så strekene møtes
      // i en rett bølgefront når strålene er i fase, og blir en trapp ellers.
      const bar = (X, dir, op) => {
        const nx = -dir[1];
        const ny = dir[0];
        const L = Math.max(4, (dpx * c) / 2);
        return `<line x1="${P(X[0] - nx * L)}" y1="${P(X[1] - ny * L)}" x2="${P(X[0] + nx * L)}" y2="${P(X[1] + ny * L)}" style="stroke:var(--accent);stroke-width:2.2;stroke-linecap:round;opacity:${op}"/>`;
      };
      const tauP = Pj[0] * uin[0] + Pj[1] * uin[1];
      // Inn: topper der τ er et helt antall λ, fra kanten og ned til P_j.
      const tauStart = tauP - Lin;
      for (let k = Math.ceil(tauStart / lam); k * lam < tauP; k++) {
        const back = tauP - k * lam;
        const X = [Pj[0] - uin[0] * back, Pj[1] - uin[1] * back];
        if (X[0] < -10 || X[1] < -10) continue;
        g += bar(X, uin, back < sIn ? insideOp : 1);
      }
      // Ut: τ = tauP + s.
      for (let k = Math.ceil(tauP / lam); k * lam - tauP < Ldet - 16; k++) {
        const sOut = k * lam - tauP;
        const X = [Pj[0] + uout[0] * sOut, Pj[1] + uout[1] * sOut];
        g += bar(X, uout, sOut < sIn ? insideOp : 1);
      }
    }

    // Gangforskjellen for strålen fra det andre planet: de to stykkene d·sinθ.
    {
      const P0 = [x0, ys];
      const P1 = [x0, ys + dpx];
      // Fotpunktene for normalene fra P0 ned på stråle 1, inn og ut.
      const footIn = [P1[0] - uin[0] * dpx * s, P1[1] - uin[1] * dpx * s];
      const footOut = [P1[0] + uout[0] * dpx * s, P1[1] + uout[1] * dpx * s];
      g += `<line ${pts(P0, footIn)} style="stroke:var(--orange);stroke-width:1;stroke-dasharray:3 3"/>`;
      g += `<line ${pts(P0, footOut)} style="stroke:var(--orange);stroke-width:1;stroke-dasharray:3 3"/>`;
      g += `<line ${pts(footIn, P1)} style="stroke:var(--orange);stroke-width:3.4;stroke-linecap:round"/>`;
      g += `<line ${pts(P1, footOut)} style="stroke:var(--orange);stroke-width:3.4;stroke-linecap:round"/>`;
    }

    // 2θ mellom den forlengede innstrålen og den speilede strålen.
    {
      const r = 30;
      const a1 = Math.atan2(uin[1], uin[0]);
      const a2 = Math.atan2(uout[1], uout[0]);
      const ext = [x0 + uin[0] * (r + 18), ys + uin[1] * (r + 18)];
      g += `<line ${pts([x0, ys], ext)} style="stroke:var(--fg);stroke-width:1;stroke-dasharray:4 4;opacity:0.7"/>`;
      const p1 = [x0 + r * Math.cos(a1), ys + r * Math.sin(a1)];
      const p2 = [x0 + r * Math.cos(a2), ys + r * Math.sin(a2)];
      g += `<path d="M${P(p1[0])} ${P(p1[1])}A${r} ${r} 0 0 0 ${P(p2[0])} ${P(p2[1])}" style="fill:none;stroke:var(--fg);stroke-width:1.2"/>`;
      // Verdien står i hjørnet øverst til venstre, der ingen stråle går.
      mathLabels.add(10, 17, `2\\theta = ${fmt(2 * theta, 1).replace(",", "{,}")}^\\circ`, { anchor: "start", size: 15, halo: true });
    }

    // d mellom de to øverste planene, ved venstre kant.
    {
      const x = 16;
      g += `<line x1="${x}" y1="${P(ys)}" x2="${x}" y2="${P(ys + dpx)}" style="stroke:var(--fg);stroke-width:1.2"/>`;
      g += `<line x1="${x - 4}" y1="${P(ys)}" x2="${x + 4}" y2="${P(ys)}" style="stroke:var(--fg);stroke-width:1.2"/>`;
      g += `<line x1="${x - 4}" y1="${P(ys + dpx)}" x2="${x + 4}" y2="${P(ys + dpx)}" style="stroke:var(--fg);stroke-width:1.2"/>`;
      mathLabels.add(x + 8, ys + dpx / 2, "d", { anchor: "start", size: 15, halo: true });
    }

    // Detektoren.
    g += `<circle cx="${P(det[0])}" cy="${P(det[1])}" r="14" style="fill:var(--accent);fill-opacity:${(0.06 + 0.94 * I).toFixed(3)};stroke:var(--fg);stroke-width:1.6"/>`;
    // Navnet over detektoren, eller til venstre for den når den står helt øverst
    // (der går strålen bratt ned mot venstre og er langt unna).
    const above = det[1] > 50;
    const right = !above && det[0] < w - 90;
    const lx = above ? Math.min(det[0] + 14, w - 6) : right ? det[0] + 20 : det[0] - 20;
    const ly = above ? det[1] - 20 : det[1] + 5;
    g += `<text x="${P(lx)}" y="${P(ly)}" text-anchor="${right ? "start" : "end"}" style="font-family:var(--font-mono);font-size:var(--text-xs);fill:var(--muted);${HALO}">detektor</text>`;

    stage.innerHTML =
      `<svg width="100%" height="100%" viewBox="0 0 ${P(w)} ${P(h)}" role="img" ` +
      `aria-label="Røntgenstråler speiles av atomplan under vinkelen ${fmt(theta, 1)} grader. ${lit ? "Bølgene fra planene er i fase, og detektoren lyser." : "Bølgene fra planene er ikke i fase, og detektoren er mørk."}" ` +
      `style="display:block;overflow:hidden">${g}</svg>`;
  }

  onResize(render);
  sync();
  render();
}
