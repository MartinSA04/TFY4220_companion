/**
 * Hunds regler i 4f-skallet, for TFY4220, modulen «Diamagnetisme og paramagnetisme».
 *
 * Modellen (Kittel kap. 11): 4f-skallet har l = 3, altså sju baner m_l = −3, …, 3, tegnet som sju bokser
 * fra venstre mot høyre. Elektronene fylles i fast rekkefølge etter regel 1 og 2: elektron 1 til 7 går med
 * spinnet opp inn i m_l = 3, 2, 1, 0, −1, −2, −3, og elektron 8 til 14 går med spinnet ned i samme
 * rekkefølge. Da er
 *   S = Σ m_s = (n↑ − n↓)/2,  L = Σ m_l (aldri negativ med denne rekkefølgen),
 *   J = |L − S| under halvfullt, L + S over halvfullt og S ved halvfullt (der er L = 0),   (regel 3)
 *   g = [3J(J+1) + S(S+1) − L(L+1)] / 2J(J+1),  p = g√(J(J+1)).
 * Alt regnes ut av fyllingen; ingen tabell er skrevet inn. Med J = 0 (n = 0, 6 og 14) er g ikke definert, og
 * da står bare J = 0 og p = 0, med ordet «tomt skall» eller «fullt skall» ved n = 0 og 14. Med to desimaler gir
 * utregningen Kittels tabell 11.1 (p beregnet), bortsett fra siste siffer for Sm³⁺ (0,85 mot 0,84), Dy³⁺ (10,65
 * mot 10,63), Er³⁺ (9,58 mot 9,59) og Tm³⁺ (7,56 mot 7,57). Ionet er det treverdige sjeldne jordartsionet med
 * n elektroner i 4f, fra La³⁺ (n = 0) til Lu³⁺ (n = 14).
 *
 * Til venstre (øverst på smal scene) boksene med pilene, m_l under hver boks og resultatene S, L, J, g og p
 * som linjer under. Til høyre (nederst) p mot n for hele rekken, med det valgte ionet som et stort punkt.
 *
 * Laget for PC: fra 600 px bredde står boksene og grafen side om side i høyden fra <Simulation height>.
 * Smalere scener stabler dem og setter scenen til STACK_H; under omtrent 280 px får ordet bak J-linjen en egen
 * linje, og scenen blir NOTE_DY høyere.
 *
 * Kontrakt: default-eksporter init(api), api = { stage, controls, getSize, onResize, signal, mathLabels }.
 */

const ION = ["La", "Ce", "Pr", "Nd", "Pm", "Sm", "Eu", "Gd", "Tb", "Dy", "Ho", "Er", "Tm", "Yb", "Lu"];
const N_MAX = 14;
const P_MAX = 11; // toppen av p-aksen
const WIDE = 600;
const STACK_H = 600;
const NOTE_DY = 20; // en egen linje for ordet bak J-linjen på de smaleste scenene
const J_WIDEST = "J = \\lvert L - S\\rvert = \\tfrac{9}{2}";

const HALO = "paint-order:stroke;stroke:var(--canvas-bg);stroke-width:4px;stroke-linejoin:round";
const P = (x) => x.toFixed(1);
const TXT = (fill = "var(--fg)") => `font-family:var(--font-mono);font-size:var(--text-xs);fill:${fill};${HALO}`;
const gcd = (a, b) => (b === 0 ? Math.abs(a) : gcd(b, a % b));
/** Et tall gitt som det dobbelte (2S, 2J), i TeX: 3 eller \tfrac{9}{2}. */
const half = (x2) => (x2 % 2 === 0 ? String(x2 / 2) : `\\tfrac{${x2}}{2}`);
/** Desimalkomma i TeX. */
const dec = (x, d) => x.toFixed(d).replace(".", "{,}");
const ionTex = (n) => `\\mathrm{${ION[n]}}^{3+}`;

/** Fyllingen og tallene for n elektroner i 4f. */
function hund(n) {
  const up = Math.min(n, 7);
  const dn = Math.max(0, n - 7);
  let sumMl = 0;
  for (let i = 0; i < up; i++) sumMl += 3 - i;
  for (let i = 0; i < dn; i++) sumMl += 3 - i;
  const S2 = up - dn; // 2S
  const L = Math.abs(sumMl);
  const J2 = n < 7 ? Math.abs(2 * L - S2) : n > 7 ? 2 * L + S2 : S2; // 2J
  let g = null;
  let gNum = 0;
  let gDen = 1;
  if (J2 > 0) {
    // g med J = J2/2 og S = S2/2, ganget opp med 4 over og under brøkstreken
    gNum = 3 * J2 * (J2 + 2) + S2 * (S2 + 2) - 4 * L * (L + 1);
    gDen = 2 * J2 * (J2 + 2);
    const d = gcd(gNum, gDen);
    gNum /= d;
    gDen /= d;
    g = gNum / gDen;
  }
  const J = J2 / 2;
  const p = g === null ? 0 : g * Math.sqrt(J * (J + 1));
  return { n, up, dn, S2, L, J2, g, gNum, gDen, p };
}
const SERIES = Array.from({ length: N_MAX + 1 }, (_, n) => hund(n));

let measureCtx = null;
/** Bredden av ord i SVG-teksten (--font-mono i --text-xs), målt med et lerret. */
function wordWidth(t) {
  const cs = getComputedStyle(document.documentElement);
  measureCtx ??= document.createElement("canvas").getContext("2d");
  measureCtx.font = `${0.72 * (parseFloat(cs.fontSize) || 16)}px ${cs.getPropertyValue("--font-mono").trim() || "monospace"}`;
  return measureCtx.measureText(t).width;
}

export const usesMath = true;

export default function init({ stage, controls, getSize, onResize, signal, mathLabels }) {
  const state = { n: 3 };

  // ── kontroller ──
  const label = document.createElement("label");
  // tekst og verdi i ett spenn, så «Antall 4f-elektroner 3» står på én linje over glideren
  const head = document.createElement("span");
  head.append("Antall 4f-elektroner ");
  const out = document.createElement("output");
  head.append(out);
  const input = document.createElement("input");
  input.type = "range";
  input.min = "0";
  input.max = String(N_MAX);
  input.step = "1";
  input.value = String(state.n);
  input.setAttribute("aria-label", "Antall elektroner i 4f-skallet");
  label.append(head, input);
  controls.append(label);
  const sync = () => (out.textContent = String(state.n));
  sync();
  input.addEventListener("input", () => {
    state.n = Number(input.value);
    sync();
    render();
  }, { signal });

  function render() {
    const { w, h: hDesk } = getSize();
    const wide = w >= WIDE;
    // Den lengste J-linjen med ordet bak; får den ikke plass (scener under omtrent 280 px), står ordet
    // på en egen linje under J-linjen, og scenen blir NOTE_DY høyere.
    const noteBelow = !wide && 12 + mathLabels.width(J_WIDEST, 14) + 12 + wordWidth("mindre enn halvfullt") > w - 6;
    const h = wide ? hDesk : STACK_H + (noteBelow ? NOTE_DY : 0);
    if (stage.style.height !== `${h}px`) stage.style.height = stage.style.minHeight = `${h}px`;
    if (w < 200 || h < 300) return;
    const st = SERIES[state.n];
    let g = "";
    mathLabels.clear();
    // KaTeX-etikett med midten i y.
    const math = (x, y, src, { color = "var(--fg)", anchor = "start", size = 14 } = {}) =>
      mathLabels.add(x, y, src, { color, anchor, size, halo: true });

    // ── oppsett ──
    let bx0, bw, bTop, bh, hy, mly, rx, ry0, rdy, rs, hs, gx0, gx1, gTop, gBot;
    if (wide) {
      const split = Math.round(w * 0.54);
      bw = Math.min(54, Math.floor((split - 64) / 7));
      bx0 = 46;
      hy = 26;
      hs = 18;
      bTop = 50;
      bh = 66;
      mly = bTop + bh + 17;
      rx = bx0;
      ry0 = mly + 46;
      rdy = 34;
      rs = 16;
      gx0 = split + 44;
      gx1 = w - 18;
      gTop = 34;
      gBot = h - 52;
    } else {
      bw = Math.min(48, Math.floor((w - 56) / 7));
      bx0 = Math.max(40, Math.round((w - 7 * bw) / 2) + 6);
      hy = 22;
      hs = 17;
      bTop = 42;
      bh = 56;
      mly = bTop + bh + 16;
      // «mindre enn halvfullt» bak J-linjen får bare plass når linjene begynner helt til venstre
      rx = 12;
      ry0 = mly + 38;
      rdy = 29;
      rs = 14;
      gx0 = 46;
      gx1 = w - 18;
      gTop = ry0 + 4 * rdy + 52 + (noteBelow ? NOTE_DY : 0);
      gBot = h - 50;
    }

    // ── 4f-skallet ──
    // ionet og konfigurasjonen over boksene
    const ionW = mathLabels.width(ionTex(st.n), hs);
    math(bx0, hy, ionTex(st.n), { size: hs });
    math(bx0 + ionW + 12, hy, `4f^{${st.n}}`, { size: hs - 2, color: "var(--muted)" });

    // sju bokser i én rad, m_l = −3 … 3 fra venstre
    const bx1 = bx0 + 7 * bw;
    g += `<rect x="${P(bx0)}" y="${P(bTop)}" width="${P(7 * bw)}" height="${P(bh)}" style="fill:var(--bg-elevated);stroke:var(--border-strong);stroke-width:1.3"/>`;
    for (let i = 1; i < 7; i++) {
      const x = bx0 + i * bw;
      g += `<line x1="${P(x)}" y1="${P(bTop)}" x2="${P(x)}" y2="${P(bTop + bh)}" style="stroke:var(--border-strong);stroke-width:1.3"/>`;
    }
    // m_l under hver boks
    for (let i = 0; i < 7; i++) {
      const ml = i - 3;
      math(bx0 + (i + 0.5) * bw, mly, ml < 0 ? `-${-ml}` : String(ml), { anchor: "middle", size: rs - 1, color: "var(--muted)" });
    }
    math(bx0 - 10, mly, "m_l", { anchor: "end", size: rs - 1, color: "var(--muted)" });

    // pilene: spinn opp til venstre i boksen, spinn ned til høyre
    const aLen = bh - 18;
    const hl = Math.min(10, bw * 0.2); // lengden av pilspissen
    const hw = Math.min(5.5, bw * 0.11); // halve bredden av pilspissen
    const arrow = (x, upward) => {
      const yA = bTop + (bh - aLen) / 2; // øverste ende
      const yB = yA + aLen; // nederste ende
      const tip = upward ? yA : yB;
      const tail = upward ? yB : yA;
      const base = upward ? tip + hl : tip - hl;
      g += `<path d="M${P(x)} ${P(tail)}V${P(base)}" style="fill:none;stroke:var(--accent);stroke-width:2.4;stroke-linecap:round"/>`;
      g += `<path d="M${P(x)} ${P(tip)}L${P(x - hw)} ${P(base)}L${P(x + hw)} ${P(base)}Z" style="fill:var(--accent);stroke:var(--accent);stroke-width:1;stroke-linejoin:round"/>`;
    };
    for (let k = 0; k < st.up; k++) arrow(bx0 + (6 - k + 0.36) * bw, true); // m_l = 3 − k sitter i boks 6 − k
    for (let k = 0; k < st.dn; k++) arrow(bx0 + (6 - k + 0.64) * bw, false);

    // ── resultatene ──
    const lines = [];
    lines.push(`S = \\sum m_s = ${half(st.S2)}`);
    lines.push(`L = \\sum m_l = ${st.L}`);
    let jTex;
    let note;
    if (st.n === 0) [jTex, note] = ["J = 0", "tomt skall"];
    else if (st.n === N_MAX) [jTex, note] = ["J = 0", "fullt skall"];
    else if (st.n < 7) [jTex, note] = [`J = \\lvert L - S\\rvert = ${half(st.J2)}`, "mindre enn halvfullt"];
    else if (st.n > 7) [jTex, note] = [`J = L + S = ${half(st.J2)}`, "mer enn halvfullt"];
    else [jTex, note] = [`J = S = ${half(st.J2)}`, "halvfullt"];
    lines.push(jTex);
    // Med J = 0 er g ikke definert: da står bare J = 0 og p = 0, uten tom linje imellom.
    if (st.g !== null) lines.push(`g = ${st.gDen === 1 ? st.gNum : `\\tfrac{${st.gNum}}{${st.gDen}}`}`);
    lines.push(st.g === null ? "p = 0" : `p = g\\sqrt{J(J+1)} = ${dec(st.p, 2)}`);
    const rowY = (i) => ry0 + i * rdy + (noteBelow && i > 2 ? NOTE_DY : 0);
    lines.forEach((src, i) => math(rx, rowY(i), src, { size: rs }));
    // ordet bak J-linjen, eller under den på de smaleste scenene
    const jW = mathLabels.width(jTex, rs);
    const [nx, ny] = noteBelow ? [rx + 2, rowY(2) + 24] : [rx + jW + 12, rowY(2) + 4];
    g += `<text x="${P(nx)}" y="${P(ny)}" style="${TXT("var(--muted)")}">${note}</text>`;

    // ── grafen p(n) ──
    const NX = (n) => gx0 + 8 + (n / N_MAX) * (gx1 - gx0 - 16);
    const PY = (p) => gBot - (p / P_MAX) * (gBot - gTop);
    for (let p = 2; p <= 10; p += 2) {
      const y = PY(p);
      g += `<line x1="${P(gx0)}" y1="${P(y)}" x2="${P(gx1)}" y2="${P(y)}" style="stroke:var(--border);stroke-width:1"/>`;
    }
    for (let p = 0; p <= 10; p += 2) {
      const y = PY(p);
      g += `<line x1="${P(gx0 - 4)}" y1="${P(y)}" x2="${P(gx0)}" y2="${P(y)}" style="stroke:var(--border-strong);stroke-width:1"/>`;
      g += `<text x="${P(gx0 - 7)}" y="${P(y + 4)}" text-anchor="end" style="${TXT("var(--muted)")}">${p}</text>`;
    }
    g += `<line x1="${P(gx0)}" y1="${P(gTop - 6)}" x2="${P(gx0)}" y2="${P(gBot)}" style="stroke:var(--border-strong);stroke-width:1"/>`;
    g += `<line x1="${P(gx0)}" y1="${P(gBot)}" x2="${P(gx1)}" y2="${P(gBot)}" style="stroke:var(--border-strong);stroke-width:1"/>`;
    for (let n = 0; n <= N_MAX; n++) {
      const x = NX(n);
      const major = n % 2 === 0;
      g += `<line x1="${P(x)}" y1="${P(gBot)}" x2="${P(x)}" y2="${P(gBot + (major ? 5 : 3))}" style="stroke:var(--border-strong);stroke-width:1"/>`;
      if (major) g += `<text x="${P(x)}" y="${P(gBot + 18)}" text-anchor="middle" style="${TXT("var(--muted)")}">${n}</text>`;
    }
    g += `<text x="${P((gx0 + gx1) / 2)}" y="${P(gBot + 38)}" text-anchor="middle" style="${TXT("var(--muted)")}">antall 4f-elektroner</text>`;
    math(gx0 - 10, gTop - 12, "p", { anchor: "end", size: 15, color: "var(--muted)" });

    const pts = SERIES.map((s) => [NX(s.n), PY(s.p)]);
    g += `<path d="${pts.map(([x, y], i) => `${i ? "L" : "M"}${P(x)} ${P(y)}`).join("")}" style="fill:none;stroke:var(--muted);stroke-width:1.2;stroke-linejoin:round"/>`;
    for (const [x, y] of pts) g += `<circle cx="${P(x)}" cy="${P(y)}" r="3" style="fill:var(--muted)"/>`;
    const [cx, cy] = pts[st.n];
    g += `<circle cx="${P(cx)}" cy="${P(cy)}" r="6.5" style="fill:var(--accent);stroke:var(--canvas-bg);stroke-width:2"/>`;

    // ionenavnet ved punktet, der det ikke krysser linjen eller et annet punkt
    const nameW = mathLabels.width(ionTex(st.n), 15);
    const nameH = 17;
    const samples = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const [x0, y0] = pts[i];
      const [x1, y1] = pts[i + 1];
      const steps = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 2);
      for (let s = 0; s <= steps; s++) samples.push([x0 + ((x1 - x0) * s) / steps, y0 + ((y1 - y0) * s) / steps]);
    }
    // Kandidater i ringer rundt punktet, innenfor grafen. Den som dekker færrest biter av linjen og færrest
    // andre punkter vinner, så den som står nærmest punktet, med en liten fordel for plassene over det.
    const hits = (r) => {
      let k = 0;
      for (const [x, y] of samples) if (x > r.x0 - 3 && x < r.x1 + 3 && y > r.y0 - 3 && y < r.y1 + 3) k += 1;
      pts.forEach(([x, y], i) => {
        if (i !== st.n && x > r.x0 - 5 && x < r.x1 + 5 && y > r.y0 - 5 && y < r.y1 + 5) k += 5;
      });
      return k;
    };
    let spot = null;
    let best = Infinity;
    for (const gap of [9, 12, 16, 21, 28, 36]) {
      for (let i = 0; i < 24; i++) {
        const t = (i / 24) * 2 * Math.PI;
        const ux = Math.cos(t);
        const uy = -Math.sin(t); // negativ: over punktet
        const mx = cx + ux * (gap + nameW / 2);
        const my = cy + uy * (gap + nameH / 2);
        const r = { x0: mx - nameW / 2, x1: mx + nameW / 2, y0: my - nameH / 2, y1: my + nameH / 2 };
        if (r.x0 < gx0 + 2 || r.x1 > w - 2 || r.y0 < gTop - 22 || r.y1 > gBot - 1) continue;
        const score = hits(r) * 100 + gap + (uy > 0.2 ? 4 : 0) + (1 + uy) * 0.5;
        if (score < best) {
          best = score;
          spot = r;
        }
      }
    }
    spot ??= { x0: cx - nameW / 2, y0: cy - 12 - nameH, y1: cy - 12 };
    math(spot.x0, (spot.y0 + spot.y1) / 2, ionTex(st.n), { size: 15 });

    const sTxt = (x2) => (x2 % 2 === 0 ? String(x2 / 2) : `${x2}/2`);
    const aria =
      `${ION[st.n]}³⁺ med ${st.n === 0 ? "ingen elektroner" : st.n === 1 ? "ett elektron" : `${st.n} elektroner`} i 4f-skallet: S = ${sTxt(st.S2)}, L = ${st.L}, J = ${sTxt(st.J2)}` +
      (st.g === null ? "" : `, g = ${st.gDen === 1 ? st.gNum : `${st.gNum}/${st.gDen}`}`) +
      ` og p = ${st.g === null ? "0" : st.p.toFixed(2).replace(".", ",")}. Grafen viser p for hele rekken fra La³⁺ til Lu³⁺, med to pukler.`;
    stage.innerHTML =
      `<svg width="100%" height="100%" viewBox="0 0 ${P(w)} ${P(h)}" role="img" aria-label="${aria}" ` +
      `style="display:block;user-select:none;-webkit-user-select:none">${g}</svg>`;
  }

  onResize(render);
  render();
}
