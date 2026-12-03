/**
 * Spinnbåndene i et felt, for TFY4220, modulen «Diamagnetisme og paramagnetisme».
 *
 * Modellen (Kittel kap. 11, Pauli-paramagnetisme ved T = 0): frie elektroner, med tilstandstettheten per
 * spinnretning ½D(ε) ∝ √ε. Energien går oppover, med 0 i bunnen av båndet uten felt og aksen opp til
 * 1,3 ε_F. Halvdelene står rygg mot rygg fra en felles loddrett akse, som Kittels figur: til venstre
 * elektronene med momentet langs feltet, med bunnen senket til −Δ, til høyre de med momentet mot feltet,
 * med bunnen hevet til +Δ, der Δ = μ_Bμ_0H. Kanten √ε er den samme kurven i begge, flyttet med bunnen.
 *
 * Elektronene er N = 500 prikker, 250 i hver halvdel uten felt. Begge halvdelene har de samme nivåene
 * u_k = ε_F ((k − ½ + j_k)/250)^{2/3} over sin egen bunn (j_k en liten fast forskyvning som holder
 * rekkefølgen). Antallet nivåer under u følger da arealet under √u, og hver prikk står vannrett et sted
 * mellom aksen og kanten, valgt (fast, med frø) så den står lengst mulig fra prikkene under. Tettheten på
 * flaten er dermed den samme overalt, og antallet prikker i en stripe er arealet av stripa. Prikkene
 * fyller alltid de N laveste energiene: den i-te øverste prikken til høyre snur når nivå 250 + i til
 * venstre ligger lavere, u_{250+i} − Δ < u_{251−i} + Δ. Da blir begge halvdelene fylt til samme ε_F,
 * overskuddet til venstre er like stort som underskuddet til høyre, ½D(ε_F)Δ, og ved største felt har
 * 37 prikker snudd. Ingen prikk
 * dypere enn Δ under ε_F bytter side. En prikk som snur, går til det ledige nivået speilet om ε_F (den
 * øverste til høyre til det laveste ledige til venstre). Slik gjør et felt som skrus sakte opp: prikken
 * snur ved ε_F og følger så båndet sitt ned. Likevekten avhenger bare av feltet nå, ikke av hvordan
 * glideren kom dit, og de som snudde sist, snur først tilbake. Den stiplede linja er ε_F med fast antall
 * elektroner, (ε_F' + Δ)^{3/2} + (ε_F' − Δ)^{3/2} = 2ε_F^{3/2}, ε_F' ≈ ε_F − Δ²/4ε_F (under én piksel).
 *
 * Feltet er sterkt overdrevet: ved største felt er Δ = 0,10 ε_F, som i kobber ville kreve over 10⁴ T.
 * Glideren viser derfor ingen tesla. Når feltet endres, flytter båndene seg straks med prikkene sine;
 * så går prikkene som må bytte side, i en kort bue over aksen, etter hverandre over omtrent ett sekund.
 * En prikk som står på den andre siden enn uten felt, er oransje. Med redusert bevegelse, eller når
 * scenen ikke er synlig, hopper prikkene rett til likevekten. Løkka går bare mens noe flytter seg.
 *
 * Tegnet: kantene √ε, ε_F stiplet over begge halvdelene, avstanden 2μ_Bμ_0H mellom bunnene som en
 * dobbeltpil (bare når feltet er på), momentpilene ved titlene (langs feltet peker opp, som feltpila) og
 * feltpila μ_0H øverst ved aksen, med lengde som følger feltet og borte uten felt.
 *
 * Laget for PC: fra 600 px bredde fyller de to halvdelene bredden i høyden fra <Simulation height>.
 * Smalere scener viser den samme scenen, smalere og høyere (STACK_H), med titlene på to linjer.
 *
 * Kontrakt: default-eksporter init(api), api = { stage, controls, getSize, onResize, signal, mathLabels, tex }.
 */

const M = 250; // prikker i hver halvdel uten felt
const EXTRA = 60; // nivåer over ε_F til venstre (37 brukes ved største felt)
const E_MAX = 1.3; // toppen av aksen, i ε_F
const D_MAX = 0.1; // Δ/ε_F ved største felt
const WIDE = 600;
const STACK_H = 520;
const FLIGHT = 0.45; // s per prikk over aksen
const STAGGER = 0.55; // s fra første til siste prikk i en omgang

const HALO = "paint-order:stroke;stroke:var(--canvas-bg);stroke-width:4px;stroke-linejoin:round";
const P = (x) => x.toFixed(1);
const TXT = (fill = "var(--fg)") => `font-family:var(--font-mono);font-size:var(--text-xs);fill:${fill};${HALO}`;

// ── nivåene og plassene, faste ──
function mulberry32(a) {
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rndU = mulberry32(4220);
const U = [0]; // U[k]: energien over bunnen, i ε_F, k = 1 … M + EXTRA
for (let k = 1; k <= M + EXTRA; k++) U[k] = Math.pow((k - 0.5 + 0.7 * (rndU() - 0.5)) / M, 2 / 3);
/** Avstanden fra aksen til prikken: b = 0 ved aksen, 1 ved kanten, med en radius klaring. */
const offset = (b, u, c, r) => {
  const wdt = c * Math.sqrt(u);
  const lo = r + 1.5;
  const hi = wdt - r - 0.5;
  return hi <= lo ? Math.max(wdt / 2, 0) : lo + b * (hi - lo);
};
/**
 * Vannrett plass for nivåene i én halvdel: for hvert nivå, nedenfra, den beste av 14 tilfeldige plasser,
 * den som ligger lengst fra prikkene som alt står der (i scenens egne piksler). Det gir en jevn flate uten
 * klumper og uten mønster. Nivåene, og dermed antallet prikker under hver energi, er de faste U[k].
 */
function placeSide(seed, c, s, r) {
  const rnd = mulberry32(seed);
  const b = [0];
  const pts = [[0, 0]];
  const R = 26;
  for (let k = 1; k <= M + EXTRA; k++) {
    const y = U[k] * s;
    let best = 0;
    let bestD = -1;
    for (let n = 0; n < 14; n++) {
      const cand = rnd();
      const x = offset(cand, U[k], c, r);
      let dmin = R * R;
      for (let q = k - 1; q >= 1 && y - pts[q][1] < R; q--) {
        const dx = x - pts[q][0];
        const dy = y - pts[q][1];
        dmin = Math.min(dmin, dx * dx + dy * dy);
      }
      if (dmin > bestD) {
        bestD = dmin;
        best = cand;
      }
    }
    b.push(best);
    pts.push([offset(best, U[k], c, r), y]);
  }
  return b;
}
let placed = { key: "", BL: null, BR: null };
function placement(c, s, r) {
  const key = `${c.toFixed(0)},${s.toFixed(0)},${r}`;
  if (placed.key !== key) placed = { key, BL: placeSide(11, c, s, r), BR: placeSide(29, c, s, r) };
  return placed;
}
/** Antallet prikker som har snudd i likevekt ved Δ. */
function flips(d) {
  let K = 0;
  while (K < EXTRA && U[M + K + 1] - U[M - K] < 2 * d) K++;
  return K;
}
/** ε_F med fast antall elektroner i kontinuumsgrensen. */
function fermi(d) {
  let lo = d;
  let hi = 1;
  for (let i = 0; i < 50; i++) {
    const m = (lo + hi) / 2;
    if ((m + d) ** 1.5 + (m - d) ** 1.5 > 2) hi = m;
    else lo = m;
  }
  return (lo + hi) / 2;
}
const smooth = (p) => p * p * (3 - 2 * p);

export const usesMath = true;

export default function init({ stage, controls, getSize, onResize, signal, mathLabels, tex }) {
  const state = { f: 0 };
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  // Prikkene som hører hjemme til høyre: j = 1 … M. p = 0 hjemme, 1 snudd; t er målet, wait forsinkelsen.
  const p = new Float64Array(M + 1);
  const t = new Uint8Array(M + 1);
  const wait = new Float64Array(M + 1);
  let visible = false;

  // ── kontroller ──
  const label = document.createElement("label");
  // navn og symbol i ett spenn, så det står på én linje over glideren; ingen tesla, feltet er overdrevet
  const head = document.createElement("span");
  head.innerHTML = `Felt ${tex("\\mu_0H")}`;
  const input = document.createElement("input");
  input.type = "range";
  input.min = "0";
  input.max = "1";
  input.step = "0.01";
  input.value = String(state.f);
  input.setAttribute("aria-label", "Feltet μ0H, fra null til det største feltet i simuleringen");
  label.append(head, input);
  controls.append(label);

  /** Nye mål fra feltet nå; prikkene som må bytte side, får en forsinkelse etter tur. */
  function retarget(snap) {
    const K = flips(D_MAX * state.f);
    const on = [];
    const off = [];
    for (let j = 1; j <= M; j++) {
      const tj = j > M - K ? 1 : 0;
      if (tj === t[j]) continue;
      t[j] = tj;
      (tj ? on : off).push(j);
    }
    // snu: den øverste til høyre først; tilbake: den som snudde sist (lavest j) først
    on.sort((a, b) => b - a);
    off.sort((a, b) => a - b);
    for (const list of [on, off]) {
      const step = list.length > 1 ? Math.min(0.04, STAGGER / (list.length - 1)) : 0;
      list.forEach((j, i) => {
        // en prikk på vei snur straks
        wait[j] = p[j] > 0 && p[j] < 1 ? 0 : i * step;
      });
    }
    if (snap) for (let j = 1; j <= M; j++) p[j] = t[j];
  }
  const moving = () => {
    for (let j = 1; j <= M; j++) if (p[j] !== t[j]) return true;
    return false;
  };

  input.addEventListener("input", () => {
    state.f = Number(input.value);
    retarget(reduceMotion || !visible);
    render();
    start();
  }, { signal });

  // oppsettet fra siste render, brukt av prikkene i hver rute
  let L = null;

  function dotsSvg() {
    if (!L) return "";
    const { x0, c, s, Y, r, d } = L;
    const { BL, BR } = placement(c, s, r);
    const off = (b, u) => offset(b, u, c, r);
    const dot = (x, y, fill) => `<circle cx="${P(x)}" cy="${P(y)}" r="${r}" style="fill:${fill};stroke:var(--canvas-bg);stroke-width:1.2"/>`;
    let still = "";
    let fly = "";
    // venstre halvdel, hjemme
    for (let k = 1; k <= M; k++) still += dot(x0 - off(BL[k], U[k]), Y(U[k] - d), "var(--accent)");
    // høyre halvdel: hjemme, snudd eller på vei i en bue over aksen
    for (let j = 1; j <= M; j++) {
      const ha = [x0 + off(BR[j], U[j]), Y(U[j] + d)];
      if (p[j] === 0) {
        still += dot(ha[0], ha[1], "var(--accent)");
        continue;
      }
      const k = 2 * M + 1 - j;
      const fl = [x0 - off(BL[k], U[k]), Y(U[k] - d)];
      if (p[j] === 1) {
        still += dot(fl[0], fl[1], "var(--orange)");
        continue;
      }
      const e = smooth(p[j]);
      const bulge = 8 + 0.03 * Math.abs(ha[0] - fl[0]);
      const cx = (ha[0] + fl[0]) / 2;
      const cy = Math.min(ha[1], fl[1]) - bulge;
      const x = (1 - e) ** 2 * ha[0] + 2 * e * (1 - e) * cx + e * e * fl[0];
      const y = (1 - e) ** 2 * ha[1] + 2 * e * (1 - e) * cy + e * e * fl[1];
      fly += dot(x, y, x < x0 ? "var(--orange)" : "var(--accent)");
    }
    return still + fly;
  }

  function ariaText() {
    const K = flips(D_MAX * state.f);
    if (K === 0) {
      return "Tilstandstettheten for elektroner med momentet langs feltet (til venstre) og mot feltet (til høyre), rygg mot rygg. Uten felt er halvdelene like, og begge er fylt opp til Fermi-energien.";
    }
    return `Feltet senker bunnen av venstre halvdel og hever bunnen av høyre halvdel. ${K} av 500 elektroner har snudd momentet og fyller toppen av venstre halvdel; begge halvdelene er fylt opp til samme Fermi-energi, og alle dypere elektroner står der de stod.`;
  }

  function render() {
    const { w, h: hDesk } = getSize();
    const wide = w >= WIDE;
    const h = wide ? hDesk : STACK_H;
    if (stage.style.height !== `${h}px`) stage.style.height = stage.style.minHeight = `${h}px`;
    if (w < 200 || h < 300) return;
    const f = state.f;
    const d = D_MAX * f;
    let g = "";
    mathLabels.clear();
    // KaTeX-etiketter; y er grunnlinjen en SVG-tekst ville hatt, midten av etiketten ligger 4 px over.
    const MS = wide ? 13 : 12;
    const math = (x, y, src, color = "var(--fg)", anchor = "start") =>
      mathLabels.add(x, y - 4, src, { color, anchor, size: MS, halo: true });

    // ── oppsett ──
    const x0 = w / 2;
    const yTop = wide ? 44 : 56; // ε = E_MAX
    const yLow = h - 34; // ε = −D_MAX, den laveste bunnen
    const s = (yLow - yTop) / (E_MAX + D_MAX); // px per ε_F
    const Y = (e) => yTop + (E_MAX - e) * s;
    const half = x0 - (wide ? 30 : 24); // plass til ε_F-navnet ytterst
    const c = half / Math.sqrt(E_MAX + D_MAX); // px per √ε_F
    const r = wide ? 4.4 : 3.4;
    L = { x0, c, s, Y, r, d };

    // ── titlene, med momentpilene ──
    const arrow = (x, y1, y2, color, sw) => {
      const dir = Math.sign(y2 - y1);
      return `<line x1="${P(x)}" y1="${P(y1)}" x2="${P(x)}" y2="${P(y2 - dir * 6)}" style="stroke:${color};stroke-width:${sw}"/>` +
        `<path d="M${P(x)} ${P(y2)}L${P(x - 4.5)} ${P(y2 - dir * 8)}L${P(x + 4.5)} ${P(y2 - dir * 8)}Z" style="fill:${color}"/>`;
    };
    if (wide) {
      g += arrow(14, 28, 8, "var(--accent)", 2.4);
      g += `<text x="26" y="22" style="${TXT()}">momentet langs feltet</text>`;
      g += arrow(w - 14, 8, 28, "var(--accent)", 2.4);
      g += `<text x="${P(w - 26)}" y="22" text-anchor="end" style="${TXT()}">momentet mot feltet</text>`;
    } else {
      g += arrow(10, 36, 8, "var(--accent)", 2.4);
      g += `<text x="21" y="18" style="${TXT()}">momentet</text>`;
      g += `<text x="21" y="33" style="${TXT()}">langs feltet</text>`;
      g += arrow(w - 10, 8, 36, "var(--accent)", 2.4);
      g += `<text x="${P(w - 21)}" y="18" text-anchor="end" style="${TXT()}">momentet</text>`;
      g += `<text x="${P(w - 21)}" y="33" text-anchor="end" style="${TXT()}">mot feltet</text>`;
    }

    // ── energiaksen i midten ──
    g += `<line x1="${P(x0)}" y1="${P(h - 6)}" x2="${P(x0)}" y2="${P(yTop - 6)}" style="stroke:var(--border-strong);stroke-width:1"/>`;
    g += `<path d="M${P(x0)} ${P(yTop - 12)}L${P(x0 - 4)} ${P(yTop - 4)}L${P(x0 + 4)} ${P(yTop - 4)}Z" style="fill:var(--border-strong)"/>`;
    math(x0 - 8, yTop - 2, "\\varepsilon", "var(--muted)", "end");

    // ── feltpila, lengden følger feltet ──
    if (f > 0) {
      const xf = x0 + (wide ? 46 : 30);
      const yb = Y(1.12);
      const len = 12 + 38 * f;
      g += arrow(xf, yb, yb - len, "var(--muted)", 2.2);
      math(xf + 9, yb - len / 2 + 5, "\\mu_0 H", "var(--muted)");
    }

    // ── kantene √ε ──
    const curve = (side) => {
      const bot = side < 0 ? -d : d;
      let pth = "";
      const n = 90;
      for (let i = 0; i <= n; i++) {
        const e = bot + (E_MAX - bot) * (i / n) ** 2;
        pth += `${i ? "L" : "M"}${P(x0 + side * c * Math.sqrt(e - bot))} ${P(Y(e))}`;
      }
      return pth;
    };
    g += `<path d="${curve(-1)}" style="fill:none;stroke:var(--fg);stroke-width:1.8"/>`;
    g += `<path d="${curve(1)}" style="fill:none;stroke:var(--fg);stroke-width:1.8"/>`;
    math(x0 - c * Math.sqrt(0.45 + d) - 8, Y(0.45) + 4, "\\tfrac12 D(\\varepsilon)", "var(--fg)", "end");

    // ── avstanden mellom bunnene, 2μ_Bμ_0H ──
    const dpx = 2 * d * s;
    if (dpx >= 3) {
      const yHi = Y(d);
      const yLo = Y(-d);
      const xa = x0 + 16;
      g += `<path d="M${P(x0)} ${P(yHi)}H${P(xa + 7)}M${P(x0)} ${P(yLo)}H${P(xa + 7)}" style="fill:none;stroke:var(--border-strong);stroke-width:1;stroke-dasharray:2 2"/>`;
      if (dpx >= 16) {
        g += `<path d="M${P(xa)} ${P(yHi + 1)}V${P(yLo - 1)}" style="fill:none;stroke:var(--fg);stroke-width:1.3"/>`;
        g += `<path d="M${P(xa)} ${P(yHi + 0.5)}l-3.5 7h7Z M${P(xa)} ${P(yLo - 0.5)}l-3.5 -7h7Z" style="fill:var(--fg)"/>`;
      } else {
        // for kort til pilspisser: en strek mellom de to bunnlinjene, som ikke stikker inn i båndet over
        g += `<path d="M${P(xa)} ${P(yHi)}V${P(yLo)}" style="fill:none;stroke:var(--fg);stroke-width:1.6"/>`;
      }
      // midt på pila, men aldri høyere enn 17 px under bunnen til høyre, så navnet går klar av prikkene der
      math(xa + 8, Math.max((yHi + yLo) / 2, yHi + 17) + 4, "2\\mu_B\\mu_0 H", "var(--fg)");
    }

    // ── prikkene ──
    g += `<g id="sb-dots">${dotsSvg()}</g>`;

    // ── ε_F, stiplet over begge halvdelene ──
    const yF = Y(fermi(d));
    g += `<line x1="4" y1="${P(yF)}" x2="${P(w - 4)}" y2="${P(yF)}" style="stroke:var(--fg);stroke-width:1.2;stroke-dasharray:5 4"/>`;
    math(w - 4, yF - 7, "\\varepsilon_F", "var(--fg)", "end");

    stage.innerHTML =
      `<svg width="100%" height="100%" viewBox="0 0 ${P(w)} ${P(h)}" role="img" aria-label="${ariaText()}" ` +
      `style="display:block;user-select:none;-webkit-user-select:none">${g}</svg>`;
  }

  // ── animasjonen, bare mens prikker er på vei ──
  let raf = 0;
  let last = 0;
  function frame(now) {
    raf = 0;
    if (signal.aborted) return;
    const dt = Math.max(0, Math.min(0.05, (now - last) / 1000 || 0));
    last = now;
    for (let j = 1; j <= M; j++) {
      if (p[j] === t[j]) continue;
      if (wait[j] > 0) {
        wait[j] -= dt;
        continue;
      }
      p[j] = t[j] ? Math.min(1, p[j] + dt / FLIGHT) : Math.max(0, p[j] - dt / FLIGHT);
    }
    const gd = stage.querySelector("#sb-dots");
    if (gd) gd.innerHTML = dotsSvg();
    if (moving() && visible) raf = requestAnimationFrame(frame);
    else if (moving()) {
      for (let j = 1; j <= M; j++) p[j] = t[j];
      if (gd) gd.innerHTML = dotsSvg();
    }
  }
  function start() {
    if (raf || !visible || !moving()) return;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  }
  const io = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) start();
    else if (moving()) {
      for (let j = 1; j <= M; j++) p[j] = t[j];
      render();
    }
  }, { threshold: 0 });
  io.observe(stage);
  signal.addEventListener("abort", () => {
    io.disconnect();
    if (raf) cancelAnimationFrame(raf);
  }, { once: true });

  // startfeltet står i likevekt fra første bilde
  retarget(true);
  onResize(render);
  render();
}
