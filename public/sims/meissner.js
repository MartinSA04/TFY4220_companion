/**
 * Perfekt leder og superleder, for TFY4220, modulen «Superledning».
 *
 * Modellen: to lange sylindere med radius R sett fra enden, side om side: en perfekt leder (ρ = 0 under T_c,
 * ellers vanlig metall) og en superleder. Et jevnt ytre felt B_a peker opp langs siden. Magnetostatikk i to
 * dimensjoner med en strømfunksjon ψ der feltlinjene er kurvene med konstant ψ, og B = (−∂ψ/∂y, ∂ψ/∂x) med y
 * opp. Inni en sylinder er feltet jevnt, B_inne opp, og ψ = B_inne·x. Utenfor er
 * ψ = cos θ·[B_a r + (B_inne − B_a)R²/r] (θ fra x-aksen): det jevne feltet pluss feltet fra en linjedipol. Dette
 * er eksakt: ψ er kontinuerlig ved r = R, så normalkomponenten av B er det, og hoppet i tangentialkomponenten
 * er overflatestrømmen K ∝ (B_a − B_inne) cos θ, ut av siden (⊙) der den er positiv og inn i siden (⊗) der den
 * er negativ. B_inne = 0 gir linjer som bøyer seg rundt sylinderen; B_a = 0 med B_inne ≠ 0 gir de lukkede
 * løkkene til et fanget felt, som rundt en stavmagnet.
 *
 * Feltlinjene er ψ = (k + ½)·Δψ for heltall k, med Δψ = 22 px·B₀ og R = 72 px på PC, så linjene langt unna
 * ligger 22 px fra hverandre når feltet er på (B_a = B₀), og seks linjer går gjennom en prøve der feltet er
 * inne. Den halve forskyvningen holder linjen ψ = 0 ute av tegningen: for
 * superlederen er den sylinderens egen kant og hele det indre. Linjene for ψ > 0 spores fra der de krysser
 * x-aksen (alle gjør det, siden ψ er speilsymmetrisk om aksen), langs B med steg på 3 px, og hvert punkt
 * projiseres tilbake på sin ψ; linjene for ψ < 0 er speilbildene. Hvert panel tegner bare sin egen sylinder
 * (prøvene ligger langt fra hverandre); feltet fra den ene påvirker ikke den andre.
 *
 * Reglene: over T_c er begge vanlige metaller (χ ≈ 0 ses bort fra), og B_inne = B_a. Under T_c holder den
 * perfekte lederen B_inne fast på verdien den hadde da den ble kjølt, uansett hva B_a gjør etterpå;
 * superlederen har B_inne = 0 (det ytre feltet er svakere enn det kritiske feltet). Varmes en prøve over T_c,
 * blir B_inne = B_a igjen. Hver endring glir over 0,6 s: B_a og hver B_inne interpoleres lineært (ψ er lineær i
 * dem), så leseren ser feltet bli skjøvet ut når superlederen kjøles i feltet. Med redusert bevegelse hopper
 * den. Kjøles den perfekte lederen midt i en endring, holder den feltet den har akkurat da.
 *
 * Strømmen i overflaten tegnes som fiolette ⊙/⊗ like innenfor kanten, i tolv vinkler (seks på hver side,
 * ingen øverst og nederst der cos θ = 0), med dekkevne |(B_a − B_inne) cos θ / B₀|^0,75. Vinklene er valgt ut fra
 * ±14°, ±42° og ±70° og flyttet så korden til et fanget felt inni sylinderen ikke går gjennom noen av dem (med
 * R = 72 px blir de ±12°, ±43,5° og ±70°); ved 0° står pilene inni sylinderen. Pilene
 * på linjene peker langs B: der linjene krysser to høyder over og under sylinderen, der de krysser midtlinjen
 * inni sylinderen, og på løkker som ikke når de høydene også der de krysser midtlinjen utenfor.
 *
 * Ikke i skala: en virkelig skjermingsstrøm går i et lag med tykkelse λ ≈ 50 nm, og prøvene er langt fra
 * hverandre.
 *
 * Laget for PC: fra 600 px bredde står prøvene side om side, hver midt i sin halvdel av scenen, i høyden fra
 * <Simulation height> (400), og kontrollene ligger på én rad. Smalere scener stabler dem, den perfekte lederen
 * først, og setter scenen til STACK_H. Der skaleres R og Δψ ned sammen (R = 62 px på en 293 px bred scene), så
 * mønsteret er det samme og løkkene får plass i bredden.
 *
 * Kontrakt: default-eksporter init(api), api = { stage, controls, getSize, onResize, signal, mathLabels, tex }.
 */
import { choiceRow } from "./_controls.js";

const WIDE = 600;
const STACK_H = 640;
const R_PC = 72; // px, radien på PC
const DPSI_PC = 22; // px·B₀: linjeavstanden langt unna når feltet er på, på PC
const STEP = 3; // px langs linjen
const MAX_STEPS = 2500;
const ANIM = 0.6; // s

const HALO = "paint-order:stroke;stroke:var(--canvas-bg);stroke-width:4px;stroke-linejoin:round";
const P = (x) => x.toFixed(1);
const TXT = (fill = "var(--fg)") => `font-family:var(--font-mono);font-size:var(--text-xs);fill:${fill};${HALO}`;
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

/**
 * Feltet fra én sylinder med radius R (y opp, origo i sentrum). `at(x, y)` gir ψ og legger ∇ψ i f.gx, f.gy, uten
 * å lage nye objekter (sporingen kaller den titusenvis av ganger per bilde); B = (−∂ψ/∂y, ∂ψ/∂x).
 */
function makeField(Ba, Bi, R) {
  const R2 = R * R;
  const DR2 = (Bi - Ba) * R2;
  const f = {
    gx: 0,
    gy: 0,
    at(x, y) {
      const r2 = x * x + y * y;
      if (r2 < R2) {
        f.gx = Bi;
        f.gy = 0;
        return Bi * x;
      }
      const q = DR2 / r2;
      const q2 = (2 * q) / r2;
      f.gx = Ba + q - q2 * x * x;
      f.gy = -q2 * x * y;
      return x * (Ba + q);
    },
    /** B i punktet som [Bx, By]. */
    B(x, y) {
      f.at(x, y);
      return [-f.gy, f.gx];
    },
  };
  return f;
}

/**
 * Feltlinjene ψ = (k + ½)Δψ for én sylinder, i fysiske koordinater (px, y opp). Gir for hver linje punktene som
 * en flat liste [x0, y0, x1, y1, …], om den er lukket, og x der den krysser x-aksen. Sporer bare ψ > 0 (de
 * krysser x-aksen for x > 0); kalleren speiler dem.
 */
function traceLines(f, box, DPSI) {
  const { x0, x1, y0, y1 } = box; // utvidet boks i fysiske koordinater
  const lines = [];
  // ψ(x, 0) ≥ 0 for x > 0 når B_a, B_inne ≥ 0. Finn alle kryssinger av nivåene langs aksen.
  const seeds = [];
  let pPrev = f.at(0, 0);
  for (let x = 1; x <= x1; x += 1) {
    const p = f.at(x, 0);
    const lo = Math.min(p, pPrev);
    const hi = Math.max(p, pPrev);
    if (hi > lo) {
      for (let k = Math.max(0, Math.ceil(lo / DPSI - 0.5)); (k + 0.5) * DPSI <= hi; k++) {
        const c = (k + 0.5) * DPSI;
        if (c <= lo) continue;
        seeds.push({ c, x: x - 1 + (c - pPrev) / (p - pPrev) });
      }
    }
    pPrev = p;
  }
  const done = new Map(); // c → x der linjene som alt er sporet krysser aksen
  for (const { c, x: sx } of seeds) {
    const seen = done.get(c) || [];
    if (seen.some((xx) => Math.abs(xx - sx) < 2)) continue;
    const crossings = [sx];
    let closed = false;
    const halves = [];
    for (const sgn of [1, -1]) {
      const arr = [];
      let px = sx;
      let py = 0;
      let ux = 0; // forrige retning
      let uy = 0;
      for (let i = 0; i < MAX_STEPS; i++) {
        // retningen her (langs B, eller mot B for sgn = −1)
        f.at(px, py);
        let bx = -f.gy;
        let by = f.gx;
        let m = Math.sqrt(bx * bx + by * by);
        let d1x;
        let d1y;
        if (m > 1e-12) {
          d1x = (sgn * bx) / m;
          d1y = (sgn * by) / m;
          if (i > 0 && d1x * ux + d1y * uy < -0.5) {
            d1x = ux; // ikke snu ved et sadelpunkt
            d1y = uy;
          }
        } else if (i > 0) {
          d1x = ux;
          d1y = uy;
        } else break;
        // midtpunktet
        f.at(px + 0.5 * STEP * d1x, py + 0.5 * STEP * d1y);
        bx = -f.gy;
        by = f.gx;
        m = Math.sqrt(bx * bx + by * by);
        let d2x = d1x;
        let d2y = d1y;
        if (m > 1e-12 && (sgn * bx * d1x + sgn * by * d1y) / m > -0.5) {
          d2x = (sgn * bx) / m;
          d2y = (sgn * by) / m;
        }
        let qx = px + STEP * d2x;
        let qy = py + STEP * d2y;
        // tilbake på nivået c
        const ps = f.at(qx, qy);
        const g2 = f.gx * f.gx + f.gy * f.gy;
        if (g2 > 1e-12) {
          const e = (ps - c) / g2;
          let dx = -e * f.gx;
          let dy = -e * f.gy;
          const dl = Math.sqrt(dx * dx + dy * dy);
          if (dl > STEP) {
            dx *= STEP / dl;
            dy *= STEP / dl;
          }
          qx += dx;
          qy += dy;
        }
        if ((py > 0 && qy < 0) || (py < 0 && qy > 0)) crossings.push(px + ((qx - px) * -py) / (qy - py));
        ux = (qx - px) / STEP;
        uy = (qy - py) / STEP;
        arr.push(qx, qy);
        px = qx;
        py = qy;
        if (i > 10 && (px - sx) * (px - sx) + py * py < 1.44 * STEP * STEP) {
          closed = true;
          break;
        }
        if (px < x0 || px > x1 || py < y0 || py > y1) break;
      }
      halves.push(arr);
      if (closed) break;
    }
    let pts;
    if (closed) pts = [sx, 0, ...halves[0]];
    else {
      const back = halves[1] || [];
      pts = [];
      for (let j = back.length - 2; j >= 0; j -= 2) pts.push(back[j], back[j + 1]);
      pts.push(sx, 0, ...halves[0]);
    }
    // samme kryssing kan være registrert både fra frøet og fra sporet som lukker løkken
    const xs = [];
    for (const xx of crossings) if (!xs.some((y) => Math.abs(y - xx) < 2)) xs.push(xx);
    lines.push({ c, pts, closed, crossings: xs });
    done.set(c, seen.concat(crossings));
  }
  return lines;
}

/**
 * Vinklene (radianer, høyre side, −π/2 … π/2) for strømmerkene: nærmest ±14°, ±42°, ±70°, men ikke der en korde
 * fra et fanget felt (x = (k + ½)Δψ/B₀ inni sylinderen) går gjennom merket. Ingen ved 0°, der pilene inni står.
 */
function markAngles(R, rho, rm, DPSI) {
  const chords = [];
  for (let k = 0; (k + 0.5) * DPSI < R; k++) chords.push((k + 0.5) * DPSI);
  const free = (deg) => {
    const x = rho * Math.cos((deg * Math.PI) / 180);
    return chords.every((xc) => Math.abs(x - xc) >= rm + 2.5);
  };
  const chosen = [];
  const minSep = (((2 * rm + 5) / rho) * 180) / Math.PI;
  for (const want of [14, 42, 70]) {
    let best = null;
    for (let d = 0; d <= 30 && best === null; d += 0.5) {
      for (const deg of [want - d, want + d]) {
        if (deg < 4 || deg > 74) continue;
        if (!free(deg)) continue;
        if (chosen.some((a) => Math.abs(a - deg) < minSep)) continue;
        best = deg;
        break;
      }
    }
    if (best !== null) chosen.push(best);
  }
  const out = [];
  for (const deg of chosen) out.push((deg * Math.PI) / 180, (-deg * Math.PI) / 180);
  return out;
}

const ANGLES = markAngles(R_PC, R_PC - 7.5, 5.5, DPSI_PC);

export const usesMath = true;

export default function init({ stage, controls, getSize, onResize, signal, mathLabels, tex }) {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const uid = Math.random().toString(36).slice(2, 8);

  // Tilstanden: temperaturen og feltet som valgt, og målverdiene for B_a og B_inne (enheter av B₀).
  const state = { cold: false, on: false };
  const target = { Ba: 0, pc: 0, sc: 0 };
  const shown = { Ba: 0, pc: 0, sc: 0 };
  let from = { ...shown };
  let t0 = 0;
  let raf = 0;

  /** Nye målverdier fra reglene; den perfekte lederen holder det den har når den kjøles. */
  function retarget(coolingNow) {
    target.Ba = state.on ? 1 : 0;
    if (!state.cold) {
      target.pc = target.Ba;
      target.sc = target.Ba;
    } else {
      if (coolingNow) target.pc = shown.pc;
      target.sc = 0;
    }
  }

  function animate() {
    from = { ...shown };
    if (reduceMotion) {
      Object.assign(shown, target);
      drawDynamic();
      return;
    }
    t0 = performance.now();
    if (!raf) raf = requestAnimationFrame(frame);
  }
  function frame(now) {
    raf = 0;
    if (signal.aborted) return;
    const u = Math.min(1, Math.max(0, (now - t0) / 1000 / ANIM));
    const e = ease(u);
    for (const k of ["Ba", "pc", "sc"]) shown[k] = from[k] + (target[k] - from[k]) * e;
    drawDynamic();
    if (u < 1) raf = requestAnimationFrame(frame);
  }
  signal.addEventListener("abort", () => raf && cancelAnimationFrame(raf), { once: true });

  // ── kontroller ──
  const tRow = choiceRow({
    ariaLabel: "Temperatur",
    label: "Temperatur",
    items: [
      { value: "warm", label: "T > Tc", html: tex("T > T_c") },
      { value: "cold", label: "T < Tc", html: tex("T < T_c") },
    ],
    onPick: (v) => {
      const cold = v === "cold";
      if (cold === state.cold) return;
      state.cold = cold;
      tRow.sync(v);
      retarget(cold);
      render();
      animate();
    },
    signal,
  });
  const fRow = choiceRow({
    ariaLabel: "Ytre felt",
    labelHtml: `Ytre felt ${tex("B_a")}`,
    items: [
      { value: "off", label: "Av" },
      { value: "on", label: "På" },
    ],
    onPick: (v) => {
      const on = v === "on";
      if (on === state.on) return;
      state.on = on;
      fRow.sync(v);
      retarget(false);
      render();
      animate();
    },
    signal,
  });
  // choiceRow tar en hel rad; på en bred scene deler de raden med knappen.
  tRow.el.style.flexBasis = "auto";
  fRow.el.style.flexBasis = "auto";
  const resetBtn = document.createElement("button");
  resetBtn.type = "button";
  resetBtn.className = "sim-btn";
  resetBtn.textContent = "Start på nytt";
  resetBtn.addEventListener("click", () => {
    state.cold = false;
    state.on = false;
    syncRows();
    retarget(false);
    render();
    animate();
  }, { signal });
  function syncRows() {
    tRow.sync(state.cold ? "cold" : "warm");
    fRow.sync(state.on ? "on" : "off");
  }
  syncRows();
  controls.append(tRow.el, fRow.el, resetBtn);

  // ── tegningen ──
  let geo = null;
  let dynEls = [];
  let svgEl = null;

  function layout(w, h, wide) {
    if (wide) {
      const pw = w / 2;
      const R = R_PC;
      const cy = h / 2 + 6;
      return {
        R,
        dpsi: DPSI_PC,
        rm: 5.5,
        head: 8,
        panels: [0, 1].map((i) => ({ x0: i * pw, y0: 0, pw, ph: h, cx: i * pw + pw / 2, cy })),
        divider: `M${P(pw)} 10V${P(h - 10)}`,
      };
    }
    const ph = h / 2;
    // Hele mønsteret skaleres ned med R (også Δψ), så de lukkede løkkene til et fanget felt får plass i bredden.
    const R = Math.min(R_PC, Math.round((w / 2 - 10) / 2.2));
    return {
      R,
      dpsi: (DPSI_PC * R) / R_PC,
      rm: 5,
      head: 7,
      panels: [0, 1].map((i) => ({ x0: 0, y0: i * ph, pw: w, ph, cx: w / 2, cy: i * ph + ph / 2 + 6 })),
      divider: `M10 ${P(ph)}H${P(w - 10)}`,
    };
  }

  const KINDS = ["pc", "sc"];
  const NAMES = { pc: "Perfekt leder", sc: "Superleder" };

  function render() {
    const { w, h: hDesk } = getSize();
    const wide = w >= WIDE;
    const h = wide ? hDesk : STACK_H;
    if (stage.style.height !== `${h}px`) stage.style.height = stage.style.minHeight = `${h}px`;
    if (w < 200 || h < 300) return;
    const L = layout(w, h, wide);
    // Merkene står på samme vinkler i begge oppsettene; radien skaleres med R.
    const rho = ((R_PC - 7.5) * L.R) / R_PC;
    geo = { ...L, w, h, rho, angles: ANGLES };
    mathLabels.clear();

    let g = "";
    g += `<defs>`;
    L.panels.forEach((p, i) => {
      g += `<clipPath id="ms-clip-${uid}-${i}"><rect x="${P(p.x0)}" y="${P(p.y0)}" width="${P(p.pw)}" height="${P(p.ph)}"/></clipPath>`;
    });
    g += `</defs>`;
    g += `<path d="${L.divider}" style="fill:none;stroke:var(--border);stroke-width:1"/>`;
    L.panels.forEach((p, i) => {
      const kind = KINDS[i];
      const sup = state.cold;
      const fill = sup
        ? "fill:var(--accent);fill-opacity:0.16"
        : "fill:var(--bg-elevated)";
      g += `<circle cx="${P(p.cx)}" cy="${P(p.cy)}" r="${L.R}" style="${fill};stroke:none"/>`;
      // linjene (klippet til panelet), så kanten, så strømmerkene
      g += `<g class="ms-lines" clip-path="url(#ms-clip-${uid}-${i})"></g>`;
      g += `<circle cx="${P(p.cx)}" cy="${P(p.cy)}" r="${L.R}" style="fill:none;stroke:var(--border-strong);stroke-width:1.4"/>`;
      g += `<g class="ms-cur"></g>`;
      // navnet over, tilstanden under
      g += `<text x="${P(p.cx)}" y="${P(p.y0 + 22)}" text-anchor="middle" style="${TXT()}">${NAMES[kind]}</text>`;
      const yState = p.cy + L.R + 21;
      if (!sup) g += `<text x="${P(p.cx)}" y="${P(yState)}" text-anchor="middle" style="${TXT("var(--muted)")}">normal</text>`;
      else if (kind === "sc") g += `<text x="${P(p.cx)}" y="${P(yState)}" text-anchor="middle" style="${TXT("var(--muted)")}">superledende</text>`;
      else mathLabels.add(p.cx, yState - 4, "\\rho = 0", { color: "var(--muted)", anchor: "middle", size: 13, halo: true });
    });
    // B_a ved de fjerne linjene i det første panelet, mellom to linjer nær venstre kant
    if (state.on) {
      const p = L.panels[0];
      const half = p.pw / 2;
      const k = Math.floor((half - 16) / L.dpsi);
      const yA = arrowHeight(p, L.R);
      mathLabels.add(p.cx - k * L.dpsi, p.cy - yA + 17, "B_a", { color: "var(--fg)", anchor: "middle", size: 13, halo: true });
    }

    stage.innerHTML =
      `<svg width="100%" height="100%" viewBox="0 0 ${P(w)} ${P(h)}" role="img" ` +
      `style="display:block;user-select:none;-webkit-user-select:none">${g}</svg>`;
    svgEl = stage.querySelector("svg");
    const lineGs = [...stage.querySelectorAll("g.ms-lines")];
    const curGs = [...stage.querySelectorAll("g.ms-cur")];
    dynEls = KINDS.map((_, i) => ({ lines: lineGs[i], cur: curGs[i] }));
    svgEl.setAttribute("aria-label", ariaText());
    drawDynamic();
  }

  /** Høyden over og under sentrum der pilene på linjene står. */
  function arrowHeight(p, R) {
    return R + 0.52 * (p.ph / 2 - 6 - R);
  }

  function arrowPath(X, Y, dx, dy, head) {
    // (dx, dy) er enhetsvektoren langs B på skjermen
    const hw = head * 0.48;
    const tx = X + dx * head * 0.5;
    const ty = Y + dy * head * 0.5;
    const bx = X - dx * head * 0.5;
    const by = Y - dy * head * 0.5;
    return `M${P(tx)} ${P(ty)}L${P(bx - dy * hw)} ${P(by + dx * hw)}L${P(bx + dy * hw)} ${P(by - dx * hw)}Z`;
  }

  function drawDynamic() {
    if (!geo || !dynEls.length) return;
    const { R, panels, head, rho, rm, angles, dpsi } = geo;
    KINDS.forEach((kind, i) => {
      const p = panels[i];
      const Ba = shown.Ba;
      const Bi = shown[kind];
      const f = makeField(Ba, Bi, R);
      const half = p.pw / 2;
      const top = p.cy - p.y0; // fra sentrum til toppen av panelet
      const bot = p.y0 + p.ph - p.cy;
      const box = { x0: -half - R - 30, x1: half + R + 30, y0: -bot - 6, y1: top + 6 };
      const lines = Ba > 1e-4 || Bi > 1e-4 ? traceLines(f, box, dpsi) : [];
      const yA = arrowHeight(p, R);
      let dLines = "";
      let dArrows = "";
      const inPanel = (x, y) => x > -half + 6 && x < half - 6 && y < top - 6 && y > -bot + 6;
      const arrowAt = (x, y) => {
        if (!inPanel(x, y)) return;
        const [bx, by] = f.B(x, y);
        const m = Math.hypot(bx, by);
        if (m < 1e-9) return;
        dArrows += arrowPath(p.cx + x, p.cy - y, bx / m, -by / m, head);
      };
      for (const ln of lines) {
        for (const s of [1, -1]) {
          // s = −1: speilbildet x → −x, nivået −c
          const q = ln.pts;
          let d = `M${P(p.cx + s * q[0])} ${P(p.cy - q[1])}`;
          for (let j = 2; j < q.length; j += 2) d += `L${P(p.cx + s * q[j])} ${P(p.cy - q[j + 1])}`;
          if (ln.closed) d += "Z";
          dLines += d;
          // piler: ved y = ±yA, ved midtlinjen inni sylinderen, og ved midtlinjen utenfor på små løkker
          let hitA = false;
          const pts = ln.closed ? [...ln.pts, ln.pts[0], ln.pts[1]] : ln.pts;
          for (let j = 2; j < pts.length; j += 2) {
            const ax = pts[j - 2];
            const ay = pts[j - 1];
            const bx2 = pts[j];
            const by2 = pts[j + 1];
            for (const yy of [yA, -yA]) {
              if ((ay - yy) * (by2 - yy) < 0) {
                const xx = ax + ((bx2 - ax) * (yy - ay)) / (by2 - ay);
                arrowAt(s * xx, yy);
                if (inPanel(s * xx, yy)) hitA = true;
              }
            }
          }
          for (const xc of ln.crossings) {
            if (Math.abs(xc) < R - 1) arrowAt(s * xc, 0);
          }
          if (ln.closed && !hitA) for (const xc of ln.crossings) if (Math.abs(xc) > R + 1) arrowAt(s * xc, 0);
        }
      }
      let gl = "";
      if (dLines) gl += `<path d="${dLines}" style="fill:none;stroke:var(--orange);stroke-width:1.6;stroke-linejoin:round"/>`;
      if (dArrows) gl += `<path d="${dArrows}" style="fill:var(--orange);stroke:var(--orange);stroke-width:0.8;stroke-linejoin:round"/>`;
      dynEls[i].lines.innerHTML = gl;

      // strømmerkene: K ∝ (B_a − B_inne) cos θ, ut av siden (⊙) der den er positiv
      const dB = Ba - Bi;
      let gc = "";
      for (const a0 of angles) {
        for (const a of [a0, Math.PI - a0]) {
          const k = dB * Math.cos(a);
          if (Math.abs(k) < 0.06) continue;
          const op = Math.min(1, Math.abs(k)) ** 0.75; // svakere strøm, svakere merke; de svakeste skal synes i mørk modus

          const X = p.cx + rho * Math.cos(a);
          const Y = p.cy - rho * Math.sin(a);
          gc += `<g style="opacity:${op.toFixed(3)}">`;
          gc += `<circle cx="${P(X)}" cy="${P(Y)}" r="${rm}" style="fill:var(--canvas-bg);stroke:var(--violet);stroke-width:1.6"/>`;
          if (k > 0) gc += `<circle cx="${P(X)}" cy="${P(Y)}" r="${(rm * 0.3).toFixed(2)}" style="fill:var(--violet)"/>`;
          else {
            const q = rm * 0.62;
            gc += `<path d="M${P(X - q)} ${P(Y - q)}L${P(X + q)} ${P(Y + q)}M${P(X - q)} ${P(Y + q)}L${P(X + q)} ${P(Y - q)}" style="stroke:var(--violet);stroke-width:1.4;stroke-linecap:round"/>`;
          }
          gc += `</g>`;
        }
      }
      dynEls[i].cur.innerHTML = gc;
    });
  }

  function ariaText() {
    const on = state.on;
    const s1 = on ? "Det ytre feltet B_a er på og peker opp." : "Det ytre feltet er av.";
    let pc;
    let sc;
    if (!state.cold) {
      pc = on ? "Begge prøvene er over T_c og vanlige metaller, og feltlinjene går rett gjennom begge." : "Begge prøvene er over T_c og vanlige metaller, og det er ikke noe felt.";
      return `${s1} ${pc}`;
    }
    const trapped = target.pc > 0.01;
    if (!trapped) pc = on ? "Den perfekte lederen har ρ = 0 og skyver feltet ut, så linjene bøyer seg rundt den" : "Den perfekte lederen har ρ = 0 og ikke noe felt inni seg";
    else if (on && target.pc >= target.Ba - 0.01) pc = "Den perfekte lederen har ρ = 0 og beholder feltet inni seg, så linjene går rett gjennom den";
    else if (!on) pc = "Den perfekte lederen har ρ = 0 og holder fortsatt på feltet inni seg, og linjene lukker seg utenfor den som rundt en stavmagnet";
    else pc = "Den perfekte lederen har ρ = 0 og holder på en del av feltet inni seg";
    sc = on ? "superlederen har ikke noe felt inni seg, og linjene bøyer seg rundt den." : "superlederen har ikke noe felt noe sted.";
    return `${s1} ${pc}; ${sc}`;
  }

  onResize(render);
  render();
}
