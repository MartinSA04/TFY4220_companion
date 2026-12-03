/**
 * Bølger på kjeden, for TFY4220, modulen «Gittersvingninger og fononer».
 *
 * Én kjede av like atomer med fjærer mellom nærmeste naboer, og én bølge på den. Leseren velger
 * bølgevektoren k ved å dra langs dispersjonsrelasjonen nederst, ω(k) = 2√(C/M)|sin(ka/2)|, tegnet
 * fra k = −π/a til 3π/a med første Brillouin-sone tonet.
 *
 * Midt i rammen står kjeden: atomene svinger langs kjeden, utsvinget u_n = A cos(kna − ωt), og
 * fjærene strekkes og trykkes sammen. Over kjeden er det samme utsvinget tegnet på tvers: en prikk
 * rett over likevektsplassen til hvert atom, i høyden u_n. Gjennom prikkene går bølgen med k i
 * sonen som en heltrukket kurve. Når den valgte k ligger utenfor sonen, er bølgen med den valgte k
 * tegnet grå i tillegg; den treffer de samme prikkene. På sonegrensen er bølgene med +π/a og −π/a
 * begge tegnet: de går hver sin vei, mens prikkene bare svinger opp og ned.
 *
 * Tiden går med frekvensen ω(k) (skalert til noen sekunder per svingning), så kjeden svinger
 * raskest på sonegrensen. Med prefers-reduced-motion står bildet stille.
 *
 * Kontrakt: default-eksporter init(api), api = { stage, controls, getSize, onResize, signal }.
 */

const HALO = "paint-order:stroke;stroke:var(--canvas-bg);stroke-width:4px;stroke-linejoin:round";
const P = (x) => x.toFixed(1);
const TXT = (size = "var(--text-xs)") => `font-family:var(--font-mono);font-size:${size};fill:var(--fg);${HALO}`;
const PI = Math.PI;

const KMIN = -PI;
const KMAX = 3 * PI;
const W = (k) => 2 * Math.abs(Math.sin(k / 2)); // ω i enheter av √(C/M), k i enheter av 1/a
/** k flyttet inn i første sone, (−π, π]. */
function reduce(k) {
  let r = k - 2 * PI * Math.round(k / (2 * PI));
  if (r <= -PI + 1e-9) r += 2 * PI;
  return r;
}
/** k som tekst i enheter av π/a, med desimalkomma og minustegn. */
function kText(k) {
  const q = k / PI;
  if (Math.abs(q) < 1e-6) return "0";
  const r = Math.round(q * 100) / 100;
  const s = Math.abs(r - Math.round(r)) < 1e-6 ? String(Math.abs(Math.round(r))) : Math.abs(r).toFixed(2).replace(".", ",");
  return `${r < 0 ? "−" : ""}${s === "1" ? "" : s}π/a`;
}

/** Det samme i TeX, til KaTeX-etikettene. */
const kTex = (k) => kText(k).replace("−", "-").replace(",", "{,}").replace("π", "\\pi");

export const usesMath = true;

export default function init({ stage, controls, getSize, onResize, signal, mathLabels }) {
  const state = { k: 0.2 * PI };
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let playing = !reduceMotion;
  let t = 0;
  let geo = null;
  let dragged = false;

  // ── kontroller ──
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
  controls.append(playBtn);

  function zig(x0, x1, y, n, amp) {
    // En fjær fra x0 til x1: rette stumper i endene og n tagger i midten.
    const L = x1 - x0;
    const e = Math.min(4, L * 0.15);
    let d = `M${P(x0)} ${P(y)}L${P(x0 + e)} ${P(y)}`;
    const zl = L - 2 * e;
    for (let i = 0; i < n; i++) {
      const xa = x0 + e + zl * ((i + 0.25) / n);
      const xb = x0 + e + zl * ((i + 0.75) / n);
      d += `L${P(xa)} ${P(y - amp)}L${P(xb)} ${P(y + amp)}`;
    }
    d += `L${P(x1 - e)} ${P(y)}L${P(x1)} ${P(y)}`;
    return d;
  }

  function render() {
    const { w, h } = getSize();
    if (w < 200 || h < 260) return;
    mathLabels.clear();
    // KaTeX-etiketter; y er grunnlinja til en SVG-tekst på samme sted, så midten ligger 4 px over.
    const math = (x, y, src, color, anchor = "middle", size = 12) => mathLabels.add(x, y - 4, src, { color, anchor, size, halo: true });
    const N = w < 480 ? 11 : 15;
    const sp = Math.min(54, (w - 40) / N);
    const x0 = (w - sp * (N - 1)) / 2; // likevektsplassen til atom 0
    const XA = (n) => x0 + n * sp;
    const k = state.k;
    const kr = reduce(k);
    const om = W(k);
    const phase = om * 2.2 * t; // ωt, skalert så en lang bølge svinger på noen sekunder
    const u = (kk, x) => Math.cos(kk * x - phase); // utsvinget i enheter av amplituden

    let g = "";
    // ── utsvinget tegnet på tvers ──
    const pTop = 12;
    const pAmp = Math.min(30, h * 0.075);
    const y1 = pTop + 16 + pAmp;
    g += `<line x1="${P(XA(-0.5))}" y1="${P(y1)}" x2="${P(XA(N - 0.5))}" y2="${P(y1)}" style="stroke:var(--border-strong);stroke-width:1"/>`;
    const curve = (kk, style) => {
      let d = "";
      const M = 240;
      for (let i = 0; i <= M; i++) {
        const x = -0.5 + ((N - 0) * i) / M;
        d += `${i ? "L" : "M"}${P(XA(x))} ${P(y1 - pAmp * u(kk, x))}`;
      }
      return `<path d="${d}" style="fill:none;${style}"/>`;
    };
    const onEdge = Math.abs(Math.abs(kr) - PI) < 1e-9;
    const other = Math.abs(k - kr) > 1e-9 ? k : onEdge ? -kr : null;
    if (other !== null) g += curve(other, "stroke:var(--muted);stroke-width:1.6;opacity:0.75");
    g += curve(kr, "stroke:var(--accent);stroke-width:2.2");
    for (let n = 0; n < N; n++) {
      g += `<line x1="${P(XA(n))}" y1="${P(y1)}" x2="${P(XA(n))}" y2="${P(y1 - pAmp * u(kr, n))}" style="stroke:var(--fg);stroke-width:1;opacity:0.35"/>`;
      g += `<circle cx="${P(XA(n))}" cy="${P(y1 - pAmp * u(kr, n))}" r="4" style="fill:var(--fg)"/>`;
    }
    // Navn på kurvene, oppe til høyre.
    let ly = pTop + 2;
    const lx = XA(N - 0.5);
    const krLab = `k = ${kTex(kr)}`;
    // Tre piksler høyere enn ordet til venstre: brøkstreken går under grunnlinja, og bølgen når opp hit.
    math(lx, ly + 6, krLab, "var(--accent)", "end");
    if (other !== null) {
      math(lx - 14 - mathLabels.width(krLab, 12), ly + 6, `k = ${kTex(other)}`, "var(--muted)", "end");
    }
    g += `<text x="${P(XA(-0.5))}" y="${P(ly + 9)}" style="${TXT()};fill:var(--muted)">utsvinget</text>`;

    // ── kjeden ──
    const yc = y1 + pAmp + 34;
    const r = Math.min(8, sp * 0.2);
    const A2 = sp * 0.26;
    const xs = [];
    for (let n = -1; n <= N; n++) xs.push(XA(n) + A2 * u(kr, n));
    // Fjærene, også ut mot kantene, der kjeden fortsetter.
    for (let i = 0; i < xs.length - 1; i++) {
      const fade = i === 0 || i === xs.length - 2;
      const xa = Math.max(xs[i] + r, 4);
      const xb = Math.min(xs[i + 1] - r, w - 4);
      if (xb - xa < 6) continue;
      g += `<path d="${zig(xa, xb, yc, 4, Math.min(5, sp * 0.1))}" style="fill:none;stroke:var(--muted);stroke-width:1.3;stroke-linejoin:round${fade ? ";opacity:0.4" : ""}"/>`;
    }
    for (let n = 0; n < N; n++) {
      // Likevektsplassen som en liten strek, så utsvinget synes.
      g += `<line x1="${P(XA(n))}" y1="${P(yc + r + 4)}" x2="${P(XA(n))}" y2="${P(yc + r + 9)}" style="stroke:var(--muted);stroke-width:1"/>`;
      g += `<circle cx="${P(xs[n + 1])}" cy="${P(yc)}" r="${P(r)}" style="fill:var(--accent);stroke:var(--canvas-bg);stroke-width:1.2"/>`;
    }
    // Avstanden a mellom to likevektsplasser.
    const ya = yc + r + 20;
    const na = Math.floor(N / 2) - 1;
    g += `<line x1="${P(XA(na))}" y1="${P(ya)}" x2="${P(XA(na + 1))}" y2="${P(ya)}" style="stroke:var(--muted);stroke-width:1"/>`;
    for (const n of [na, na + 1]) g += `<line x1="${P(XA(n))}" y1="${P(ya - 3)}" x2="${P(XA(n))}" y2="${P(ya + 3)}" style="stroke:var(--muted);stroke-width:1"/>`;
    math(XA(na + 0.5), ya + 13, "a", "var(--muted)");

    // ── dispersjonsrelasjonen ──
    const gTop = ya + 30;
    const gBot = h - 44;
    const gx0 = Math.max(16, x0 - sp * 0.5);
    const gx1 = Math.min(w - 16, XA(N - 0.5));
    const X = (kk) => gx0 + ((kk - KMIN) / (KMAX - KMIN)) * (gx1 - gx0);
    const Y = (o) => gBot - (o / 2.35) * (gBot - gTop);
    geo = { X, gx0, gx1, gTop, gBot };
    // Første Brillouin-sone.
    g += `<rect x="${P(X(-PI))}" y="${P(gTop)}" width="${P(X(PI) - X(-PI))}" height="${P(gBot - gTop)}" style="fill:var(--accent);fill-opacity:0.08"/>`;
    // Klammen under aksen merker første sone.
    const yb = gBot + 26;
    g += `<path d="M${P(X(-PI))} ${P(yb - 4)}L${P(X(-PI))} ${P(yb)}L${P(X(PI))} ${P(yb)}L${P(X(PI))} ${P(yb - 4)}" style="fill:none;stroke:var(--muted);stroke-width:1"/>`;
    g += `<text x="${P(X(0))}" y="${P(yb + 13)}" text-anchor="middle" style="${TXT()};fill:var(--muted)">første sone</text>`;
    // Akser.
    g += `<line x1="${P(gx0)}" y1="${P(gBot)}" x2="${P(gx1)}" y2="${P(gBot)}" style="stroke:var(--muted);stroke-width:1"/>`;
    g += `<line x1="${P(X(0))}" y1="${P(gTop)}" x2="${P(X(0))}" y2="${P(gBot)}" style="stroke:var(--muted);stroke-width:1"/>`;
    for (let m = -1; m <= 3; m++) {
      const xk = X(m * PI);
      g += `<line x1="${P(xk)}" y1="${P(gBot)}" x2="${P(xk)}" y2="${P(gBot + 4)}" style="stroke:var(--muted);stroke-width:1"/>`;
      if (m === 0) g += `<text x="${P(xk)}" y="${P(gBot + 16)}" text-anchor="middle" style="${TXT()};fill:var(--muted)">0</text>`;
      else {
        // Ytterst holdes merkelappen inne på scenen.
        const lab = `${m < 0 ? "-" : ""}${Math.abs(m) === 1 ? "" : Math.abs(m)}\\pi/a`;
        const hw = mathLabels.width(lab, 12) / 2 + 2;
        math(Math.min(w - hw, Math.max(hw, xk)), gBot + 16, lab, "var(--muted)");
      }
    }
    math(gx1, gBot - 6, "k", "var(--muted)", "end");
    math(X(0) + 6, gTop + 13, "\\omega", "var(--muted)", "start");
    // Toppen 2√(C/M).
    g += `<line x1="${P(gx0)}" y1="${P(Y(2))}" x2="${P(gx1)}" y2="${P(Y(2))}" style="stroke:var(--muted);stroke-width:1;stroke-dasharray:3 4;opacity:0.7"/>`;
    // Over linja midt i den venstre halvdelen av sonen: der er det ledig også på telefon, der
    // «dra langs kurven» fyller høyre side.
    math(X(-0.5 * PI), Y(2) - 7, "2\\sqrt{C/M}", "var(--muted)");
    // Kurven.
    let d = "";
    for (let i = 0; i <= 400; i++) {
      const kk = KMIN + ((KMAX - KMIN) * i) / 400;
      d += `${i ? "L" : "M"}${P(X(kk))} ${P(Y(W(kk)))}`;
    }
    g += `<path d="${d}" style="fill:none;stroke:var(--fg);stroke-width:2"/>`;
    // Merket for den valgte bølgen, og for den samme bølgen i sonen.
    if (Math.abs(k - kr) > 1e-9) {
      g += `<line x1="${P(X(k))}" y1="${P(Y(om))}" x2="${P(X(kr))}" y2="${P(Y(om))}" style="stroke:var(--accent);stroke-width:1.4;stroke-dasharray:4 3"/>`;
      g += `<circle cx="${P(X(kr))}" cy="${P(Y(om))}" r="6.5" style="fill:var(--canvas-bg);stroke:var(--accent);stroke-width:2.2"/>`;
    } else if (onEdge) {
      g += `<circle cx="${P(X(-kr))}" cy="${P(Y(om))}" r="6.5" style="fill:var(--canvas-bg);stroke:var(--accent);stroke-width:2.2"/>`;
    }
    g += `<line x1="${P(X(k))}" y1="${P(Y(om))}" x2="${P(X(k))}" y2="${P(gBot)}" style="stroke:var(--fg);stroke-width:1;stroke-dasharray:2 4;opacity:0.5"/>`;
    g += `<circle cx="${P(X(k))}" cy="${P(Y(om))}" r="7.5" style="fill:var(--accent);stroke:var(--canvas-bg);stroke-width:2"/>`;
    if (!dragged) {
      g += `<text x="${P(gx1)}" y="${P(gTop + 13)}" text-anchor="end" style="${TXT()};fill:var(--muted)">dra langs kurven</text>`;
    }
    g += `<rect x="0" y="${P(gTop - 14)}" width="${P(w)}" height="${P(h - gTop + 14)}" style="fill:transparent;cursor:ew-resize;touch-action:pan-y"/>`;

    const kind = onEdge ? "naboatomene svinger i motfase, og mønsteret står stille" : Math.abs(k - kr) > 1e-9 ? `samme bevegelse som k = ${kText(kr)}` : "en løpende bølge";
    stage.innerHTML =
      `<svg width="100%" height="100%" viewBox="0 0 ${P(w)} ${P(h)}" role="img" ` +
      `aria-label="Kjede med bølgevektor k = ${kText(k)}: ${kind}." ` +
      `style="display:block;user-select:none;-webkit-user-select:none;touch-action:pan-y;outline-offset:-2px">${g}</svg>`;
  }

  // ── dra langs kurven, eller piltastene når rammen har fokus ──
  stage.tabIndex = 0;
  stage.setAttribute("aria-label", "Bølger på kjeden. Piltastene endrer k.");
  let drag = null;
  function moveTo(clientX) {
    if (!geo) return;
    const rect = stage.getBoundingClientRect();
    const x = clientX - rect.left;
    let k = KMIN + ((x - geo.gx0) / (geo.gx1 - geo.gx0)) * (KMAX - KMIN);
    k = Math.max(KMIN, Math.min(KMAX, k));
    // Smett inn på hele multipler av π/a.
    const m = Math.round(k / PI);
    if (Math.abs(k - m * PI) < 0.05 * PI) k = m * PI;
    dragged = true;
    state.k = k;
    render();
  }
  stage.addEventListener("pointerdown", (e) => {
    if (!geo) return;
    const rect = stage.getBoundingClientRect();
    if (e.clientY - rect.top < geo.gTop - 14) return;
    drag = e.pointerId;
    stage.setPointerCapture?.(e.pointerId);
    moveTo(e.clientX);
  }, { signal });
  stage.addEventListener("pointermove", (e) => {
    if (drag !== e.pointerId) return;
    e.preventDefault();
    moveTo(e.clientX);
  }, { signal });
  const end = (e) => {
    if (drag !== e.pointerId) return;
    drag = null;
    stage.releasePointerCapture?.(e.pointerId);
  };
  stage.addEventListener("pointerup", end, { signal });
  stage.addEventListener("pointercancel", end, { signal });
  stage.addEventListener("keydown", (e) => {
    const step = e.shiftKey ? 0.25 * PI : 0.05 * PI;
    if (e.key === "ArrowRight" || e.key === "ArrowUp") state.k = Math.min(KMAX, state.k + step);
    else if (e.key === "ArrowLeft" || e.key === "ArrowDown") state.k = Math.max(KMIN, state.k - step);
    else return;
    e.preventDefault();
    state.k = Math.round(state.k / (0.05 * PI)) * 0.05 * PI;
    dragged = true;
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
