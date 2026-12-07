/**
 * Atomene som bølgepakker, for TFY4220, modulen «Bose-Einstein-kondensasjon».
 *
 * Modellen: en gass av rubidium-87, m = 86,909 u = 1,4432·10⁻²⁵ kg, med n atomer per volum. Et atom ved temperaturen
 * T er en bølgepakke omtrent λ_th = h/√(2π m k_B T) på tvers, og atomene står omtrent d = n^(−1/3) fra hverandre.
 * Under T_c = (h²/2π m k_B)(n/2,612)^(2/3) er brøkdelen f₀ = 1 − (T/T_c)^(3/2) av atomene i den laveste tilstanden,
 * over T_c ingen. Kontrolltall:
 *   λ_th: 0,042 µm ved 20 µK, 0,084 µm ved 5 µK, 0,187 µm ved 1 µK, 0,454 µm ved 170 nK, 0,64 µm ved 86 nK,
 *         0,94 µm ved 40 nK og 2,65 µm ved 5 nK.
 *   n = 10¹⁸, 10¹⁹ og 10²⁰ m⁻³: d = 1,00, 0,464 og 0,215 µm; T_c = 18,5, 86 og 398 nK; λ_th = d ved 35, 163 og
 *   756 nK (1,90 T_c), og ved T_c er λ_th = 1,38 d.
 *
 * Tegningen: boksen (beholderen) sett fra siden, et snitt gjennom gassen, i fast skala 108 px per µm på alle scener.
 * Atomene er ett fast sett punkter: et kvadratisk gitter med avstand d, hvert punkt rystet opptil ±0,3 d langs hver
 * akse (en gass, ikke en krystall), sentrert i boksen og skalert med d(n); bare punktene inne i boksen tegnes, så en
 * tettere gass pakker det samme mønsteret tettere og får flere atomer i boksen. Hvert atom har en fast rang r i
 * [0, 1), trukket lagvis i ruter på 3 × 3 atomer, så andelen pakker er nær 1 − f₀ i hver del av boksen. Frøet er
 * valgt så antallet pakker som er igjen ved 5 nK ligger nær det ventede (rundt 1 av 92 ved 10¹⁹ på PC).
 *  - Et atom i en eksitert tilstand (r over f₀) er en myk oransje skive med diameter λ_th: dekkevnen 0,45 i midten
 *    faller som 1 − (r/R)² til null ved kanten, med én svak ring (dekkevnen dyppes til 0,56 av profilen midt mellom
 *    sentrum og kanten), så skiven leses som en bølge og naboer skilles der de overlapper. Overlappende pakker legges
 *    oppå hverandre, så overlapp er sterkere farge. En liten fylt kjerne (radius 2,5 px) markerer hvert atom; når
 *    pakken er mindre enn kjernen (over rundt 11 µK), er bare kjernen igjen.
 *  - Under T_c glir atomene med r under f₀ ut av pakkene sine (dekkevnen går jevnt til null over 0,04 i f₀, så
 *    glideren aldri får noe til å hoppe), og boksen fylles av den laveste tilstanden i boksen, |ψ|² ∝
 *    sin²(πx/W) sin²(πy/H) uten noder, i aksentfargen med dekkevnen 0,5·f₀ i midten.
 * Under boksen står λ_th (oransje stav) og d (stav i forgrunnsfargen) fra samme x i samme skala som boksen, med
 * tallene, og T_c for tettheten nå. En stav som ikke får plass, kappes med en pilspiss (bare på telefon, under
 * rundt 15 nK). Glideren for T er logaritmisk fra 5 nK til 20 µK, 500 steg per dekade, og verdien avrundes som den
 * vises (0,1 nK under 10 nK, 1 nK opp til 1 µK, 0,1 µK under 10 µK); glideren for n er logaritmisk fra 10¹⁸ til
 * 10²⁰ m⁻³ med to gjeldende siffer. Fysikken bruker de avrundede verdiene. Ingen animasjon: bildet er et øyeblikksbilde.
 *
 * Ikke i skala: en virkelig sky er titalls µm stor og fanget i et magnetfelt, ikke i en boks; her er boksen noen få
 * µm, så d og λ_th syns. Snittet er todimensjonalt, kjernene har fast størrelse, og atomene står stille. Den laveste
 * tilstanden i en felle er en gaussisk klump i midten, ikke sin²; boksen er modellen modulen regner med.
 *
 * Laget for PC: fra 600 px bredde er boksen scenen minus 13 px på hver side (760 × 306 px = 7,0 × 2,8 µm ved
 * 786 px, 21, 92 og 423 atomer ved de tre tetthetene) og stripen med λ_th, d og T_c under den, i høyden fra
 * <Simulation height> (400). Smalere scener setter scenen til STACK_H: boksen blir høyere og smalere (277 × 400 px
 * ved 293 px, 9, 40 og 192 atomer), og T_c får en egen rad under stavene. Pakkene tegnes fra ferdige bilder i et lag
 * med én eller en halv piksel per CSS-piksel, så glideren går jevnt også med over 400 pakker.
 *
 * Kontrakt: default-eksporter init(api), api = { stage, controls, getSize, onResize, signal, mathLabels, tex }.
 */
import { fmt } from "./_controls.js";

const H_PL = 6.62607015e-34; // J s
const KB = 1.380649e-23; // J/K
const M = 86.909 * 1.6605390666e-27; // kg, rubidium-87
const ZETA = 2.612; // ζ(3/2)
const PX_UM = 108; // px per µm, på alle scener
const T_MIN = 5e-9; // K
const T_PER_DEC = 500; // glidersteg per dekade i T
const T_STEPS = 1801; // 5 nK … 20 µK
const T_START = 1500; // 5 µK
const N_PER_DEC = 100; // glidersteg per dekade i n
const N_STEPS = 200; // 10¹⁸ … 10²⁰ m⁻³
const N_START = 100; // 10¹⁹ m⁻³
const JITTER = 0.3; // ± i enheter av d
const LI = 24; // gitterpunktene går fra −LI til LI på langs …
const LJ = 18; // … og fra −LJ til LJ på tvers
const DOT_R = 2.5; // px, kjernen i hvert atom
const A_PACK = 0.45; // dekkevnen midt i en bølgepakke
const A_WAVE = 0.5; // dekkevnen midt i den ene bølgen når alle atomene er i den
const BAND = 0.04; // et atom glir ut av pakken sin over denne bredden i f₀
const RING = 0.22; // profilen ganges med 1 − RING + RING·cos(2π r/R): én svak ring midt mellom sentrum og kanten
const SPRITE_MAX = 512; // største pakkebilde i skjermpunkter (8, 16, … 512); større pakker skaleres opp
const WIDE = 600;
const STACK_H = 520;

const HALO = "paint-order:stroke;stroke:var(--canvas-bg);stroke-width:4px;stroke-linejoin:round";
const P = (x) => x.toFixed(1);
const TXT = (fill = "var(--fg)") => `font-family:var(--font-mono);font-size:var(--text-xs);fill:${fill};${HALO}`;

/** λ_th i µm ved T (K). */
const lambdaUm = (T) => (H_PL / Math.sqrt(2 * Math.PI * M * KB * T)) * 1e6;
/** d = n^(−1/3) i µm ved n (m⁻³). */
const dUm = (n) => 1e6 / Math.cbrt(n);
/** T_c (K) ved n (m⁻³). */
const tcOf = (n) => ((H_PL * H_PL) / (2 * Math.PI * M * KB)) * Math.pow(n / ZETA, 2 / 3);

/** Temperaturen fra glideren, avrundet slik den vises: [T i K, tallet, enheten]. */
function tFromSlider(s) {
  const nk = T_MIN * 1e9 * 10 ** (s / T_PER_DEC);
  if (nk < 9.95) {
    const v = Math.round(nk * 10) / 10;
    return [v * 1e-9, fmt(v, 1), "nK"];
  }
  if (nk < 999.5) {
    const v = Math.round(nk);
    return [v * 1e-9, String(v), "nK"];
  }
  const uk = nk / 1000;
  if (uk < 9.95) {
    const v = Math.round(uk * 10) / 10;
    return [v * 1e-6, fmt(v, 1), "µK"];
  }
  const v = Math.round(uk);
  return [v * 1e-6, String(v), "µK"];
}
/** Tettheten fra glideren, avrundet slik den vises: n = mant · 10^e. */
function nFromSlider(s) {
  const lg = 18 + s / N_PER_DEC;
  let e = Math.floor(lg + 1e-9);
  let mant = Math.round(10 ** (lg - e) * 10) / 10;
  if (mant >= 10) {
    mant = 1;
    e += 1;
  }
  return { n: mant * 10 ** e, mant, e };
}
/** En lengde i µm med to gjeldende siffer. */
const umText = (x) => (x < 0.0995 ? fmt(x, 3) : x < 0.995 ? fmt(x, 2) : fmt(x, 1));
/** T_c i nK: én desimal under 20 nK, ellers hele nK. */
const tcText = (T) => {
  const nk = T * 1e9;
  return nk < 19.95 ? fmt(nk, 1) : String(Math.round(nk));
};
/** Desimalkomma i KaTeX. */
const texNum = (s) => s.replace(",", "{,}");

/** Et frø-styrt tilfeldig tall i [0, 1) (mulberry32). */
function prng(seed) {
  let a = seed | 0;
  return () => {
    a = (a + 1831565813) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

let measureCtx = null;
/** Bredden av ord i SVG-teksten (--font-mono i --text-xs), målt med et lerret. */
function wordWidth(t) {
  const cs = getComputedStyle(document.documentElement);
  measureCtx ??= document.createElement("canvas").getContext("2d");
  measureCtx.font = `${0.72 * (parseFloat(cs.fontSize) || 16)}px ${cs.getPropertyValue("--font-mono").trim() || "monospace"}`;
  return measureCtx.measureText(t).width;
}

/** Profilen til en pakke som funksjon av (r/R)², i en tabell: dekkevnen faller som 1 − r² mot kanten, med en svak ring. */
const PROFILE_N = 2048;
const PROFILE = new Float32Array(PROFILE_N);
for (let k = 0; k < PROFILE_N; k++) {
  const r = Math.sqrt((k + 0.5) / PROFILE_N);
  PROFILE[k] = A_PACK * (1 - r * r) * (1 - RING + RING * Math.cos(2 * Math.PI * r));
}

const smooth = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));

export const usesMath = true;

export default function init({ stage, controls, getSize, onResize, signal, mathLabels, tex }) {
  const state = { sT: T_START, sN: N_START };

  // ── atomene: et kvadratisk gitter i enheter av d, rystet ±0,3 d, og en fast tilfeldig rang r per atom. Rangene
  //    trekkes lagvis i ruter på 3 × 3 atomer (hver rute får én rang i hver niendedel av [0, 1)), så andelen som
  //    er i den ene bølgen, er nær f₀ i hver del av boksen og ikke bare i snitt. ──
  const rand = prng(275); // et frø der antallet pakker i boksen ligger nær N(1 − f₀) også ved 5 nK
  const AX = [];
  const AY = [];
  const AR = [];
  const tiles = new Map();
  for (let j = -LJ; j <= LJ; j++) {
    for (let i = -LI; i <= LI; i++) {
      AX.push(i + (2 * rand() - 1) * JITTER);
      AY.push(j + (2 * rand() - 1) * JITTER);
      const key = `${Math.floor((i + 1) / 3)},${Math.floor((j + 1) / 3)}`;
      if (!tiles.has(key)) tiles.set(key, []);
      tiles.get(key).push(AR.length);
      AR.push(0);
    }
  }
  for (const members of tiles.values()) {
    const slots = members.map((_, k) => k);
    for (let k = slots.length - 1; k > 0; k--) {
      const q = Math.floor(rand() * (k + 1));
      [slots[k], slots[q]] = [slots[q], slots[k]];
    }
    members.forEach((a, k) => (AR[a] = (slots[k] + rand()) / members.length));
  }
  const NA = AX.length;

  // ── kontroller ──
  /** En glider med navn og verdi i ett spenn, så de står på én linje over glideren. */
  function slider({ name, aria, max, value, onInput }) {
    const label = document.createElement("label");
    const head = document.createElement("span");
    head.append(name);
    const out = document.createElement("output");
    head.append(out);
    const input = document.createElement("input");
    input.type = "range";
    input.min = "0";
    input.max = String(max);
    input.step = "1";
    input.value = String(value);
    input.setAttribute("aria-label", aria);
    label.append(head, input);
    input.addEventListener("input", () => onInput(Number(input.value)), { signal });
    return { label, out, input };
  }
  const tSl = slider({
    name: "Temperatur ",
    aria: "Temperaturen T, logaritmisk skala fra 5 nK til 20 µK",
    max: T_STEPS,
    value: state.sT,
    onInput: (v) => {
      state.sT = v;
      syncOut();
      update();
    },
  });
  const nSl = slider({
    name: "Tetthet ",
    aria: "Tettheten n, atomer per kubikkmeter, logaritmisk skala fra 10^18 til 10^20",
    max: N_STEPS,
    value: state.sN,
    onInput: (v) => {
      state.sN = v;
      syncOut();
      update();
    },
  });
  function syncOut() {
    const [, tS, tU] = tFromSlider(state.sT);
    const { mant, e } = nFromSlider(state.sN);
    tSl.out.innerHTML = `${tex(`T = ${texNum(tS)}`)} ${tU}`;
    nSl.out.innerHTML = `${tex(`n = ${texNum(fmt(mant, 1))}\\cdot 10^{${e}}`)} m⁻³`;
    tSl.input.setAttribute("aria-valuetext", `${tS} ${tU}`);
    nSl.input.setAttribute("aria-valuetext", `${fmt(mant, 1)} · 10^${e} atomer per kubikkmeter`);
  }
  syncOut();
  controls.append(tSl.label, nSl.label);

  // ── scenen: pakkene og bølgen på et lerret, boksen, stripen og teksten i en svg over ──
  stage.style.position = "relative";
  stage.innerHTML =
    `<canvas aria-hidden="true" style="position:absolute;left:0;top:0;width:100%;height:100%;display:block"></canvas>` +
    `<svg role="img" style="position:absolute;left:0;top:0;width:100%;height:100%;display:block;user-select:none;-webkit-user-select:none"></svg>`;
  const canvas = stage.querySelector("canvas");
  const ctx = canvas.getContext("2d");
  const svg = stage.querySelector("svg");

  // Pakken tegnes i noen faste størrelser (hver halvparten av den forrige) og bølgen i lav oppløsning, én gang per
  // fargetema, og skaleres på plass; da koster et steg på glideren bare noen hundre drawImage.
  const sprites = new Map();
  let spriteColor = "";
  const layer = document.createElement("canvas");
  const lCtx = layer.getContext("2d");
  const wave = document.createElement("canvas");
  const wCtx = wave.getContext("2d");
  let waveKey = "";

  /** Alfakanalen fra fn(x, y) ∈ [0, 1] farget med color, i et nytt eller gjenbrukt lerret. */
  function paint(cv, w, h, color, fn) {
    const c = cv.getContext("2d");
    cv.width = w;
    cv.height = h;
    const img = c.createImageData(w, h);
    const d = img.data;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const j = (y * w + x) * 4;
        d[j] = d[j + 1] = d[j + 2] = 255;
        d[j + 3] = Math.round(255 * fn(x, y));
      }
    }
    c.putImageData(img, 0, 0);
    c.globalCompositeOperation = "source-in";
    c.fillStyle = color;
    c.fillRect(0, 0, w, h);
    c.globalCompositeOperation = "source-over";
    return cv;
  }

  /** Én bølgepakke minst size skjermpunkter på tvers: en myk skive, sterkest i midten, null ved kanten, med en svak ring. */
  function spriteFor(size, color) {
    if (color !== spriteColor) {
      sprites.clear();
      spriteColor = color;
    }
    let s = 8;
    while (s < size && s < SPRITE_MAX) s *= 2;
    if (!sprites.has(s)) {
      const c = s / 2;
      sprites.set(
        s,
        paint(document.createElement("canvas"), s, s, color, (x, y) => {
          const r2 = ((x + 0.5 - c) ** 2 + (y + 0.5 - c) ** 2) / (c * c);
          return r2 >= 1 ? 0 : PROFILE[Math.floor(r2 * PROFILE_N)];
        }),
      );
    }
    return sprites.get(s);
  }
  /** Lag pakkebildene for de store pakkene i ledig tid, så glideren ikke hakker første gang pakkene blir store. */
  function warmSprites(color) {
    const idle = window.requestIdleCallback ?? ((fn) => setTimeout(fn, 200));
    let size = 64;
    const next = () => {
      if (signal.aborted || !geo || geo.orange !== color || size > SPRITE_MAX) return;
      spriteFor(size, color);
      size *= 2;
      idle(next);
    };
    idle(next);
  }

  /** Den laveste tilstanden i boksen, |ψ|² ∝ sin²(πx/W) sin²(πy/H), med dekkevnen A_WAVE i midten. */
  function waveFor(gw, gh, color) {
    const key = `${gw}|${gh}|${color}`;
    if (key !== waveKey) {
      waveKey = key;
      paint(wave, gw, gh, color, (x, y) => A_WAVE * Math.sin((Math.PI * (x + 0.5)) / gw) ** 2 * Math.sin((Math.PI * (y + 0.5)) / gh) ** 2);
    }
    return wave;
  }

  const dotCv = document.createElement("canvas");
  let dotKey = "";
  /** Kjernen i et atom, en fylt sirkel med radius DOT_R, tegnet i full oppløsning. */
  function dotFor(dpr, color) {
    const key = `${dpr}|${color}`;
    if (key !== dotKey) {
      dotKey = key;
      const s = Math.ceil((2 * DOT_R + 2) * dpr);
      dotCv.width = dotCv.height = s;
      const c = dotCv.getContext("2d");
      c.fillStyle = color;
      c.beginPath();
      c.arc(s / 2, s / 2, DOT_R * dpr, 0, 2 * Math.PI);
      c.fill();
    }
    return dotCv;
  }

  /** Hvor mye av atomet med rang r som fortsatt er en pakke: 1 når r ligger godt over f₀ (alle over T_c), 0 godt under.
   *  Overgangen er symmetrisk om f₀ og smalner inn mot f₀ = 0 og 1, så andelen pakker er nøyaktig 1 − f₀ for jevne r. */
  const packetPart = (r, f0) => {
    const b = Math.min(BAND, 2 * f0, 2 * (1 - f0));
    return b < 1e-9 ? (r >= f0 ? 1 : 0) : smooth((r - f0) / b + 0.5);
  };

  let geo = null;

  /** Oppsettet for bredden nå: boksen, stripen og KaTeX-etikettene (ved start, ny størrelse og nytt tema). */
  function render() {
    const { w, h: hDesk } = getSize();
    const wide = w >= WIDE;
    const h = wide ? hDesk : STACK_H;
    if (stage.style.height !== `${h}px`) stage.style.height = stage.style.minHeight = `${h}px`;
    if (w < 200 || h < 300) return;

    const mx = wide ? 13 : 8;
    const bx0 = mx;
    const bx1 = w - mx;
    const by0 = 10;
    const by1 = h - (wide ? 84 : 110);
    const row1 = by1 + 28;
    const row2 = row1 + (wide ? 30 : 28);
    const row3 = row2 + 28; // bare på smale scener: T_c på egen rad

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    // Lerretet dekker bare boksen.
    const cw = Math.round((bx1 - bx0) * dpr);
    const ch = Math.round((by1 - by0) * dpr);
    if (canvas.width !== cw || canvas.height !== ch) {
      canvas.width = cw;
      canvas.height = ch;
    }
    canvas.style.cssText =
      `position:absolute;left:${bx0}px;top:${by0}px;width:${bx1 - bx0}px;height:${by1 - by0}px;display:block`;
    const cs = getComputedStyle(stage);

    // Stripen: symbolene med likhetstegnene under hverandre, tallene, og stavene fra samme x. På en bred scene står
    // T_c ytterst til høyre midt mellom stavene; på en smal på en tredje rad under dem.
    mathLabels.clear();
    const symW = Math.max(mathLabels.width("\\lambda_\\text{th} =", 12), 30);
    const colA = bx0 + symW + 2; // høyre kant av symbolene
    const valW = wordWidth("0,084 µm");
    const barX0 = Math.round(colA + 6 + valW + 12);
    const tcValW = wordWidth("18,5 nK");
    const tcSymW = mathLabels.width("T_c =", 12);
    const tcX = wide ? bx1 - tcValW : colA + 6; // der tallet for T_c starter
    const tcY = wide ? (row1 + row2) / 2 : row3;
    const barEnd = wide ? tcX - tcSymW - 24 : bx1;
    mathLabels.add(colA, row1, "\\lambda_\\text{th} =", { anchor: "end", size: 12, halo: true });
    mathLabels.add(colA, row2, "d =", { anchor: "end", size: 12, halo: true });
    mathLabels.add(wide ? tcX - 5 : colA, tcY, "T_c =", { anchor: "end", size: 12, halo: true });

    let g = "";
    g += `<rect x="${P(bx0 + 0.5)}" y="${P(by0 + 0.5)}" width="${P(bx1 - bx0 - 1)}" height="${P(by1 - by0 - 1)}" style="fill:none;stroke:var(--border-strong);stroke-width:1"/>`;
    g += `<line x1="${P(barX0 - 0.5)}" y1="${P(row1 - 10)}" x2="${P(barX0 - 0.5)}" y2="${P(row2 + 10)}" style="stroke:var(--border-strong);stroke-width:1"/>`;
    g += `<g class="barL" style="fill:var(--orange)"></g><g class="barD" style="fill:var(--fg)"></g>`;
    g += `<text class="valL" x="${P(colA + 6)}" y="${P(row1 + 4)}" style="${TXT()}"></text>`;
    g += `<text class="valD" x="${P(colA + 6)}" y="${P(row2 + 4)}" style="${TXT()}"></text>`;
    g += `<text class="valT" x="${P(tcX)}" y="${P(tcY + 4)}" style="${TXT()}"></text>`;
    svg.setAttribute("viewBox", `0 0 ${P(w)} ${P(h)}`);
    svg.innerHTML = g;

    geo = {
      w, h, bx0, bx1, by0, by1, row1, row2, barX0, barEnd, dpr,
      orange: cs.getPropertyValue("--orange").trim(),
      accent: cs.getPropertyValue("--accent").trim(),
      barL: svg.querySelector("g.barL"),
      barD: svg.querySelector("g.barD"),
      valL: svg.querySelector("text.valL"),
      valD: svg.querySelector("text.valD"),
      valT: svg.querySelector("text.valT"),
    };
    update();
    warmSprites(geo.orange);
  }

  /** En stav fra barX0 med lengden len px, kappet med en pilspiss ved end når den ikke får plass. */
  function barPath(y, len) {
    const { barX0, barEnd } = geo;
    const t = 3; // halv tykkelse
    if (len <= barEnd - barX0) return `M${barX0} ${P(y - t)}h${P(len)}v${2 * t}h${P(-len)}Z`;
    const head = 11;
    const b = barEnd - head;
    return `M${barX0} ${P(y - t)}H${P(b)}V${P(y - 7)}L${P(barEnd)} ${P(y)}L${P(b)} ${P(y + 7)}V${P(y + t)}H${barX0}Z`;
  }

  /** Gassen ved temperaturen og tettheten nå: pakkene, bølgen, stavene og tallene. */
  function update() {
    if (!geo) return;
    const { bx0, bx1, by0, by1, dpr, orange, accent } = geo;
    const [T, tS, tU] = tFromSlider(state.sT);
    const { n, mant, e } = nFromSlider(state.sN);
    const lam = lambdaUm(T);
    const d = dUm(n);
    const Tc = tcOf(n);
    const f0 = T < Tc ? 1 - (T / Tc) ** 1.5 : 0;
    const bw = bx1 - bx0;
    const bh = by1 - by0;
    const cx = (bx0 + bx1) / 2;
    const cy = (by0 + by1) / 2;

    ctx.setTransform(dpr, 0, 0, dpr, -bx0 * dpr, -by0 * dpr);
    ctx.clearRect(bx0, by0, bw, bh);
    ctx.save();
    ctx.beginPath();
    ctx.rect(bx0 + 1, by0 + 1, bw - 2, bh - 2);
    ctx.clip();
    ctx.imageSmoothingEnabled = true;

    // den ene bølgen, under pakkene
    if (f0 > 0) {
      ctx.globalAlpha = f0;
      ctx.drawImage(waveFor(160, Math.max(16, Math.round((160 * bh) / bw)), accent), bx0 + 1, by0 + 1, bw - 2, bh - 2);
    }

    // atomene i boksen: pakken (når den er større enn kjernen), så kjernen
    const dpx = d * PX_UM;
    const lpx = lam * PX_UM;
    const rp = lpx / 2;
    const pad = DOT_R + 2.5;
    const xs = [];
    const ys = [];
    const vs = [];
    for (let k = 0; k < NA; k++) {
      const x = cx + AX[k] * dpx;
      if (x < bx0 + pad || x > bx1 - pad) continue;
      const y = cy + AY[k] * dpx;
      if (y < by0 + pad || y > by1 - pad) continue;
      const v = packetPart(AR[k], f0);
      if (v < 0.004) continue;
      xs.push(x);
      ys.push(y);
      vs.push(v);
    }
    if (rp > DOT_R + 0.5) {
      // Pakkene er myke, så de tegnes i et lag med én skjermpunkt per CSS-piksel (en halv når de er store) og
      // skaleres opp; bare kjernene tegnes i full oppløsning. Det holder fyllet lite også med hundrevis av pakker.
      const q = lpx < 48 ? 1 : 0.5;
      const lw = Math.ceil(bw * q);
      const lh = Math.ceil(bh * q);
      if (layer.width !== lw || layer.height !== lh) {
        layer.width = lw;
        layer.height = lh;
      } else lCtx.clearRect(0, 0, lw, lh);
      lCtx.imageSmoothingEnabled = true;
      const spr = spriteFor(lpx * q, orange);
      const sz = lpx * q;
      for (let k = 0; k < xs.length; k++) {
        lCtx.globalAlpha = vs[k];
        lCtx.drawImage(spr, (xs[k] - rp - bx0) * q, (ys[k] - rp - by0) * q, sz, sz);
      }
      lCtx.globalAlpha = 1;
      ctx.globalAlpha = 1;
      ctx.drawImage(layer, 0, 0, lw, lh, bx0, by0, lw / q, lh / q);
    }
    // kjernene, fra et ferdig tegnet bilde av én kjerne
    const dot = dotFor(dpr, orange);
    const ds = (dot.width / dpr);
    for (let k = 0; k < xs.length; k++) {
      ctx.globalAlpha = vs[k];
      ctx.drawImage(dot, xs[k] - ds / 2, ys[k] - ds / 2, ds, ds);
    }
    ctx.globalAlpha = 1;
    ctx.restore();

    // stavene og tallene
    geo.barL.innerHTML = `<path d="${barPath(geo.row1, lpx)}"/>`;
    geo.barD.innerHTML = `<path d="${barPath(geo.row2, dpx)}"/>`;
    geo.valL.textContent = `${umText(lam)} µm`;
    geo.valD.textContent = `${umText(d)} µm`;
    geo.valT.textContent = `${tcText(Tc)} nK`;

    // beskrivelse
    const ratio = lam / d;
    let look;
    if (f0 > 0) look = `Pakkene overlapper, og ${Math.round(100 * f0)} % av atomene er i én bølge over hele boksen.`;
    else if (ratio >= 1.1) look = "Pakkene er større enn avstanden mellom atomene og overlapper.";
    else if (ratio >= 0.9) look = "Pakkene er omtrent like store som avstanden mellom atomene og begynner å overlappe.";
    else if (ratio >= 0.45) look = "Pakkene er mindre enn avstanden mellom atomene.";
    else look = "Pakkene er små prikker langt fra hverandre.";
    svg.setAttribute(
      "aria-label",
      `Rubidium-87 i en boks, sett fra siden, ved T = ${tS} ${tU} og n = ${fmt(mant, 1)} · 10^${e} per kubikkmeter. ` +
        `Bølgepakkene er λ_th = ${umText(lam)} µm på tvers, atomene står d = ${umText(d)} µm fra hverandre, og T_c = ${tcText(Tc)} nK. ${look}`,
    );
  }

  onResize(render);
  render();
}
