/**
 * Delt 3D-tegning for krystallsimuleringene i modul 01: en svak perspektiv-
 * projeksjon, dreining med dra, og en malerordnet SVG der det som ligger
 * lengst bak tegnes først.
 *
 * Verdenskoordinatene har z oppover. Dreiningen er en vinkel om z (yaw)
 * etterfulgt av en vipping (pitch) mot betrakteren: pitch 0 er sett fra siden,
 * pitch 90° rett ovenfra.
 *
 * Elementene som tegnes er enkle objekter:
 *   { kind: "atom", p, r, fill, op?, stroke?, sw? }    en skive med radius r (verdensenheter)
 *   { kind: "line", a, b, stroke, sw?, dash?, op?, ra?, rb? }   ra/rb kutter linja ved atomkanten
 *   { kind: "poly", pts, fill, op?, stroke?, sw?, dash? }
 *   { kind: "arrow", a, b, color, sw? }
 *   { kind: "text", p, txt, color?, anchor?, dx?, dy?, size? }   tegnes alltid øverst
 *
 * Dra vannrett for å dreie om den loddrette aksen. Stagen har touch-action
 * pan-y, så et loddrett sveip på telefon ruller siden; med mus vipper et
 * loddrett drag krystallen.
 */

export const MONO = "font-family:var(--font-mono);font-size:var(--text-xs)";

/**
 * @param {object} o
 * @param {HTMLElement} o.stage
 * @param {AbortSignal} o.signal
 * @param {number} [o.yaw]    startvinkel om z, radianer
 * @param {number} [o.pitch]  startvipping, radianer
 * @param {[number, number]} [o.pitchRange]
 * @param {() => void} o.onRotate   kalles når leseren har dreid
 */
export function createView({ stage, signal, yaw = 0.55, pitch = 0.38, pitchRange = [-0.1, 1.5], onRotate }) {
  const v = {
    yaw,
    pitch,
    cx: 0,
    cy: 0,
    scale: 1,
    center: [0, 0, 0],
    dist: 6,
    /** Plasser figuren: midten (verden), skjermmidten og piksler per verdensenhet. */
    frame(center, cx, cy, scale, dist = 6) {
      v.center = center;
      v.cx = cx;
      v.cy = cy;
      v.scale = scale;
      v.dist = dist;
    },
    /** Verdenspunkt → [x, y, dybde, skala]. Større dybde er nærmere betrakteren. */
    project(p) {
      const x = p[0] - v.center[0];
      const y = p[1] - v.center[1];
      const z = p[2] - v.center[2];
      const cy = Math.cos(v.yaw);
      const sy = Math.sin(v.yaw);
      const cp = Math.cos(v.pitch);
      const sp = Math.sin(v.pitch);
      const xr = x * cy - y * sy;
      const yr = x * sy + y * cy;
      const up = z * cp + yr * sp;
      const depth = -yr * cp + z * sp;
      const f = v.dist / (v.dist - depth);
      return [v.cx + xr * v.scale * f, v.cy - up * v.scale * f, depth, f];
    },
    /** Retningen mot betrakteren, i verdenskoordinater. */
    toViewer() {
      return [-Math.sin(v.yaw) * Math.cos(v.pitch), -Math.cos(v.yaw) * Math.cos(v.pitch), Math.sin(v.pitch)];
    },
  };

  stage.style.touchAction = "pan-y";
  let drag = null;
  stage.addEventListener(
    "pointerdown",
    (e) => {
      if (e.button !== undefined && e.button !== 0) return;
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, touch: e.pointerType === "touch" };
      stage.setPointerCapture?.(e.pointerId);
    },
    { signal },
  );
  stage.addEventListener(
    "pointermove",
    (e) => {
      if (!drag || drag.id !== e.pointerId) return;
      const dx = e.clientX - drag.x;
      const dy = e.clientY - drag.y;
      drag.x = e.clientX;
      drag.y = e.clientY;
      v.yaw += dx * 0.01;
      if (!drag.touch) v.pitch = Math.min(pitchRange[1], Math.max(pitchRange[0], v.pitch + dy * 0.01));
      onRotate();
    },
    { signal },
  );
  const end = (e) => {
    if (!drag || drag.id !== e.pointerId) return;
    drag = null;
    stage.releasePointerCapture?.(e.pointerId);
  };
  stage.addEventListener("pointerup", end, { signal });
  stage.addEventListener("pointercancel", end, { signal });
  stage.style.cursor = "grab";
  return v;
}

const P = (x) => x.toFixed(1);

/** Kantene i kuben [o, o + s]³, med flagget `back` når begge flatene ved kanten vender bort. */
export function cubeEdges(view, o, s) {
  const V = view.toViewer();
  const corner = (i, j, k) => [o[0] + i * s, o[1] + j * s, o[2] + k * s];
  const edges = [];
  // En kant langs akse `ax` gjennom hjørnet med de to andre koordinatene (u, w).
  for (let ax = 0; ax < 3; ax++) {
    const others = [0, 1, 2].filter((d) => d !== ax);
    for (const u of [0, 1]) {
      for (const w of [0, 1]) {
        const a = [0, 0, 0];
        const b = [0, 0, 0];
        a[others[0]] = b[others[0]] = u;
        a[others[1]] = b[others[1]] = w;
        b[ax] = 1;
        // Flatenormalene til de to flatene som møtes i kanten.
        const n1 = [0, 0, 0];
        const n2 = [0, 0, 0];
        n1[others[0]] = u ? 1 : -1;
        n2[others[1]] = w ? 1 : -1;
        const vis = (n) => n[0] * V[0] + n[1] * V[1] + n[2] * V[2] > 0;
        edges.push({ a: corner(...a), b: corner(...b), back: !vis(n1) && !vis(n2) });
      }
    }
  }
  return edges;
}

/** Bygg SVG-en for elementene, med de bakerste først. */
export function paint(view, items) {
  const drawn = [];
  const texts = [];
  for (const it of items) {
    if (it.kind === "text") {
      texts.push(it);
      continue;
    }
    let depth;
    if (it.kind === "atom") depth = view.project(it.p)[2] + (it.lift ?? 0);
    else if (it.kind === "poly") depth = it.pts.reduce((s, p) => s + view.project(p)[2], 0) / it.pts.length + (it.lift ?? 0);
    else depth = (view.project(it.a)[2] + view.project(it.b)[2]) / 2 + (it.lift ?? 0);
    drawn.push({ it, depth });
  }
  drawn.sort((a, b) => a.depth - b.depth);
  let s = "";
  for (const { it } of drawn) s += draw(view, it);
  for (const t of texts) s += draw(view, t);
  return s;
}

function draw(view, it) {
  if (it.kind === "atom") {
    const [x, y, , f] = view.project(it.p);
    const r = it.r * view.scale * f;
    const st = it.stroke ? ` stroke="${it.stroke}" stroke-width="${it.sw ?? 1}"` : ` stroke="var(--canvas-bg)" stroke-width="1"`;
    return `<circle cx="${P(x)}" cy="${P(y)}" r="${P(Math.max(r, 1.5))}" fill="${it.fill}" fill-opacity="${it.op ?? 1}"${st}${it.strokeOp !== undefined ? ` stroke-opacity="${it.strokeOp}"` : ""}/>`;
  }
  if (it.kind === "line") {
    let [x1, y1, , f1] = view.project(it.a);
    let [x2, y2, , f2] = view.project(it.b);
    const L = Math.hypot(x2 - x1, y2 - y1);
    if (L < 0.5) return "";
    const ux = (x2 - x1) / L;
    const uy = (y2 - y1) / L;
    if (it.ra) {
      x1 += ux * it.ra * view.scale * f1;
      y1 += uy * it.ra * view.scale * f1;
    }
    if (it.rb) {
      x2 -= ux * it.rb * view.scale * f2;
      y2 -= uy * it.rb * view.scale * f2;
    }
    return `<line x1="${P(x1)}" y1="${P(y1)}" x2="${P(x2)}" y2="${P(y2)}" stroke="${it.stroke}" stroke-width="${it.sw ?? 1}" stroke-linecap="round"${it.dash ? ` stroke-dasharray="${it.dash}"` : ""}${it.op !== undefined ? ` stroke-opacity="${it.op}"` : ""}/>`;
  }
  if (it.kind === "poly") {
    const d = it.pts.map((p, i) => {
      const [x, y] = view.project(p);
      return `${i ? "L" : "M"}${P(x)} ${P(y)}`;
    });
    const st = it.stroke ? ` stroke="${it.stroke}" stroke-width="${it.sw ?? 1}"${it.dash ? ` stroke-dasharray="${it.dash}"` : ""}` : "";
    return `<path d="${d.join("")}Z" fill="${it.fill}" fill-opacity="${it.op ?? 0.15}"${st} stroke-linejoin="round"/>`;
  }
  if (it.kind === "arrow") {
    const [x1, y1] = view.project(it.a);
    const [x2, y2] = view.project(it.b);
    const L = Math.hypot(x2 - x1, y2 - y1);
    if (L < 4) return "";
    const ux = (x2 - x1) / L;
    const uy = (y2 - y1) / L;
    const bx = x2 - ux * 10;
    const by = y2 - uy * 10;
    const sw = it.sw ?? 2.4;
    return (
      `<line x1="${P(x1)}" y1="${P(y1)}" x2="${P(bx)}" y2="${P(by)}" stroke="${it.color}" stroke-width="${sw}" stroke-linecap="round"/>` +
      `<path d="M${P(x2)} ${P(y2)}L${P(bx - uy * 5)} ${P(by + ux * 5)}L${P(bx + uy * 5)} ${P(by - ux * 5)}Z" fill="${it.color}"/>`
    );
  }
  if (it.kind === "text") {
    let x;
    let y;
    if (it.screen) [x, y] = it.screen;
    else [x, y] = view.project(it.p);
    x += it.dx ?? 0;
    y += it.dy ?? 0;
    if (it.italic) {
      const st = "font-style:italic;font-size:var(--text-sm)";
      return `<text x="${P(x)}" y="${P(y)}" text-anchor="${it.anchor ?? "middle"}" style="fill:none;stroke:var(--canvas-bg);stroke-width:4.5;stroke-linejoin:round;${st}">${it.txt}</text><text x="${P(x)}" y="${P(y)}" text-anchor="${it.anchor ?? "middle"}" style="fill:${it.color ?? "var(--fg)"};${st}">${it.txt}</text>`;
    }
    return halo(x, y, it.txt, it.color ?? "var(--fg)", it.anchor ?? "middle", it.size);
  }
  return "";
}

/** Tekst med en kant i bakgrunnsfargen, så den kan leses over atomene. */
export function halo(x, y, txt, color, anchor = "middle", size = "var(--text-sm)") {
  const st = `${MONO};font-size:${size}`;
  return (
    `<text x="${P(x)}" y="${P(y)}" text-anchor="${anchor}" style="fill:none;stroke:var(--canvas-bg);stroke-width:4.5;stroke-linejoin:round;${st}">${txt}</text>` +
    `<text x="${P(x)}" y="${P(y)}" text-anchor="${anchor}" style="fill:${color};${st}">${txt}</text>`
  );
}

/** Hele SVG-elementet. */
export function svg(w, h, body, label) {
  return (
    `<svg width="100%" height="100%" viewBox="0 0 ${w.toFixed(0)} ${h.toFixed(0)}" ` +
    `preserveAspectRatio="none" role="img" aria-label="${label}" style="display:block;user-select:none;-webkit-user-select:none">${body}</svg>`
  );
}
