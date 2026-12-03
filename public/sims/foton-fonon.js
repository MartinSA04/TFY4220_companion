/**
 * Lys og fononer i samme diagram, for FTIR-laben i TFY4220.
 *
 * Tegner de to grenene for kjeden med to atomtyper (M1 = 2M2, samme
 * kraftkonstant C) og lysets dispersjonsrelasjon ω = ck i samme akser. Et
 * foton kan bare eksitere et fonon med samme ω og samme k, altså der linjene
 * krysser. Glidebryteren forstørrer k-aksen mot k = 0 i tierpotenser: i hele
 * sonen er lyslinjen umulig å skille fra ω-aksen, og først når vinduet er noen
 * titusendeler av sonen, ser du den krysse den optiske grenen.
 *
 * Tallene er typiske for en ionisk krystall: a = 3 Å og optisk frekvens
 * ω₀ = 10¹⁴ rad/s ved k = 0 (omtrent 530 cm⁻¹).
 *
 * Kontrakt: default-eksporter init(api), api = { stage, controls, getSize, onResize, signal }.
 */

const A = 3e-10; // m
const W0 = 1e14; // rad/s, optisk gren ved k = 0
const C_LIGHT = 2.998e8; // m/s
const M1 = 2; // relative masser
const M2 = 1;
const K_ZONE = Math.PI / A;
const ZOOM_MAX = 5;
const MONO = "font-family:var(--font-mono);font-size:var(--text-xs)";

// ω² = C(1/M1 + 1/M2)[1 ± √(1 − 4M1M2 sin²(ka/2)/(M1+M2)²)], med C valgt så ω_op(0) = W0.
const INV = 1 / M1 + 1 / M2;
const CK = (W0 * W0) / (2 * INV); // C i enheter der massene er M1 og M2
function branch(k, sign) {
  const s = Math.sin((k * A) / 2);
  const root = Math.sqrt(Math.max(0, 1 - ((4 * M1 * M2) / (M1 + M2) ** 2) * s * s));
  return Math.sqrt(Math.max(0, CK * INV * (1 + sign * root)));
}

/** Kanten av k-aksen i TeX: π/a, ganget med en tierpotens eller en brøkdel når aksen er forstørret. */
function edgeTex(z) {
  if (z < 0.02) return "\\pi/a";
  if (Math.abs(z - Math.round(z)) < 0.03) return `\\pi/a\\cdot 10^{${-Math.round(z)}}`;
  return `\\pi/a\\cdot ${(10 ** -z).toPrecision(2).replace(".", "{,}")}`;
}

export const usesMath = true;

export default function init({ stage, controls, getSize, onResize, signal, mathLabels, tex }) {
  const state = { zoom: 0 };

  const label = document.createElement("label");
  const name = document.createElement("span");
  name.innerHTML = `${tex("k")}-aksen`;
  label.append(name, " ");
  const out = document.createElement("output");
  const input = document.createElement("input");
  input.type = "range";
  input.min = "0";
  input.max = String(ZOOM_MAX);
  input.step = "0.05";
  input.value = "0";
  input.setAttribute("aria-label", "Hvor stor del av Brillouin-sonen k-aksen viser, i tierpotenser");
  label.append(out, input);
  input.addEventListener(
    "input",
    () => {
      state.zoom = Number(input.value);
      update();
    },
    { signal },
  );
  controls.append(label);

  function update() {
    const z = state.zoom;
    out.innerHTML = `${z < 0.02 ? "hele sonen, " : ""}0 til ${tex(edgeTex(z))}`;
    render();
  }

  function render() {
    const { w, h } = getSize();
    if (w < 60 || h < 60) return;
    mathLabels.clear();
    // KaTeX-etiketter; y er grunnlinja til en SVG-tekst på samme sted, så midten ligger 4 px over.
    const math = (x, y, src, color, anchor = "middle", size = 12) => mathLabels.add(x, y - 4, src, { color, anchor, size, halo: true });
    // Bredden av en SVG-tekst i --font-mono og --text-xs, målt på et lerret (tusenskillet er et smalt mellomrom).
    const root = getComputedStyle(document.documentElement);
    const rem = parseFloat(root.fontSize) || 16;
    const mctx = document.createElement("canvas").getContext("2d");
    mctx.font = `${0.72 * rem}px ${root.getPropertyValue("--font-mono").trim() || "monospace"}`;
    const monoW = (t) => mctx.measureText(t).width;
    const P = (x) => x.toFixed(1);
    const kMax = K_ZONE * 10 ** -state.zoom;
    const plot = { x: 30, y: 18, w: w - 30 - 16, h: h - 18 - 38 };
    const bottom = plot.y + plot.h;
    const wTop = 1.25 * W0;
    const X = (k) => plot.x + (k / kMax) * plot.w;
    const Y = (om) => bottom - (om / wTop) * plot.h;

    let s = "";
    // Grenene.
    for (const sign of [1, -1]) {
      let d = "";
      for (let i = 0; i <= 240; i++) {
        const k = (kMax * i) / 240;
        d += `${i ? "L" : "M"}${P(X(k))} ${P(Y(branch(k, sign)))} `;
      }
      s += `<path d="${d}" fill="none" stroke="var(--fg)" stroke-width="2"/>`;
    }
    const opY = Y(branch(kMax * 0.5, 1));
    s += `<text x="${P(plot.x + plot.w - 4)}" y="${P(opY - 7)}" text-anchor="end" style="fill:var(--fg);${MONO}">optisk gren</text>`;
    const akEnd = branch(kMax, -1);
    const akY = Y(akEnd);
    s += `<text x="${P(plot.x + plot.w - 4)}" y="${P(Math.min(bottom - 6, akY - 7))}" text-anchor="end" style="fill:var(--fg);${MONO}">akustisk gren</text>`;

    // Lyset: ω = ck, klippet i toppen av aksen.
    const kLightTop = wTop / C_LIGHT;
    const kEnd = Math.min(kMax, kLightTop);
    s += `<line x1="${P(X(0))}" y1="${P(Y(0))}" x2="${P(X(kEnd))}" y2="${P(Y(C_LIGHT * kEnd))}" stroke="var(--orange)" stroke-width="2.2"/>`;
    const lx = X(kEnd);
    const ly = Math.max(plot.y + 10, Y(C_LIGHT * kEnd) - 8);
    const nearAxis = lx - plot.x < 60;
    // Ordet i SVG, likningen i KaTeX rett etter.
    const word = nearAxis ? "← lys," : "lys,";
    const eq = "\\omega = ck";
    const eqW = mathLabels.width(eq, 12);
    // Til venstre for lyslinja der den krysser underkanten av merket (linja er bratt når aksen er forstørret).
    const yLow = ly + 6;
    const lineX = X(0) + ((Y(0) - yLow) / Math.max(1, Y(0) - Y(C_LIGHT * kEnd))) * (lx - X(0));
    const xEnd = Math.min(lx, lineX) - 7;
    const x0 = nearAxis ? plot.x + 8 : xEnd - eqW - 5 - monoW(word);
    s += `<text x="${P(x0)}" y="${P(ly)}" style="fill:var(--orange);font-weight:700;${MONO}">${word}</text>`;
    math(x0 + monoW(word) + 5, ly, eq, "var(--orange)", "start");

    // Krysningen mellom lys og optisk gren.
    const kx = W0 / C_LIGHT;
    if (X(kx) - plot.x > 6) {
      s += `<circle cx="${P(X(kx))}" cy="${P(Y(W0))}" r="5.5" fill="var(--accent)" stroke="var(--canvas-bg)" stroke-width="2"/>`;
      // «samme ω og k»: ordene i SVG, symbolene i KaTeX.
      let xx = X(kx) + 9;
      const yy = Y(W0) + 16;
      for (const [part, isMath] of [["samme", false], ["\\omega", true], ["og", false], ["k", true]]) {
        if (isMath) {
          math(xx, yy, part, "var(--accent-ink)", "start");
          xx += mathLabels.width(part, 12) + 5;
        } else {
          s += `<text x="${P(xx)}" y="${P(yy)}" style="fill:var(--accent-ink);font-weight:700;${MONO}">${part}</text>`;
          xx += monoW(part) + 5;
        }
      }
    }

    // Aksene.
    s += `<line x1="${P(plot.x)}" y1="${P(plot.y)}" x2="${P(plot.x)}" y2="${P(bottom)}" stroke="var(--border-strong)" stroke-width="1"/>`;
    s += `<line x1="${P(plot.x)}" y1="${P(bottom)}" x2="${P(plot.x + plot.w)}" y2="${P(bottom)}" stroke="var(--border-strong)" stroke-width="1"/>`;
    math(plot.x - 6, plot.y + 4, "\\omega", "var(--muted)", "end");
    s += `<line x1="${P(plot.x - 4)}" y1="${P(Y(W0))}" x2="${P(plot.x)}" y2="${P(Y(W0))}" stroke="var(--border-strong)" stroke-width="1"/>`;
    math(plot.x - 6, Y(W0) + 4, "\\omega_0", "var(--muted)", "end");
    s += `<text x="${P(plot.x)}" y="${P(bottom + 16)}" text-anchor="start" style="fill:var(--muted);${MONO}">0</text>`;
    math(plot.x + plot.w, bottom + 17, edgeTex(state.zoom), "var(--muted)", "end");
    {
      // «bølgevektor k», midtstilt: ordet i SVG, k i KaTeX.
      const kW = mathLabels.width("k", 12);
      const xs = plot.x + plot.w / 2 - (monoW("bølgevektor") + 5 + kW) / 2;
      s += `<text x="${P(xs)}" y="${P(bottom + 32)}" style="fill:var(--muted);${MONO}">bølgevektor</text>`;
      math(xs + monoW("bølgevektor") + 5, bottom + 32, "k", "var(--muted)", "start");
    }

    stage.innerHTML =
      `<svg width="100%" height="100%" viewBox="0 0 ${w.toFixed(0)} ${h.toFixed(0)}" ` +
      `preserveAspectRatio="none" role="img" aria-hidden="true" style="display:block">${s}</svg>`;
  }

  onResize(render);
  update();
}
