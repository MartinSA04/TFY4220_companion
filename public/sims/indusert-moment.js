/**
 * Indusert moment i et atom, for TFY4220, modulen «Diamagnetisme og paramagnetisme».
 *
 * Modellen (Kittel kap. 11, Langevin): én sirkulær bane med radius ρ rundt kjernen i et vannrett plan og to
 * elektroner som går rundt hver sin vei. Feltet μ0H peker opp. Uten felt går begge med vinkelfarten ω0, og
 * momentene til de to banene, μ = −eωρ²/2 langs aksen, er like store og motsatt rettet. Et elektron som går mot
 * klokka sett ovenfra, er en strøm med klokka, så banen har momentet NED; banen til det andre har momentet OPP.
 * Når feltet vokser, gir Faradays lov et elektrisk felt langs banen som går med klokka sett ovenfra. Kraften −eE
 * på et elektron går da mot klokka for begge: elektronet som går mot klokka, får vinkelfarten ω0 + Δω, og det som
 * går med klokka, ω0 − Δω, med Δω = eB/2m (Larmor). Δω følger feltet selv, ikke hvor fort det endrer seg, så
 * farten blir stående så lenge feltet står på, og Δω avhenger ikke av ρ. Summen av de to momentene er eΔωρ² ned,
 * mot feltet, og vokser med ρ². Når feltet minker, snur alt.
 *
 * Tegningen: banen i skråprojeksjon (ellipse med høyde/bredde 0,35; den nære halvdelen er den nedre, og den
 * bakre er tegnet svakere), med en stiplet radius ρ fra kjernen. Elektronene er prikker med en hale bak seg langs
 * banen; halen dekker vinkelen ω·0,32 s, så den raskeste har lengst hale (målt i vinkel). Ved kjernen står
 * momentene til de to banene som tynne accent-piler side om side (opp til venstre, ned til høyre) og summen som en
 * tykkere oransje pil midt mellom dem, alle tre i samme skala (lengde ∝ ωρ²), så den oransje er forskjellen
 * mellom de tynne. Pilene er ikke i skala med banen og kan stikke ut av den. Feltlinjene er loddrette over hele
 * scenen og tydeligere jo sterkere feltet er (ingen uten felt), og pilen μ0H blir lengre med feltet (en blek stubb
 * uten felt). Mens feltet endrer seg, står fiolette piler E langs banen (med klokka når feltet vokser), lengre jo
 * fortere feltet endrer seg (dB/dt glattet over 0,12 s); de blekner over et halvt sekund etter at glideren
 * stopper. Med redusert bevegelse står E-pilene i 0,7 s etter siste endring og forsvinner så.
 *
 * Ikke i skala: feltet (glideren går fra 0 til 1 uten enhet) og Δω, som er overdrevet til Δω/ω0 = 0,35 ved
 * fullt felt (i et atom i 1 T er forholdet rundt en milliondel). Én runde tar 2,6 s uten felt.
 *
 * Laget for PC: fra 600 px bredde er scenen én bred tegning i høyden fra <Simulation height>. Smalere scener
 * tegner den samme scenen smalere og setter høyden til STACK_H.
 *
 * Kontrakt: default-eksporter init(api), api = { stage, controls, getSize, onResize, signal, mathLabels, tex }.
 */

const K = 0.35; // høyde/bredde for banen sett på skrå
const DW = 0.35; // Δω/ω0 ved fullt felt
const W0 = (2 * Math.PI) / 2.6; // rad/s, ω0
const TRAIL = 0.32; // s, halen dekker vinkelen ω·TRAIL
const TAU_E = 0.12; // s, glatting av dB/dt
const R_E = 0.4; // 1/s, dB/dt som gir 63 % av full lengde på E-pilene
const PHI_E = 0.85; // rad, buen til en E-pil ved full lengde
const WIDE = 600;
const STACK_H = 440;

const P = (x) => x.toFixed(1);
const TAU = 2 * Math.PI;

export const usesMath = true;

export default function init({ stage, controls, getSize, onResize, signal, mathLabels, tex }) {
  const state = { f: 0, rho: 0.75 };
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let playing = !reduceMotion;
  // Vinklene langs banen, θ = 0 til høyre og θ = π/2 bakerst; θ øker mot klokka sett ovenfra.
  let thA = -Math.PI / 2 + 0.6; // går mot klokka
  let thB = Math.PI / 2 + 0.6; // går med klokka
  let eRate = 0; // glattet dF/dt, med fortegn (positiv når feltet vokser)
  let fPrev = 0; // feltet ved forrige bilde
  let eTimer = 0;

  // ── kontroller ──
  function slider(html, min, max, step, value, aria) {
    const label = document.createElement("label");
    // navn og symbol i ett spenn, så det står på én linje over glideren
    const head = document.createElement("span");
    head.innerHTML = html;
    const input = document.createElement("input");
    input.type = "range";
    input.min = String(min);
    input.max = String(max);
    input.step = String(step);
    input.value = String(value);
    input.setAttribute("aria-label", aria);
    label.append(head, input);
    controls.append(label);
    return input;
  }
  const fIn = slider(`Felt ${tex("\\mu_0 H")}`, 0, 1, 0.01, state.f, "Feltet μ0H, ikke i skala");
  const rIn = slider(`Radius ${tex("\\rho")}`, 0.5, 1, 0.01, state.rho, "Radien ρ til banen");
  const playBtn = document.createElement("button");
  playBtn.type = "button";
  playBtn.className = "sim-btn";
  const syncPlay = () => (playBtn.textContent = playing ? "Pause" : "Spill av");
  syncPlay();
  controls.append(playBtn);

  const loopAllowed = () => !reduceMotion || playing;
  // Løkka går mens elektronene går, og ellers til E-pilene har bleknet.
  const needLoop = () => loopAllowed() && (playing || eRate !== 0 || fPrev !== state.f);
  fIn.addEventListener("input", () => {
    const old = state.f;
    state.f = Number(fIn.value);
    if (state.f === old) return;
    if (loopAllowed()) {
      if (!raf) fPrev = old;
      start();
    } else {
      // Redusert bevegelse og pause: E-pilene står mens glideren flyttes og forsvinner etterpå.
      fPrev = state.f;
      eRate = Math.sign(state.f - old) * R_E * 1.6;
      clearTimeout(eTimer);
      eTimer = setTimeout(() => {
        eRate = 0;
        render();
      }, 700);
    }
    if (!raf) render();
  }, { signal });
  rIn.addEventListener("input", () => {
    state.rho = Number(rIn.value);
    if (!raf) render();
  }, { signal });
  playBtn.addEventListener("click", () => {
    playing = !playing;
    syncPlay();
    start();
  }, { signal });

  function render() {
    const { w, h: hDesk } = getSize();
    const wide = w >= WIDE;
    const h = wide ? hDesk : STACK_H;
    if (stage.style.height !== `${h}px`) stage.style.height = stage.style.minHeight = `${h}px`;
    if (w < 200 || h < 300) return;
    mathLabels.clear();
    const MS = wide ? 15 : 14;
    const math = (x, y, src, color, anchor = "start") => mathLabels.add(x, y, src, { color, anchor, size: MS, halo: true });

    const f = state.f;
    const rho = state.rho;
    const cx = w / 2;
    const cy = h * 0.5;
    const Rmax = wide ? Math.min(0.4 * w, 330) : 0.43 * w;
    const R = rho * Rmax;
    const L = wide ? 0.32 * h : 0.3 * h; // lengden av ett banemoment ved ρ = 1 uten felt
    const dw = DW * f; // Δω/ω0
    const wA = W0 * (1 + dw);
    const wB = W0 * (1 - dw);
    // punkt på banen, og på en bane forskjøvet off px utover i tegningen
    const pt = (th, off = 0) => {
      const c = Math.cos(th);
      const s = Math.sin(th);
      let x = cx + R * c;
      let y = cy - K * R * s;
      if (off) {
        const nx = c / R;
        const ny = -s / (K * R);
        const n = Math.hypot(nx, ny);
        x += (off * nx) / n;
        y += (off * ny) / n;
      }
      return [x, y];
    };
    const front = (th) => Math.sin(th) < 0;
    const arcPath = (t0, t1, off = 0, n = 40) => {
      let d = "";
      for (let i = 0; i <= n; i++) {
        const [x, y] = pt(t0 + ((t1 - t0) * i) / n, off);
        d += `${i ? "L" : "M"}${P(x)} ${P(y)}`;
      }
      return d;
    };
    const head = (x, y, ux, uy, hl, hw, color, op = 1) =>
      `<path d="M${P(x)} ${P(y)}L${P(x - ux * hl - uy * hw)} ${P(y - uy * hl + ux * hw)}L${P(x - ux * hl + uy * hw)} ${P(y - uy * hl - ux * hw)}Z" style="fill:${color};opacity:${op}"/>`;
    // loddrett pil fra y0 til y1, hodet ved y1
    const vArrow = (x, y0, y1, color, sw, hl, hw, op = 1) => {
      const len = Math.abs(y1 - y0);
      if (len < 1) return "";
      const u = Math.sign(y1 - y0);
      const k = Math.min(1, len / hl);
      const hl2 = hl * k;
      const hw2 = hw * k;
      let s = "";
      if (len > hl2 + 0.5) s += `<line x1="${P(x)}" y1="${P(y0)}" x2="${P(x)}" y2="${P(y1 - u * (hl2 - 1))}" style="stroke:${color};stroke-width:${sw};opacity:${op}"/>`;
      return s + head(x, y1, 0, u, hl2, hw2, color, op);
    };

    let back = "";
    let mid = "";
    let fore = "";

    // ── feltlinjene; den som ville stått tett inntil pilen μ0H, er utelatt ──
    const xF = wide ? 26 : 16;
    if (f > 0) {
      const sp = wide ? 64 : 50;
      const op = (0.15 + 0.4 * f).toFixed(2);
      const xs = [];
      for (let x = cx + sp / 2; x < w - 4; x += sp) xs.push(x, 2 * cx - x);
      const chev = [h * 0.13, h * 0.87];
      for (const x of xs) {
        if (Math.abs(x - xF) < 18) continue;
        back += `<line x1="${P(x)}" y1="4" x2="${P(x)}" y2="${P(h - 4)}" style="stroke:var(--muted);stroke-width:1.1;opacity:${op}"/>`;
        for (const y of chev) back += `<path d="M${P(x - 4.5)} ${P(y + 4)}L${P(x)} ${P(y - 1.5)}L${P(x + 4.5)} ${P(y + 4)}" style="fill:none;stroke:var(--muted);stroke-width:1.3;opacity:${op}"/>`;
      }
    }
    // pilen μ0H
    // Smal scene: over banen, så navnet går klar av E-pilene øverst til venstre også ved ρ = 1.
    const yFb = wide ? cy + 50 : cy - K * Rmax - 30;
    const lenF = 16 + ((wide ? 120 : 92) - 16) * f;
    back += vArrow(xF, yFb, yFb - lenF, "var(--muted)", 2.2, 10, 5, f > 0 ? 1 : 0.55);
    math(xF + 9, yFb - lenF + 7, "\\mu_0 H", f > 0 ? "var(--muted)" : "color-mix(in srgb, var(--muted) 60%, transparent)");

    // ── banen: den bakre halvdelen svakere. Banen er tynn og ligger under pilene ved kjernen, så de leses hele
    // også der de stikker ut av den; halene, E-pilene og elektronene på den nære halvdelen ligger over pilene. ──
    back += `<path d="${arcPath(0, Math.PI, 0, 60)}" style="fill:none;stroke:var(--muted);stroke-width:1.4;opacity:0.6"/>`;
    back += `<path d="${arcPath(Math.PI, TAU, 0, 60)}" style="fill:none;stroke:var(--muted);stroke-width:1.4"/>`;
    // radien
    back += `<line x1="${P(cx + 7)}" y1="${P(cy)}" x2="${P(cx + R)}" y2="${P(cy)}" style="stroke:var(--muted);stroke-width:1;stroke-dasharray:3 3"/>`;
    math(cx + R * 0.58, cy - 10, "\\rho", "var(--muted)", "middle");

    // ── E langs banen ──
    const level = 1 - Math.exp(-Math.abs(eRate) / R_E);
    if (level > 0.03) {
      const op = Math.min(1, level / 0.2);
      const phi = PHI_E * level;
      const grow = eRate > 0; // E med klokka (θ minker) når feltet vokser
      const off = wide ? 12 : 10;
      for (const tc of [Math.PI / 4, (3 * Math.PI) / 4, (5 * Math.PI) / 4, (7 * Math.PI) / 4]) {
        const t0 = grow ? tc + phi / 2 : tc - phi / 2; // halen
        const t1 = grow ? tc - phi / 2 : tc + phi / 2; // hodet
        const [hx, hy] = pt(t1, off);
        const [qx, qy] = pt(t1 + (t0 > t1 ? 0.02 : -0.02), off);
        const ul = Math.hypot(hx - qx, hy - qy) || 1;
        const ux = (hx - qx) / ul;
        const uy = (hy - qy) / ul;
        const hl = 9;
        // buen stopper ved foten av hodet
        let tEnd = t1;
        for (let i = 0; i < 30; i++) {
          const [x, y] = pt(tEnd, off);
          if (Math.hypot(x - hx, y - hy) >= hl - 1) break;
          tEnd += (t0 - t1) / 30;
        }
        const s =
          (Math.abs(tEnd - t0) > 0.01 ? `<path d="${arcPath(t0, tEnd, off, 24)}" style="fill:none;stroke:var(--violet);stroke-width:2.4;opacity:${op}"/>` : "") +
          head(hx, hy, ux, uy, hl, 4.5, "var(--violet)", op);
        if (front(tc)) fore += s;
        else back += s;
      }
      const [lx, ly] = pt((7 * Math.PI) / 4, off + (wide ? 22 : 20));
      math(lx, ly, "\\vec E", `color-mix(in srgb, var(--violet) ${Math.round(op * 100)}%, transparent)`, "middle");
    }

    // ── halene og elektronene ──
    const NT = 12;
    const sw = wide ? 3.6 : 3.2;
    const tail = (th, dir, om) => {
      // dir = +1 mot klokka; halen ligger bak elektronet
      const span = om * TRAIL;
      for (let j = 0; j < NT; j++) {
        const a0 = th - dir * span * (1 - j / NT);
        const a1 = th - dir * span * (1 - (j + 1) / NT);
        const s = `<path d="${arcPath(a0, a1, 0, 3)}" style="fill:none;stroke:var(--accent);stroke-width:${sw};opacity:${(0.1 + 0.75 * ((j + 0.5) / NT)).toFixed(2)}"/>`;
        if (front((a0 + a1) / 2)) fore += s;
        else back += s;
      }
    };
    tail(thA, 1, wA);
    tail(thB, -1, wB);
    const er = wide ? 5.5 : 5;
    const dot = (th) => {
      const [x, y] = pt(th);
      return `<circle cx="${P(x)}" cy="${P(y)}" r="${er}" style="fill:var(--accent);stroke:var(--canvas-bg);stroke-width:1.2"/>`;
    };

    // ── momentene ved kjernen ──
    const r2 = rho * rho;
    const lenUp = L * r2 * (1 - dw); // banen som går med klokka: momentet opp
    const lenDn = L * r2 * (1 + dw); // banen som går mot klokka: momentet ned
    const lenNet = lenDn - lenUp;
    const dx = wide ? 14 : 12;
    mid += vArrow(cx - dx, cy, cy - lenUp, "var(--accent)", 2.2, 9, 4.2);
    mid += vArrow(cx + dx, cy, cy + lenDn, "var(--accent)", 2.2, 9, 4.2);
    mid += vArrow(cx, cy, cy + lenNet, "var(--orange)", 4, 12, 6.5);
    mid += `<circle cx="${P(cx)}" cy="${P(cy)}" r="6" style="fill:var(--bg-elevated);stroke:var(--border-strong);stroke-width:1.4"/>`;

    let g = back;
    for (const th of [thA, thB]) if (!front(th)) g += dot(th);
    g += mid + fore;
    for (const th of [thA, thB]) if (front(th)) g += dot(th);

    let aria;
    if (f === 0) aria = "Uten felt går de to elektronene rundt like fort hver sin vei, og momentene til de to banene er like store og motsatt rettet, så summen er null.";
    else aria = "Feltet peker opp. Elektronet som går mot klokka sett ovenfra, går raskere, og det som går med klokka, går saktere; summen av momentene peker ned, mot feltet.";
    if (level > 0.03) aria += eRate > 0 ? " Feltet vokser, og det elektriske feltet langs banen går med klokka." : " Feltet minker, og det elektriske feltet langs banen går mot klokka.";
    stage.innerHTML =
      `<svg width="100%" height="100%" viewBox="0 0 ${P(w)} ${P(h)}" role="img" aria-label="${aria}" ` +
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
    if (dt > 0) {
      const raw = (state.f - fPrev) / dt;
      fPrev = state.f;
      eRate += (raw - eRate) * (1 - Math.exp(-dt / TAU_E));
      if (Math.abs(eRate) < 0.005 && raw === 0) eRate = 0;
    }
    if (playing) {
      thA = (thA + W0 * (1 + DW * state.f) * dt) % TAU;
      thB = (thB - W0 * (1 - DW * state.f) * dt + TAU) % TAU;
    }
    render();
    if (visible && needLoop()) raf = requestAnimationFrame(frame);
  }
  function start() {
    if (raf || !visible || !needLoop()) return;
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
    clearTimeout(eTimer);
    if (raf) cancelAnimationFrame(raf);
  }, { once: true });

  onResize(render);
  render();
  start();
}
