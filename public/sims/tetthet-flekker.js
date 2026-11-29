/**
 * Tettheten og flekkene, for TFY4220, modulen «Diffraksjon og det resiproke gitteret».
 *
 * Til venstre en tetthet som gjentar seg med avstanden d i én retning: plan av
 * atomer, tegnet som striper der fargen er sterkest der tettheten er størst.
 * Til høyre spredningen fra den i Q-rommet: flekker i Q = mG for heltallige m,
 * der G står normalt på planene og har lengden 2π/d. Flekken i origo er
 * gjennomsnittet av tettheten. Hver flekk er større jo sterkere den er, med
 * radius ∝ (|ρ_m|/|ρ_0|)^½, så de svake ordenene synes; de er ikke i skala.
 *
 * Planene har en gaussisk profil med bredde σ. Koeffisientene er
 * ρ_m ∝ exp(−2π²m²σ²/d²): smale plan gir mange ordener, brede plan bare de
 * første. Leseren drar flekken G for å dreie planene og endre d, og slideren
 * styrer bredden.
 *
 * Kontrakt: default-eksporter init(api), api = { stage, controls, getSize, onResize, signal }.
 */

const HALO = "paint-order:stroke;stroke:var(--canvas-bg);stroke-width:4px;stroke-linejoin:round";
const P = (x) => x.toFixed(1);
const TXT = (size = "var(--text-sm)") => `font-family:var(--font-mono);font-size:${size};fill:var(--fg);${HALO}`;

export default function init({ stage, controls, getSize, onResize, signal }) {
  // G i enheter av gmin, der d = 2π/|G|; bredden σ som brøk av d.
  const state = { G: [0.82, 0.57], sigma: 0.06 };
  const uid = Math.random().toString(36).slice(2, 8);

  const label = document.createElement("label");
  label.append("Bredden på planene ");
  const out = document.createElement("output");
  const input = document.createElement("input");
  input.type = "range";
  input.min = "0.03";
  input.max = "0.25";
  input.step = "0.005";
  input.value = String(state.sigma);
  input.setAttribute("aria-label", "Bredden på planene, som brøk av planavstanden");
  label.append(out, input);
  controls.append(label);
  input.addEventListener("input", () => {
    state.sigma = Number(input.value);
    sync();
    render();
  }, { signal });
  const sync = () => {
    out.textContent = state.sigma < 0.09 ? "smale" : state.sigma < 0.2 ? "middels" : "brede";
  };

  let geo = null;

  function render() {
    const { w, h } = getSize();
    if (w < 80 || h < 80) return;
    const side = w >= 520;
    const gap = 10;
    const pr = side ? { x: 0, y: 0, w: (w - gap) / 2, h } : { x: 0, y: 0, w, h: (h - gap) / 2 };
    const pq = side ? { x: pr.w + gap, y: 0, w: pr.w, h } : { x: 0, y: pr.h + gap, w, h: pr.h };
    const OQ = [pq.x + pq.w / 2, pq.y + pq.h / 2];
    const uq = Math.min(pq.w, pq.h) / 9; // px per enhet av G
    geo = { pq, OQ, uq };
    const G = state.G;
    const gl = Math.hypot(G[0], G[1]);
    const n = [G[0] / gl, G[1] / gl]; // normalen, matematisk orientert (y opp)
    // Planavstanden i px i det venstre bildet: d = 2π/|G|, skalert så |G| = 1 gir 44 px.
    const dpx = 44 / gl;
    const Or = [pr.x + pr.w / 2, pr.y + pr.h / 2];
    const sig = state.sigma;

    // Profilen over én periode, som gradientstopp: gaussiske plan i x = 0 og x = d.
    const stops = [];
    const NS = 40;
    let max = 0;
    const prof = [];
    for (let i = 0; i <= NS; i++) {
      const x = i / NS; // brøk av d
      let v = 0;
      for (let k = -2; k <= 2; k++) v += Math.exp(-((x - k) ** 2) / (2 * sig * sig));
      prof.push(v);
      max = Math.max(max, v);
    }
    for (let i = 0; i <= NS; i++)
      stops.push(`<stop offset="${(i / NS).toFixed(3)}" style="stop-color:var(--accent);stop-opacity:${(prof[i] / max).toFixed(3)}"/>`);
    // Gradientvektoren langs normalen, i skjermkoordinater (y ned).
    const gx2 = Or[0] + n[0] * dpx;
    const gy2 = Or[1] - n[1] * dpx;

    let s = `<defs><linearGradient id="tf-g-${uid}" gradientUnits="userSpaceOnUse" spreadMethod="repeat" x1="${P(Or[0])}" y1="${P(Or[1])}" x2="${P(gx2)}" y2="${P(gy2)}">${stops.join("")}</linearGradient>` +
      `<clipPath id="tf-q-${uid}"><rect x="${P(pq.x)}" y="${P(pq.y)}" width="${P(pq.w)}" height="${P(pq.h)}"/></clipPath></defs>`;
    s += `<rect x="${P(pr.x + 0.5)}" y="${P(pr.y + 0.5)}" width="${P(pr.w - 1)}" height="${P(pr.h - 1)}" rx="6" style="fill:url(#tf-g-${uid});stroke:var(--border);stroke-width:1"/>`;
    s += `<rect x="${P(pq.x + 0.5)}" y="${P(pq.y + 0.5)}" width="${P(pq.w - 1)}" height="${P(pq.h - 1)}" rx="6" style="fill:none;stroke:var(--border);stroke-width:1"/>`;
    // d som et mål langs normalen, fra et plan til det neste.
    {
      const A = [Or[0], Or[1]];
      const B = [gx2, gy2];
      const tx = -n[1] * 5;
      const ty = -n[0] * 5;
      s += `<line x1="${P(A[0])}" y1="${P(A[1])}" x2="${P(B[0])}" y2="${P(B[1])}" style="stroke:var(--fg);stroke-width:1.4"/>`;
      for (const E of [A, B])
        s += `<line x1="${P(E[0] - tx)}" y1="${P(E[1] - ty)}" x2="${P(E[0] + tx)}" y2="${P(E[1] + ty)}" style="stroke:var(--fg);stroke-width:1.4"/>`;
      const mx = (A[0] + B[0]) / 2 - n[1] * 13;
      const my = (A[1] + B[1]) / 2 - n[0] * 13;
      s += `<text x="${P(mx)}" y="${P(my + 5)}" text-anchor="middle" style="${TXT()};font-style:italic">d</text>`;
    }
    s += `<rect x="${P(pr.x + 6)}" y="${P(pr.y + 6)}" width="78" height="20" rx="4" style="fill:var(--canvas-bg);opacity:0.9"/>`;
    s += `<text x="${P(pr.x + 10)}" y="${P(pr.y + 20)}" style="font-family:var(--font-mono);font-size:var(--text-xs);fill:var(--muted)">tettheten</text>`;

    // ── Q-rommet: flekker i mG ─────────────────────────────────────────
    let k = "";
    const toQ = (q) => [OQ[0] + q[0] * uq, OQ[1] - q[1] * uq];
    // Akser svakt gjennom origo.
    k += `<line x1="${P(pq.x)}" y1="${P(OQ[1])}" x2="${P(pq.x + pq.w)}" y2="${P(OQ[1])}" style="stroke:var(--border);stroke-width:1"/>`;
    k += `<line x1="${P(OQ[0])}" y1="${P(pq.y)}" x2="${P(OQ[0])}" y2="${P(pq.y + pq.h)}" style="stroke:var(--border);stroke-width:1"/>`;
    const amp = (m) => Math.exp(-2 * Math.PI * Math.PI * m * m * sig * sig);
    const reach = Math.hypot(pq.w, pq.h) / 2 / (uq * gl) + 1;
    let shown = 0;
    for (let m = -Math.ceil(reach); m <= Math.ceil(reach); m++) {
      const a = amp(m); // |ρ_m|/|ρ_0|
      if (a * a < 2e-4) continue;
      const [x, y] = toQ([G[0] * m, G[1] * m]);
      if (x < pq.x - 10 || x > pq.x + pq.w + 10 || y < pq.y - 10 || y > pq.y + pq.h + 10) continue;
      // Største radius er begrenset av avstanden mellom flekkene, så de aldri flyter sammen.
      const cap = Math.min(10, 0.42 * gl * uq);
      const r = cap * (0.25 + 0.75 * Math.sqrt(a));
      k += `<circle cx="${P(x)}" cy="${P(y)}" r="${P(r)}" style="fill:var(--violet)"/>`;
      shown++;
    }
    // Håndtaket på G.
    const [gx, gy] = toQ(G);
    k += `<circle cx="${P(gx)}" cy="${P(gy)}" r="13" style="fill:none;stroke:var(--fg);stroke-width:1.8"/>`;
    // Navnet står ved siden av linjen med flekker, normalt på G, så det ikke dekker naboflekken.
    const nx = -n[1];
    const ny = n[0];
    const up = ny >= 0 ? 1 : -1; // over linjen på skjermen
    k += `<text x="${P(gx + nx * 22 * up)}" y="${P(gy - ny * 22 * up + 5)}" text-anchor="middle" style="${TXT()};font-weight:700">G</text>`;
    s += `<g clip-path="url(#tf-q-${uid})">${k}</g>`;
    s += `<rect x="${P(pq.x)}" y="${P(pq.y)}" width="${P(pq.w)}" height="${P(pq.h)}" style="fill:transparent;cursor:crosshair;touch-action:none"/>`;
    s += `<text x="${P(pq.x + 10)}" y="${P(pq.y + 20)}" style="${TXT("var(--text-xs)")};fill:var(--muted);pointer-events:none">Q-rommet: dra flekken G</text>`;

    stage.innerHTML =
      `<svg width="100%" height="100%" viewBox="0 0 ${P(w)} ${P(h)}" role="img" ` +
      `aria-label="Plan av atomer med avstand d, og ${shown} flekker på en linje gjennom origo i Q-rommet, normalt på planene." ` +
      `style="display:block;user-select:none;-webkit-user-select:none">${s}</svg>`;
  }

  let drag = null;
  function moveTo(cx, cy) {
    const rect = stage.getBoundingClientRect();
    const { pq, OQ, uq } = geo;
    const x = Math.min(Math.max(cx - rect.left, pq.x + 6), pq.x + pq.w - 6);
    const y = Math.min(Math.max(cy - rect.top, pq.y + 6), pq.y + pq.h - 6);
    let G = [(x - OQ[0]) / uq, (OQ[1] - y) / uq];
    const gl = Math.hypot(G[0], G[1]);
    // |G| mellom 0,5 og 2 enheter, så planene verken blir for tette eller forsvinner.
    const c = Math.min(Math.max(gl, 0.5), 2) / (gl || 1);
    state.G = gl < 1e-6 ? [0.5, 0] : [G[0] * c, G[1] * c];
    render();
  }
  const inQ = (e) => {
    if (!geo) return false;
    const r = stage.getBoundingClientRect();
    const x = e.clientX - r.left;
    const y = e.clientY - r.top;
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
    if (drag === e.pointerId) moveTo(e.clientX, e.clientY);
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
