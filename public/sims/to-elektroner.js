/**
 * To elektroner på to atomer, for TFY4220, modulen «Ferromagnetisme og antiferromagnetisme».
 *
 * Modellen: én dimensjon, langs linjen gjennom to kjerner i x = −d/2 og x = +d/2. Hvert atom har én orbital,
 * φ_a(x) = exp(−|x + d/2|/r₀) og φ_b(x) = exp(−|x − d/2|/r₀), med r₀ = 0,53 Å (radien til 1s-orbitalen i
 * hydrogen). Romdelen av bølgefunksjonen til de to elektronene er ψ±(x₁, x₂) = φ_a(x₁)φ_b(x₂) ± φ_b(x₁)φ_a(x₂).
 * «Samme spinn» (↑↑) har den antisymmetriske ψ−, «Motsatt spinn» (↑↓, singletten) den symmetriske ψ+. Når
 * elektron 1 står i x₁, er tettheten til elektron 2 P(x₂) = |ψ(x₁, x₂)|², normert over x₂ på det tegnede
 * området −4 … 4 Å (600 punkter pluss kjernene og x₁, trapesregelen). Coulomb-frastøtningen er ikke med i
 * bølgefunksjonen (som hos Heitler og London), og én dimensjon i stedet for tre gjør tallene til en modell.
 * I én dimensjon er ψ− null for alle x₂ utenfor samme kjerne som x₁ (begge til venstre for den venstre, eller
 * begge til høyre for den høyre), fordi φ_a/φ_b er den samme overalt der; det er riktig langs aksen også i tre
 * dimensjoner.
 *
 * Kontrolltall (Å⁻¹): ved d = 1,6 Å og x₁ = 0 er P−(0) = 0 og P+(0) = 0,154; ved kjernene er P− = 1,06 og
 * P+ = 0,87. Med elektron 1 på den venstre kjernen er 1,7 % (samme spinn) og 3,5 % (motsatt spinn) av
 * elektron 2 til venstre for midten. Ved d = 4 Å og x₁ = 0 er P+(0) = 0,002 og P− = 0,947 mot P+ = 0,940 ved
 * kjernene; ved 4 Å skiller kurvene seg med under 1,5 px for alle x₁ (ved 2,5 Å opptil 13 px, ved 3 Å 6 px),
 * fordi orbitalene nesten ikke overlapper.
 *
 * Tegningen: aksen gjennom kjernene fra −4 til 4 Å over hele scenen (uten tall), de to kjernene som sirkler
 * med «+» på aksen, og avstanden d som et mål under dem. Elektron 1 er en prikk på aksen med en svak ring
 * (den kan dras) og en stiplet loddrett linje opp til spinnpilen og «1» over kurvene; pilen står der og ikke
 * rett over prikken, så den ikke dekker kurvene der elektron 1 er, som er stedet teksten peker på. Tettheten
 * til elektron 2 i spinntilstanden som er valgt er fylt, merket «2» med sin spinnpil over den høyeste toppen;
 * den andre tilstanden står stiplet, og φ_a² + φ_b² (hvor orbitalene ligger) prikket, med toppen på 0,3 av
 * høyden. Den loddrette skalaen er fast for alle d og x₁: PMAX = 2,2 Å⁻¹ er toppen av kurveområdet, litt over
 * den største verdien noen av kurvene når (2,19 Å⁻¹ ved d = 0,8 Å og x₁ = ±0,26 Å), så kurvene skaleres aldri
 * om når elektron 1 eller d flyttes. Forklaringen (stiplet og prikket) står under målet d.
 *
 * Elektron 1 dras med pekeren (et trykk hvor som helst på scenen flytter det dit) eller flyttes med
 * piltastene når tegningen har fokus (0,1 Å, med Shift 0,5 Å). Det smetter inn på kjernene og midten når det
 * kommer nær, og står det på en kjerne, følger det kjernen når d endres. Ingen animasjon.
 *
 * Laget for PC: på 600 px og bredere fyller scenen høyden fra <Simulation height> (360). Smalere scener er
 * STACK_H høye med den samme tegningen; forklaringen brytes over to linjer når den ikke får plass på én.
 *
 * Kontrakt: default-eksporter init(api), api = { stage, controls, getSize, onResize, signal, mathLabels, tex }.
 */
import { choiceRow, fmt } from "./_controls.js";

const R0 = 0.53; // Å
const XMIN = -4; // Å
const XMAX = 4;
const NS = 600;
const D_MIN = 0.8;
const D_MAX = 4.0;
const PMAX = 2.2; // Å⁻¹, toppen av scenen
const ORB_FRAC = 0.3; // toppen av φ_a² + φ_b² som andel av høyden
const WIDE = 600;
const STACK_H = 420;

const HALO = "paint-order:stroke;stroke:var(--canvas-bg);stroke-width:4px;stroke-linejoin:round";
const P = (x) => x.toFixed(1);
const TXT = (fill = "var(--fg)") => `font-family:var(--font-mono);font-size:var(--text-xs);fill:${fill};${HALO}`;

let measureCtx = null;
/** Bredden av ord i SVG-teksten (--font-mono i --text-xs), målt med et lerret. */
function wordWidth(t) {
  const cs = getComputedStyle(document.documentElement);
  measureCtx ??= document.createElement("canvas").getContext("2d");
  measureCtx.font = `${0.72 * (parseFloat(cs.fontSize) || 16)}px ${cs.getPropertyValue("--font-mono").trim() || "monospace"}`;
  return measureCtx.measureText(t).width;
}

/** Tettheten til elektron 2 for begge spinntilstandene når elektron 1 står i x1, normert over det tegnede området. */
function densities(d, x1) {
  const fa = (x) => Math.exp(-Math.abs(x + d / 2) / R0);
  const fb = (x) => Math.exp(-Math.abs(x - d / 2) / R0);
  const xs = [];
  for (let i = 0; i < NS; i++) xs.push(XMIN + ((XMAX - XMIN) * i) / (NS - 1));
  // kjernene (der kurvene har en spiss) og x₁ (der ψ− er null) som egne punkter
  xs.push(-d / 2, d / 2, x1);
  xs.sort((p, q) => p - q);
  const a1 = fa(x1);
  const b1 = fb(x1);
  const minus = xs.map((x) => (a1 * fb(x) - b1 * fa(x)) ** 2);
  const plus = xs.map((x) => (a1 * fb(x) + b1 * fa(x)) ** 2);
  const orb = xs.map((x) => fa(x) ** 2 + fb(x) ** 2);
  const integral = (p) => {
    let s = 0;
    for (let i = 1; i < xs.length; i++) s += ((xs[i] - xs[i - 1]) * (p[i] + p[i - 1])) / 2;
    return s;
  };
  const nm = integral(minus);
  const np = integral(plus);
  return { xs, minus: minus.map((v) => v / nm), plus: plus.map((v) => v / np), orb };
}

export const usesMath = true;

export default function init({ stage, controls, getSize, onResize, signal, mathLabels, tex }) {
  const state = { same: true, d: 1.6, x1: 0, on: null };
  let touched = false; // hintet «dra elektron 1» forsvinner etter første flytt

  // ── kontroller ──
  const spinRow = choiceRow({
    ariaLabel: "Spinnene",
    items: [
      { value: "same", label: "Samme spinn", html: `Samme spinn ${tex("\\uparrow\\uparrow")}` },
      { value: "motsatt", label: "Motsatt spinn", html: `Motsatt spinn ${tex("\\uparrow\\downarrow")}` },
    ],
    onPick: (v) => {
      state.same = v === "same";
      spinRow.sync(v);
      render();
    },
    signal,
  });
  spinRow.sync("same");
  // choiceRow tar en hel rad; på en bred scene deler den raden med glideren.
  spinRow.el.style.flexBasis = "auto";

  const dLabel = document.createElement("label");
  const dHead = document.createElement("span");
  dHead.innerHTML = `Avstand ${tex("d")} `;
  const dOut = document.createElement("output");
  dHead.append(dOut);
  const dIn = document.createElement("input");
  dIn.type = "range";
  dIn.min = String(D_MIN);
  dIn.max = String(D_MAX);
  dIn.step = "0.1";
  dIn.value = String(state.d);
  dIn.setAttribute("aria-label", "Avstanden d mellom kjernene");
  dLabel.append(dHead, dIn);
  const syncD = () => {
    const s = `${fmt(state.d, 1)} Å`;
    dOut.textContent = s;
    dIn.setAttribute("aria-valuetext", s);
  };
  syncD();
  dIn.addEventListener("input", () => {
    state.d = Math.round(Number(dIn.value) * 10) / 10;
    if (state.on === "a") state.x1 = -state.d / 2;
    else if (state.on === "b") state.x1 = state.d / 2;
    syncD();
    render();
  }, { signal });
  controls.append(spinRow.el, dLabel);

  // ── scenen: én svg som blir stående, så den beholder fokus når tegningen skrives på nytt ──
  stage.innerHTML =
    `<svg width="100%" height="100%" tabindex="0" role="img" ` +
    `style="display:block;user-select:none;-webkit-user-select:none;touch-action:pan-y"><g></g></svg>`;
  const svg = stage.querySelector("svg");
  const layer = svg.querySelector("g");
  let geo = null;

  /** En spinnpil med fylt hode fra (x, yTail) til (x, yTip). */
  function spinArrow(x, yTail, yTip) {
    const dir = yTip < yTail ? -1 : 1;
    const hl = 8;
    const hw = 5;
    const base = yTip - dir * hl;
    return (
      `<path d="M${P(x)} ${P(yTail)}V${P(base)}" style="fill:none;stroke:var(--accent);stroke-width:2.4"/>` +
      `<path d="M${P(x)} ${P(yTip)}L${P(x - hw)} ${P(base)}L${P(x + hw)} ${P(base)}Z" ` +
      `style="fill:var(--accent);stroke:var(--accent);stroke-width:1;stroke-linejoin:round"/>`
    );
  }

  function render() {
    const { w, h: hDesk } = getSize();
    const wide = w >= WIDE;
    const h = wide ? hDesk : STACK_H;
    if (stage.style.height !== `${h}px`) stage.style.height = stage.style.minHeight = `${h}px`;
    if (w < 200 || h < 260) return;
    const { d, x1, same } = state;
    mathLabels.clear();
    svg.setAttribute("viewBox", `0 0 ${P(w)} ${P(h)}`);

    // ── oppsett ──
    const xL = wide ? 26 : 18;
    const xR = w - xL;
    const yTop = 50; // her ligger PMAX; over den står merkene for elektron 1 og 2
    // Forklaringen står på én linje under målet d, eller på to når scenen er for smal.
    const otherWord = same ? "motsatt spinn" : "samme spinn";
    const legW1 = 28 + wordWidth("motsatt spinn");
    const legW2 = 28 + wordWidth("orbitalene");
    const lx1 = xL - 6;
    const legRows = lx1 + legW1 + 22 + legW2 > w - 8 ? 2 : 1;
    const y0 = h - (legRows === 1 ? 66 : 84); // aksen; under den målet d og forklaringen
    const X = (x) => xL + ((x - XMIN) / (XMAX - XMIN)) * (xR - xL);
    const Y = (p) => y0 - (p / PMAX) * (y0 - yTop);
    const YO = (o) => y0 - o * ORB_FRAC * (y0 - yTop);
    geo = { w, xL, xR };

    const { xs, minus, plus, orb } = densities(d, x1);
    const cur = same ? minus : plus;
    const other = same ? plus : minus;
    const line = (arr, Yf) => arr.map((v, i) => `${i ? "L" : "M"}${P(X(xs[i]))} ${P(Yf(v))}`).join("");
    let g = "";

    // trykkflaten: et trykk hvor som helst flytter elektron 1; nær linjen gjennom det viser pekeren at det kan dras
    const x1p = X(x1);
    g += `<rect x="0" y="0" width="${P(w)}" height="${P(h)}" style="fill:transparent;cursor:pointer"/>`;
    g += `<rect x="${P(x1p - 16)}" y="0" width="32" height="${P(y0 + 16)}" style="fill:transparent;cursor:ew-resize"/>`;

    // ── kurvene: orbitalene prikket, den andre tilstanden stiplet, den valgte fylt ──
    g += `<g style="pointer-events:none">`;
    g += `<path d="${line(orb, YO)}" style="fill:none;stroke:var(--muted);stroke-width:1.3;stroke-dasharray:1.5 3.5;stroke-linecap:round"/>`;
    g += `<path d="${line(other, Y)}" style="fill:none;stroke:var(--muted);stroke-width:1.5;stroke-dasharray:6 4"/>`;
    const curLine = line(cur, Y);
    g += `<path d="${curLine}L${P(X(XMAX))} ${P(y0)}L${P(X(XMIN))} ${P(y0)}Z" style="fill:var(--accent);fill-opacity:0.18;stroke:none"/>`;
    g += `<path d="${curLine}" style="fill:none;stroke:var(--accent);stroke-width:1.8;stroke-linejoin:round"/>`;

    // ── aksen, kjernene og avstanden d ──
    g += `<line x1="${P(X(XMIN))}" y1="${P(y0)}" x2="${P(X(XMAX))}" y2="${P(y0)}" style="stroke:var(--border-strong);stroke-width:1"/>`;
    const xa = X(-d / 2);
    const xb = X(d / 2);
    const yd = y0 + 26;
    g += `<path d="M${P(xa)} ${P(yd - 4)}V${P(yd + 4)}M${P(xb)} ${P(yd - 4)}V${P(yd + 4)}M${P(xa)} ${P(yd)}H${P(xb)}" style="fill:none;stroke:var(--muted);stroke-width:1"/>`;
    mathLabels.add((xa + xb) / 2, yd - 1, "d", { size: 13, color: "var(--muted)", anchor: "middle", halo: true });
    for (const xx of [xa, xb]) {
      g += `<circle cx="${P(xx)}" cy="${P(y0)}" r="9" style="fill:var(--bg-elevated);stroke:var(--border-strong);stroke-width:1.2"/>`;
      g += `<path d="M${P(xx - 4)} ${P(y0)}H${P(xx + 4)}M${P(xx)} ${P(y0 - 4)}V${P(y0 + 4)}" style="fill:none;stroke:var(--fg);stroke-width:1.4"/>`;
    }

    // ── elektron 1: prikk med ring på aksen, stiplet linje opp, og over kurvene spinnpilen og «1» ──
    // Spinnpilen står over kurvene, ikke rett over prikken, så den ikke dekker kurvene der elektron 1 er.
    const flagTip = 12;
    const flagTail = 36;
    const xLine = Math.round(x1p) + 0.5; // på et halvt piksel, så den tynne linjen blir skarp
    g += `<line x1="${P(xLine)}" y1="${P(y0 - 13)}" x2="${P(xLine)}" y2="${P(flagTail + 4)}" style="stroke:var(--accent);stroke-width:1;stroke-dasharray:4 4;opacity:0.8"/>`;
    g += `<circle cx="${P(x1p)}" cy="${P(y0)}" r="11.5" style="fill:var(--accent);fill-opacity:0.12;stroke:var(--accent);stroke-opacity:0.45;stroke-width:1.2"/>`;
    g += `<circle cx="${P(x1p)}" cy="${P(y0)}" r="5.5" style="fill:var(--accent);stroke:var(--canvas-bg);stroke-width:1.2"/>`;
    g += spinArrow(x1p, flagTail, flagTip);
    const oneRight = x1p + 24 < w;
    const oneX = oneRight ? x1p + 8 : x1p - 8;
    g += `<text x="${P(oneX)}" y="${P(flagTail - 6)}" text-anchor="${oneRight ? "start" : "end"}" style="${TXT()}">1</text>`;
    const oneBox = { x0: Math.min(x1p - 6, oneX - 10), x1: Math.max(x1p + 6, oneX + 10), y0: flagTip - 2, y1: flagTail + 4 };
    const hits = (a, b, mx = 6, my = 3) => !(a.x1 < b.x0 - mx || a.x0 > b.x1 + mx || a.y1 < b.y0 - my || a.y0 > b.y1 + my);

    // ── elektron 2: «2» og spinnpilen over den høyeste toppen av den fylte kurven ──
    let iPk = 0;
    for (let i = 1; i < xs.length; i++) if (cur[i] > cur[iPk] + 1e-9) iPk = i;
    // to like topper (x₁ = 0): ta den høyre, så merket ikke hopper
    for (let i = xs.length - 1; i > iPk; i--) if (Math.abs(cur[i] - cur[iPk]) < 1e-6) { iPk = i; break; }
    const px = X(xs[iPk]);
    const topY = Math.min(Y(cur[iPk]), Y(other[iPk]), YO(orb[iPk]));
    const upper = topY - 29;
    const lower = topY - 7;
    g += same ? spinArrow(px, lower, upper) : spinArrow(px, upper, lower);
    // «2» til høyre for pilen, eller til venstre når den ville treffe merket for elektron 1 eller kanten
    const twoAt = (right) => {
      const tx = right ? px + 8 : px - 8;
      return { tx, right, box: { x0: Math.min(px - 6, right ? tx : tx - 10), x1: Math.max(px + 6, right ? tx + 10 : tx), y0: upper - 2, y1: lower } };
    };
    let two = twoAt(true);
    if (px + 24 > w || hits(two.box, oneBox) || (x1p > px && x1p < px + 20)) two = twoAt(false);
    g += `<text x="${P(two.tx)}" y="${P(topY - 13)}" text-anchor="${two.right ? "start" : "end"}" style="${TXT()}">2</text>`;

    // ── forklaringen under målet d: den andre tilstanden og orbitalene ──
    const yl1 = y0 + 54;
    const yl2 = legRows === 1 ? yl1 : yl1 + 18;
    const lx2 = legRows === 1 ? lx1 + legW1 + 22 : lx1;
    const sample = (x, y, dot) =>
      `<line x1="${P(x)}" y1="${P(y - 4)}" x2="${P(x + 22)}" y2="${P(y - 4)}" style="stroke:var(--muted);stroke-width:${dot ? 1.3 : 1.5};stroke-dasharray:${dot ? "1.5 3.5" : "6 4"};stroke-linecap:${dot ? "round" : "butt"}"/>`;
    g += sample(lx1, yl1, false) + `<text x="${P(lx1 + 28)}" y="${P(yl1)}" style="${TXT("var(--muted)")}">${otherWord}</text>`;
    g += sample(lx2, yl2, true) + `<text x="${P(lx2 + 28)}" y="${P(yl2)}" style="${TXT("var(--muted)")}">orbitalene</text>`;

    // hintet oppe til høyre, til elektron 1 er flyttet første gang, og bare der det ikke treffer et merke
    if (!touched) {
      const hw = wordWidth("dra elektron 1");
      const hb = { x0: w - 12 - hw, x1: w - 12, y0: 8, y1: 24 };
      if (!hits(hb, two.box) && !hits(hb, oneBox)) g += `<text x="${P(w - 12)}" y="20" text-anchor="end" style="${TXT("var(--muted)")}">dra elektron 1</text>`;
    }
    g += `</g>`;
    layer.innerHTML = g;

    // ── beskrivelse for skjermlesere ──
    const where =
      state.on === "a" ? "på den venstre kjernen" : state.on === "b" ? "på den høyre kjernen" : x1 === 0 ? "midt mellom kjernene" : `${fmt(Math.abs(x1), 1)} Å til ${x1 < 0 ? "venstre" : "høyre"} for midten`;
    let left = 0;
    let tot = 0;
    for (let i = 1; i < xs.length; i++) {
      const a = ((xs[i] - xs[i - 1]) * (cur[i] + cur[i - 1])) / 2;
      tot += a;
      if (xs[i] <= 0) left += a;
    }
    const fl = left / tot;
    const side = fl > 0.65 ? `mest ved den venstre kjernen (${Math.round(100 * fl)} %)` : fl < 0.35 ? `mest ved den høyre kjernen (${Math.round(100 * (1 - fl))} %)` : "ved begge kjernene";
    const atX1 = cur[xs.indexOf(x1)];
    const here = same
      ? "Med samme spinn er tettheten til elektron 2 null der elektron 1 er"
      : `Med motsatt spinn er tettheten til elektron 2 der elektron 1 er ${fmt(atX1, 2)} per ångström`;
    svg.setAttribute(
      "aria-label",
      `To kjerner i avstand ${fmt(d, 1)} Å, elektron 1 står ${where}. ${here}, og elektron 2 er ${side}. Piltastene flytter elektron 1.`,
    );
  }

  // ── flytt elektron 1 ──
  /** Sett x₁, og smett inn på kjernene og midten innenfor tol (Å). */
  function setX1(x, tol) {
    x = Math.max(XMIN, Math.min(XMAX, Math.round(x * 1e6) / 1e6));
    const d = state.d;
    state.on = null;
    if (Math.abs(x + d / 2) <= tol) {
      x = -d / 2;
      state.on = "a";
    } else if (Math.abs(x - d / 2) <= tol) {
      x = d / 2;
      state.on = "b";
    } else if (Math.abs(x) <= tol) x = 0;
    state.x1 = x;
    touched = true;
    render();
  }
  let drag = null;
  function moveTo(clientX) {
    if (!geo) return;
    const rect = svg.getBoundingClientRect();
    const k = rect.width / geo.w || 1; // skjerm-px per scene-px
    const pxPerA = (geo.xR - geo.xL) / (XMAX - XMIN); // scene-px per ångström
    const x = XMIN + ((clientX - rect.left) / k - geo.xL) / pxPerA;
    // smett inn innenfor 5 px, men aldri mer enn d/8, så det er plass mellom kjernene og midten
    setX1(x, Math.min(5 / pxPerA, state.d / 8));
  }
  svg.addEventListener("pointerdown", (e) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    drag = e.pointerId;
    svg.setPointerCapture?.(e.pointerId);
    moveTo(e.clientX);
  }, { signal });
  svg.addEventListener("pointermove", (e) => {
    if (drag !== e.pointerId) return;
    e.preventDefault();
    moveTo(e.clientX);
  }, { signal });
  const end = (e) => {
    if (drag !== e.pointerId) return;
    drag = null;
    svg.releasePointerCapture?.(e.pointerId);
  };
  svg.addEventListener("pointerup", end, { signal });
  svg.addEventListener("pointercancel", end, { signal });
  svg.addEventListener("keydown", (e) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    const step = (e.shiftKey ? 0.5 : 0.1) * (e.key === "ArrowLeft" ? -1 : 1);
    setX1(state.x1 + step, 0.051);
  }, { signal });

  onResize(render);
  render();
}
