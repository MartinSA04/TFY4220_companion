/**
 * Atomet i midten, for TFY4220, modulen «Ewald-kulen, strukturfaktoren og Brillouin-sonen».
 *
 * To bilder av samme spredning. Krystallen er en kubisk struktur sett langs en kubekant: et atom
 * i hvert hjørne av kubene og et atom i midten av hver kube, en halv kubekant lenger inn.
 * Størrelsen på et atom viser hvor sterkt det sprer (arealet er proporsjonalt med f), ikke hvor
 * stort det er. Med like atomer er strukturen bcc, med et svakere atom i midten er den CsCl, og
 * uten atom i midten er den enkelt kubisk.
 *
 * Leseren velger en refleks (hk0) ved å trykke på et punkt i Q-rommet. I krystallen er linjene der
 * G·r er et helt antall 2π tegnet oransje, og hvert atom er fylt når bølgen fra det er i fase med
 * bølgen fra atomet i O, tomt når den er i motfase. I Q-rommet er hvert punkt i det resiproke
 * gitteret til kuben (kant 2π/a) tegnet med et areal proporsjonalt med |S|², delt på verdien når
 * alle atomene er i fase; et punkt med S = 0 er bare en tynn ring.
 *
 * Kontrakt: default-eksporter init(api), api = { stage, controls, getSize, onResize, signal }.
 */

import { hklTex } from "./_controls.js";

const HALO = "paint-order:stroke;stroke:var(--canvas-bg);stroke-width:4px;stroke-linejoin:round";
const P = (x) => x.toFixed(1);
const fmt = (x, n) => x.toFixed(n).replace(".", ",");
const TXT = (size = "var(--text-sm)") => `font-family:var(--font-mono);font-size:${size};fill:var(--fg);${HALO}`;
const NQ = 2; // |h|, |k| ≤ NQ i Q-rommet
const CSCL = 18 / 54; // Cl⁻ i midten, Cs⁺ i hjørnene: forholdet mellom antall elektroner

/** |S|² delt på (f_A + f_B)², med f_A = 1 i hjørnet og f_B = r i midten. */
function strength(h, k, r) {
  const s = 1 + r * Math.cos(Math.PI * (h + k)); // fasen til atomet i midten er π(h + k)
  return (s * s) / ((1 + r) * (1 + r));
}

export const usesMath = true;

export default function init({ stage, controls, getSize, onResize, signal, mathLabels }) {
  const state = { hk: [1, 0], r: 1 };

  const label = document.createElement("label");
  label.append("Spredning fra atomet i midten ");
  const out = document.createElement("output");
  const input = document.createElement("input");
  input.type = "range";
  input.min = "0";
  input.max = "1";
  input.step = "0.01";
  input.value = "1";
  input.setAttribute("aria-label", "Spredningen fra atomet i midten, som brøk av spredningen fra atomet i hjørnet");
  label.append(out, input);
  controls.append(label);
  input.addEventListener("input", () => {
    let r = Number(input.value);
    if (Math.abs(r - CSCL) < 0.035) r = CSCL;
    state.r = r;
    sync();
    render();
  }, { signal });
  const sync = () => {
    const r = state.r;
    const name = r === CSCL ? " (CsCl)" : r >= 0.995 ? " (bcc)" : r <= 0.005 ? " (enkelt kubisk)" : "";
    out.textContent = `${fmt(r, 2)}${name}`;
  };

  let geo = null;

  function render() {
    const { w, h } = getSize();
    if (w < 80 || h < 80) return;
    mathLabels.clear();
    const math = (x, y, src, anchor = "middle") => mathLabels.add(x, y, src, { anchor, size: 15, halo: true });
    const side = w >= 560;
    const gap = 10;
    const pr = side ? { x: 0, y: 0, w: (w - gap) / 2, h } : { x: 0, y: 0, w, h: (h - gap) / 2 };
    const pq = side ? { x: pr.w + gap, y: 0, w: pr.w, h } : { x: 0, y: pr.h + gap, w, h: pr.h };
    const [hh, kk] = state.hk;
    const r = state.r;

    let s = `<defs><clipPath id="aim-r"><rect x="${P(pr.x + 1)}" y="${P(pr.y + 1)}" width="${P(pr.w - 2)}" height="${P(pr.h - 2)}" rx="5"/></clipPath>` +
      `<clipPath id="aim-q"><rect x="${P(pq.x + 1)}" y="${P(pq.y + 1)}" width="${P(pq.w - 2)}" height="${P(pq.h - 2)}" rx="5"/></clipPath></defs>`;
    for (const p of [pr, pq])
      s += `<rect x="${P(p.x + 0.5)}" y="${P(p.y + 0.5)}" width="${P(p.w - 1)}" height="${P(p.h - 1)}" rx="6" style="fill:none;stroke:var(--border);stroke-width:1"/>`;

    // ── krystallen ──────────────────────────────────────────────────────
    const ua = Math.min(pr.w, pr.h) / 3.4; // px per kubekant
    const O = [pr.x + pr.w / 2, pr.y + pr.h / 2 + 4];
    const toR = (x, y) => [O[0] + x * ua, O[1] - y * ua];
    const nx = Math.ceil(pr.w / 2 / ua) + 1;
    const ny = Math.ceil(pr.h / 2 / ua) + 1;
    let c = "";
    // Kubene sett ovenfra.
    for (let i = -nx; i <= nx; i++) {
      const [x] = toR(i, 0);
      c += `<line x1="${P(x)}" y1="${P(pr.y)}" x2="${P(x)}" y2="${P(pr.y + pr.h)}" style="stroke:var(--border);stroke-width:1"/>`;
    }
    for (let j = -ny; j <= ny; j++) {
      const [, y] = toR(0, j);
      c += `<line x1="${P(pr.x)}" y1="${P(y)}" x2="${P(pr.x + pr.w)}" y2="${P(y)}" style="stroke:var(--border);stroke-width:1"/>`;
    }
    // Linjene der G·r er et helt antall 2π: h·x + k·y = n, med x og y i kubekanter.
    const gl = Math.hypot(hh, kk);
    if (gl > 0) {
      const e = [hh / gl, kk / gl];
      const t = [-e[1], e[0]];
      const R = Math.hypot(pr.w, pr.h) / ua;
      const nmax = Math.ceil(R * gl);
      for (let n = -nmax; n <= nmax; n++) {
        const p0 = [(e[0] * n) / gl, (e[1] * n) / gl];
        const A = toR(p0[0] - t[0] * R, p0[1] - t[1] * R);
        const B = toR(p0[0] + t[0] * R, p0[1] + t[1] * R);
        c += `<line x1="${P(A[0])}" y1="${P(A[1])}" x2="${P(B[0])}" y2="${P(B[1])}" style="stroke:var(--orange);stroke-width:${n === 0 ? 1.8 : 1.3};opacity:0.85"/>`;
      }
    }
    // Atomene: radius ∝ √f, fylt etter fasen mot atomet i O.
    const r0 = Math.min(10, 0.11 * ua);
    const atom = (x, y, f) => {
      if (f <= 0.004) return "";
      const [sx, sy] = toR(x, y);
      if (sx < pr.x - 12 || sx > pr.x + pr.w + 12 || sy < pr.y - 12 || sy > pr.y + pr.h + 12) return "";
      const fill = (1 + Math.cos(2 * Math.PI * (hh * x + kk * y))) / 2;
      const rad = Math.max(2.2, r0 * Math.sqrt(f));
      return `<circle cx="${P(sx)}" cy="${P(sy)}" r="${P(rad)}" style="fill:var(--accent);fill-opacity:${fill.toFixed(3)};stroke:var(--accent);stroke-width:1.7"/>`;
    };
    for (let i = -nx; i <= nx; i++)
      for (let j = -ny; j <= ny; j++) {
        c += atom(i, j, 1);
        c += atom(i + 0.5, j + 0.5, r);
      }
    // a på en kubekant, og O.
    const a0 = toR(-1, -1);
    const a1 = toR(0, -1);
    math((a0[0] + a1[0]) / 2, a0[1] + 12, "a");
    math(O[0] - 9, O[1] + 13, "O", "end");
    s += `<g clip-path="url(#aim-r)">${c}</g>`;
    s += `<rect x="${P(pr.x + 4)}" y="${P(pr.y + 6)}" width="86" height="20" rx="4" style="fill:var(--canvas-bg);opacity:0.85"/>`;
    s += `<text x="${P(pr.x + 10)}" y="${P(pr.y + 20)}" style="${TXT("var(--text-xs)")};fill:var(--muted)">krystallen</text>`;

    // ── Q-rommet ────────────────────────────────────────────────────────
    const uq = Math.min(pq.w, pq.h) / (2 * NQ + 1.5); // px per 2π/a
    const OQ = [pq.x + pq.w / 2, pq.y + pq.h / 2 + 6];
    const toQ = (a, b) => [OQ[0] + a * uq, OQ[1] - b * uq];
    geo = { pq, OQ, uq };
    let q = "";
    const rmax = 0.3 * uq;
    for (let i = -NQ; i <= NQ; i++)
      for (let j = -NQ; j <= NQ; j++) {
        const [x, y] = toQ(i, j);
        if (i === 0 && j === 0) {
          q += `<circle cx="${P(x)}" cy="${P(y)}" r="3.5" style="fill:var(--fg)"/>`;
          continue;
        }
        const st = strength(i, j, r);
        q += `<circle cx="${P(x)}" cy="${P(y)}" r="3.2" style="fill:none;stroke:var(--violet);stroke-width:1.2;opacity:0.7"/>`;
        if (st > 1e-4) q += `<circle cx="${P(x)}" cy="${P(y)}" r="${P(Math.max(3.2, rmax * Math.sqrt(st)))}" style="fill:var(--violet)"/>`;
      }
    // Den valgte refleksen: G fra O og en ring rundt punktet.
    const T = toQ(hh, kk);
    const L = Math.hypot(T[0] - OQ[0], T[1] - OQ[1]);
    if (L > 12) {
      const ux = (T[0] - OQ[0]) / L;
      const uy = (T[1] - OQ[1]) / L;
      const end = [T[0] - ux * (rmax + 4), T[1] - uy * (rmax + 4)];
      const bx = end[0] - ux * 8;
      const by = end[1] - uy * 8;
      q += `<line x1="${P(OQ[0])}" y1="${P(OQ[1])}" x2="${P(bx)}" y2="${P(by)}" style="stroke:var(--fg);stroke-width:2;stroke-linecap:round"/>` +
        `<path d="M${P(end[0])} ${P(end[1])}L${P(bx - uy * 4)} ${P(by + ux * 4)}L${P(bx + uy * 4)} ${P(by - ux * 4)}Z" style="fill:var(--fg)"/>`;
    }
    q += `<circle cx="${P(T[0])}" cy="${P(T[1])}" r="${P(rmax + 3)}" style="fill:none;stroke:var(--fg);stroke-width:1.6"/>`;
    const lab = `(${hh < 0 ? "−" + -hh : hh}${kk < 0 ? "−" + -kk : kk}0)`; // til aria-label
    math(T[0] + rmax + 6, T[1] - rmax - 7, `(${hklTex([hh, kk, 0])})`, "start");
    s += `<g clip-path="url(#aim-q)">${q}</g>`;
    // Et gjennomsiktig lag tar imot trykket; bare her stopper siden å rulle.
    s += `<rect x="${P(pq.x)}" y="${P(pq.y)}" width="${P(pq.w)}" height="${P(pq.h)}" style="fill:transparent;cursor:pointer"/>`;
    s += `<text x="${P(pq.x + 10)}" y="${P(pq.y + 20)}" style="${TXT("var(--text-xs)")};fill:var(--muted)">Q-rommet: trykk på et punkt</text>`;

    const st = strength(hh, kk, r);
    const msg = st < 1e-4 ? "Refleksen er borte." : st > 0.999 ? "Alle atomene er i fase." : "Refleksen er svakere enn når alle atomene er i fase.";
    stage.innerHTML =
      `<svg width="100%" height="100%" viewBox="0 0 ${P(w)} ${P(h)}" role="img" ` +
      `aria-label="En kubisk krystall sett langs en kubekant, med atomer i hjørnene og i midten av kubene, og refleksen ${lab} i Q-rommet. ${msg}" ` +
      `style="display:block;user-select:none;-webkit-user-select:none">${s}</svg>`;
  }

  stage.addEventListener("click", (e) => {
    if (!geo) return;
    const rect = stage.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const { pq, OQ, uq } = geo;
    if (x < pq.x || x > pq.x + pq.w || y < pq.y || y > pq.y + pq.h) return;
    const i = Math.round((x - OQ[0]) / uq);
    const j = Math.round((OQ[1] - y) / uq);
    if (Math.abs(i) > NQ || Math.abs(j) > NQ || (i === 0 && j === 0)) return;
    state.hk = [i, j];
    render();
  }, { signal });

  onResize(render);
  sync();
  render();
}
