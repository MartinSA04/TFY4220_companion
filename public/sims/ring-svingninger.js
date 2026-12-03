/**
 * Svingningene på en ring, for TFY4220, modulen «Fononer og varmekapasitet».
 *
 * N celler sitter på en ring, med fjær C mellom nærmeste naboer, så atom N + 1 er atom 1: det er
 * de periodiske grensebetingelsene. Med «Én atomtype» har hver celle ett atom (masse M), med «To
 * atomtyper» ett tungt (M₁ = 2M₂, aksentfarge) og ett lett (oransje), som i kjeden med to atomtyper.
 *
 * Til venstre svinger ringen i svingningen leseren har valgt: atomene beveger seg langs ringen, og
 * utsvinget er tegnet radielt utenfor ringen som en lukket bølge, så du ser at bølgen går et helt
 * antall ganger rundt. Til høyre er dispersjonsrelasjonen fra −π/a til π/a, med de N tillatte
 * bølgevektorene k = 2πm/(Na) som prikker på grenen (2N med to atomtyper). Ytterst til høyre er de
 * samme prikkene flyttet vannrett over til ω-aksen og stablet etter frekvens: antallet i hvert
 * frekvensintervall, altså tilstandstettheten D(ω).
 *
 * Laget for skjermen på en datamaskin: ringen og grafen side om side i høyden fra propen `height`.
 * Er scenen smalere enn WIDE_MIN (en telefon), står ringen over grafen, og scenen får høyden NARROW_H.
 *
 * Leseren velger svingning ved å trykke på en prikk, og N med glidebryteren.
 *
 * Kontrakt: default-eksporter init(api), api = { stage, controls, getSize, onResize, signal }.
 */

import { choiceRow } from "./_controls.js";

const HALO = "paint-order:stroke;stroke:var(--canvas-bg);stroke-width:4px;stroke-linejoin:round";
const P = (x) => x.toFixed(1);
const TXT = (size = "var(--text-xs)") => `font-family:var(--font-mono);font-size:${size};fill:var(--fg);${HALO}`;
const PI = Math.PI;
const HEAVY = "var(--accent)";
const LIGHT = "var(--orange)";
const MRATIO = 2; // M₁/M₂ med to atomtyper
const WIDE_MIN = 600; // smalere scene: ringen over grafen
const NARROW_H = 470; // scenens høyde da

/** ω² for kjeden med to atomtyper, C = 1, M₂ = 1, M₁ = m, k i enheter av 1/a. */
function omega2(k, m) {
  const s = 1 + 1 / m;
  const disc = Math.sqrt(Math.max(0, s * s - (4 / m) * Math.sin(k / 2) ** 2));
  return { ak: Math.max(0, s - disc), op: s + disc };
}
/** ω for én atomtype, C = M = 1 (toppen 2). For to atomtyper skaleres toppen til samme høyde. */
function omegaOf(k, two, br) {
  if (!two) return 2 * Math.abs(Math.sin(k / 2));
  return Math.sqrt(omega2(k, MRATIO)[br]);
}
/** (u, v) for to atomtyper som komplekse tall [re, im], normert så den største er 1. */
function modeTwo(k, br) {
  const m = MRATIO;
  const w2 = omega2(k, m)[br];
  const r1 = [[1 + Math.cos(k), -Math.sin(k)], [2 - m * w2, 0]];
  const r2 = [[2 - w2, 0], [1 + Math.cos(k), Math.sin(k)]];
  const nrm = (r) => Math.hypot(...r[0], ...r[1]);
  const r = nrm(r1) >= nrm(r2) ? r1 : r2;
  const big = Math.max(Math.hypot(...r[0]), Math.hypot(...r[1]));
  if (big < 1e-6) return br === "ak" ? [[1, 0], [0, 0]] : [[0, 0], [1, 0]];
  return [[r[0][0] / big, r[0][1] / big], [r[1][0] / big, r[1][1] / big]];
}
/** De tillatte m-ene for N celler: k = 2πm/N i (−π, π]. */
function allowedM(N) {
  const lo = -Math.ceil(N / 2) + 1;
  const out = [];
  for (let m = lo; m <= Math.floor(N / 2); m++) out.push(m);
  return out;
}

export const usesMath = true;

export default function init({ stage, controls, getSize, onResize, signal, mathLabels, tex }) {
  const state = { N: 6, two: false, m: 1, br: "ak" };
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let playing = !reduceMotion;
  let t = 0;
  let geo = null;

  // ── kontroller ──
  const label = document.createElement("label");
  const name = document.createElement("span");
  name.innerHTML = tex("N");
  label.append(name, " ");
  const out = document.createElement("output");
  const input = document.createElement("input");
  input.type = "range";
  input.min = "3";
  input.max = "40";
  input.step = "1";
  input.value = String(state.N);
  input.setAttribute("aria-label", "Antall celler N på ringen");
  label.append(out, input);
  const syncN = () => (out.textContent = String(state.N));
  syncN();
  input.addEventListener("input", () => {
    const k = (2 * PI * state.m) / state.N;
    state.N = Number(input.value);
    // Behold k så nær som mulig.
    const ms = allowedM(state.N);
    let best = ms[0];
    for (const m of ms) if (Math.abs((2 * PI * m) / state.N - k) < Math.abs((2 * PI * best) / state.N - k)) best = m;
    state.m = best;
    syncN();
    render();
  }, { signal });

  const kind = choiceRow({
    ariaLabel: "Atomtyper i cellen",
    items: [{ value: "en", label: "Én atomtype" }, { value: "to", label: "To atomtyper" }],
    onPick: (v) => {
      state.two = v === "to";
      if (!state.two) state.br = "ak";
      kind.sync(v);
      render();
    },
    signal,
  });
  kind.sync("en");
  // choiceRow tar en hel rad; på en bred scene får den stå på raden med glideren og knappen.
  kind.el.style.flexBasis = "auto";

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
  controls.append(label, playBtn, kind.el);

  function render() {
    const { w, h: hProp } = getSize();
    const wide = w >= WIDE_MIN;
    const h = wide ? hProp : NARROW_H;
    if (stage.style.height !== h + "px") stage.style.height = h + "px";
    if (w < 200 || h < 300) return;
    mathLabels.clear();
    // KaTeX-etiketter; y er grunnlinja til en SVG-tekst på samme sted, så midten ligger 4 px over.
    const math = (x, y, src, color, anchor = "middle", size = 12) => mathLabels.add(x, y - 4, src, { color, anchor, size, halo: true });
    const { N, two } = state;
    const k = (2 * PI * state.m) / N;
    const br = two ? state.br : "ak";
    const om = omegaOf(k, two, br);
    const wTop = two ? Math.sqrt(omega2(0, MRATIO).op) : 2; // høyeste frekvens
    const phase = om * 2.2 * t;
    let g = "";

    // ── ringen ──
    const nat = two ? 2 * N : N;
    // Bred: ringen i en kolonne til venstre, i full høyde. Smal: ringen øverst.
    const ringH = wide ? h : Math.min(230, h * 0.46);
    const R = wide ? Math.max(40, Math.min(h / 2 - 52, 104, w * 0.2 - 47)) : Math.max(40, Math.min(ringH / 2 - 36, w / 2 - 70, 96));
    const sp = (2 * PI * R) / nat; // buelengde mellom naboatomer
    const rAt = Math.max(2.2, Math.min(9, sp * 0.28));
    const amp = Math.min(sp * 0.3, 10); // utsving langs ringen, i px
    const wAmp = Math.min(16, R * 0.2); // utsving tegnet radielt
    const Rw = R + rAt + 10 + wAmp; // radius til den tegnede bølgen
    const ringW = 2 * Rw + 24; // kolonnen til ringen når scenen er bred
    const cx = wide ? ringW / 2 : w / 2;
    const cy = wide ? h / 2 : 12 + ringH / 2;
    // Utsvinget til atom j: én atomtype u_n = cos(kn − φ); to atomtyper Re[A e^{i(kn − φ)}].
    const [U, V] = two ? modeTwo(k, br) : [[1, 0], [0, 0]];
    const disp = (j) => {
      const n = two ? Math.floor(j / 2) : j;
      const A = two ? (j % 2 === 0 ? U : V) : U;
      return A[0] * Math.cos(k * n - phase) - A[1] * Math.sin(k * n - phase);
    };
    const ang = (j) => -PI / 2 + (2 * PI * j) / nat; // atom 0 øverst, med klokka
    g += `<circle cx="${P(cx)}" cy="${P(cy)}" r="${P(R)}" style="fill:none;stroke:var(--muted);stroke-width:1.2;opacity:0.55"/>`;
    g += `<circle cx="${P(cx)}" cy="${P(cy)}" r="${P(R + rAt + 10)}" style="fill:none;stroke:var(--border-strong);stroke-width:1"/>`;
    // Den tegnede bølgen: én lukket kurve per atomtype gjennom prikkene utenfor ringen.
    const subl = two ? [[0, HEAVY], [1, LIGHT]] : [[0, "var(--fg)"]];
    for (const [s, col] of subl) {
      let d = "";
      const pts = [];
      for (let j = s; j < nat; j += two ? 2 : 1) {
        const a = ang(j);
        const rr = Rw - wAmp + wAmp * disp(j);
        pts.push([cx + rr * Math.cos(a), cy + rr * Math.sin(a)]);
      }
      if (!two) {
        // Glatt kurve: bølgen med k mellom atomene.
        const M = Math.max(120, nat * 8);
        for (let i = 0; i <= M; i++) {
          const jj = (i / M) * nat;
          const a = -PI / 2 + (2 * PI * jj) / nat;
          const rr = Rw - wAmp + wAmp * Math.cos(k * jj - phase);
          d += `${i ? "L" : "M"}${P(cx + rr * Math.cos(a))} ${P(cy + rr * Math.sin(a))}`;
        }
        g += `<path d="${d}Z" style="fill:none;stroke:var(--accent);stroke-width:1.8;opacity:0.85"/>`;
      } else {
        pts.forEach(([x, y], i) => (d += `${i ? "L" : "M"}${P(x)} ${P(y)}`));
        g += `<path d="${d}Z" style="fill:none;stroke:${col};stroke-width:1.4;opacity:0.6"/>`;
      }
      const rd = Math.max(1.6, Math.min(3.4, rAt * 0.5));
      for (const [x, y] of pts) g += `<circle cx="${P(x)}" cy="${P(y)}" r="${P(rd)}" style="fill:${col}"/>`;
    }
    // Atomene, flyttet langs ringen.
    for (let j = 0; j < nat; j++) {
      const a = ang(j) + (amp * disp(j)) / R;
      const heavy = !two || j % 2 === 0;
      const r = two && !heavy ? rAt * 0.8 : rAt;
      g += `<circle cx="${P(cx + R * Math.cos(a))}" cy="${P(cy + R * Math.sin(a))}" r="${P(r)}" style="fill:${heavy ? HEAVY : LIGHT};stroke:var(--canvas-bg);stroke-width:1"/>`;
    }
    // Merk celle 1, 2 og N når det er plass.
    if (N <= 16) {
      const lab = (cell, text) => {
        const j = two ? 2 * cell : cell;
        const a = ang(j);
        const rr = R - rAt - 11;
        if (text === "N") math(cx + rr * Math.cos(a), cy + rr * Math.sin(a) + 4, "N", "var(--muted)");
        else g += `<text x="${P(cx + rr * Math.cos(a))}" y="${P(cy + rr * Math.sin(a) + 4)}" text-anchor="middle" style="${TXT()};fill:var(--muted)">${text}</text>`;
      };
      lab(0, "1");
      if (N >= 3) lab(1, "2");
      lab(N - 1, "N");
    }
    math(cx, cy + 4, `N = ${N}`, "var(--muted)", "middle", 13.5);
    g += `<text x="10" y="${P(cy - Rw + 4)}" style="${TXT()};fill:var(--muted)">utsvinget</text>`;

    // ── dispersjonsrelasjonen og tilstandstettheten ──
    const gTop = wide ? 20 : 12 + ringH + 18;
    const gBot = h - 26;
    const gx0 = wide ? ringW + 26 : 16;
    const split = w < 480 ? 0.62 : 0.68;
    const gx1 = gx0 + (w - gx0 - 12) * split;
    const hx0 = gx1 + 22; // histogrammets venstre kant (ω-aksen)
    const hx1 = w - 12;
    const top = wTop * 1.1;
    const X = (kk) => gx0 + ((kk + PI) / (2 * PI)) * (gx1 - gx0);
    const Y = (o) => gBot - (o / top) * (gBot - gTop);
    // Gapet.
    if (two) {
      const wA = Math.sqrt(omega2(PI, MRATIO).ak);
      const wO = Math.sqrt(omega2(PI, MRATIO).op);
      g += `<rect x="${P(gx0)}" y="${P(Y(wO))}" width="${P(hx1 - gx0)}" height="${P(Y(wA) - Y(wO))}" style="fill:var(--muted);fill-opacity:0.14"/>`;
      g += `<text x="${P((hx0 + hx1) / 2)}" y="${P((Y(wA) + Y(wO)) / 2 + 4)}" text-anchor="middle" style="${TXT()};fill:var(--muted)">gap</text>`;
    }
    // Akser.
    g += `<line x1="${P(gx0)}" y1="${P(gBot)}" x2="${P(gx1)}" y2="${P(gBot)}" style="stroke:var(--muted);stroke-width:1"/>`;
    g += `<line x1="${P(X(0))}" y1="${P(gTop)}" x2="${P(X(0))}" y2="${P(gBot)}" style="stroke:var(--muted);stroke-width:1"/>`;
    for (const [kk, lab] of [[-PI, "-\\pi/a"], [0, "0"], [PI, "\\pi/a"]]) {
      g += `<line x1="${P(X(kk))}" y1="${P(gBot)}" x2="${P(X(kk))}" y2="${P(gBot + 4)}" style="stroke:var(--muted);stroke-width:1"/>`;
      if (kk === 0) g += `<text x="${P(X(kk))}" y="${P(gBot + 16)}" text-anchor="middle" style="${TXT()};fill:var(--muted)">0</text>`;
      else math(X(kk), gBot + 16, lab, "var(--muted)", kk < 0 ? "start" : "end");
    }
    math(X(0) + 6, gTop + 10, "\\omega", "var(--muted)", "start");
    math(X(PI / 2), gBot + 16, "k", "var(--muted)");
    // Grenene, tynne.
    const brs = two ? ["ak", "op"] : ["ak"];
    for (const b of brs) {
      let d = "";
      for (let i = 0; i <= 160; i++) {
        const kk = -PI + (2 * PI * i) / 160;
        d += `${i ? "L" : "M"}${P(X(kk))} ${P(Y(omegaOf(kk, two, b)))}`;
      }
      g += `<path d="${d}" style="fill:none;stroke:var(--muted);stroke-width:1.4"/>`;
    }
    // Histogrammet: ω-aksen og bakgrunn.
    g += `<line x1="${P(hx0)}" y1="${P(gTop)}" x2="${P(hx0)}" y2="${P(gBot)}" style="stroke:var(--muted);stroke-width:1"/>`;
    math(hx0 + 4, gTop + 10, "D(\\omega)", "var(--muted)", "start");
    // De tillatte svingningene.
    const ms = allowedM(N);
    const modes = [];
    for (const b of brs) for (const m of ms) {
      const kk = (2 * PI * m) / N;
      modes.push({ m, b, k: kk, w: omegaOf(kk, two, b) });
    }
    // Stabling etter frekvens, med intervallene lagt inn i hvert bånd så kantene faller på båndkantene.
    const bands = two
      ? [{ b: "ak", lo: 0, hi: Math.sqrt(omega2(PI, MRATIO).ak) }, { b: "op", lo: Math.sqrt(omega2(PI, MRATIO).op), hi: wTop }]
      : [{ b: "ak", lo: 0, hi: 2 }];
    const dW = wTop / 12;
    const bins = [];
    for (const bd of bands) {
      const nb = Math.max(1, Math.round((bd.hi - bd.lo) / dW));
      const step = (bd.hi - bd.lo) / nb;
      bd.bins = Array.from({ length: nb }, (_, j) => ({ y: Y(bd.lo + (j + 0.5) * step), h: Y(bd.lo) - Y(bd.lo + step), list: [] }));
      bins.push(...bd.bins);
      bd.step = step;
      bd.nb = nb;
    }
    for (const md of modes) {
      const bd = bands.find((x) => x.b === md.b);
      const j = Math.max(0, Math.min(bd.nb - 1, Math.floor((md.w - bd.lo) / bd.step)));
      bd.bins[j].list.push(md);
    }
    const maxCount = Math.max(...bins.map((b) => b.list.length), 1);
    const binH = Math.min(...bins.map((b) => b.h));
    const dotD = Math.min(binH * 0.9, (hx1 - hx0 - 8) / maxCount, 11);
    const rMode = Math.max(wide ? 2.6 : 1.8, Math.min(4.2, (X(PI) - X(-PI)) / (2 * modes.length / brs.length) * 0.45));
    bins.forEach((bin) => {
      const yc = bin.y;
      bin.list.forEach((md, j) => {
        const sel = md.m === state.m && md.b === br;
        g += `<circle cx="${P(hx0 + 5 + dotD * (j + 0.5))}" cy="${P(yc)}" r="${P(Math.max(1.6, dotD * 0.42))}" style="fill:${sel ? "var(--fg)" : "var(--accent)"}"/>`;
      });
    });
    // Prikkene på grenene.
    for (const md of modes) {
      const sel = md.m === state.m && md.b === br;
      if (sel) continue;
      g += `<circle cx="${P(X(md.k))}" cy="${P(Y(md.w))}" r="${P(rMode)}" style="fill:var(--accent)"/>`;
    }
    // −π/a er samme svingning som π/a: en hul ring der.
    if (N % 2 === 0) {
      for (const b of brs) g += `<circle cx="${P(X(-PI))}" cy="${P(Y(omegaOf(PI, two, b)))}" r="${P(rMode)}" style="fill:none;stroke:var(--accent);stroke-width:1.2;opacity:0.7"/>`;
    }
    // Den valgte, med en stiplet linje over til histogrammet.
    const sx = X(k);
    const sy = Y(om);
    g += `<line x1="${P(sx)}" y1="${P(sy)}" x2="${P(hx0)}" y2="${P(sy)}" style="stroke:var(--fg);stroke-width:1;stroke-dasharray:2 4;opacity:0.5"/>`;
    g += `<circle cx="${P(sx)}" cy="${P(sy)}" r="${P(rMode + 3)}" style="fill:var(--fg);stroke:var(--canvas-bg);stroke-width:2"/>`;
    geo = { X, Y, gTop, gBot, gx0, gx1, modes };

    stage.innerHTML =
      `<svg width="100%" height="100%" viewBox="0 0 ${P(w)} ${P(h)}" role="img" ` +
      `aria-label="Ring med ${N} celler, ${two ? "to atomtyper" : "én atomtype"}. Valgt svingning m = ${state.m}${two ? (br === "ak" ? ", akustisk gren" : ", optisk gren") : ""}. ${modes.length} tillatte svingninger." ` +
      `style="display:block;user-select:none;-webkit-user-select:none;touch-action:pan-y">${g}</svg>`;
  }

  // ── velg svingning ──
  stage.tabIndex = 0;
  stage.setAttribute("aria-label", "Ring av atomer. Piltastene velger svingning, opp og ned bytter gren.");
  stage.addEventListener("pointerdown", (e) => {
    if (!geo) return;
    const rect = stage.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    if (y < geo.gTop - 14 || x < geo.gx0 - 14 || x > geo.gx1 + 10) return;
    let best = null;
    let bd = Infinity;
    for (const md of geo.modes) {
      const d = Math.hypot(geo.X(md.k) - x, geo.Y(md.w) - y);
      if (d < bd) { bd = d; best = md; }
    }
    if (best && bd < 40) {
      state.m = best.m;
      state.br = best.b;
      render();
    }
  }, { signal });
  stage.addEventListener("keydown", (e) => {
    const ms = allowedM(state.N);
    const i = ms.indexOf(state.m);
    if (e.key === "ArrowRight") state.m = ms[Math.min(ms.length - 1, i + 1)];
    else if (e.key === "ArrowLeft") state.m = ms[Math.max(0, i - 1)];
    else if (e.key === "ArrowUp" && state.two) state.br = "op";
    else if (e.key === "ArrowDown") state.br = "ak";
    else return;
    e.preventDefault();
    render();
  }, { signal });

  // ── animasjonen ──
  let raf = 0;
  let last = 0;
  let visible = false;
  function frame(now) {
    raf = 0;
    if (signal.aborted) return;
    const dt = Math.max(0, Math.min(0.05, (now - last) / 1000 || 0));
    last = now;
    t += dt;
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
