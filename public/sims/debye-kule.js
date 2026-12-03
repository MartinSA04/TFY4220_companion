/**
 * Varmekapasiteten til diamant, for TFY4220, modulen «Fononer og varmekapasitet».
 *
 * Til venstre (øverst når scenen er smalere enn 600 px) et snitt gjennom k-rommet: hver prikk er én tillatt bølgevektor (avstand 2π/L mellom
 * prikkene), og prikkene fyller Debye-kula med radius k_D. Hver prikk er fylt med aksentfargen i
 * forhold til hvor stor del av k_BT svingningen har i middel ved temperaturen T, ⟨E⟩/k_BT =
 * x/(eˣ − 1) med x = ħω/k_BT. I Debye-modellen er ω = vk, så prikkene nær sentrum har lav frekvens og
 * holder seg fylt, og den stiplede sirkelen ħvk = k_BT skiller de som er eksitert fra de som er frosset
 * ut. I Einstein-modellen har alle svingningene ω_E, så alle prikkene fylles og tømmes likt.
 *
 * Til høyre (nederst på smal scene) varmekapasiteten per mol mot T, begge akser logaritmiske: Debye-kurven (θ_D = 1860 K) og
 * Einstein-kurven (θ_E = 1320 K), hver valgt så den passer målingene over 200 K, H. F. Webers
 * målepunkter (tabellen Einstein brukte i 1907) og den klassiske verdien 3R. Leseren velger T med
 * glidebryteren eller ved å dra i grafen, og modellen med knappene.
 *
 * Laget for PC: fra 600 px bredde står k-rommet og grafen side om side i høyden fra
 * <Simulation height>. Smalere scener (telefon) stabler dem og setter scenen til STACK_H.
 *
 * Kontrakt: default-eksporter init(api), api = { stage, controls, getSize, onResize, signal }.
 */
import { choiceRow } from "./_controls.js";

const HALO = "paint-order:stroke;stroke:var(--canvas-bg);stroke-width:4px;stroke-linejoin:round";
const P = (x) => x.toFixed(1);
const TXT = (size = "var(--text-xs)") => `font-family:var(--font-mono);font-size:${size};fill:var(--fg);${HALO}`;

const R3 = 3 * 8.314; // 3R i J/(mol·K)
const TH_D = 1860;
const TH_E = 1320;
const TMIN = 20;
const TMAX = 2000;
const CMIN = 1e-3;
const CMAX = 60;
// Målingene til H. F. Weber (1875), i cal/(mol·K), slik Einstein gjenga dem i 1907.
const WEBER = [[222.4, 0.762], [262.4, 1.146], [283.7, 1.354], [306.4, 1.582], [331.3, 1.838], [358.5, 2.118], [413.0, 2.661], [479.0, 3.28], [520.0, 3.631], [879.7, 5.29], [1079.7, 5.387], [1258.0, 5.507]];

/** ⟨E⟩/k_BT for en svingning med x = ħω/k_BT. */
const fill = (x) => (x < 1e-6 ? 1 : x / Math.expm1(x));
/** C_V/3Nk_B i Einstein-modellen. */
function einstein(T) {
  const x = TH_E / T;
  if (x > 300) return 0;
  return (x * x * Math.exp(x)) / Math.expm1(x) ** 2;
}
/** C_V/3Nk_B i Debye-modellen, 3(T/θ)³ ∫₀^{θ/T} x⁴eˣ/(eˣ − 1)² dx. */
function debye(T) {
  const xd = TH_D / T;
  const n = 400;
  let s = 0;
  for (let i = 0; i < n; i++) {
    const x = (xd * (i + 0.5)) / n;
    s += x > 300 ? 0 : (x ** 4 * Math.exp(x)) / Math.expm1(x) ** 2;
  }
  return 3 * (T / TH_D) ** 3 * s * (xd / n);
}
const WIDE = 600; // fra denne bredden står de to delene side om side
const STACK_H = 540; // høyden på smal scene, der delene står over hverandre
const fmtT = (T) => (T >= 100 ? String(Math.round(T / 10) * 10) : String(Math.round(T)));

export const usesMath = true;

export default function init({ stage, controls, getSize, onResize, signal, mathLabels, tex }) {
  const state = { T: 300, model: "debye" };
  let geo = null;

  // ── kontroller ──
  const label = document.createElement("label");
  const name = document.createElement("span");
  name.innerHTML = tex("T");
  label.append(name, " ");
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
  const syncT = () => (out.textContent = `${fmtT(state.T)} K`);
  syncT();
  input.addEventListener("input", () => {
    state.T = fromSlider(input.value);
    syncT();
    render();
  }, { signal });
  const model = choiceRow({
    ariaLabel: "Modell",
    items: [{ value: "debye", label: "Debye" }, { value: "einstein", label: "Einstein" }],
    onPick: (v) => {
      state.model = v;
      model.sync(v);
      render();
    },
    signal,
  });
  model.sync(state.model);
  // choiceRow tar en hel rad; på en bred scene får den stå på raden med glideren.
  model.el.style.flexBasis = "auto";
  controls.append(label, model.el);

  function render() {
    const w = getSize().w;
    const wide = w >= WIDE;
    const h = wide ? getSize().h : STACK_H;
    if (stage.style.height !== `${h}px`) stage.style.height = `${h}px`;
    if (w < 200 || h < 300) return;
    mathLabels.clear();
    // KaTeX-etiketter; y er grunnlinja til en SVG-tekst på samme sted, så midten ligger 4 px over.
    const math = (x, y, src, color = "var(--fg)", anchor = "middle") =>
      mathLabels.add(x, y - 4, src, { color, anchor, size: 12, halo: true });
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    const { T } = state;
    const isD = state.model === "debye";
    let g = "";

    // ── oppsett: side om side på bred scene, over hverandre på smal ──
    let Rd, cx, cy, nR, gTop, gBot, gx0, gx1, hit;
    if (wide) {
      Rd = Math.max(80, Math.min(h / 2 - 28, w * 0.19)); // Debye-kula i px
      cx = Rd + 40;
      cy = h / 2 + 4;
      nR = 13;
      gTop = 30;
      gBot = h - 26;
      gx0 = cx + Rd + 84;
      gx1 = w - 14;
      hit = { x0: gx0 - 10, y0: 0 };
    } else {
      const topH = Math.min(250, h * 0.48);
      Rd = Math.max(60, Math.min(topH / 2 - 18, w / 2 - 30));
      cx = w / 2;
      cy = 16 + topH / 2;
      nR = w < 480 ? 11 : 13; // prikker fra sentrum ut til k_D
      gTop = 16 + topH + 30;
      gBot = h - 26;
      gx0 = w < 480 ? 46 : 54;
      gx1 = w - 14;
      hit = { x0: 0, y0: gTop - 6 };
    }

    // ── k-rommet ──
    const dk = Rd / (nR + 0.35);
    const rDot = Math.max(2, dk * 0.36);
    g += `<circle cx="${P(cx)}" cy="${P(cy)}" r="${P(Rd)}" style="fill:none;stroke:var(--muted);stroke-width:1.4"/>`;
    const xE = TH_E / T;
    for (let i = -nR - 1; i <= nR + 1; i++) {
      for (let j = -nR - 1; j <= nR + 1; j++) {
        const rr = Math.hypot(i, j) * dk;
        if (rr > Rd) continue;
        const x = isD ? (TH_D / T) * (rr / Rd) : xE;
        const f = fill(x);
        g += `<circle cx="${P(cx + i * dk)}" cy="${P(cy + j * dk)}" r="${P(rDot)}" style="fill:var(--accent);fill-opacity:${f.toFixed(3)};stroke:var(--muted);stroke-width:0.7;stroke-opacity:0.55"/>`;
      }
    }
    // Akser og navn.
    g += `<line x1="${P(cx - Rd - 8)}" y1="${P(cy)}" x2="${P(cx + Rd + 8)}" y2="${P(cy)}" style="stroke:var(--muted);stroke-width:0.8;opacity:0.5"/>`;
    g += `<line x1="${P(cx)}" y1="${P(cy - Rd - 8)}" x2="${P(cx)}" y2="${P(cy + Rd + 8)}" style="stroke:var(--muted);stroke-width:0.8;opacity:0.5"/>`;
    math(cx + Rd + 6, cy - 6, "k_x", "var(--muted)", "start");
    math(cx + 6, cy - Rd - 6, "k_y", "var(--muted)", "start");
    const a45 = -Math.PI / 4;
    math(cx + Rd * Math.cos(a45) + 6, cy + Rd * Math.sin(a45) - 4, "k_D", "var(--muted)", "start");
    if (isD) {
      const rT = Rd * (T / TH_D);
      if (rT < Rd * 1.02) {
        // Helt ned til 20 K: en liten sirkel tegnes heltrukket, så den ikke blir til løse streker.
        const rc = Math.max(rT, 1.5);
        g += `<circle cx="${P(cx)}" cy="${P(cy)}" r="${P(rc)}" style="fill:none;stroke:var(--fg);stroke-width:${rc < 6 ? 1.2 : 1.6}${rc < 6 ? "" : ";stroke-dasharray:4 3"}"/>`;
        // Nøkkel øverst til venstre, utenfor kula, så teksten aldri ligger over prikkene.
        g += `<line x1="10" y1="12" x2="32" y2="12" style="stroke:var(--fg);stroke-width:1.6;stroke-dasharray:4 3"/>`;
        math(38, 16, "\\hbar vk = k_BT", "var(--fg)", "start");
      }
    } else {
      // Ordene i SVG og likningen i KaTeX rett etter (IBM Plex Mono går 0,6 em per tegn).
      g += `<text x="10" y="16" text-anchor="start" style="${TXT()}">alle har</text>`;
      math(10 + 8 * 0.6 * 0.72 * rem + 7, 16, "\\omega = \\omega_E", "var(--fg)", "start");
    }

    // ── C(T), logaritmisk ──
    const X = (t) => gx0 + 8 + (Math.log(t / TMIN) / Math.log(TMAX / TMIN)) * (gx1 - gx0 - 16);
    const Y = (c) => gBot - (Math.log(c / CMIN) / Math.log(CMAX / CMIN)) * (gBot - gTop);
    geo = { X, gx0: gx0 + 8, gx1: gx1 - 8, gTop, gBot, hit };
    g += `<rect x="${P(gx0)}" y="${P(gTop)}" width="${P(gx1 - gx0)}" height="${P(gBot - gTop)}" style="fill:none;stroke:var(--border-strong);stroke-width:1"/>`;
    const cTicks = [[1e-3, "0,001"], [1e-2, "0,01"], [0.1, "0,1"], [1, "1"], [10, "10"]];
    for (const [c, lab] of cTicks) {
      g += `<line x1="${P(gx0)}" y1="${P(Y(c))}" x2="${P(gx1)}" y2="${P(Y(c))}" style="stroke:var(--border);stroke-width:1"/>`;
      g += `<text x="${P(gx0 - 4)}" y="${P(Y(c) + 4)}" text-anchor="end" style="${TXT()};fill:var(--muted)">${lab}</text>`;
    }
    const gw = gx1 - gx0;
    const tTicks = gw < 300 ? [20, 100, 300, 1000] : gw < 440 ? [20, 50, 100, 300, 1000, 2000] : [20, 50, 100, 200, 300, 500, 1000, 2000];
    for (const t of tTicks) {
      g += `<line x1="${P(X(t))}" y1="${P(gTop)}" x2="${P(X(t))}" y2="${P(gBot)}" style="stroke:var(--border);stroke-width:1"/>`;
      g += `<text x="${P(X(t))}" y="${P(gBot + 15)}" text-anchor="middle" style="${TXT()};fill:var(--muted)">${t}</text>`;
    }
    math(gx0 - 4, gTop - 9, "C\\ (\\mathrm{J/(mol{\\cdot}K)})", "var(--muted)", "start");
    math(gx1 - 4, gBot - 6, "T\\ (\\mathrm{K})", "var(--muted)", "end");
    // 3R.
    g += `<line x1="${P(gx0)}" y1="${P(Y(R3))}" x2="${P(gx1)}" y2="${P(Y(R3))}" style="stroke:var(--muted);stroke-width:1.2;stroke-dasharray:5 4"/>`;
    math(X(25), Y(R3) + 16, "3R", "var(--muted)", "start");
    // Kurvene.
    const curve = (fn) => {
      let d = "";
      let on = false;
      for (let i = 0; i <= 220; i++) {
        const t = TMIN * Math.exp((i / 220) * Math.log(TMAX / TMIN));
        const c = R3 * fn(t);
        if (c < CMIN * 0.5) { on = false; continue; }
        d += `${on ? "L" : "M"}${P(X(t))} ${P(Math.min(gBot + 4, Y(c)))}`;
        on = true;
      }
      return d;
    };
    const cD = `<path d="${curve(debye)}" style="fill:none;stroke:var(--accent);stroke-width:${isD ? 2.6 : 1.4};opacity:${isD ? 1 : 0.55}"/>`;
    const cE = `<path d="${curve(einstein)}" style="fill:none;stroke:var(--orange);stroke-width:${isD ? 1.4 : 2.6};opacity:${isD ? 0.55 : 1}"/>`;
    g += isD ? cE + cD : cD + cE;
    // Forklaring øverst til venstre, der ingen av kurvene går.
    const lx = gx0 + 10;
    const ly = Y(6);
    g += `<line x1="${P(lx)}" y1="${P(ly)}" x2="${P(lx + 18)}" y2="${P(ly)}" style="stroke:var(--accent);stroke-width:2.6"/>`;
    g += `<text x="${P(lx + 24)}" y="${P(ly + 4)}" style="${TXT()};fill:var(--accent)">Debye</text>`;
    g += `<line x1="${P(lx)}" y1="${P(ly + 17)}" x2="${P(lx + 18)}" y2="${P(ly + 17)}" style="stroke:var(--orange);stroke-width:2.6"/>`;
    g += `<text x="${P(lx + 24)}" y="${P(ly + 21)}" style="${TXT()};fill:var(--orange)">Einstein</text>`;
    // Webers målinger.
    for (const [t, c] of WEBER) {
      g += `<circle cx="${P(X(t))}" cy="${P(Y(c * 4.184))}" r="3.4" style="fill:var(--canvas-bg);stroke:var(--fg);stroke-width:1.4"/>`;
    }
    // Merket ved T.
    const cNow = R3 * (isD ? debye(T) : einstein(T));
    g += `<line x1="${P(X(T))}" y1="${P(gTop)}" x2="${P(X(T))}" y2="${P(gBot)}" style="stroke:var(--fg);stroke-width:1;stroke-dasharray:2 4;opacity:0.6"/>`;
    if (cNow > CMIN) g += `<circle cx="${P(X(T))}" cy="${P(Y(cNow))}" r="6" style="fill:${isD ? "var(--accent)" : "var(--orange)"};stroke:var(--canvas-bg);stroke-width:2"/>`;
    else g += `<path d="M${P(X(T) - 5)} ${P(gBot - 9)}L${P(X(T) + 5)} ${P(gBot - 9)}L${P(X(T))} ${P(gBot - 2)}Z" style="fill:var(--orange)"/>`;
    g += `<rect x="${P(hit.x0)}" y="${P(hit.y0)}" width="${P(w - hit.x0)}" height="${P(h - hit.y0)}" style="fill:transparent;cursor:ew-resize;touch-action:pan-y"/>`;

    stage.innerHTML =
      `<svg width="100%" height="100%" viewBox="0 0 ${P(w)} ${P(h)}" role="img" ` +
      `aria-label="Diamant ved ${fmtT(T)} K, ${isD ? "Debye-modellen" : "Einstein-modellen"}: varmekapasiteten er ${cNow < 0.01 ? cNow.toExponential(1) : cNow.toFixed(2)} J/(mol·K)." ` +
      `style="display:block;user-select:none;-webkit-user-select:none;touch-action:pan-y">${g}</svg>`;
  }

  // ── dra i grafen ──
  let drag = null;
  function setFrom(clientX) {
    if (!geo) return;
    const rect = stage.getBoundingClientRect();
    const fx = Math.max(0, Math.min(1, (clientX - rect.left - geo.gx0) / (geo.gx1 - geo.gx0)));
    state.T = TMIN * Math.exp(fx * Math.log(TMAX / TMIN));
    input.value = toSlider(state.T);
    syncT();
    render();
  }
  stage.addEventListener("pointerdown", (e) => {
    if (!geo) return;
    const rect = stage.getBoundingClientRect();
    if (e.clientX - rect.left < geo.hit.x0 || e.clientY - rect.top < geo.hit.y0) return;
    drag = e.pointerId;
    stage.setPointerCapture?.(e.pointerId);
    setFrom(e.clientX);
  }, { signal });
  stage.addEventListener("pointermove", (e) => {
    if (drag !== e.pointerId) return;
    e.preventDefault();
    setFrom(e.clientX);
  }, { signal });
  const end = (e) => {
    if (drag !== e.pointerId) return;
    drag = null;
    stage.releasePointerCapture?.(e.pointerId);
  };
  stage.addEventListener("pointerup", end, { signal });
  stage.addEventListener("pointercancel", end, { signal });
  stage.tabIndex = 0;
  stage.addEventListener("keydown", (e) => {
    const f = e.key === "ArrowRight" ? 1.06 : e.key === "ArrowLeft" ? 1 / 1.06 : 0;
    if (!f) return;
    e.preventDefault();
    state.T = Math.max(TMIN, Math.min(TMAX, state.T * f));
    input.value = toSlider(state.T);
    syncT();
    render();
  }, { signal });

  onResize(render);
  render();
}
