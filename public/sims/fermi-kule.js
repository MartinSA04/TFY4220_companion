/**
 * Fermi-kula i kobber, for TFY4220, modulen «Den frie elektrongassen».
 *
 * Til venstre (øverst på smal scene) et snitt gjennom k-rommet: hver prikk er én tillatt bølgevektor, med
 * plass til to elektroner (spinn opp og ned). Prikkene er fylt etter Fermi-Dirac-fordelingen f(ε) med
 * ε = ħ²k²/2m, og den stiplede sirkelen er Fermi-kula med radius k_F = 1,36 Å⁻¹. Avstanden mellom
 * prikkene er ikke i skala: i en virkelig krystall ligger de 10⁸ ganger tettere.
 *
 * Til høyre (nederst) tilstandstettheten D(ε) ∝ √ε for kobber (linjen) og elektronene D(ε)f(ε) (fylt),
 * med ε_F = 7,0 eV. Oransje er det som er endret fra T = 0: tomme tilstander under ε_F (skravert) og
 * elektroner over ε_F (fylt). Det kjemiske potensialet μ er regnet ut slik at antallet elektroner er det
 * samme ved alle temperaturer. Leseren velger T med glidebryteren, logaritmisk fra 10 K til 100 000 K.
 *
 * Laget for PC: fra 600 px bredde står k-rommet og grafen side om side i høyden fra <Simulation height>.
 * Smalere scener stabler dem og setter scenen til STACK_H.
 *
 * Kontrakt: default-eksporter init(api), api = { stage, controls, getSize, onResize, signal }.
 */

const HALO = "paint-order:stroke;stroke:var(--canvas-bg);stroke-width:4px;stroke-linejoin:round";
const P = (x) => x.toFixed(1);
const TXT = (size = "var(--text-xs)") => `font-family:var(--font-mono);font-size:${size};fill:var(--fg);${HALO}`;
const SUB = (s) => `<tspan baseline-shift="sub" font-size="75%">${s}</tspan>`;

const EF = 7.0; // eV, kobber
const KF = 1.36; // Å⁻¹
const KB = 8.617e-5; // eV/K
const TMIN = 10;
const TMAX = 100000;
const EMAX = 14; // eV, grafens bredde
const WIDE = 600;
const STACK_H = 640;

/** Tilstandstettheten per elektron og eV, normert så ∫₀^{ε_F} D dε = 1. */
const D = (e) => (e <= 0 ? 0 : (1.5 * Math.sqrt(e)) / Math.pow(EF, 1.5));
const fermi = (e, mu, kT) => {
  const x = (e - mu) / kT;
  return x > 50 ? 0 : x < -50 ? 1 : 1 / (Math.exp(x) + 1);
};
function count(mu, kT) {
  const top = Math.max(EF, mu) + 45 * kT;
  const n = Math.max(3000, Math.ceil(top / (kT / 6)));
  const h = top / n;
  let s = 0;
  for (let i = 0; i < n; i++) {
    const e = (i + 0.5) * h;
    s += D(e) * fermi(e, mu, kT);
  }
  return s * h;
}
/** μ(T) fra kravet om at antallet elektroner er fast. */
function solveMu(T) {
  const kT = KB * T;
  if (kT < 0.02 * EF) return EF * (1 - ((Math.PI ** 2) / 12) * (kT / EF) ** 2); // Sommerfeld, T ≪ T_F
  let lo = -25 * kT - EF;
  let hi = EF + 1;
  for (let it = 0; it < 60; it++) {
    const m = (lo + hi) / 2;
    if (count(m, kT) > 1) hi = m;
    else lo = m;
  }
  return (lo + hi) / 2;
}
// μ på et logaritmisk T-gitter, regnet ut én gang.
const MU = [];
for (let i = 0; i <= 160; i++) {
  const T = TMIN * Math.exp((i / 160) * Math.log(TMAX / TMIN));
  MU.push([T, solveMu(T)]);
}
function muAt(T) {
  const u = (Math.log(T / TMIN) / Math.log(TMAX / TMIN)) * 160;
  const i = Math.max(0, Math.min(159, Math.floor(u)));
  const t = u - i;
  return MU[i][1] * (1 - t) + MU[i + 1][1] * t;
}
const fmtT = (T) =>
  T >= 10000 ? `${Math.round(T / 1000)} 000` : T >= 1000 ? `${(Math.round(T / 100) * 100).toLocaleString("nb-NO")}` : T >= 100 ? String(Math.round(T / 10) * 10) : String(Math.round(T));

export default function init({ stage, controls, getSize, onResize, signal }) {
  const state = { T: 300 };

  // ── kontroller ──
  const label = document.createElement("label");
  label.append("T ");
  const out = document.createElement("output");
  const input = document.createElement("input");
  input.type = "range";
  input.min = "0";
  input.max = "1000";
  input.step = "1";
  input.setAttribute("aria-label", "Temperaturen T i kelvin");
  const toSlider = (T) => String(Math.round((1000 * Math.log(T / TMIN)) / Math.log(TMAX / TMIN)));
  const fromSlider = (v) => TMIN * Math.exp((Number(v) / 1000) * Math.log(TMAX / TMIN));
  input.value = toSlider(state.T);
  label.append(out, input);
  const syncT = () => (out.textContent = `${fmtT(state.T).replace(/ /g, " ")} K`);
  syncT();
  input.addEventListener("input", () => {
    state.T = fromSlider(input.value);
    syncT();
    render();
  }, { signal });
  controls.append(label);

  function render() {
    const w = getSize().w;
    const wide = w >= WIDE;
    const h = wide ? getSize().h : STACK_H;
    if (stage.style.height !== `${h}px`) stage.style.height = stage.style.minHeight = `${h}px`;
    if (w < 200 || h < 300) return;
    const T = state.T;
    const kT = KB * T;
    const mu = muAt(T);
    let g = "";
    g += `<defs><pattern id="fk-hull" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="6" style="stroke:var(--orange);stroke-width:2"/></pattern></defs>`;

    // ── oppsett ──
    let side, sx, sy, gx0, gx1, gTop, gBot;
    if (wide) {
      side = Math.min(h - 34, w * 0.46);
      sx = 8;
      sy = (h - side) / 2 + 4;
      gx0 = sx + side + 62;
      gx1 = w - 16;
      gTop = 34;
      gBot = h - 46;
    } else {
      side = Math.min(w - 16, 300);
      sx = (w - side) / 2;
      sy = 10;
      gx0 = 46;
      gx1 = w - 12;
      gTop = sy + side + 44;
      gBot = h - 44;
    }

    // ── k-rommet ──
    const cx = sx + side / 2;
    const cy = sy + side / 2;
    const half = side / 2 - 14; // px fra sentrum til kanten av prikkfeltet
    const kRange = 1.42 * KF;
    const px = half / kRange; // px per Å⁻¹
    const s = KF / 11.5; // avstanden mellom prikkene (ikke i skala)
    const nR = Math.floor(kRange / s);
    const rDot = Math.max(1.8, s * px * 0.33);
    for (let i = -nR; i <= nR; i++) {
      for (let j = -nR; j <= nR; j++) {
        const k = Math.hypot(i, j) * s;
        const f = fermi(EF * (k / KF) ** 2, mu, kT);
        const x = cx + i * s * px;
        const y = cy - j * s * px;
        if (k < KF) {
          const hole = 1 - f;
          g += `<circle cx="${P(x)}" cy="${P(y)}" r="${P(rDot)}" style="fill:var(--accent);fill-opacity:${f.toFixed(3)};stroke:${hole > 0.03 ? "var(--orange)" : "var(--muted)"};stroke-width:${hole > 0.03 ? 1.3 : 0.7};stroke-opacity:${hole > 0.03 ? Math.min(1, 0.3 + hole).toFixed(2) : 0.55}"/>`;
        } else {
          g += `<circle cx="${P(x)}" cy="${P(y)}" r="${P(rDot)}" style="fill:var(--orange);fill-opacity:${f.toFixed(3)};stroke:var(--muted);stroke-width:0.7;stroke-opacity:0.55"/>`;
        }
      }
    }
    g += `<line x1="${P(cx - half - 6)}" y1="${P(cy)}" x2="${P(cx + half + 6)}" y2="${P(cy)}" style="stroke:var(--muted);stroke-width:0.8;opacity:0.5"/>`;
    g += `<line x1="${P(cx)}" y1="${P(cy - half - 6)}" x2="${P(cx)}" y2="${P(cy + half + 6)}" style="stroke:var(--muted);stroke-width:0.8;opacity:0.5"/>`;
    g += `<text x="${P(cx + half + 2)}" y="${P(cy - 6)}" text-anchor="end" style="${TXT()};fill:var(--muted)">k${SUB("x")}</text>`;
    g += `<text x="${P(cx + 6)}" y="${P(cy - half + 4)}" style="${TXT()};fill:var(--muted)">k${SUB("y")}</text>`;
    const rF = KF * px;
    g += `<circle cx="${P(cx)}" cy="${P(cy)}" r="${P(rF)}" style="fill:none;stroke:var(--fg);stroke-width:1.5;stroke-dasharray:5 4"/>`;
    const a = -Math.PI / 4;
    g += `<text x="${P(cx + rF * Math.cos(a) + 5)}" y="${P(cy + rF * Math.sin(a) - 5)}" style="${TXT()}">k${SUB("F")}</text>`;

    // ── D(ε) og D(ε)f(ε) ──
    const X = (e) => gx0 + (e / EMAX) * (gx1 - gx0);
    const yMax = D(EMAX) * 1.12;
    const Y = (d) => gBot - (d / yMax) * (gBot - gTop);
    g += `<line x1="${P(gx0)}" y1="${P(gBot)}" x2="${P(gx1)}" y2="${P(gBot)}" style="stroke:var(--border-strong);stroke-width:1"/>`;
    g += `<line x1="${P(gx0)}" y1="${P(gTop - 6)}" x2="${P(gx0)}" y2="${P(gBot)}" style="stroke:var(--border-strong);stroke-width:1"/>`;
    for (let e = 0; e <= EMAX; e += 2) {
      g += `<line x1="${P(X(e))}" y1="${P(gBot)}" x2="${P(X(e))}" y2="${P(gBot + 4)}" style="stroke:var(--border-strong);stroke-width:1"/>`;
      g += `<text x="${P(X(e))}" y="${P(gBot + 17)}" text-anchor="middle" style="${TXT()};fill:var(--muted)">${e}</text>`;
    }
    g += `<text x="${P(gx1)}" y="${P(gBot + 34)}" text-anchor="end" style="${TXT()};fill:var(--muted)">ε (eV)</text>`;
    const NS = 420;
    const pts = [];
    for (let i = 0; i <= NS; i++) {
      const e = (i / NS) * EMAX;
      pts.push([e, D(e), D(e) * fermi(e, mu, kT)]);
    }
    const iF = Math.round((EF / EMAX) * NS);
    // Elektronene som er igjen under ε_F (aksent) og de som er løftet over (oransje).
    let pa = `M${P(X(0))} ${P(gBot)}`;
    for (let i = 0; i <= iF; i++) pa += `L${P(X(pts[i][0]))} ${P(Y(pts[i][2]))}`;
    pa += `L${P(X(EF))} ${P(gBot)}Z`;
    g += `<path d="${pa}" style="fill:var(--accent);fill-opacity:0.8"/>`;
    let po = `M${P(X(EF))} ${P(gBot)}`;
    for (let i = iF; i <= NS; i++) po += `L${P(X(pts[i][0]))} ${P(Y(pts[i][2]))}`;
    po += `L${P(X(EMAX))} ${P(gBot)}Z`;
    g += `<path d="${po}" style="fill:var(--orange);fill-opacity:0.9"/>`;
    // Tomme tilstander under ε_F (skravert).
    let ph = `M${P(X(0))} ${P(Y(0))}`;
    for (let i = 0; i <= iF; i++) ph += `L${P(X(pts[i][0]))} ${P(Y(pts[i][1]))}`;
    for (let i = iF; i >= 0; i--) ph += `L${P(X(pts[i][0]))} ${P(Y(pts[i][2]))}`;
    ph += "Z";
    g += `<path d="${ph}" style="fill:url(#fk-hull);stroke:none"/>`;
    g += `<text x="${P(X(EF * 0.36))}" y="${P(Y(D(EF * 0.36) * 0.45))}" text-anchor="middle" style="${TXT()}">D(ε)f(ε)</text>`;
    // D(ε) som linje.
    let pd = "";
    for (let i = 0; i <= NS; i++) pd += `${i ? "L" : "M"}${P(X(pts[i][0]))} ${P(Y(pts[i][1]))}`;
    g += `<path d="${pd}" style="fill:none;stroke:var(--fg);stroke-width:1.6"/>`;
    g += `<text x="${P(X(EMAX) - 4)}" y="${P(Y(D(EMAX)) + 20)}" text-anchor="end" style="${TXT()}">D(ε)</text>`;
    // ε_F og μ.
    g += `<line x1="${P(X(EF))}" y1="${P(gTop - 4)}" x2="${P(X(EF))}" y2="${P(gBot)}" style="stroke:var(--fg);stroke-width:1.2;stroke-dasharray:4 3"/>`;
    g += `<text x="${P(X(EF))}" y="${P(gTop - 10)}" text-anchor="middle" style="${TXT()}">ε${SUB("F")}</text>`;
    if (mu < 0) {
      // μ har falt til venstre for grafen: en pil ved aksen.
      g += `<path d="M${P(gx0 + 4)} ${P(gTop + 30)}l9 -5v10z" style="fill:var(--fg)"/>`;
      g += `<text x="${P(gx0 + 18)}" y="${P(gTop + 34)}" style="${TXT()}">μ &lt; 0</text>`;
    } else if (Math.abs(mu - EF) > 0.12) {
      g += `<line x1="${P(X(mu))}" y1="${P(gTop + 22)}" x2="${P(X(mu))}" y2="${P(gBot)}" style="stroke:var(--fg);stroke-width:1;stroke-dasharray:1.5 3"/>`;
      g += `<text x="${P(X(mu) - 5)}" y="${P(gTop + 34)}" text-anchor="end" style="${TXT()}">μ</text>`;
    }
    // k_BT som en strek med endestreker over kurven.
    const wk = X(EF + kT) - X(EF);
    if (wk >= 2.5) {
      const yb = gTop + 8;
      const xa = X(EF) - wk / 2;
      const xb = X(EF) + wk / 2;
      g += `<path d="M${P(xa)} ${P(yb - 4)}V${P(yb + 4)}M${P(xa)} ${P(yb)}H${P(xb)}M${P(xb)} ${P(yb - 4)}V${P(yb + 4)}" style="fill:none;stroke:var(--fg);stroke-width:1.3"/>`;
      g += `<text x="${P(xb + 5)}" y="${P(yb + 4)}" style="${TXT()}">k${SUB("B")}T</text>`;
    }

    const above = (() => {
      let sA = 0;
      const top = Math.max(EF, mu) + 45 * kT;
      const n = 3000;
      const hh = (top - EF) / n;
      for (let i = 0; i < n; i++) {
        const e = EF + (i + 0.5) * hh;
        sA += D(e) * fermi(e, mu, kT);
      }
      return sA * hh;
    })();
    stage.innerHTML =
      `<svg width="100%" height="100%" viewBox="0 0 ${P(w)} ${P(h)}" role="img" ` +
      `aria-label="Fermi-kula i kobber ved ${fmtT(T)} K. ${(100 * above).toFixed(above < 0.001 ? 3 : 1).replace(".", ",")} prosent av elektronene er over Fermi-energien." ` +
      `style="display:block;user-select:none;-webkit-user-select:none">${g}</svg>`;
  }

  onResize(render);
  render();
}
