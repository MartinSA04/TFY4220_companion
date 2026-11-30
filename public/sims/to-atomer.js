/**
 * To argonatomer, for TFY4220, modulen «Krystallbinding».
 *
 * Øverst to argonatomer: en kjerne med en elektronsky rundt. Det venstre atomet står fast, og
 * leseren drar det høyre langs linjen mellom dem. Under atomene er energien U(r) til paret tegnet
 * mot avstanden r, på samme akse som atomene står på, så det høyre atomet står rett over sin egen r.
 * Den heltrukne kurven er Lennard-Jones-potensialet med argons ε og σ, og de to stiplede kurvene er
 * leddene: tiltrekningen −4ε(σ/r)⁶ og frastøtningen +4ε(σ/r)¹².
 *
 * Skyene flytter seg litt fram og tilbake i forhold til kjernen (overdrevet). Hver for seg står de
 * i snitt midt på kjernen, men den høyre skyen følger den venstre: forskyvningene har samme
 * fortegn oftere jo nærmere atomene står. Når skyene overlapper, er overlappet farget rødt. Pila
 * over det høyre atomet er kraften fra det venstre, F = −dU/dr: blå (indigo) inn mot det venstre atomet
 * når de tiltrekker hverandre, rød bort når de frastøter hverandre, og ingen pil i bunnen av brønnen
 * eller så langt ute at kraften er for liten til å synes. Tiltrekningen er tegnet blå overalt.
 * Det høyre atomet kan dras fra 3,25 Å til 8 Å, så skyen alltid er innenfor rammen. Hintet «dra
 * atomet» forsvinner etter første drag.
 *
 * Kontrakt: default-eksporter init(api), api = { stage, controls, getSize, onResize, signal }.
 */

const HALO = "paint-order:stroke;stroke:var(--canvas-bg);stroke-width:4px;stroke-linejoin:round";
const P = (x) => x.toFixed(1);
const fmt = (x, n) => x.toFixed(n).replace(".", ",");
const TXT = (size = "var(--text-sm)") => `font-family:var(--font-mono);font-size:${size};fill:var(--fg);${HALO}`;

const EPS = 10.4; // meV, argon (Kittel tabell 4: 167·10⁻¹⁶ erg)
const SIG = 3.4; // Å
const RMIN = 3.25; // Å, så nær kan atomet dras
const RMAX = 10; // Å, høyre ende av aksen
const RDRAG = 8; // Å, så langt kan atomet dras
const RC = 1.9; // Å, ytterkanten av skyen slik den er tegnet
const UMIN = -14; // meV, nedre kant av grafen
const UTOP = 20; // meV, øvre kant
const REQ = SIG * 2 ** (1 / 6); // 3,82 Å, bunnen av brønnen
const AMP = 0.28; // Å, overdrevet utsving av skyen

const rep = (R) => 4 * EPS * (SIG / R) ** 12;
const att = (R) => -4 * EPS * (SIG / R) ** 6;
const U = (R) => rep(R) + att(R);
/** Kraften på det høyre atomet i meV/Å, positiv bort fra det venstre. */
const F = (R) => (24 * EPS / R) * (2 * (SIG / R) ** 12 - (SIG / R) ** 6);
const FA = (24 * EPS / (1.2445 * SIG)) * (2 * 1.2445 ** -12 - 1.2445 ** -6) * -1; // største tiltrekning

export default function init({ stage, getSize, onResize, signal }) {
  const state = { R: 5.2 };
  const uid = Math.random().toString(36).slice(2, 8);
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let t = 0;
  let geo = null;
  let dragged = false;

  /** Forskyvningene til skyene (Å) ved tiden t. Den høyre følger den venstre med vekten c. */
  function offsets(R) {
    if (reduce) return [AMP * 0.8, AMP * 0.8 * Math.min(0.9, 1.6 * (SIG / R) ** 3)];
    const n1 = (Math.sin(t * 2.3) + 0.6 * Math.sin(t * 3.7 + 1.1) + 0.3 * Math.sin(t * 5.9 + 2.0)) / 1.9;
    const n2 = (Math.sin(t * 2.9 + 0.7) + 0.6 * Math.sin(t * 4.3 + 2.5) + 0.3 * Math.sin(t * 6.7 + 0.3)) / 1.9;
    const c = Math.min(0.9, 1.6 * (SIG / R) ** 3);
    return [AMP * n1, AMP * (c * n1 + Math.sqrt(1 - c * c) * n2)];
  }

  const arrowH = (x0, x1, y, color, width = 2.4) => {
    const dir = Math.sign(x1 - x0);
    if (Math.abs(x1 - x0) < 8) return "";
    const bx = x1 - dir * 9;
    return `<line x1="${P(x0)}" y1="${P(y)}" x2="${P(bx)}" y2="${P(y)}" style="stroke:${color};stroke-width:${width};stroke-linecap:round"/>` +
      `<path d="M${P(x1)} ${P(y)}L${P(bx)} ${P(y - 5)}L${P(bx)} ${P(y + 5)}Z" style="fill:${color}"/>`;
  };

  function atom(cx, cy, s, off, clip) {
    // Skyen: tre lag med avtagende tetthet utover, sentrert der skyen er nå.
    const x = cx + off * s;
    let g = `<g${clip ? ` clip-path="url(#${clip})"` : ""}>`;
    g += `<circle cx="${P(x)}" cy="${P(cy)}" r="${P(RC * s)}" style="fill:var(--accent);fill-opacity:0.12;stroke:var(--accent);stroke-opacity:0.35;stroke-width:1"/>`;
    g += `<circle cx="${P(x)}" cy="${P(cy)}" r="${P(RC * 0.68 * s)}" style="fill:var(--accent);fill-opacity:0.16"/>`;
    g += `<circle cx="${P(x)}" cy="${P(cy)}" r="${P(RC * 0.38 * s)}" style="fill:var(--accent);fill-opacity:0.22"/>`;
    g += `</g>`;
    return g;
  }

  function render() {
    const { w, h } = getSize();
    if (w < 120 || h < 160) return;
    // Skala: R-aksen fra 0 til RMAX, med plass til skyen til venstre for det venstre atomet.
    const s = Math.min((w - 34) / (RMAX + RC + 0.4), 46, (h * 0.36 - 34) / (2 * RC));
    const width = s * (RMAX + RC + 0.4);
    const xL = (w - width) / 2 + (RC + 0.2) * s; // R = 0
    const X = (R) => xL + R * s;
    const bandH = Math.max(2 * RC * s + 34, h * 0.34);
    const cy = 16 + RC * s;
    // Grafen.
    const gTop = bandH + 8;
    const gBot = h - 30;
    const Y = (u) => gTop + ((UTOP - u) / (UTOP - UMIN)) * (gBot - gTop);
    geo = { X, s, xL };

    const R = state.R;
    const [o1, o2] = offsets(R);
    let g = "";

    // ── atomene ──
    const x1 = X(0);
    const x2 = X(R);
    g += atom(x1, cy, s, o1);
    g += atom(x2, cy, s, o2);
    // Overlappet: skyen til det høyre atomet klippet av skyen til det venstre.
    g += `<defs><clipPath id="ov-${uid}"><circle cx="${P(x1 + o1 * s)}" cy="${P(cy)}" r="${P(RC * s)}"/></clipPath></defs>`;
    if (R + (o2 - o1) < 2 * RC) {
      g += `<circle cx="${P(x2 + o2 * s)}" cy="${P(cy)}" r="${P(RC * s)}" clip-path="url(#ov-${uid})" style="fill:var(--red);fill-opacity:0.5"/>`;
    }
    for (const x of [x1, x2]) {
      g += `<circle cx="${P(x)}" cy="${P(cy)}" r="4" style="fill:var(--fg)"/>`;
      g += `<text x="${P(x)}" y="${P(cy + 19)}" text-anchor="middle" style="${TXT("var(--text-xs)")}">Ar</text>`;
    }
    // Kraften på det høyre atomet.
    const f = F(R);
    const fl = 58 * (1 - Math.exp(-Math.abs(f) / FA));
    if (fl > 6) {
      const ya = cy - RC * s * 0.55;
      const col = f > 0 ? "var(--red)" : "var(--indigo)";
      g += arrowH(x2, x2 + Math.sign(f) * fl, ya, col);
    }
    // Avstanden r mellom kjernene.
    const yd = cy + RC * s + 10;
    g += `<line x1="${P(x1)}" y1="${P(yd)}" x2="${P(x2)}" y2="${P(yd)}" style="stroke:var(--muted);stroke-width:1"/>`;
    g += `<line x1="${P(x1)}" y1="${P(yd - 4)}" x2="${P(x1)}" y2="${P(yd + 4)}" style="stroke:var(--muted);stroke-width:1"/>`;
    g += `<line x1="${P(x2)}" y1="${P(yd - 4)}" x2="${P(x2)}" y2="${P(yd + 4)}" style="stroke:var(--muted);stroke-width:1"/>`;
    g += `<text x="${P((x1 + x2) / 2)}" y="${P(yd - 4)}" text-anchor="middle" style="${TXT("var(--text-xs)")};fill:var(--muted)">r</text>`;

    // ── grafen ──
    // Akser.
    const y0 = Y(0);
    g += `<line x1="${P(X(0))}" y1="${P(y0)}" x2="${P(X(RMAX))}" y2="${P(y0)}" style="stroke:var(--muted);stroke-width:1"/>`;
    g += `<line x1="${P(X(0))}" y1="${P(gTop)}" x2="${P(X(0))}" y2="${P(gBot)}" style="stroke:var(--muted);stroke-width:1"/>`;
    for (const u of [-10, 10]) {
      g += `<line x1="${P(X(0) - 4)}" y1="${P(Y(u))}" x2="${P(X(0))}" y2="${P(Y(u))}" style="stroke:var(--muted);stroke-width:1"/>`;
      g += `<text x="${P(X(0) - 6)}" y="${P(Y(u) + 4)}" text-anchor="end" style="${TXT("var(--text-xs)")};fill:var(--muted)">${u < 0 ? "−" : ""}${Math.abs(u)}</text>`;
    }
    g += `<text x="${P(X(0) - 6)}" y="${P(y0 + 4)}" text-anchor="end" style="${TXT("var(--text-xs)")};fill:var(--muted)">0</text>`;
    g += `<text x="${P(X(0) + 6)}" y="${P(gTop + 12)}" style="${TXT("var(--text-xs)")};fill:var(--muted)">U (meV)</text>`;
    for (const r of [2, 4, 6]) {
      g += `<line x1="${P(X(r))}" y1="${P(gBot)}" x2="${P(X(r))}" y2="${P(gBot + 4)}" style="stroke:var(--muted);stroke-width:1"/>`;
      g += `<text x="${P(X(r))}" y="${P(gBot + 16)}" text-anchor="middle" style="${TXT("var(--text-xs)")};fill:var(--muted)">${r}</text>`;
    }
    g += `<line x1="${P(X(0))}" y1="${P(gBot)}" x2="${P(X(RMAX))}" y2="${P(gBot)}" style="stroke:var(--muted);stroke-width:1;opacity:0.5"/>`;
    g += `<text x="${P(X(RMAX))}" y="${P(gBot + 16)}" text-anchor="end" style="${TXT("var(--text-xs)")};fill:var(--muted)">r (Å)</text>`;

    // Kurvene, klippet til grafen.
    const path = (fn, r0) => {
      let d = "";
      let pen = false;
      for (let i = 0; i <= 400; i++) {
        const r = r0 + ((RMAX - r0) * i) / 400;
        const u = fn(r);
        if (u > UTOP + 2 || u < UMIN - 2) {
          pen = false;
          continue;
        }
        d += `${pen ? "L" : "M"}${P(X(r))} ${P(Y(u))}`;
        pen = true;
      }
      return d;
    };
    g += `<path d="${path(rep, 2.6)}" style="fill:none;stroke:var(--red);stroke-width:1.6;stroke-dasharray:5 4"/>`;
    g += `<path d="${path(att, 2.6)}" style="fill:none;stroke:var(--indigo);stroke-width:1.6;stroke-dasharray:5 4"/>`;
    g += `<path d="${path(U, 2.6)}" style="fill:none;stroke:var(--fg);stroke-width:2.4"/>`;
    // Navn på leddene der de går ut av grafen.
    const rTop = SIG * (4 * EPS / UTOP) ** (1 / 12); // frastøtningen når toppen
    g += `<text x="${P(X(rTop) + 8)}" y="${P(gTop + 12)}" style="${TXT("var(--text-xs)")};fill:var(--red)">frastøtning</text>`;
    const rBot = SIG * (4 * EPS / -UMIN) ** (1 / 6); // tiltrekningen når bunnen
    g += `<text x="${P(X(rBot) + 10)}" y="${P(gBot - 6)}" style="${TXT("var(--text-xs)")};fill:var(--indigo)">tiltrekning</text>`;
    // Bunnen av brønnen: dybden ε og avstanden 2^(1/6)σ.
    g += `<line x1="${P(X(REQ))}" y1="${P(Y(-EPS))}" x2="${P(X(REQ))}" y2="${P(y0)}" style="stroke:var(--muted);stroke-width:1;stroke-dasharray:2 3"/>`;
    g += `<text x="${P(X(REQ) + 6)}" y="${P(Y(-EPS / 2) + 4)}" style="${TXT("var(--text-xs)")}">ε</text>`;
    // σ der kurven krysser null.
    g += `<text x="${P(X(SIG) - 4)}" y="${P(y0 - 6)}" text-anchor="end" style="${TXT("var(--text-xs)")}">σ</text>`;

    // Atomet over sin R: stiplet linje ned til kurven, og prikken på kurven.
    const uR = U(R);
    const yR = Y(Math.min(UTOP, uR));
    g += `<line x1="${P(x2)}" y1="${P(yd + 6)}" x2="${P(x2)}" y2="${P(yR)}" style="stroke:var(--fg);stroke-width:1;stroke-dasharray:2 4;opacity:0.55"/>`;
    g += `<circle cx="${P(x2)}" cy="${P(yR)}" r="6" style="fill:var(--fg);stroke:var(--canvas-bg);stroke-width:2"/>`;

    g += `<rect x="0" y="0" width="${P(w)}" height="${P(h)}" style="fill:transparent;cursor:ew-resize;touch-action:pan-y"/>`;
    if (!dragged) g += `<text x="${P(w - 10)}" y="18" text-anchor="end" style="${TXT("var(--text-xs)")};fill:var(--muted)">dra atomet</text>`;

    const kind = Math.abs(R - REQ) < 0.06 ? "i bunnen av brønnen, uten kraft" : F(R) > 0 ? "atomene frastøter hverandre" : "atomene tiltrekker hverandre";
    stage.innerHTML =
      `<svg width="100%" height="100%" viewBox="0 0 ${P(w)} ${P(h)}" role="img" ` +
      `aria-label="To argonatomer i avstand ${fmt(R, 2)} ångström, ${kind}. Energien er ${fmt(uR, 1)} meV." ` +
      `style="display:block;user-select:none;-webkit-user-select:none;touch-action:pan-y">${g}</svg>`;
  }

  // ── dra det høyre atomet ────────────────────────────────────────────────
  let drag = null;
  function moveTo(clientX) {
    if (!geo) return;
    const rect = stage.getBoundingClientRect();
    let R = (clientX - rect.left - geo.xL) / geo.s;
    R = Math.max(RMIN, Math.min(RDRAG, R));
    dragged = true;
    // Smett inn i bunnen av brønnen når atomet er nær den.
    if (Math.abs(R - REQ) < 0.08) R = REQ;
    state.R = R;
    render();
  }
  stage.addEventListener("pointerdown", (e) => {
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

  // ── animasjonen av skyene ───────────────────────────────────────────────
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
    if (visible) raf = requestAnimationFrame(frame);
  }
  function start() {
    if (raf || reduce || !visible) return;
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
