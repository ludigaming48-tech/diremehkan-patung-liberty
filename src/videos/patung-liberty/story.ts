// Timeline of the Patung Liberty short (serial "Yang Diremehkan, Ternyata…" #7): shots timed to audio/words.json
// (145 words, 63.06 s). Twist: the statue arrived in 1886 copper-brown and turned patina-green by ~1906;
// the patina is a protective shield, not damage. Hook (shot 1) shows the green statue we know today, then the
// film flashes back to 1886. Camera grammar from the Kentang v3 kit: continuous slow push-ins; symmetric
// ease-in-out glides ~23 f; big reframes are cuts; impacts are 7-frame kicks that flip sign every frame.
// Places (harbour axis, ground y = D0 = 6): the statue stands on the south quay at [40, D0, 38], the 1886 ship
// rides at anchor in the harbour channel at [40, 0, -5], the crowd gathers on the quay z 44-52. Cameras look -z
// (toward the water) so the Kentang bridge (x ~0) never enters the frame.
export const FPS = 30;
export const TOTAL = 1892; // ceil(63.060 * 30)
export const D0 = 6.0; // ground height (m)
export const HALF = 27;
export const FILES = [-1.65, -0.55, 0.55, 1.65];
export const ROW_GAP = 1.3;
export const COUNT = 74;
export const PARK: V3 = [70, D0, -75];
export const FIELD: V3 = [180, D0, 70]; // Kentang field centre (kept: world.ts still builds it, off-camera here)
export const GATE: V3 = [150, D0, 48]; // field gate + PARIS sign (kept, off-camera)
export const SQUARE: V3 = [0, D0, 44]; // town square (kept: buildTown still builds it, off-camera here)
export const STATUE: V3 = [40, D0, 38]; // Liberty on the south quay (pedestal base)
export const SHIP: V3 = [40, 0, -5]; // 1886 ship at anchor in the harbour channel (water y = 0)
export const QUAY: V3 = [40, D0, 46]; // crowd line on the quay
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;
const lin = (pts: [number, number][], x: number) => {
  if (x <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) {
    const [x0, y0] = pts[i - 1], [x1, y1] = pts[i];
    return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
  }
  return pts[pts.length - 1][1];
};

// ---------------- story physics (kept from the bridge template; Liberty uses no deck physics) ----------------
export const front = (tau: number) => 26 - 1.6 * (tau - 4.4);
export const marchPhase = (tau: number) => ((tau % 1) + 1) % 1;
export const SNAP = 55.66; // kept (bridge physics); the Liberty impact kick is TWIST_T below
export const DROP0 = 36.35, DROP1 = 36.95;
export const amp = (tau: number) =>
  lin([[14.85, 0], [17.8, 0.07], [21.4, 0.13], [27.4, 0.26], [33.0, 0.46], [SNAP, 0.55], [SNAP + 0.35, 0.0]], tau);
export const stomp = (tau: number) => lin([[21.4, 1.0], [27.4, 1.35], [33, 1.5]], tau);
export const shapeZ = (z: number) => (Math.abs(z) < HALF ? Math.cos((Math.PI * z) / (2 * HALF)) : 0);
export const dropW = (z: number) => smooth((20 - z) / 26);
export const dropU = (tau: number) => (tau < DROP0 ? 0 : Math.min(1, ((tau - DROP0) / (DROP1 - DROP0)) ** 2));
export const DROP_H = 6.6;
/** the statue's patina clock: t (s) -> 0 = fresh copper brown, 1 = fully patina-green. Shot 1 (hook) is the
 *  present day (green); shots 2-3 are 1886 brown; shot 4 oxidises red -> black -> green-blue; shot 5+ is 1906 green. */
export const patinaU = (id: number, t: number): number => {
  if (id === 1) return 1;
  if (id <= 3) return 0;
  if (id === 4) return smooth((t - 16.46) / (26.38 - 16.46));
  return 1;
};
/** statue copper tint by shot/time: brown -> red -> near-black -> patina green (STUDY.md §a.2: Cu -> Cu2O red ->
 *  CuO black -> green-blue carbonate/sulfate). Driven by patinaU plus the red/black waypoints inside shot 4. */
export const statueTint = (id: number, t: number): [number, number, number] => {
  // sRGB triplets (world.ts applies them via color.setRGB(..., THREE.SRGBColorSpace))
  const BROWN: [number, number, number] = [0.72, 0.45, 0.2]; // fresh copper #b87333, like a new penny
  const RED: [number, number, number] = [0.48, 0.23, 0.15]; // Cu2O red #7a3b26
  const BLACK: [number, number, number] = [0.18, 0.16, 0.16]; // CuO black #2e2a28
  const GREEN: [number, number, number] = [0.35, 0.66, 0.6]; // patina green-blue #5aa89a
  const mix3 = (a: [number, number, number], b: [number, number, number], k: number): [number, number, number] =>
    [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k] as [number, number, number];
  if (id === 1 || id >= 5) return GREEN;
  if (id <= 3) return BROWN;
  // shot 4: 16.46-20 s brown->red, 20-23 s red->black, 23-26.38 s black->green
  if (t < 20) return mix3(BROWN, RED, smooth((t - 16.46) / 3.54));
  if (t < 23) return mix3(RED, BLACK, smooth((t - 20) / 3));
  return mix3(BLACK, GREEN, smooth((t - 23) / 3.38));
};

export type BridgeState = { bounce: number; drop: number; snap: number; collapsed: boolean };
export const deckY = (z: number, b: BridgeState) => D0 + b.bounce * shapeZ(z) - b.drop * DROP_H * dropW(z);

// ---------------- shots (frames from words.json end times; see research/07-patung-liberty/script.txt) ----------------
export type Light = "day" | "golden" | "night";
export type Crowd = "field" | "square" | "garden" | "nightfield" | "none";
export type ShotDef = { id: number; a: number; b: number; light: Light; crowd: Crowd; tau: (t: number) => number; towns?: boolean };
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: 115, light: "golden", crowd: "none", tau: (t) => t }, // HOOK: green statue we know + tourists, golden hour
  { id: 2, a: 115, b: 211, light: "day", crowd: "none", tau: (t) => t }, // 1886: ship at anchor -> brown statue, "1886" card
  { id: 3, a: 211, b: 494, light: "day", crowd: "none", tau: (t) => t }, // TEMBAGA: copper-brown close-ups, coin "uang logam"
  { id: 4, a: 494, b: 791, light: "day", crowd: "none", tau: (t) => t }, // OKSIDASI: red -> black -> green-blue
  { id: 5, a: 791, b: 937, light: "day", crowd: "none", tau: (t) => t }, // 1906: fully green, "1906" card
  { id: 6, a: 937, b: 1058, light: "day", crowd: "none", tau: (t) => t }, // PANIK: crowd fears it is ruined/rusted
  { id: 7, a: 1058, b: 1208, light: "day", crowd: "none", tau: (t) => t }, // PEMERINTAH: officer + funds to clean it
  { id: 8, a: 1208, b: 1360, light: "golden", crowd: "none", tau: (t) => t }, // AHLI MELARANG: experts forbid, "perisai"
  { id: 9, a: 1360, b: 1708, light: "day", crowd: "none", tau: (t) => t }, // PATINA: the layer seals the copper
  { id: 10, a: 1708, b: TOTAL, light: "golden", crowd: "none", tau: (t) => t }, // TWIST: "Karat yang dikira merusak…" — golden wide
];
/** crossfades (frames) at place/time changes; a white 4-frame flash at the start of shot 2 (the 1886 card) */
export const XFADE: Record<number, number> = { 2: 8, 3: 8, 5: 8, 6: 8, 8: 8, 10: 8 };
export const FLASH_AT = 115;

export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
/** layers to draw at frame f: base shot, plus the next shot fading in during a crossfade */
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

/** Liberty world is static: no deck bounce, no collapse, no snap */
export const bridgeState = (id: number, t: number): BridgeState => ({ bounce: 0, drop: 0, snap: 0, collapsed: false });

// ---------------- camera ----------------
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
type Shot = Partial<Cam> & { pos: V3; look: V3 };
type Key = { f: number; dur?: number; cut?: boolean; s: (f: number) => Shot };
/** reference camera ease: symmetric smootherstep (attack = release, ~10 f each on a 23 f move) */
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };
const mix = (a: Cam, b: Cam, k: number): Cam => ({
  pos: a.pos.map((v, i) => v + (b.pos[i] - v) * k) as V3, look: a.look.map((v, i) => v + (b.look[i] - v) * k) as V3,
  fov: a.fov + (b.fov - a.fov) * k, roll: a.roll + (b.roll - a.roll) * k,
});
const full = (c: Shot): Cam => ({ fov: 40, roll: 0, ...c });
const run = (keys: Key[], f: number) => {
  let cur = full(keys[0].s(f));
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    if (f < k.f) break;
    cur = k.cut ? full(k.s(f)) : mix(cur, full(k.s(f)), glide((f - k.f) / (k.dur ?? 24)));
  }
  return cur;
};
const T = (f: number) => f / FPS;
const Fz = (id: number, f: number) => front(SHOTS[id - 1].tau(T(f)));
/** push-in factor since f0: the subject grows ~rate per frame; `punch` raises it (with 8 f soft edges) for the first n frames */
const pushK = (f: number, f0: number, rate: number, punch = 0, n = 35) => {
  const x = Math.max(0, f - f0);
  let s = rate * x;
  if (punch > rate) for (let i = 0; i < Math.min(x, n); i++) s += (punch - rate) * Math.max(0, Math.min(1, (i + 0.5) / 8, (n - i - 0.5) / 8));
  return Math.exp(-s);
};
/** dolly push: camera slides toward the look point by factor k */
const dolly = (pos: V3, look: V3, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos: [look[0] + (pos[0] - look[0]) * k, look[1] + (pos[1] - look[1]) * k, look[2] + (pos[2] - look[2]) * k], look, ...rest });
/** zoom push (camera stays put, for lenses next to walls/houses): tan(fov/2) shrinks by k */
const zoom = (pos: V3, look: V3, fov: number, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos, look, fov: (360 / Math.PI) * Math.atan(Math.tan((fov * Math.PI) / 360) * k), ...rest });
/** a roll-only move on top of an existing framing */
const rolled = (s: (f: number) => Shot, roll: number) => (f: number): Shot => ({ ...s(f), roll });

// near-left anchorage where the bolt lives (kept for world.ts; inert in the Liberty world)
export const ANCHOR: V3 = [-2.7, D0 + 0.62, -37];
export const snapEnd = (snap: number): V3 => {
  const u = easeOut(snap);
  return [ANCHOR[0] - 0.6 * u, ANCHOR[1] + 5.5 * u - 2.0 * u * u, ANCHOR[2] + 4.5 * u];
};

// ---- framings (f -> camera); each pushes in from the frame its key starts ----
// statue centre [40, D0, 38]; pedestal top ~D0+6.8, torch tip ~D0+21. All cameras look -z (toward the water),
// so the Kentang bridge at x ~0 never enters the frame. Crowd line z 44-52, x 34-46.
// shot 1 (hook, golden): wide of the green statue + ship behind it -> MS with the tourists in the foreground
const S1a = (f: number) => dolly([40, D0 + 9, 70], [40, D0 + 9, 38], pushK(f, 0, 0.002), { fov: 46 });
const S1b = (f: number) => dolly([40, D0 + 2.2, 54], [40, D0 + 8, 38], pushK(f, 40, 0.002), { fov: 40 });
// shot 2 (1886, day): ship at anchor wide -> brown statue CU (the "1886" year card lands f183-211)
const S2a = (f: number) => dolly([56, D0 + 3, 58], [40, D0 + 1.5, -5], pushK(f, 115, 0.002), { fov: 44 });
const S2b = (f: number) => dolly([40, D0 + 2.5, 52], [40, D0 + 10, 38], pushK(f, 165, 0.0025), { fov: 38 });
// shot 3 (copper, day): statue torso/head -> closer on "uang logam" (f425-466) -> worker with the coin
const S3a = (f: number) => dolly([40, D0 + 3, 54], [40, D0 + 11, 38], pushK(f, 211, 0.002), { fov: 40 });
const S3b = (f: number) => dolly([37, D0 + 1.8, 48], [40, D0 + 12, 38], pushK(f, 330, 0.002), { fov: 36 });
const S3c = (f: number) => dolly([43, D0 + 1.8, 47], [40, D0 + 10, 38], pushK(f, 420, 0.0025), { fov: 34 });
// shot 4 (oxidation, day): red wide -> black mid -> green-blue close (cuts on the colour waypoints)
const S4a = (f: number) => dolly([40, D0 + 5, 58], [40, D0 + 10, 38], pushK(f, 494, 0.002), { fov: 42 });
const S4b = (f: number) => dolly([40, D0 + 3, 52], [40, D0 + 10, 38], pushK(f, 600, 0.002), { fov: 40 });
const S4c = (f: number) => dolly([40, D0 + 2.5, 50], [40, D0 + 11, 38], pushK(f, 690, 0.0025), { fov: 36 });
// shot 5 (1906, day): wide green statue + quay crowd -> MS (the "1906" year card lands f851-877)
const S5a = (f: number) => dolly([40, D0 + 8, 66], [40, D0 + 8, 38], pushK(f, 791, 0.0016), { fov: 44 });
const S5b = (f: number) => dolly([40, D0 + 2.5, 54], [40, D0 + 9, 38], pushK(f, 860, 0.002), { fov: 40 });
// shot 6 (panic, day): crowd MS + statue -> worried face CU on "panik" (f956) -> statue "rusak dan berkarat"
const S6a = (f: number) => dolly([38, D0 + 2, 50], [40, D0 + 6, 38], pushK(f, 937, 0.002), { fov: 40 });
const S6b = (f: number) => dolly([36.5, D0 + 1.8, 47.5], [38.5, D0 + 1.7, 46], pushK(f, 956, 0.0025), { fov: 34 });
const S6c = (f: number) => dolly([40, D0 + 3, 52], [40, D0 + 10, 38], pushK(f, 1010, 0.002), { fov: 38 });
// shot 7 (government, day): officer + folk on the quay, statue behind -> officer CU on "menyiapkan dana"
const S7a = (f: number) => dolly([40, D0 + 2.5, 53], [40, D0 + 7, 38], pushK(f, 1058, 0.002), { fov: 40 });
const S7b = (f: number) => dolly([38, D0 + 1.9, 49], [41, D0 + 1.7, 46], pushK(f, 1130, 0.0025), { fov: 34 });
// shot 8 (experts forbid, golden): experts + statue -> statue CU with the shield ring on "perisai" (f1340-1360)
const S8a = (f: number) => dolly([40, D0 + 3, 55], [40, D0 + 8, 38], pushK(f, 1208, 0.002), { fov: 40 });
const S8b = (f: number) => dolly([40, D0 + 2, 50], [40, D0 + 10, 38], pushK(f, 1290, 0.002, 0.005, 30), { fov: 36 });
// shot 9 (patina, day): wide -> robe CU ("menutup rapat permukaan tembaga") -> expert CU ("Kalau dibersihkan…")
const S9a = (f: number) => dolly([40, D0 + 4, 56], [40, D0 + 9, 38], pushK(f, 1360, 0.0016), { fov: 42 });
const S9b = (f: number) => dolly([40, D0 + 2, 49], [40, D0 + 11, 38], pushK(f, 1480, 0.002), { fov: 34 });
const S9c = (f: number) => dolly([38, D0 + 1.9, 48], [41, D0 + 1.7, 46], pushK(f, 1600, 0.0025), { fov: 34 });
// shot 10 (twist, golden): high wide crane over statue + laughing crowd
const S10a = (f: number) => dolly([40, D0 + 12, 68], [40, D0 + 6, 38], pushK(f, 1708, 0.0016), { fov: 46 });

const CAMS: Record<number, Key[]> = {
  1: [
    { f: 0, s: S1a },
    { f: 40, dur: 30, s: S1b },
  ],
  2: [
    { f: 115, s: S2a },
    { f: 165, cut: true, s: S2b }, // cut to the brown statue (the "1886" card)
  ],
  3: [
    { f: 211, s: S3a },
    { f: 330, dur: 24, s: S3b },
    { f: 420, cut: true, s: S3c }, // cut on "uang logam"
  ],
  4: [
    { f: 494, s: S4a },
    { f: 600, cut: true, s: S4b }, // cut on the black stage
    { f: 690, cut: true, s: S4c }, // cut on the green-blue stage
  ],
  5: [
    { f: 791, s: S5a },
    { f: 860, dur: 20, s: S5b },
  ],
  6: [
    { f: 937, s: S6a },
    { f: 956, cut: true, s: S6b }, // cut on "panik"
    { f: 1010, cut: true, s: S6c }, // cut on "rusak dan berkarat"
  ],
  7: [
    { f: 1058, s: S7a },
    { f: 1130, dur: 20, s: S7b },
  ],
  8: [
    { f: 1208, s: S8a },
    { f: 1290, cut: true, s: S8b }, // cut on "perisai"
  ],
  9: [
    { f: 1360, s: S9a },
    { f: 1480, dur: 24, s: S9b },
    { f: 1600, cut: true, s: S9c }, // cut on "Kalau dibersihkan"
  ],
  10: [{ f: 1708, s: S10a }],
};

// impact kicks: the image offset flips sign every frame, decays to 0 in 7 f; they start on the first frame
// at/after the event. One kick: the twist reveal "Karat yang dikira merusak…" (56.94 s, f 1708).
export const TWIST_T = 1708 / FPS;
const KICKS: [number, number][] = [[TWIST_T, 1.0]];
export const kickAt = (t: number) => {
  let a = 0;
  for (const [t0, g] of KICKS) {
    const n = Math.floor((t - t0) * FPS + 1e-6);
    if (n >= 0 && n < 7) a += g * (n % 2 ? -1 : 1) * (1 - n / 7) ** 1.5;
  }
  return a;
};
export const camAt = (id: number, f: number): Cam => {
  const c = run(CAMS[id], f), a = kickAt(T(f));
  if (!a) return c;
  const d: V3 = [c.look[0] - c.pos[0], c.look[1] - c.pos[1], c.look[2] - c.pos[2]];
  const L = Math.hypot(...d), h = Math.hypot(d[0], d[2]) || 1;
  const m = (3 / 640) * Math.tan((c.fov * Math.PI) / 360) * L * a;
  return { ...c, look: [c.look[0] - (d[2] / h) * m, c.look[1] + 0.6 * m, c.look[2] + (d[0] / h) * m], roll: c.roll + a * 0.004 };
};
/** frame at which the current key's move has finished (for picking billboard views per key, not per frame) */
export const keyEnd = (id: number, f: number) => {
  let e = 0;
  for (const k of CAMS[id]) if (f >= k.f) e = k.f + (k.cut ? 0 : k.dur ?? 24);
  return Math.max(f, e);
};

// ---------------- lens: depth of field + foreground framing ----------------
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
const eyesAt = (x: number, z: number) => (f: number): V3 => [x, D0 + 1.6, z];
const statueAt = (y: number) => (f: number): V3 => [STATUE[0], D0 + y, STATUE[2]];
export const DOF: Dof[] = [
  { f: 0, cInf: 0 }, // hook wide (establishing)
  { f: 40, dur: 30, cInf: 12, focus: statueAt(8) }, // hook MS: statue sharp
  { f: 115, cInf: 0 }, // ship wide
  { f: 165, cInf: 12, focus: statueAt(10) }, // brown statue CU
  { f: 211, cInf: 10, focus: statueAt(11) }, // copper torso/head
  { f: 330, cInf: 12, focus: statueAt(12) }, // copper close
  { f: 420, cInf: 14, focus: eyesAt(40, 46) }, // worker with the coin CU
  { f: 494, cInf: 10, focus: statueAt(10) }, // red stage
  { f: 600, cInf: 12, focus: statueAt(10) }, // black stage
  { f: 690, cInf: 12, focus: statueAt(11) }, // green-blue stage
  { f: 791, cInf: 0 }, // 1906 wide
  { f: 860, dur: 20, cInf: 12, focus: statueAt(9) }, // 1906 MS
  { f: 937, cInf: 10, focus: eyesAt(40, 46) }, // crowd MS
  { f: 956, cInf: 14, focus: eyesAt(38.5, 46) }, // worried face CU
  { f: 1010, cInf: 12, focus: statueAt(10) }, // statue "rusak dan berkarat"
  { f: 1058, cInf: 10, focus: eyesAt(41, 46) }, // officer + folk
  { f: 1130, dur: 20, cInf: 14, focus: eyesAt(41, 46) }, // officer CU
  { f: 1208, cInf: 10, focus: statueAt(8) }, // experts + statue
  { f: 1290, cInf: 12, focus: statueAt(10) }, // "perisai" CU
  { f: 1360, cInf: 0 }, // patina wide
  { f: 1480, dur: 24, cInf: 12, focus: statueAt(11) }, // robe CU
  { f: 1600, cInf: 14, focus: eyesAt(41, 46) }, // expert CU
  { f: 1708, cInf: 0 }, // twist wide
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
/** what the lens focuses on (DOF): the DOF table's focus point, else the camera look point */
export const focusAt = (id: number, f: number): V3 => {
  const d = dofAt(f);
  return d.focus ? d.focus(f) : camAt(id, f).look;
};

/** near framing objects: none (quay framings are kept clear of the lens) */
export type Fg = { a: number; b: number; kit: string; pos: V3; s?: number; yaw?: number };
export const FOREGROUND: Fg[] = [];
