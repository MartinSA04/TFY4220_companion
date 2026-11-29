/**
 * Ewald-sirkelen, for TFY4220, modulen «Ewald-kulen, strukturfaktoren og Brillouin-sonen».
 *
 * Det resiproke gitteret til et rektangulært plant gitter (a₁ = 2,4 Å, a₂ = 3,2 Å), med origo O
 * fast. Den innfallende bølgevektoren k_i går vannrett mot høyre og ender i O. Sirkelen har
 * radius k = 2π/λ om halen til k_i. Et resiprokt gitterpunkt som ligger på sirkelen, gir en
 * refleks: k_f går fra sentrum til punktet, og 2θ er vinkelen mellom k_i og k_f.
 *
 * Tre metoder:
 *  - «Én bølgelengde»: slideren «Dreiing» dreier krystallen, og dermed det resiproke gitteret, om
 *    O. «Drei» dreier den jevnt. Et punkt lyser når det ligger nærmere sirkelen enn en liten
 *    bredde (en ekte krystall har punkter med en liten utstrekning).
 *  - «Mange bølgelengder»: bølgelengdene går fra verdien på slideren til det dobbelte. Hver har sin
 *    sirkel gjennom O; området mellom den minste og den største er skyggelagt, og hvert punkt i det
 *    ligger på sirkelen for en av bølgelengdene.
 *  - «Pulver»: alle dreininger på en gang. Hvert |G| blir en stiplet ring om O, og der ringen krysser
 *    sirkelen, kommer en refleks. Bare refleksene over strålen får pil; de under er speilbildene.
 *
 * Kontrakt: default-eksporter init(api), api = { stage, controls, getSize, onResize, signal }.
 */
import { choiceRow } from "./_controls.js";

const A1 = 2.4; // Å
const A2 = 3.2; // Å
const B1 = (2 * Math.PI) / A1; // Å⁻¹
const B2 = (2 * Math.PI) / A2;
const LMIN = 1.2;
const LMAX = 2.5;
const TOL = 0.11; // Å⁻¹, bredden et punkt lyser innenfor
const HALO = "paint-order:stroke;stroke:var(--canvas-bg);stroke-width:4px;stroke-linejoin:round";
const P = (x) => x.toFixed(1);
const fmt = (x, n) => x.toFixed(n).replace(".", ",");
const TXT = (size = "var(--text-sm)") => `font-family:var(--font-mono);font-size:${size};fill:var(--fg);${HALO}`;
const SUB = (t) => `<tspan dy="4" style="font-size:75%">${t}</tspan>`;
const RAD = Math.PI / 180;

/** Gitterpunktene (m₁, m₂) med |G| ≤ gmax, i krystallens egne akser. */
function points(gmax) {
  const out = [];
  const n1 = Math.ceil(gmax / B1);
  const n2 = Math.ceil(gmax / B2);
  for (let i = -n1; i <= n1; i++)
    for (let j = -n2; j <= n2; j++) {
      if (i === 0 && j === 0) continue;
      const g = Math.hypot(i * B1, j * B2);
      if (g <= gmax) out.push({ i, j, x: i * B1, y: j * B2, g });
    }
  return out;
}

export default function init({ stage, controls, getSize, onResize, signal }) {
  const state = { mode: "en", phi: 0, lam: 1.54, run: false };
  const PTS = points(2.2 * ((2 * Math.PI) / LMIN));

  // Startdreiingen: vinkelen mellom 15° og 75° der det nærmeste punktet ligger lengst fra sirkelen.
  const minDev = (phi, k) => {
    const c = Math.cos(phi * RAD);
    const s = Math.sin(phi * RAD);
    let m = Infinity;
    for (const p of PTS) {
      const x = p.x * c - p.y * s;
      const y = p.x * s + p.y * c;
      m = Math.min(m, Math.abs(Math.hypot(x + k, y) - k));
    }
    return m;
  };
  let bestDev = -1;
  for (let f = 15; f <= 75; f += 0.5) {
    const m = minDev(f, (2 * Math.PI) / state.lam);
    if (m > bestDev) {
      bestDev = m;
      state.phi = f;
    }
  }

  // ── kontrollene ──────────────────────────────────────────────────────
  const mkSlider = (text, aria, min, max, step, value) => {
    const label = document.createElement("label");
    label.append(text);
    const out = document.createElement("output");
    const input = document.createElement("input");
    input.type = "range";
    input.min = String(min);
    input.max = String(max);
    input.step = String(step);
    input.value = String(value);
    input.setAttribute("aria-label", aria);
    label.append(out, input);
    return { label, out, input };
  };
  const rot = mkSlider("Dreiing ", "Dreiingen av krystallen, i grader", 0, 180, 0.1, state.phi);
  const lam = mkSlider("Bølgelengde λ ", "Bølgelengden, i ångström", LMIN, LMAX, 0.01, state.lam);
  const runBtn = document.createElement("button");
  runBtn.type = "button";
  runBtn.className = "sim-btn";
  runBtn.textContent = "Drei";
  const choice = choiceRow({
    ariaLabel: "Metode",
    items: [
      { value: "en", label: "Én bølgelengde" },
      { value: "mange", label: "Mange bølgelengder" },
      { value: "pulver", label: "Pulver" },
    ],
    onPick: (v) => {
      state.mode = v;
      if (v === "pulver") stop();
      sync();
      render();
    },
    signal,
  });
  const row = document.createElement("div");
  row.style.cssText = "display:flex;flex-wrap:wrap;gap:6px;align-items:center";
  row.append(runBtn);
  controls.append(choice.el, rot.label, lam.label, row);

  rot.input.addEventListener("input", () => {
    state.phi = Number(rot.input.value);
    sync();
    render();
  }, { signal });
  lam.input.addEventListener("input", () => {
    state.lam = Number(lam.input.value);
    sync();
    render();
  }, { signal });
  runBtn.addEventListener("click", () => (state.run ? stop() : start()), { signal });

  function sync() {
    choice.sync(state.mode);
    rot.out.textContent = `${fmt(state.phi, 1)}°`;
    lam.out.textContent = state.mode === "mange" ? `${fmt(state.lam, 2)} til ${fmt(2 * state.lam, 2)} Å` : `${fmt(state.lam, 2)} Å`;
    rot.input.value = String(state.phi);
    const off = state.mode === "pulver";
    rot.input.disabled = off;
    runBtn.disabled = off;
    runBtn.setAttribute("aria-pressed", String(state.run));
    runBtn.textContent = state.run ? "Stopp" : "Drei";
  }

  // ── dreiing som går av seg selv ──────────────────────────────────────
  let raf = 0;
  let last = 0;
  let visible = true;
  function frame(t) {
    raf = 0;
    if (!state.run) return;
    const dt = last ? Math.max(0, Math.min(0.1, (t - last) / 1000)) : 0;
    last = t;
    state.phi = (state.phi + 5 * dt) % 180;
    sync();
    render();
    if (visible) raf = requestAnimationFrame(frame);
  }
  function start() {
    state.run = true;
    last = 0;
    sync();
    if (!raf && visible) raf = requestAnimationFrame(frame);
  }
  function stop() {
    state.run = false;
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    sync();
  }
  const io = new IntersectionObserver((es) => {
    visible = es.some((e) => e.isIntersecting);
    if (visible && state.run && !raf) {
      last = 0;
      raf = requestAnimationFrame(frame);
    }
  });
  io.observe(stage);
  signal.addEventListener("abort", () => {
    io.disconnect();
    if (raf) cancelAnimationFrame(raf);
  });

  // ── tegningen ────────────────────────────────────────────────────────
  const circ = (cx, cy, r) => `M${P(cx - r)} ${P(cy)}a${P(r)} ${P(r)} 0 1 0 ${P(2 * r)} 0a${P(r)} ${P(r)} 0 1 0 ${P(-2 * r)} 0Z`;
  const arrow = (from, to, color, width = 2.2, op = 1) => {
    const L = Math.hypot(to[0] - from[0], to[1] - from[1]);
    if (L < 10) return "";
    const ux = (to[0] - from[0]) / L;
    const uy = (to[1] - from[1]) / L;
    const bx = to[0] - ux * 9;
    const by = to[1] - uy * 9;
    return `<g style="opacity:${op.toFixed(2)}"><line x1="${P(from[0])}" y1="${P(from[1])}" x2="${P(bx)}" y2="${P(by)}" style="stroke:${color};stroke-width:${width};stroke-linecap:round"/>` +
      `<path d="M${P(to[0])} ${P(to[1])}L${P(bx - uy * 4.5)} ${P(by + ux * 4.5)}L${P(bx + uy * 4.5)} ${P(by - ux * 4.5)}Z" style="fill:${color}"/></g>`;
  };

  function render() {
    const { w, h } = getSize();
    if (w < 80 || h < 80) return;
    const kmax = (2 * Math.PI) / LMIN;
    const u = Math.min((w - 46) / (2 * kmax), (h / 2 - 16) / kmax); // px per Å⁻¹
    const Ox = Math.min(w - 26, w / 2 + kmax * u);
    const Oy = h / 2;
    const toS = (x, y) => [Ox + x * u, Oy - y * u];
    const k = (2 * Math.PI) / state.lam;
    const C = toS(-k, 0);
    const c = Math.cos(state.phi * RAD);
    const s = Math.sin(state.phi * RAD);
    const powder = state.mode === "pulver";
    const many = state.mode === "mange";

    let g = "";
    // Laue: området mellom sirkelen for λ og for 2λ.
    if (many) {
      const Cs = toS(-k / 2, 0);
      g += `<path d="${circ(C[0], C[1], k * u)} ${circ(Cs[0], Cs[1], (k / 2) * u)}" style="fill:var(--accent);fill-opacity:0.14;fill-rule:evenodd"/>`;
      g += `<circle cx="${P(Cs[0])}" cy="${P(Cs[1])}" r="${P((k / 2) * u)}" style="fill:none;stroke:var(--accent);stroke-width:1.4;stroke-dasharray:5 4"/>`;
    }

    // Pulver: én stiplet ring per |G|.
    const lit = [];
    if (powder) {
      const rings = [];
      for (const p of PTS) if (!rings.some((r) => Math.abs(r - p.g) < 0.01)) rings.push(p.g);
      rings.sort((a, b) => a - b);
      for (const r of rings) {
        const R = r * u;
        if (r > 2.3 * k || R > Math.hypot(w, h)) continue;
        const hits = r <= 2 * k;
        g += `<circle cx="${P(Ox)}" cy="${P(Oy)}" r="${P(R)}" style="fill:none;stroke:var(--violet);stroke-width:${hits ? 1.2 : 1};stroke-dasharray:3 4;opacity:${hits ? 0.75 : 0.35}"/>`;
        if (hits) {
          const ca = -r / (2 * k);
          const sa = Math.sqrt(Math.max(0, 1 - ca * ca));
          for (const sg of [1, -1]) lit.push({ x: r * ca, y: sg * r * sa, w8: 1, g: r });
        }
      }
    }

    // Gitterpunktene, dreid.
    for (const p of PTS) {
      const x = p.x * c - p.y * s;
      const y = p.x * s + p.y * c;
      const [sx, sy] = toS(x, y);
      if (powder || sx < -6 || sx > w + 6 || sy < -6 || sy > h + 6) continue;
      let w8 = 0;
      if (!powder) {
        if (many) {
          // Punktet ligger på sirkelen for k' = −|G|²/(2x), når x < 0.
          if (x < 0) {
            const kk = -(x * x + y * y) / (2 * x);
            if (kk <= k + TOL && kk >= k / 2 - TOL) w8 = 1;
          }
        } else {
          w8 = Math.max(0, 1 - Math.abs(Math.hypot(x + k, y) - k) / TOL);
        }
      }
      if (w8 > 0.02 && !many) lit.push({ x, y, w8, g: p.g });
      const r = 3.4 + 2.6 * w8;
      g += `<circle cx="${P(sx)}" cy="${P(sy)}" r="${P(r)}" style="fill:var(--violet);fill-opacity:${(powder ? 0 : w8).toFixed(2)};stroke:var(--violet);stroke-width:1.4;opacity:${powder ? 0.3 : 1}"/>`;
    }
    if (many) {
      // De opplyste punktene i Laue-bildet er fylt over; ingen piler, for de er mange.
    }

    // Ewald-sirkelen og k_i.
    g += `<circle cx="${P(C[0])}" cy="${P(C[1])}" r="${P(k * u)}" style="fill:none;stroke:var(--accent);stroke-width:2"/>`;
    g += `<circle cx="${P(C[0])}" cy="${P(C[1])}" r="3" style="fill:var(--fg)"/>`;
    g += arrow(C, [Ox, Oy], "var(--fg)", 2.4);
    g += `<text x="${P((C[0] + Ox) / 2)}" y="${P(Oy + 20)}" text-anchor="middle" style="${TXT()}">k${SUB("i")}</text>`;

    // Refleksene: k_f fra sentrum, og 2θ for den sterkeste.
    if (!many) {
      lit.sort((a, b) => b.w8 - a.w8 || a.g - b.g);
      for (const L of lit) {
        if (L.w8 < 0.25) continue;
        const T = toS(L.x, L.y);
        // I pulverbildet får bare refleksene over strålen en pil; de under er speilbildene.
        if (!powder) g += arrow(C, T, "var(--fg)", 2.2, Math.min(1, 0.25 + L.w8));
        else if (L.y > 0) g += arrow(C, T, "var(--fg)", 1.4, 0.8);
        if (powder) g += `<circle cx="${P(T[0])}" cy="${P(T[1])}" r="5.5" style="fill:var(--violet)"/>`;
      }
      const best = lit.find((L) => L.w8 >= 0.25 && L.y >= 0) || lit.find((L) => L.w8 >= 0.25);
      if (best) {
        const T = toS(best.x, best.y);
        const ang = Math.atan2(-(T[1] - C[1]), T[0] - C[0]); // vinkel fra k_i, mot klokka positiv
        const R = Math.min(34, 0.32 * k * u);
        const sweep = ang > 0 ? 0 : 1;
        const ex = C[0] + R * Math.cos(ang);
        const ey = C[1] - R * Math.sin(ang);
        g += `<path d="M${P(C[0] + R)} ${P(C[1])}A${P(R)} ${P(R)} 0 0 ${sweep} ${P(ex)} ${P(ey)}" style="fill:none;stroke:var(--fg);stroke-width:1.3"/>`;
        const mid = ang / 2;
        const lx = C[0] + (R + 16) * Math.cos(mid);
        const ly = C[1] - (R + 16) * Math.sin(mid) + 5;
        g += `<text x="${P(lx)}" y="${P(ly)}" text-anchor="middle" style="${TXT()}">2θ</text>`;
        const kmid = [(C[0] + T[0]) / 2, (C[1] + T[1]) / 2];
        const nx = -(T[1] - C[1]);
        const ny = T[0] - C[0];
        const nl = Math.hypot(nx, ny) || 1;
        const side = ny / nl > 0 ? -1 : 1;
        g += `<text x="${P(kmid[0] + side * (nx / nl) * 14)}" y="${P(kmid[1] + side * (ny / nl) * 14 + 5)}" text-anchor="middle" style="${TXT()}">k${SUB("f")}</text>`;
      }
    }

    // O.
    g += `<circle cx="${P(Ox)}" cy="${P(Oy)}" r="4.2" style="fill:var(--fg)"/>`;
    g += `<text x="${P(Ox + 8)}" y="${P(Oy - 9)}" style="${TXT()}">O</text>`;

    const nlit = lit.filter((L) => L.w8 >= 0.25).length;
    const label = powder
      ? "Pulver: ringer om O for hver lengde av G, og reflekser der ringene krysser Ewald-sirkelen."
      : `Ewald-sirkelen med radius 2π/λ og det resiproke gitteret. ${nlit ? nlit + " punkter ligger på sirkelen." : "Ingen punkter ligger på sirkelen."}`;
    stage.innerHTML =
      `<svg width="100%" height="100%" viewBox="0 0 ${P(w)} ${P(h)}" role="img" aria-label="${label}" ` +
      `style="display:block;user-select:none;-webkit-user-select:none">${g}</svg>`;
  }

  onResize(render);
  sync();
  render();
}
