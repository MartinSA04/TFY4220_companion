/**
 * Bånd og Fermi-flate for nesten frie elektroner i et kvadratisk gitter, for TFY4220, modulen
 * «Fermi-flater». Felles regnekjerne for simuleringene i modulen.
 *
 * Enheter: bølgevektoren skrives K = k·a/π, så første Brillouin-sone er |K_x|, |K_y| ≤ 1 og de
 * resiproke gittervektorene er G = 2(m, n). Energien måles i ε₀ = (ħ²/2m)(π/a)², energien til et
 * fritt elektron midt på en side av sonen, så en fri planbølge K + G har energien |K + G|².
 *
 * Sentralligningen løses med de ni planbølgene K + G for G = 2(m, n), m, n ∈ {−1, 0, 1}. Det er
 * eksakt for frie elektroner i de fire laveste båndene i hele første sone (de fire laveste |K + G|
 * har alltid G i den mengden). Potensialet har Fourier-komponenten U₁ for de fire korteste G og
 * U₂ for de fire diagonale, begge negative (ionene tiltrekker elektronene). Gapet midt på en side
 * er da 2|U₁|.
 *
 * Fermi-energien finnes ved telling: hvert bånd har plass til to elektroner per celle, så med
 * n elektroner per celle er arealet av de fylte tilstandene, summert over båndene, n/2 ganger
 * arealet av sonen.
 */

export const NB = 4; // antall bånd som regnes ut
const GV = [];
for (let m = -1; m <= 1; m++) for (let n = -1; n <= 1; n++) GV.push([2 * m, 2 * n]);

/** Egenverdier (stigende) til en symmetrisk matrise, syklisk Jacobi. Matrisen ødelegges. */
function eigvals(A) {
  const n = A.length;
  for (let sweep = 0; sweep < 30; sweep++) {
    let off = 0;
    for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) off += A[p][q] * A[p][q];
    if (off < 1e-20) break;
    for (let p = 0; p < n; p++)
      for (let q = p + 1; q < n; q++) {
        const apq = A[p][q];
        if (Math.abs(apq) < 1e-14) continue;
        const th = (A[q][q] - A[p][p]) / (2 * apq);
        const t = Math.sign(th || 1) / (Math.abs(th) + Math.sqrt(th * th + 1));
        const c = 1 / Math.sqrt(t * t + 1), s = t * c;
        for (let r = 0; r < n; r++) {
          const arp = A[r][p], arq = A[r][q];
          A[r][p] = c * arp - s * arq;
          A[r][q] = s * arp + c * arq;
        }
        for (let r = 0; r < n; r++) {
          const apr = A[p][r], aqr = A[q][r];
          A[p][r] = c * apr - s * aqr;
          A[q][r] = s * apr + c * aqr;
        }
      }
  }
  const ev = [];
  for (let i = 0; i < n; i++) ev.push(A[i][i]);
  return ev.sort((x, y) => x - y);
}

/** De NB laveste båndenergiene i K = (kx, ky), for potensialet (U1, U2) (negative tall). */
export function bands(kx, ky, U1, U2) {
  if (!U1 && !U2) {
    const e = GV.map(([gx, gy]) => (kx + gx) ** 2 + (ky + gy) ** 2).sort((x, y) => x - y);
    return e.slice(0, NB);
  }
  const H = GV.map(([mx, my], i) =>
    GV.map(([px, py], j) => {
      if (i === j) return (kx + mx) ** 2 + (ky + my) ** 2;
      const dx = Math.abs(mx - px), dy = Math.abs(my - py);
      if ((dx === 2 && dy === 0) || (dx === 0 && dy === 2)) return U1;
      if (dx === 2 && dy === 2) return U2;
      return 0;
    }),
  );
  return eigvals(H).slice(0, NB);
}

/**
 * Båndene på et rutenett over første sone: (N+1)² hjørnepunkter fra −1 til 1. Regnes bare i
 * kilen 0 ≤ K_y ≤ K_x ≤ 1 og speiles, siden kvadratet har åttedobbel symmetri.
 * Returnerer { N, E: Float64Array[NB] } med E[b][j*(N+1)+i] for K = (−1 + 2i/N, −1 + 2j/N).
 */
export function bandGrid(N, U1, U2) {
  const M = N + 1;
  const E = Array.from({ length: NB }, () => new Float64Array(M * M));
  const K = (i) => -1 + (2 * i) / N;
  const half = N / 2; // N er et partall, så K = 0 er et gitterpunkt
  for (let i = half; i <= N; i++)
    for (let j = half; j <= i; j++) {
      const e = bands(K(i), K(j), U1, U2);
      const ii = i - half, jj = j - half;
      // de åtte speilbildene av (ii, jj) om midten
      const pts = [[ii, jj], [jj, ii], [-ii, jj], [-jj, ii], [ii, -jj], [jj, -ii], [-ii, -jj], [-jj, -ii]];
      for (const [a, c] of pts) {
        const idx = (c + half) * M + (a + half);
        for (let b = 0; b < NB; b++) E[b][idx] = e[b];
      }
    }
  return { N, E };
}

/**
 * Fermi-energien for n elektroner per celle. Arealet under ε_F i bånd b regnes ut av
 * rutenettet med lineær interpolasjon i hver rute (to trekanter per rute), så ε_F blir glatt
 * når potensialet endres.
 */
export function fermiEnergy(grid, nPerCell) {
  const target = nPerCell / 2; // fylt areal i enheter av sonens areal, summert over båndene
  const filled = (eF) => {
    let a = 0;
    for (let b = 0; b < NB; b++) a += areaBelow(grid, b, eF);
    return a;
  };
  let lo = Infinity, hi = -Infinity;
  for (let b = 0; b < NB; b++)
    for (const v of grid.E[b]) {
      if (v < lo) lo = v;
      if (v > hi) hi = v;
    }
  for (let it = 0; it < 40; it++) {
    const m = (lo + hi) / 2;
    if (filled(m) < target) lo = m;
    else hi = m;
  }
  // Fyller elektronene et helt antall bånd med et gap over, ligger ε_F midt i gapet.
  const full = Math.round(target);
  if (Math.abs(target - full) < 1e-9 && full >= 1 && full < NB) {
    let top = -Infinity, bottom = Infinity;
    for (const v of grid.E[full - 1]) if (v > top) top = v;
    for (const v of grid.E[full]) if (v < bottom) bottom = v;
    if (top < bottom) return (top + bottom) / 2;
  }
  return (lo + hi) / 2;
}

/** Andelen av sonen der bånd b ligger under eF (trekantinterpolasjon). */
export function areaBelow(grid, b, eF) {
  const { N, E } = grid;
  const M = N + 1, e = E[b];
  let a = 0;
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const v00 = e[j * M + i] - eF, v10 = e[j * M + i + 1] - eF, v01 = e[(j + 1) * M + i] - eF, v11 = e[(j + 1) * M + i + 1] - eF;
      a += triFrac(v00, v10, v11) + triFrac(v00, v11, v01);
    }
  return a / (2 * N * N);
}

/** Andelen av en trekant der den lineære funksjonen med hjørneverdiene a, b, c er negativ. */
function triFrac(a, b, c) {
  let p = a, q = b, r = c, t;
  if (p > q) { t = p; p = q; q = t; }
  if (q > r) { t = q; q = r; r = t; }
  if (p > q) { t = p; p = q; q = t; }
  if (p >= 0) return 0;
  if (r <= 0) return 1;
  if (q <= 0) {
    // to negative hjørner: 1 − (positivt hjørne-område)
    return 1 - (r * r) / ((r - p) * (r - q));
  }
  return (p * p) / ((q - p) * (r - p));
}

/** Bilineær interpolasjon av bånd b i et punkt K i første sone. */
export function bandAt(grid, b, kx, ky) {
  const { N, E } = grid;
  const M = N + 1;
  const x = Math.min(N - 1e-9, Math.max(0, ((kx + 1) / 2) * N));
  const y = Math.min(N - 1e-9, Math.max(0, ((ky + 1) / 2) * N));
  const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j;
  const e = E[b];
  return (
    e[j * M + i] * (1 - fx) * (1 - fy) + e[j * M + i + 1] * fx * (1 - fy) +
    e[(j + 1) * M + i] * (1 - fx) * fy + e[(j + 1) * M + i + 1] * fx * fy
  );
}

/**
 * Sonenummeret til K i det utvidede soneskjemaet: 1 + antallet resiproke gitterpunkter som ligger
 * nærmere K enn origo. Gjelder for |K| < 3, der G med |m|, |n| ≤ 2 holder.
 */
export function zoneOf(kx, ky) {
  const r0 = kx * kx + ky * ky;
  let n = 1;
  for (let m = -2; m <= 2; m++)
    for (let l = -2; l <= 2; l++) {
      if (!m && !l) continue;
      const dx = kx - 2 * m, dy = ky - 2 * l;
      if (dx * dx + dy * dy < r0 - 1e-12) n++;
    }
  return n;
}

/** K flyttet inn i første sone med en resiprok gittervektor: [kx', ky', Gx, Gy]. */
export function reduce(kx, ky) {
  const gx = 2 * Math.round(kx / 2), gy = 2 * Math.round(ky / 2);
  return [kx - gx, ky - gy, gx, gy];
}

/** Radien til den frie Fermi-sirkelen for n elektroner per celle: πK_F² = (n/2)·4. */
export const kFree = (nPerCell) => Math.sqrt((2 * nPerCell) / Math.PI);

/**
 * Konturen ε_b = eF i første sone som linjestykker (marching squares på rutenettet), i K-enheter.
 * Returnerer [[x1, y1, x2, y2], …].
 */
export function contour(grid, b, eF) {
  const { N, E } = grid;
  const M = N + 1, e = E[b];
  const segs = [];
  const K = (i) => -1 + (2 * i) / N;
  const lerp = (x0, y0, v0, x1, y1, v1) => {
    const t = v0 / (v0 - v1);
    return [x0 + t * (x1 - x0), y0 + t * (y1 - y0)];
  };
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const x0 = K(i), x1 = K(i + 1), y0 = K(j), y1 = K(j + 1);
      const a = e[j * M + i] - eF, bb = e[j * M + i + 1] - eF, c = e[(j + 1) * M + i + 1] - eF, d = e[(j + 1) * M + i] - eF;
      const code = (a < 0 ? 1 : 0) | (bb < 0 ? 2 : 0) | (c < 0 ? 4 : 0) | (d < 0 ? 8 : 0);
      if (code === 0 || code === 15) continue;
      const pb = () => lerp(x0, y0, a, x1, y0, bb); // nedre kant
      const pr = () => lerp(x1, y0, bb, x1, y1, c); // høyre kant
      const pt = () => lerp(x0, y1, d, x1, y1, c); // øvre kant
      const pl = () => lerp(x0, y0, a, x0, y1, d); // venstre kant
      const add = (p, q) => segs.push([p[0], p[1], q[0], q[1]]);
      switch (code) {
        case 1: case 14: add(pl(), pb()); break;
        case 2: case 13: add(pb(), pr()); break;
        case 3: case 12: add(pl(), pr()); break;
        case 4: case 11: add(pr(), pt()); break;
        case 6: case 9: add(pb(), pt()); break;
        case 7: case 8: add(pl(), pt()); break;
        case 5: {
          const mid = (a + bb + c + d) / 4;
          if (mid < 0) { add(pl(), pt()); add(pb(), pr()); } else { add(pl(), pb()); add(pr(), pt()); }
          break;
        }
        case 10: {
          const mid = (a + bb + c + d) / 4;
          if (mid < 0) { add(pl(), pb()); add(pr(), pt()); } else { add(pl(), pt()); add(pb(), pr()); }
          break;
        }
      }
    }
  return segs;
}
