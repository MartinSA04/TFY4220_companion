/**
 * Fliser rundt et punkt, for TFY4220, modulen «Krystallstruktur».
 *
 * Like regulære mangekanter legges kant mot kant rundt ett felles hjørne, så
 * mange som får plass. Går vinklene opp i 360°, lukker flisene seg, og et svakt
 * mønster bak viser at de samme flisene dekker hele planet. Går de ikke opp,
 * er hullet som blir igjen fylt med rødt, og den neste flisen er tegnet
 * stiplet der den ville overlappet den første. Nederst står regnestykket.
 *
 * Kontrakt: default-eksporter init(api), api = { stage, controls, getSize, onResize, signal }.
 */
import { choiceRow } from "./_controls.js";

const HALO = "paint-order:stroke;stroke:var(--canvas-bg);stroke-width:4px;stroke-linejoin:round";
const P = (x) => x.toFixed(1);
const NAMES = { 3: "Trekant", 4: "Kvadrat", 5: "Femkant", 6: "Sekskant", 7: "Sjukant", 8: "Åttekant" };
const fmtDeg = (x) => (Math.abs(x - Math.round(x)) < 0.05 ? String(Math.round(x)) : x.toFixed(1).replace(".", ","));

export const usesMath = true;

export default function init({ stage, controls, getSize, onResize, signal, mathLabels }) {
  const state = { n: 5 };
  const pick = choiceRow({
    ariaLabel: "Velg flis",
    items: [3, 4, 5, 6, 7, 8].map((n) => ({ value: String(n), label: NAMES[n] })),
    onPick(v) {
      state.n = Number(v);
      pick.sync(v);
      render();
    },
    signal,
  });
  controls.append(pick.el);
  pick.sync(String(state.n));

  /** Hjørnene til en regulær n-kant med sidekant s, ett hjørne i V, og kanten ut fra V i retning t. */
  function tile(V, n, s, t) {
    const pts = [V];
    let p = V;
    let dir = t;
    for (let i = 1; i < n; i++) {
      p = [p[0] + s * Math.cos(dir), p[1] + s * Math.sin(dir)];
      pts.push(p);
      dir += (2 * Math.PI) / n;
    }
    return pts;
  }

  function render() {
    const { w, h } = getSize();
    if (w < 60 || h < 60) return;
    mathLabels.clear();
    const n = state.n;
    const inner = Math.PI - (2 * Math.PI) / n; // indre vinkel
    const k = Math.floor((2 * Math.PI) / inner + 1e-9);
    const closes = Math.abs(k * inner - 2 * Math.PI) < 1e-9;
    const R = 1 / (2 * Math.sin(Math.PI / n)); // omskrevet radius ved s = 1
    const far = n % 2 ? 2 * R * Math.cos(Math.PI / (2 * n)) : 2 * R;
    const avail = Math.min(w, h - 40) / 2 - 8;
    const s = avail / far;
    const V = [w / 2, (h - 30) / 2 + 4];
    // y nedover på skjermen: snu vinkelretningen så flisene legges mot klokka.
    const toPx = (p) => [p[0], 2 * V[1] - p[1]];
    let out = "";
    const path = (pts) => `M${pts.map((q) => toPx(q)).map((q) => `${P(q[0])} ${P(q[1])}`).join("L")}Z`;

    // Mønsteret som dekker planet, svakt bak, for de flisene som går opp.
    if (closes) {
      const lines = [];
      const seen = new Set();
      const key = (pts) => pts.map((q) => `${Math.round(q[0])},${Math.round(q[1])}`).sort().join("|");
      const queue = [];
      for (let i = 0; i < k; i++) queue.push(tile(V, n, s, i * inner));
      let guard = 0;
      while (queue.length && guard++ < 400) {
        const t = queue.shift();
        const kk = key(t);
        if (seen.has(kk)) continue;
        const c = t.reduce((a, q) => [a[0] + q[0] / n, a[1] + q[1] / n], [0, 0]);
        if (Math.hypot(c[0] - V[0], c[1] - V[1]) > Math.hypot(w, h) * 0.6) continue;
        seen.add(kk);
        lines.push(`<path d="${path(t)}"/>`);
        // Naboflisene: speil flisen i hver av kantene.
        for (let i = 0; i < n; i++) {
          const a = t[i];
          const b = t[(i + 1) % n];
          const dir = Math.atan2(a[1] - b[1], a[0] - b[0]);
          queue.push(tile(b, n, s, dir));
        }
      }
      out += `<g style="fill:none;stroke:var(--accent);stroke-width:1;stroke-opacity:0.3">${lines.join("")}</g>`;
    }

    // Flisene rundt V.
    for (let i = 0; i < k; i++) {
      const t = tile(V, n, s, i * inner);
      out += `<path d="${path(t)}" style="fill:var(--accent);fill-opacity:0.22;stroke:var(--accent);stroke-width:2;stroke-linejoin:round"/>`;
    }

    // Vinkelen i den første flisen.
    const arcR = Math.min(26, s * 0.35);
    const a0 = 0;
    const a1 = inner;
    const arc = (r, t0, t1) => {
      const p0 = toPx([V[0] + r * Math.cos(t0), V[1] + r * Math.sin(t0)]);
      const p1 = toPx([V[0] + r * Math.cos(t1), V[1] + r * Math.sin(t1)]);
      return `M${P(p0[0])} ${P(p0[1])}A${P(r)} ${P(r)} 0 ${t1 - t0 > Math.PI ? 1 : 0} 0 ${P(p1[0])} ${P(p1[1])}`;
    };
    out += `<path d="${arc(arcR, a0, a1)}" style="fill:none;stroke:var(--fg);stroke-width:1.4"/>`;
    {
      const mid = (a0 + a1) / 2;
      const q = toPx([V[0] + (arcR + 16) * Math.cos(mid), V[1] + (arcR + 16) * Math.sin(mid)]);
      out += `<text x="${P(q[0])}" y="${P(q[1] + 4)}" text-anchor="middle" style="font-family:var(--font-mono);font-size:var(--text-xs);fill:var(--fg);${HALO}">${fmtDeg((inner * 180) / Math.PI)}°</text>`;
    }

    // Hullet og den neste flisen.
    if (!closes) {
      const g0 = k * inner;
      const g1 = 2 * Math.PI;
      const r = s * 0.95;
      const p0 = toPx([V[0] + r * Math.cos(g0), V[1] + r * Math.sin(g0)]);
      const p1 = toPx([V[0] + r * Math.cos(g1), V[1] + r * Math.sin(g1)]);
      const Vp = toPx(V);
      out += `<path d="M${P(Vp[0])} ${P(Vp[1])}L${P(p0[0])} ${P(p0[1])}A${P(r)} ${P(r)} 0 0 0 ${P(p1[0])} ${P(p1[1])}Z" style="fill:var(--red);fill-opacity:0.28;stroke:none"/>`;
      const next = tile(V, n, s, k * inner);
      out += `<path d="${path(next)}" style="fill:none;stroke:var(--red);stroke-width:1.8;stroke-dasharray:6 4;stroke-linejoin:round"/>`;
      const mid = (g0 + g1) / 2;
      const q = toPx([V[0] + r * 0.62 * Math.cos(mid), V[1] + r * 0.62 * Math.sin(mid)]);
      out += `<text x="${P(q[0])}" y="${P(q[1] + 4)}" text-anchor="middle" style="font-family:var(--font-mono);font-size:var(--text-xs);fill:var(--red);${HALO}">${fmtDeg(((g1 - g0) * 180) / Math.PI)}°</text>`;
    }
    const Vp = toPx(V);
    out += `<circle cx="${P(Vp[0])}" cy="${P(Vp[1])}" r="3.5" style="fill:var(--fg)"/>`;

    // Regnestykket.
    const deg = fmtDeg((inner * 180) / Math.PI);
    const sum = fmtDeg((k * inner * 180) / Math.PI);
    const rest = fmtDeg(360 - (k * inner * 180) / Math.PI);
    const txt = closes ? `${k} · ${deg}° = 360°` : `${k} · ${deg}° = ${sum}°, ${rest}° igjen`;
    const dg = (d) => `${d.replace(",", "{,}")}^\\circ`;
    const sumTex = closes
      ? `${k} \\cdot ${dg(deg)} = 360^\\circ`
      : `${k} \\cdot ${dg(deg)} = ${dg(sum)},\\quad ${dg(rest)}\\text{ igjen}`;
    mathLabels.add(12, h - 16, sumTex, { color: "var(--fg)", anchor: "start", size: 15, halo: true });

    stage.innerHTML =
      `<svg width="100%" height="100%" viewBox="0 0 ${P(w)} ${P(h)}" role="img" ` +
      `aria-label="${NAMES[n]}er lagt rundt ett hjørne: ${txt}" style="display:block;user-select:none;-webkit-user-select:none">${out}</svg>`;
  }

  onResize(render);
  render();
}
