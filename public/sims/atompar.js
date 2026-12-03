/**
 * Et atompar som svinger, for TFY4220, modulen «Fononer og varmekapasitet».
 *
 * To argonatomer: det venstre står fast, det høyre svinger langs linjen mellom dem med energien E over
 * bunnen av brønnen. Nederst er parpotensialet U(r): Lennard-Jones-potensialet med argons σ = 3,40 Å og
 * ε = 10,4 meV (heltrukket) og parabelen med samme krumning i bunnen, ½C(r − r₀)² med C = 0,82 N/m
 * (stiplet). Leseren velger hvilken brønn atomet svinger i og energien E.
 *
 * Energilinjen går mellom vendepunktene i den valgte brønnen, og prikken på kurven følger atomet. Et
 * merke på energilinjen står på middelavstanden ⟨r⟩, tidsmiddelet over én periode, og en stiplet linje
 * på bunnen av brønnen r₀. Bevegelsen er regnet ut med Newtons andre lov i den valgte brønnen; tiden er
 * skalert så én periode for små utsving tar rundt to sekunder, og perioden i Lennard-Jones-brønnen blir
 * lengre med E, slik den gjør for det virkelige paret. Avstanden mellom atomene øverst er ikke i skala:
 * det venstre atomet står fast ved kanten, og det høyre står rett over sin r på aksen.
 *
 * Laget for PC: på en bred scene (≥ 600 px) er høyden Simulation-propen, atomene og teksten er større,
 * og kontrollene ligger på én rad. Smalere enn 600 px har scenen sin egen høyde, PHONE_H.
 *
 * Kontrakt: default-eksporter init(api), api = { stage, controls, getSize, onResize, signal }.
 */
import { choiceRow } from "./_controls.js";

const HALO = "paint-order:stroke;stroke:var(--canvas-bg);stroke-width:4px;stroke-linejoin:round";
const P = (x) => x.toFixed(1);
const PHONE_H = 380; // scenehøyden under 600 px
const TXT = (size = "var(--text-xs)") => `font-family:var(--font-mono);font-size:${size};fill:var(--fg);${HALO}`;

const EPS = 10.4; // meV
const SIG = 3.4; // Å
const R0 = Math.pow(2, 1 / 6) * SIG;
const KQ = 72 * EPS / (R0 * R0) / 2; // ½C i meV/Å² (C = 72ε/r₀² = 0,82 N/m)
const RA = 3.3;
const RB = 5.25;
const UA = -EPS - 0.8;
const UB = -EPS + 0.72 * EPS;
const LJ = (r) => 4 * EPS * ((SIG / r) ** 12 - (SIG / r) ** 6);
const LJd = (r) => 4 * EPS * (-12 * SIG ** 12 / r ** 13 + 6 * SIG ** 6 / r ** 7);
const PA = (r) => -EPS + KQ * (r - R0) ** 2;
const PAd = (r) => 2 * KQ * (r - R0);

/** Vendepunktene for energien Etot i brønnen U. */
function turning(U, Etot) {
  let lo = 2.8, hi = R0;
  for (let i = 0; i < 70; i++) { const m = (lo + hi) / 2; if (U(m) > Etot) lo = m; else hi = m; }
  const r1 = hi;
  lo = R0; hi = 9;
  for (let i = 0; i < 70; i++) { const m = (lo + hi) / 2; if (U(m) < Etot) lo = m; else hi = m; }
  return [r1, lo];
}
/** Én periode med Newton (masse 1, enheter meV og Å): tabell over r(t), periode og tidsmiddel. */
function orbit(U, dU, Etot) {
  const [r1] = turning(U, Etot);
  const h = 0.0025;
  let r = r1 + 1e-6, v = 0, t = 0;
  const rs = [r];
  let sum = 0, turns = 0, lastV = 0;
  const acc = (x) => -dU(x);
  for (let i = 0; i < 200000; i++) {
    // RK4.
    const k1r = v, k1v = acc(r);
    const k2r = v + 0.5 * h * k1v, k2v = acc(r + 0.5 * h * k1r);
    const k3r = v + 0.5 * h * k2v, k3v = acc(r + 0.5 * h * k2r);
    const k4r = v + h * k3v, k4v = acc(r + h * k3r);
    const rn = r + (h / 6) * (k1r + 2 * k2r + 2 * k3r + k4r);
    v = v + (h / 6) * (k1v + 2 * k2v + 2 * k3v + k4v);
    sum += 0.5 * (r + rn) * h;
    r = rn;
    t += h;
    rs.push(r);
    if (lastV < 0 && v >= 0) { turns++; break; }
    if (i > 4 && lastV > 0 && v <= 0) turns++;
    lastV = v;
  }
  return { rs, period: t, mean: sum / t, h };
}

export const usesMath = true;

export default function init({ stage, controls, getSize, onResize, signal, mathLabels, tex }) {
  const state = { E: 2.0, well: "lj" };
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let playing = !reduceMotion;
  let tau = 0;
  let orb = null;
  const harmPeriod = orbit(PA, PAd, -EPS + 0.5).period; // perioden for små utsving
  const recompute = () => {
    const [U, dU] = state.well === "lj" ? [LJ, LJd] : [PA, PAd];
    orb = orbit(U, dU, -EPS + state.E);
  };
  recompute();

  // ── kontroller ──
  const label = document.createElement("label");
  const name = document.createElement("span");
  name.innerHTML = tex("E");
  label.append(name, " ");
  const out = document.createElement("output");
  const input = document.createElement("input");
  input.type = "range";
  input.min = "0.3";
  input.max = "5";
  input.step = "0.1";
  input.value = String(state.E);
  input.setAttribute("aria-label", "Energien E over bunnen av brønnen, i meV");
  label.append(out, input);
  const syncE = () => (out.textContent = `${state.E.toFixed(1).replace(".", ",")} meV`);
  syncE();
  input.addEventListener("input", () => {
    state.E = Number(input.value);
    syncE();
    recompute();
    render();
  }, { signal });
  const well = choiceRow({
    ariaLabel: "Brønnen atomet svinger i",
    items: [{ value: "lj", label: "Lennard-Jones" }, { value: "par", label: "Parabel" }],
    onPick: (v) => {
      state.well = v;
      well.sync(v);
      recompute();
      render();
    },
    signal,
  });
  well.sync(state.well);
  // choiceRow tar en hel rad (flex-basis 100 %); her deler valget raden med E-glideren og Pause.
  well.el.style.flexBasis = "auto";
  const playBtn = document.createElement("button");
  playBtn.type = "button";
  playBtn.className = "sim-btn";
  const syncPlay = () => (playBtn.textContent = playing ? "Pause" : "Spill av");
  syncPlay();
  playBtn.addEventListener("click", () => {
    playing = !playing;
    syncPlay();
    start();
  }, { signal });
  controls.append(well.el, label, playBtn);

  function zig(x0, x1, y, n, amp) {
    const L = x1 - x0;
    const e = Math.min(4, L * 0.12);
    let d = `M${P(x0)} ${P(y)}L${P(x0 + e)} ${P(y)}`;
    const zl = L - 2 * e;
    for (let i = 0; i < n; i++) {
      d += `L${P(x0 + e + zl * ((i + 0.25) / n))} ${P(y - amp)}L${P(x0 + e + zl * ((i + 0.75) / n))} ${P(y + amp)}`;
    }
    return d + `L${P(x1 - e)} ${P(y)}L${P(x1)} ${P(y)}`;
  }

  function render() {
    const size = getSize();
    const w = size.w;
    const wide = w >= 600;
    const h = wide ? size.h : PHONE_H;
    const hpx = h + "px";
    // Simulation setter både height og min-height til propen; under 600 px gjelder PHONE_H.
    if (stage.style.height !== hpx) { stage.style.height = hpx; stage.style.minHeight = hpx; }
    if (w < 200 || h < 260) return;
    mathLabels.clear();
    // KaTeX-etiketter; y er grunnlinja til en SVG-tekst på samme sted, så midten ligger litt over.
    const MS = wide ? 13.5 : 12;
    const math = (x, y, src, color, anchor = "middle") =>
      mathLabels.add(x, y - (wide ? 4.5 : 4), src, { color, anchor, size: MS, halo: true });
    const FS = wide ? "var(--text-sm)" : "var(--text-xs)";
    const TX = () => TXT(FS);
    const lj = state.well === "lj";
    const U = lj ? LJ : PA;
    const Etot = -EPS + state.E;
    // r(t) fra tabellen; tiden skalert så den harmoniske perioden tar 2 s.
    const tt = ((tau / 2) * harmPeriod) % orb.period;
    const r = orb.rs[Math.min(orb.rs.length - 1, Math.round(tt / orb.h))];
    let g = "";

    const gx0 = w >= 600 ? 52 : 46;
    const gx1 = w - 14;
    const X = (rr) => gx0 + ((rr - RA) / (RB - RA)) * (gx1 - gx0);

    // ── atomene ──
    const ya = wide ? 34 : 30;
    // Smal scene: mindre atomer og det faste atomet helt ut mot kanten, så fjæren har plass til
    // vindingene også ved det indre vendepunktet for parabelen.
    const rAt = wide ? 17 : 11;
    const xL = wide ? 24 : rAt + 3;
    const xR = X(r);
    // Fjæren har like mange vindinger hele tiden (satt av lengden ved r₀); de strekkes og trykkes sammen.
    const coils = wide ? Math.max(6, Math.round((X(R0) - xL) / 40)) : 4;
    g += `<path d="${zig(xL + rAt, xR - rAt, ya, coils, wide ? 6 : 5)}" style="fill:none;stroke:var(--muted);stroke-width:1.3;stroke-linejoin:round"/>`;
    for (const x of [xL, xR]) {
      g += `<circle cx="${P(x)}" cy="${P(ya)}" r="${rAt}" style="fill:var(--accent);stroke:var(--canvas-bg);stroke-width:1.2"/>`;
      g += `<text x="${P(x)}" y="${P(ya + (wide ? 5 : 4))}" text-anchor="middle" style="font-family:var(--font-mono);font-size:${FS};font-weight:700;fill:var(--canvas-bg)">Ar</text>`;
    }
    g += `<text x="${P(wide ? xL : 2)}" y="${P(ya + rAt + (wide ? 17 : 14))}" text-anchor="${wide ? "middle" : "start"}" style="${TX()};fill:var(--muted)">fast</text>`;

    // ── brønnen ──
    const gTop = ya + rAt + (w < 480 ? 62 : wide ? 56 : 46);
    const gBot = h - (wide ? 32 : 28);
    const Y = (u) => gTop + ((UB - u) / (UB - UA)) * (gBot - gTop);
    // Akser.
    g += `<line x1="${P(gx0)}" y1="${P(gBot)}" x2="${P(gx1)}" y2="${P(gBot)}" style="stroke:var(--muted);stroke-width:1"/>`;
    g += `<line x1="${P(gx0)}" y1="${P(gTop)}" x2="${P(gx0)}" y2="${P(gBot)}" style="stroke:var(--muted);stroke-width:1"/>`;
    for (const u of [-10, -8, -6, -4]) {
      g += `<line x1="${P(gx0 - 4)}" y1="${P(Y(u))}" x2="${P(gx0)}" y2="${P(Y(u))}" style="stroke:var(--muted);stroke-width:1"/>`;
      g += `<text x="${P(gx0 - 6)}" y="${P(Y(u) + 4)}" text-anchor="end" style="${TX()};fill:var(--muted)">−${-u}</text>`;
    }
    math(gx0 + 4, gTop - 14, "U\\ (\\mathrm{meV})", "var(--muted)", "start");
    // Forklaring øverst til høyre.
    const lx = gx1 - (w < 480 ? 150 : 250);
    const ly = gTop - 14;
    if (w < 480) {
      g += `<line x1="${P(lx)}" y1="${P(ly - 14)}" x2="${P(lx + 18)}" y2="${P(ly - 14)}" style="stroke:var(--accent);stroke-width:2.4"/>`;
      g += `<text x="${P(lx + 24)}" y="${P(ly - 10)}" style="${TX()};fill:var(--accent)">Lennard-Jones</text>`;
      g += `<line x1="${P(lx)}" y1="${P(ly + 2)}" x2="${P(lx + 18)}" y2="${P(ly + 2)}" style="stroke:var(--orange);stroke-width:2.4;stroke-dasharray:5 3"/>`;
      g += `<text x="${P(lx + 24)}" y="${P(ly + 6)}" style="${TX()};fill:var(--orange)">parabel</text>`;
    } else {
      g += `<line x1="${P(lx)}" y1="${P(ly - 4)}" x2="${P(lx + 18)}" y2="${P(ly - 4)}" style="stroke:var(--accent);stroke-width:2.4"/>`;
      g += `<text x="${P(lx + 24)}" y="${P(ly)}" style="${TX()};fill:var(--accent)">Lennard-Jones</text>`;
      g += `<line x1="${P(lx + 150)}" y1="${P(ly - 4)}" x2="${P(lx + 168)}" y2="${P(ly - 4)}" style="stroke:var(--orange);stroke-width:2.4;stroke-dasharray:5 3"/>`;
      g += `<text x="${P(lx + 174)}" y="${P(ly)}" style="${TX()};fill:var(--orange)">parabel</text>`;
    }
    for (const rr of [3.5, 4, 4.5, 5]) {
      g += `<line x1="${P(X(rr))}" y1="${P(gBot)}" x2="${P(X(rr))}" y2="${P(gBot + 4)}" style="stroke:var(--muted);stroke-width:1"/>`;
      g += `<text x="${P(X(rr))}" y="${P(gBot + (wide ? 19 : 16))}" text-anchor="middle" style="${TX()};fill:var(--muted)">${String(rr).replace(".", ",")}</text>`;
    }
    math(gx1, gBot - 6, "r\\ (\\text{\\AA})", "var(--muted)", "end");
    // r₀.
    g += `<line x1="${P(X(R0))}" y1="${P(Y(-EPS))}" x2="${P(X(R0))}" y2="${P(gBot)}" style="stroke:var(--muted);stroke-width:1;stroke-dasharray:2 3"/>`;
    math(X(R0) + 4, gBot - 6, "r_0", "var(--muted)", "start");
    // Kurvene, klippet til rammen.
    const path = (fn) => {
      let d = "";
      let on = false;
      for (let i = 0; i <= 240; i++) {
        const rr = RA + ((RB - RA) * i) / 240;
        const u = fn(rr);
        if (u > UB) { on = false; continue; }
        d += `${on ? "L" : "M"}${P(X(rr))} ${P(Y(u))}`;
        on = true;
      }
      return d;
    };
    g += `<path d="${path(PA)}" style="fill:none;stroke:var(--orange);stroke-width:${lj ? 1.8 : 2.6};stroke-dasharray:7 5;opacity:${lj ? 0.75 : 1}"/>`;
    g += `<path d="${path(LJ)}" style="fill:none;stroke:var(--accent);stroke-width:${lj ? 2.6 : 1.8};opacity:${lj ? 1 : 0.75}"/>`;
            // Energilinjen mellom vendepunktene, middelavstanden og prikken.
    const [r1, r2] = turning(U, Etot);
    const yE = Y(Etot);
    const x2 = Math.min(X(r2), gx1);
    g += `<line x1="${P(X(r1))}" y1="${P(yE)}" x2="${P(x2)}" y2="${P(yE)}" style="stroke:var(--fg);stroke-width:1.6"/>`;
    math(x2 + 4 < gx1 - 10 ? x2 + 4 : x2 - 4, yE - 5, "E", "var(--fg)", x2 + 4 < gx1 - 10 ? "start" : "end");
    const xm = X(orb.mean);
    g += `<line x1="${P(xm)}" y1="${P(yE - 9)}" x2="${P(xm)}" y2="${P(yE + 9)}" style="stroke:var(--fg);stroke-width:3;stroke-linecap:round"/>`;
    const below = yE + 23 + (wide ? 3 : 0) < gBot - 22;
    math(xm, below ? yE + 23 + (wide ? 3 : 0) : yE - 14, "\\langle r\\rangle", "var(--fg)");
    // Merker for r₀ og ⟨r⟩ under atomene.
    const yt = ya + rAt + 6;
    g += `<line x1="${P(X(R0))}" y1="${P(yt)}" x2="${P(X(R0))}" y2="${P(yt + 8)}" style="stroke:var(--muted);stroke-width:1.4"/>`;
    g += `<line x1="${P(xm)}" y1="${P(yt)}" x2="${P(xm)}" y2="${P(yt + 8)}" style="stroke:var(--fg);stroke-width:3;stroke-linecap:round"/>`;
    // Fra atomet ned til prikken på kurven.
    g += `<line x1="${P(xR)}" y1="${P(ya + rAt + 2)}" x2="${P(xR)}" y2="${P(Y(U(r)))}" style="stroke:var(--fg);stroke-width:1;stroke-dasharray:2 4;opacity:0.4"/>`;
    g += `<circle cx="${P(xR)}" cy="${P(Y(U(r)))}" r="6" style="fill:var(--fg);stroke:var(--canvas-bg);stroke-width:2"/>`;

    const shift = orb.mean - R0;
    stage.innerHTML =
      `<svg width="100%" height="100%" viewBox="0 0 ${P(w)} ${P(h)}" role="img" ` +
      `aria-label="Argonpar i ${lj ? "Lennard-Jones-brønnen" : "parabelen"} med E = ${state.E.toFixed(1)} meV. Middelavstanden er ${shift.toFixed(2)} Å ${shift >= 0 ? "over" : "under"} r₀." ` +
      `style="display:block;user-select:none;-webkit-user-select:none">${g}</svg>`;
  }

  // ── animasjonen ──
  let raf = 0;
  let last = 0;
  let visible = false;
  function frame(now) {
    raf = 0;
    if (signal.aborted) return;
    const dt = Math.max(0, Math.min(0.05, (now - last) / 1000 || 0));
    last = now;
    tau += dt;
    render();
    if (visible && playing) raf = requestAnimationFrame(frame);
  }
  function start() {
    if (raf || !playing || !visible) return;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  }
  const io = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) start();
  }, { threshold: 0 });
  io.observe(stage);
  signal.addEventListener("abort", () => {
    io.disconnect();
    if (raf) cancelAnimationFrame(raf);
  }, { once: true });

  onResize(render);
  render();
  start();
}
