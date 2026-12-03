/**
 * Type I og type II, for TFY4220, modulen «Superledning».
 *
 * Prøven sett ovenfra, med det ytre feltet B_a rett ut av arket (⊙), og to små grafer over hverandre med felles
 * B_a-akse: resistiviteten ρ og middelfeltet inne i prøven B_inne. Feltene er skjematiske, uten tall og ikke i
 * skala: én B_a-akse fra 0 til 3,3 for begge typene, der type I har B_c = 1 og type II har B_c1 = 0,3 og B_c2 = 2,8
 * (for samme kondensasjonsenergi går en type II langt over feltet til en type I; med disse tallene er κ ≈ 2, og
 * virkelige forhold B_c2/B_c1 kan være 100). Glideren går fra 0 til 3,3 i steg på 0,01 og starter på 1,2.
 *
 * Modellen:
 *  - Type I: B_inne = 0 og ρ = 0 for B_a < B_c; fra B_c er hele prøven normal, B_inne = B_a og ρ = ρ_n.
 *  - Type II: B_inne = 0 for B_a ≤ B_c1. Mellom B_c1 og B_c2 er B_inne = B_a − B_c1(1 − √t)(1 − t) med
 *    t = (B_a − B_c1)/(B_c2 − B_c1). Den stiger loddrett ut fra B_c1, bøyer av og legger seg inntil linjen
 *    B_inne = B_a, mindre enn 1 px under den fra B_a ≈ 2,0; den stiger hele veien raskere enn B_a, så
 *    −M = B_a − B_inne er størst ved B_c1 og avtar til null ved B_c2, som i Kittels magnetiseringskurve for type
 *    II. (Spesifikasjonen foreslo B_a[1 − (1 − t)³]; den stiger med helning 0,36 ut fra B_c1, så −M ville vokst
 *    over B_c1.) ρ = 0 helt til B_c2; fra B_c2 er prøven normal med B_inne = B_a.
 *  - Flukslinjene: hver bærer ett flukskvant Φ0 = h/2e, så tettheten er B_inne/Φ0. De ligger i et trekantgitter
 *    med avstanden d = 2,1ξ·√(B_c2/B_inne), så kjernene (radius ξ) nesten rører hverandre ved B_c2 og aldri
 *    overlapper under. Gitteret har fast retning og er sentrert i prøven (origo midt mellom to gitterpunkter, så
 *    det er speilsymmetrisk om begge midtlinjene); når B_inne vokser, trekker det seg sammen om midten, og nye
 *    linjer kommer inn over kantene. En linje står i prøven når hele kjernen er minst 2 px innenfor kanten; den
 *    som krysser den grensen, glir inn fra utenfor kanten (eller ut dit) på T_IN, klippet av kanten. Antallet er
 *    derfor B_inne/Φ0 ganger arealet innenfor den grensen. På PC (prøven 356 px, ξ = 10 px): 2 linjer ved
 *    B_a = 0,31, 8 ved 0,32, 18 ved 0,4, 116 ved 1,2, 246 ved 2,5 og 294 ved 2,79.
 *  - Strømringen rundt hver kjerne går mot klokka sett ovenfra (feltet fra den peker ut av arket i kjernen), med
 *    to pilspisser. Den ligger i 2ξ der det er plass (til B_a ≈ 0,57), ellers mellom kjernen og midtpunktet mot
 *    naboen; pilspissene faller bort fra B_a ≈ 1,28. Den blekner når linjene presses sammen, fra B_a ≈ 1,5, og
 *    er borte fra B_a ≈ 2,5 (2,45 på telefon), før B_c2: der er det nesten ikke noe superledende igjen å gå i.
 *  - Normal prøve: ⊙ på det samme trekantgitteret med d fra B_a, så tettheten av merker følger feltet i begge
 *    typer, og ved B_c2 står merkene omtrent der kjernene sto.
 *  - Φ0 = h/2e står over prøven med en strek ned til den øverste linjen i høyre halvdel; ξ er en radius i den
 *    linjens kjerne når d ≥ 3,2ξ (til B_a ≈ 1,27).
 *
 * Endres B_a i et sprang (et klikk på glideren, piltastene), glir det viste feltet etter med tidskonstanten
 * TAU, så gitteret trekker seg sammen og linjene kommer inn fra kantene; med redusert bevegelse hopper alt
 * rett på plass. Punktene på grafene følger det viste feltet. Ellers står alt stille, uten rAF.
 *
 * Laget for PC: fra 600 px bredde står prøven til venstre og grafene over hverandre til høyre, i høyden fra
 * <Simulation height>, og kontrollene ligger på én rad. Smalere scener stabler prøven (ξ = 8 px) over grafene og
 * setter scenen selv til prøven + STACK_TAIL.
 *
 * Kontrakt: default-eksporter init(api), api = { stage, controls, getSize, onResize, signal, mathLabels, tex }.
 */
import { choiceRow } from "./_controls.js";

const BC = 1; // type I
const BC1 = 0.3; // type II
const BC2 = 2.8;
const B_MAX = 3.3;
const B_STEP = 0.01;
const B_START = 1.2;
const D_C2 = 2.1; // gitteravstanden ved B_c2 i enheter av ξ
const RHO_N = 0.72; // den normale resistiviteten, som andel av grafens høyde
const TAU = 0.1; // s, det viste feltet glir etter glideren
const T_IN = 0.35; // s, en flukslinje glir inn over kanten (eller ut)
const WIDE = 600;
const STACK_TAIL = 326; // smal scene: høyden under prøven (grafene og merkene)
const S3 = Math.sqrt(3) / 2;

const TYPES = {
  I: { label: "Type I", word: "Type I" },
  II: { label: "Type II", word: "Type II" },
};

const HALO = "paint-order:stroke;stroke:var(--canvas-bg);stroke-width:4px;stroke-linejoin:round";
const P = (x) => x.toFixed(1);
const TXT = (fill = "var(--fg)") => `font-family:var(--font-mono);font-size:var(--text-xs);fill:${fill};${HALO}`;
const circ = (x, y, r) => `M${P(x + r)} ${P(y)}a${P(r)} ${P(r)} 0 1 0 ${P(-2 * r)} 0a${P(r)} ${P(r)} 0 1 0 ${P(2 * r)} 0Z`;

/** Middelfeltet inne i prøven. */
function bInne(type, b) {
  if (type === "I") return b >= BC ? b : 0;
  if (b <= BC1) return 0;
  if (b >= BC2) return b;
  const t = (b - BC1) / (BC2 - BC1);
  return b - BC1 * (1 - t) * (1 - Math.sqrt(t));
}
const isNormal = (type, b) => b >= (type === "I" ? BC : BC2);
/** Avrundet til glidersteget, så likhet med de kritiske feltene kan testes. */
const snap = (b) => Math.round(b / B_STEP) * B_STEP;

export const usesMath = true;

export default function init({ stage, controls, getSize, onResize, signal, mathLabels, tex }) {
  const state = { type: "II", b: B_START };
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let bShow = state.b; // feltet som vises, glir etter state.b
  const clipId = `ti2-${Math.random().toString(36).slice(2, 8)}`;
  // Flukslinjene etter gitterindeks: p = 0 utenfor kanten, 1 på plass; (x, y) plassen, (sx, sy) utenfor kanten.
  const lines = new Map();
  let lastScene = "";
  let moving = false;

  // ── kontroller ──
  const typeRow = choiceRow({
    ariaLabel: "Type superleder",
    items: ["I", "II"].map((k) => ({ value: k, label: TYPES[k].label })),
    onPick: (v) => {
      state.type = v;
      typeRow.sync(v);
      syncOut();
      render();
    },
    signal,
  });
  typeRow.sync(state.type);
  typeRow.el.style.flexBasis = "auto";

  const bLabel = document.createElement("label");
  const bHead = document.createElement("span");
  bHead.append("Ytre felt ");
  const bOut = document.createElement("output");
  bHead.append(bOut);
  const bIn = document.createElement("input");
  bIn.type = "range";
  bIn.min = "0";
  bIn.max = String(B_MAX);
  bIn.step = String(B_STEP);
  bIn.value = String(state.b);
  bIn.setAttribute("aria-label", "Det ytre feltet B_a");
  bLabel.append(bHead, bIn);
  bIn.addEventListener("input", () => {
    state.b = snap(Number(bIn.value));
    syncOut();
    if (reduceMotion) {
      bShow = state.b;
      render();
    } else start();
  }, { signal });
  controls.append(typeRow.el, bLabel);

  /** Hvor B_a står mot de kritiske feltene: [TeX, tekst til skjermlesere]. */
  function regime() {
    const b = snap(state.b);
    const eq = (c) => Math.abs(b - c) < B_STEP / 2;
    if (state.type === "I") {
      if (eq(BC)) return ["B_a = B_c", "B_a lik B_c"];
      return b < BC ? ["B_a < B_c", "B_a under B_c"] : ["B_a > B_c", "B_a over B_c"];
    }
    if (eq(BC1)) return ["B_a = B_{c1}", "B_a lik B_c1"];
    if (eq(BC2)) return ["B_a = B_{c2}", "B_a lik B_c2"];
    if (b < BC1) return ["B_a < B_{c1}", "B_a under B_c1"];
    if (b > BC2) return ["B_a > B_{c2}", "B_a over B_c2"];
    return ["B_{c1} < B_a < B_{c2}", "B_a mellom B_c1 og B_c2"];
  }
  function syncOut() {
    const [src, words] = regime();
    bOut.innerHTML = tex(src);
    bIn.setAttribute("aria-valuetext", words);
  }
  syncOut();

  // ── tegningen ──
  function render(dt = 0) {
    const { w, h: hDesk } = getSize();
    const wide = w >= WIDE;
    const type = state.type;
    const b = bShow;
    const bi = bInne(type, b);
    const normal = isNormal(type, b);

    // ── oppsett ──
    let S, x0, y0, xi, gx0, gx1, rTop, rBot, bTop, bBot, h;
    if (wide) {
      h = hDesk;
      y0 = 30;
      S = Math.round(Math.min(h - y0 - 14, w * 0.46));
      x0 = 16;
      xi = 10;
      gx0 = x0 + S + 72;
      gx1 = w - 18;
      rTop = y0 + 4;
      rBot = rTop + Math.round(0.24 * (h - 40 - rTop));
      bTop = rBot + 34;
      bBot = h - 40;
    } else {
      y0 = 30;
      S = Math.round(Math.min(w - 28, 330));
      x0 = Math.round((w - S) / 2);
      xi = 8;
      gx0 = 58;
      gx1 = w - 16;
      h = y0 + S + STACK_TAIL;
      rTop = y0 + S + 34;
      rBot = rTop + 64;
      bTop = rBot + 34;
      bBot = h - 34;
    }
    if (stage.style.height !== `${h}px`) stage.style.height = stage.style.minHeight = `${h}px`;
    if (w < 200 || h < 300) return;
    const x1 = x0 + S;
    const cx = x0 + S / 2;
    const cy = y0 + S / 2;

    let g = "";
    mathLabels.clear();
    const math = (xx, yy, src, o = {}) =>
      mathLabels.add(xx, yy, src, { size: 12, color: "var(--muted)", anchor: "middle", halo: true, ...o });

    // ── prøven ──
    // Merkene (flukslinjer eller ⊙ i en normal prøve) i et trekantgitter sentrert i prøven: rad j har x i
    // Z + 1/2 for j partall og Z for j odde, i enheter av d, så origo ligger midt mellom to gitterpunkter.
    const field = normal ? b : bi;
    const half = S / 2;
    const rO = normal ? 0.5 * xi : 0.55 * xi; // ⊙
    /** Gitterpunktene [nøkkel, u, v] (fra midten av prøven) med |u|, |v| ≤ lim. */
    function lattice(d, lim) {
      const pts = [];
      const jMax = Math.floor(lim / (d * S3));
      for (let j = -jMax; j <= jMax; j++) {
        const off = Math.abs(j) % 2 ? 0 : 0.5;
        const iMax = Math.floor(lim / d - off);
        for (let i = -iMax - 1; i <= iMax; i++) {
          const u = (i + off) * d;
          if (Math.abs(u) <= lim) pts.push([`${i},${j}`, u, j * d * S3]);
        }
      }
      return pts;
    }
    const d = field > 1e-6 ? D_C2 * xi * Math.sqrt(BC2 / field) : Infinity;
    // Med nytt oppsett, ny type eller over B_c2 og tilbake står linjene på plass med en gang.
    const scene = [type, normal, S, xi].join("|");
    const settle = reduceMotion || scene !== lastScene;
    lastScene = scene;
    const marks = []; // [x, y] for ⊙ i en normal prøve, [x, y, p] for flukslinjer
    if (normal) {
      lines.clear();
      if (d < Infinity) for (const [, u, v] of lattice(d, half - rO - 2)) marks.push([cx + u, cy + v]);
    } else {
      // En linje står på plass når kjernen er helt inne, 2 px fra kanten; en som krysser den grensen, glir
      // inn fra utenfor kanten eller ut dit på T_IN.
      const hin = half - xi - 2;
      const out = half + 2 * xi + 3;
      const seen = new Set();
      if (d < Infinity) {
        for (const [key, u, v] of lattice(d, half + 3 * xi)) {
          const inside = Math.abs(u) <= hin && Math.abs(v) <= hin;
          let e = lines.get(key);
          if (!e) {
            if (!inside) continue;
            e = { p: settle ? 1 : 0 };
            lines.set(key, e);
          }
          seen.add(key);
          e.inside = inside;
          const uc = Math.max(-hin, Math.min(hin, u));
          const vc = Math.max(-hin, Math.min(hin, v));
          e.x = cx + uc;
          e.y = cy + vc;
          // inn over den kanten punktet er nærmest
          if (Math.abs(u) - hin >= Math.abs(v) - hin) {
            e.sx = cx + Math.sign(u || 1) * out;
            e.sy = e.y;
          } else {
            e.sx = e.x;
            e.sy = cy + Math.sign(v || 1) * out;
          }
        }
      }
      moving = false;
      for (const [key, e] of lines) {
        if (!seen.has(key)) e.inside = false;
        const target = e.inside ? 1 : 0;
        e.p = settle ? target : target > e.p ? Math.min(1, e.p + dt / T_IN) : Math.max(0, e.p - dt / T_IN);
        if (e.p !== target) moving = true;
        if (e.p <= 0) {
          lines.delete(key);
          continue;
        }
        const k = 1 - (1 - e.p) ** 2;
        marks.push([e.sx + (e.x - e.sx) * k, e.sy + (e.y - e.sy) * k, e.p]);
      }
    }

    g += `<defs><clipPath id="${clipId}"><rect x="${P(x0)}" y="${P(y0)}" width="${P(S)}" height="${P(S)}"/></clipPath></defs>`;
    g += normal
      ? `<rect x="${P(x0)}" y="${P(y0)}" width="${P(S)}" height="${P(S)}" style="fill:var(--bg-elevated)"/>`
      : `<rect x="${P(x0)}" y="${P(y0)}" width="${P(S)}" height="${P(S)}" style="fill:var(--accent);fill-opacity:0.16"/>`;
    g += `<g clip-path="url(#${clipId})">`;
    let label = null; // linjen som får Φ0 og ξ
    let ringA = 0;
    if (!normal && marks.length) {
      // strømringene: i 2ξ der det er plass, ellers midt mellom kjernen og naboen; de blekner når linjene
      // presses sammen og er borte ved B_c2
      const room = d / 2 - xi; // fra kjernen til midt mellom to linjer
      const rr = Math.min(2 * xi, xi + 0.55 * room);
      ringA = Math.max(0, Math.min(1, (room - 1) / (0.35 * xi)));
      let cores = "";
      let rings = "";
      let heads = "";
      const L = 5.5;
      const W = 4.6;
      for (const [x, y] of marks) {
        cores += circ(x, y, xi);
        if (ringA > 0) {
          rings += circ(x, y, rr);
          if (rr >= 1.33 * xi) {
            for (const th of [Math.PI / 2, (3 * Math.PI) / 2]) {
              // mot klokka sett ovenfra, så feltet fra ringen peker ut av arket i kjernen
              const px = x + rr * Math.cos(th);
              const py = y - rr * Math.sin(th);
              const tx = -Math.sin(th);
              const ty = -Math.cos(th);
              const nx = Math.cos(th);
              const ny = -Math.sin(th);
              heads += `M${P(px + (tx * L) / 2)} ${P(py + (ty * L) / 2)}L${P(px - (tx * L) / 2 + (nx * W) / 2)} ${P(py - (ty * L) / 2 + (ny * W) / 2)}L${P(px - (tx * L) / 2 - (nx * W) / 2)} ${P(py - (ty * L) / 2 - (ny * W) / 2)}Z`;
            }
          }
        }
      }
      if (ringA > 0) {
        g += `<path d="${rings}" style="fill:none;stroke:var(--violet);stroke-width:1.2;stroke-opacity:${ringA.toFixed(2)}"/>`;
        if (heads) g += `<path d="${heads}" style="fill:var(--violet);fill-opacity:${ringA.toFixed(2)};stroke:none"/>`;
      }
      g += `<path d="${cores}" style="fill:var(--bg-elevated);stroke:var(--border-strong);stroke-width:1"/>`;

      // Φ0 og ξ på én linje: den øverste linjen i høyre halvdel som er helt inne, nærmest 3/4 av bredden
      let best = null;
      for (const [x, y, p] of marks) {
        if (p < 1 || x < cx) continue;
        const score = y + 0.05 * Math.abs(x - (x0 + 0.75 * S));
        if (!best || score < best.score) best = { x, y, score };
      }
      label = best;
    }
    let dots = "";
    let rims = "";
    for (const [x, y] of marks) {
      rims += circ(x, y, rO);
      dots += circ(x, y, 1.7);
    }
    if (marks.length) {
      g += `<path d="${rims}" style="fill:none;stroke:var(--orange);stroke-width:1.6"/>`;
      g += `<path d="${dots}" style="fill:var(--orange);stroke:none"/>`;
    }
    g += `</g>`;
    g += `<rect x="${P(x0)}" y="${P(y0)}" width="${P(S)}" height="${P(S)}" style="fill:none;stroke:var(--border-strong);stroke-width:1.5"/>`;

    // tilstanden over prøven til venstre
    g += `<text x="${P(x0)}" y="${P(y0 - 10)}" style="${TXT()}">${normal ? "normal" : "superledende"}</text>`;

    // Φ0 = h/2e over prøven, med en strek ned til linjen; ξ som en radius i kjernen når det er plass
    if (label) {
      const src = "\\Phi_0 = h/2e";
      const lw = mathLabels.width(src, 12);
      const lx = Math.max(x0 + 130 + lw / 2, Math.min(x1 + (wide ? 30 : 0) - lw / 2, label.x));
      g += `<line x1="${P(label.x)}" y1="${P(y0 - 6)}" x2="${P(label.x)}" y2="${P(label.y - xi)}" style="stroke:var(--muted);stroke-width:1"/>`;
      if (Math.abs(lx - label.x) > lw / 2 - 4) {
        // etiketten står ikke rett over linjen: en kort vannrett strek under den
        g += `<line x1="${P(Math.min(lx, label.x))}" y1="${P(y0 - 6)}" x2="${P(Math.max(lx, label.x))}" y2="${P(y0 - 6)}" style="stroke:var(--muted);stroke-width:1"/>`;
      }
      math(lx, y0 - 15, src, { color: "var(--fg)" });
      if (d >= 3.2 * xi) {
        g += `<line x1="${P(label.x)}" y1="${P(label.y)}" x2="${P(label.x + xi)}" y2="${P(label.y)}" style="stroke:var(--fg);stroke-width:1.2"/>`;
        math(label.x + xi + 3, label.y, "\\xi", { color: "var(--fg)", anchor: "start" });
      }
    }

    // ── grafene ──
    const X = (bb) => gx0 + (bb / B_MAX) * (gx1 - gx0);
    const YR = (r) => rBot - r * (rBot - rTop);
    const YB = (bb) => bBot - (bb / B_MAX) * (bBot - bTop);
    const crit = type === "I" ? [[BC, "B_c"]] : [[BC1, "B_{c1}"], [BC2, "B_{c2}"]];
    const bJump = type === "I" ? BC : BC2;
    const axis = (top, bot) =>
      `<line x1="${P(gx0)}" y1="${P(bot)}" x2="${P(gx1)}" y2="${P(bot)}" style="stroke:var(--border-strong);stroke-width:1"/>` +
      `<line x1="${P(gx0)}" y1="${P(top - 6)}" x2="${P(gx0)}" y2="${P(bot)}" style="stroke:var(--border-strong);stroke-width:1"/>`;
    // de kritiske feltene: stiplede linjer gjennom begge grafene og merker på aksene
    for (const [bc] of crit) {
      const xx = X(bc);
      for (const [top, bot] of [[rTop, rBot], [bTop, bBot]]) {
        g += `<line x1="${P(xx)}" y1="${P(top)}" x2="${P(xx)}" y2="${P(bot)}" style="stroke:var(--border);stroke-width:1;stroke-dasharray:4 4"/>`;
        g += `<line x1="${P(xx)}" y1="${P(bot)}" x2="${P(xx)}" y2="${P(bot + 4)}" style="stroke:var(--border-strong);stroke-width:1"/>`;
      }
    }
    g += axis(rTop, rBot) + axis(bTop, bBot);
    // B_a nå: en svak loddrett linje gjennom begge grafene
    g += `<line x1="${P(X(b))}" y1="${P(rTop - 4)}" x2="${P(X(b))}" y2="${P(bBot)}" style="stroke:var(--muted);stroke-opacity:0.45;stroke-width:1"/>`;
    // B_inne = B_a, stiplet
    g += `<line x1="${P(X(0))}" y1="${P(YB(0))}" x2="${P(X(B_MAX))}" y2="${P(YB(B_MAX))}" style="stroke:var(--muted);stroke-width:1.2;stroke-dasharray:6 4"/>`;
    // ρ(B_a)
    g += `<path d="M${P(X(0))} ${P(YR(0))}H${P(X(bJump))}V${P(YR(RHO_N))}H${P(X(B_MAX))}" style="fill:none;stroke:var(--fg);stroke-width:1.8;stroke-linejoin:round"/>`;
    // B_inne(B_a)
    let dB = `M${P(X(0))} ${P(YB(0))}`;
    if (type === "I") dB += `H${P(X(BC))}V${P(YB(BC))}L${P(X(B_MAX))} ${P(YB(B_MAX))}`;
    else {
      dB += `H${P(X(BC1))}`;
      const n = 160;
      for (let k = 1; k <= n; k++) {
        const t = (k / n) ** 2; // tettere nær B_c1, der kurven er brattest
        const bb = BC1 + t * (BC2 - BC1);
        dB += `L${P(X(bb))} ${P(YB(bInne("II", bb)))}`;
      }
      dB += `L${P(X(B_MAX))} ${P(YB(B_MAX))}`;
    }
    g += `<path d="${dB}" style="fill:none;stroke:var(--orange);stroke-width:1.8;stroke-linejoin:round"/>`;
    // punktene for B_a nå
    g += `<circle cx="${P(X(b))}" cy="${P(YR(normal ? RHO_N : 0))}" r="5" style="fill:var(--fg);stroke:var(--canvas-bg);stroke-width:2"/>`;
    g += `<circle cx="${P(X(b))}" cy="${P(YB(bi))}" r="5" style="fill:var(--orange);stroke:var(--canvas-bg);stroke-width:2"/>`;

    // navn og merker
    math(gx0 - 8, rTop + 2, "\\rho", { anchor: "end" });
    math(gx0 - 8, bTop + 2, "B_\\text{inne}", { anchor: "end" });
    for (const [bc, src] of crit) math(X(bc), bBot + 16, src);
    // aksenavnet B_a inne i grafen nede til høyre, der ingen kurve går (under merket for B_c2 er det ikke plass på telefon)
    math(gx1 - 2, bBot - 10, "B_a", { anchor: "end" });
    const bLab = 0.72 * B_MAX;
    math(X(bLab) - 8, YB(bLab) - 8, "B_\\text{inne} = B_a", { anchor: "end", valign: "bottom" });

    // ── tekst til skjermlesere ──
    const n = normal ? 0 : [...lines.values()].filter((e) => e.inside).length;
    let what;
    if (normal) what = "Hele prøven er normal, feltet går rett gjennom den, og resistiviteten er den normale.";
    else if (n === 0) what = "Ingen felt kommer inn i prøven, og resistiviteten er null.";
    else {
      const ring = ringA > 0 ? "og en sirkel av strøm rundt seg" : "og kjernene står nesten kant i kant";
      what = `${n} flukslinjer har kommet inn, hver med en normal kjerne og ett flukskvant ${ring}; resistiviteten er fortsatt null.`;
    }
    stage.innerHTML =
      `<svg width="100%" height="100%" viewBox="0 0 ${P(w)} ${P(h)}" role="img" ` +
      `aria-label="${TYPES[type].word}-superleder sett ovenfra med feltet ut av arket, ${regime()[1]}. ${what}" ` +
      `style="display:block;user-select:none;-webkit-user-select:none">${g}</svg>`;
  }

  // ── det viste feltet glir etter glideren ──
  let raf = 0;
  let last = 0;
  function frame(now) {
    raf = 0;
    if (signal.aborted) return;
    const dt = Math.max(0, Math.min(0.05, (now - last) / 1000 || 0));
    last = now;
    bShow += (state.b - bShow) * (1 - Math.exp(-dt / TAU));
    if (Math.abs(state.b - bShow) < 0.002) bShow = state.b;
    render(dt);
    if (bShow !== state.b || moving) raf = requestAnimationFrame(frame);
  }
  function start() {
    if (raf) return;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  }
  signal.addEventListener("abort", () => {
    if (raf) cancelAnimationFrame(raf);
  }, { once: true });

  onResize(() => {
    render();
    if (moving) start();
  });
  render();
}
