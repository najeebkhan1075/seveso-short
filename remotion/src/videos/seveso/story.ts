// Seveso Disaster (1976). Timed to words.json (212 words, 69.558 s).
export const FPS = 30;
export const TOTAL = 2087;
export const D0 = 0.0;
export const PARK: V3 = [150, D0, -150];
export const POND_AT: V3 = [150, D0, -150];
export type V3 = [number, number, number];
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;
export const EXPLODE = 24.39; // safety disc bursts (kick)
export const HIT = 52.0; // picnic blanket dust (gentle kick)
export const FLAK = 39.136; // luckily
export const PATCH = 32.928;
export const KETTLE = 61.538;
export type Light = "day" | "golden";
export type Crowd = "none";
export type ShotDef = { id: number; a: number; b: number; light: Light; crowd: Crowd; tau: (t: number) => number; towns?: boolean };
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: 126, light: "day", crowd: "none", tau: (t) => t },
  { id: 2, a: 126, b: 280, light: "day", crowd: "none", tau: (t) => t },
  { id: 3, a: 280, b: 428, light: "day", crowd: "none", tau: (t) => t },
  { id: 4, a: 428, b: 566, light: "day", crowd: "none", tau: (t) => t },
  { id: 5, a: 566, b: 689, light: "day", crowd: "none", tau: (t) => t },
  { id: 6, a: 689, b: 804, light: "day", crowd: "none", tau: (t) => t },
  { id: 7, a: 804, b: 924, light: "day", crowd: "none", tau: (t) => t },
  { id: 8, a: 924, b: 1063, light: "day", crowd: "none", tau: (t) => t },
  { id: 9, a: 1063, b: 1174, light: "day", crowd: "none", tau: (t) => t },
  { id: 10, a: 1174, b: 1341, light: "day", crowd: "none", tau: (t) => t },
  { id: 11, a: 1341, b: 1485, light: "day", crowd: "none", tau: (t) => t },
  { id: 12, a: 1485, b: 1656, light: "day", crowd: "none", tau: (t) => t },
  { id: 13, a: 1656, b: 1804, light: "day", crowd: "none", tau: (t) => t },
  { id: 14, a: 1804, b: 1928, light: "golden", crowd: "none", tau: (t) => t },
  { id: 15, a: 1928, b: 2087, light: "golden", crowd: "none", tau: (t) => t },
];
export const XFADE: Record<number, number> = { 3: 8, 5: 8, 7: 8, 9: 8, 10: 8, 12: 8, 13: 8, 14: 8, 15: 8 };
export const FLASH_AT = 126;
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
type Shot = Partial<Cam> & { pos: V3; look: V3 };
type Key = { f: number; dur?: number; cut?: boolean; s: (f: number) => Shot };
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
const pushK = (f: number, f0: number, rate: number, punch = 0, n = 35) => {
  const x = Math.max(0, f - f0);
  let s = rate * x;
  if (punch > rate) for (let i = 0; i < Math.min(x, n); i++) s += (punch - rate) * Math.max(0, Math.min(1, (i + 0.5) / 8, (n - i - 0.5) / 8));
  return Math.exp(-s);
};
const dolly = (pos: V3, look: V3, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos: [look[0] + (pos[0] - look[0]) * k, look[1] + (pos[1] - look[1]) * k, look[2] + (pos[2] - look[2]) * k], look, ...rest });
const S1a=(f:number)=>dolly([11.52, 7.60, 23.04],[0.0, 3.70, -2.0],pushK(f,0,0.0017),{fov:45,roll:0});
const S1b=(f:number)=>dolly([-9.80, 7.20, 21.50],[0.0, 3.60, -2.0],pushK(f,63,0.0017),{fov:43,roll:0.035});
const S2a=(f:number)=>dolly([-12.80, 8.10, 24.32],[0.0, 3.90, -2.0],pushK(f,126,0.0017),{fov:45,roll:0});
const S2b=(f:number)=>dolly([10.88, 7.70, 22.78],[0.0, 3.80, -2.0],pushK(f,203,0.0017),{fov:43,roll:-0.035});
const S3a=(f:number)=>dolly([9.5, 9.6, 19.5],[0.0, 4.6, -4.0],pushK(f,280,0.0017),{fov:45,roll:0});
const S3b=(f:number)=>dolly([-8.2, 9.2, 18.5],[0.0, 4.5, -4.0],pushK(f,354,0.0017),{fov:43,roll:0.035});
const S4a=(f:number)=>dolly([-11.52, 8.60, 23.04],[0.0, 4.50, -2.0],pushK(f,428,0.0017),{fov:45,roll:0});
const S4b=(f:number)=>dolly([9.80, 8.20, 21.50],[0.0, 4.40, -2.0],pushK(f,497,0.0017),{fov:43,roll:-0.035});
const S5a=(f:number)=>dolly([12.80, 9.10, 25.60],[0.0, 4.10, -2.0],pushK(f,566,0.0017),{fov:45,roll:0});
const S5b=(f:number)=>dolly([-10.88, 8.70, 24.06],[0.0, 4.00, -2.0],pushK(f,627,0.0017),{fov:43,roll:0.035});
const S6a=(f:number)=>dolly([-7.68, 5.60, 17.92],[0.0, 2.90, -1.0],pushK(f,689,0.0017),{fov:45,roll:0});
const S6b=(f:number)=>dolly([6.53, 5.20, 16.38],[0.0, 2.80, -1.0],pushK(f,746,0.0017),{fov:43,roll:-0.035});
const S7a=(f:number)=>dolly([8.96, 6.10, 19.20],[0.0, 2.90, -1.0],pushK(f,804,0.0017),{fov:45,roll:0});
const S7b=(f:number)=>dolly([-7.62, 5.70, 17.66],[0.0, 2.80, -1.0],pushK(f,864,0.0017),{fov:43,roll:0.035});
const S8a=(f:number)=>dolly([-7.04, 5.30, 16.64],[0.0, 2.70, 0.0],pushK(f,924,0.0017),{fov:45,roll:0});
const S8b=(f:number)=>dolly([5.97, 4.90, 15.10],[0.0, 2.60, 0.0],pushK(f,993,0.0017),{fov:43,roll:-0.035});
const S9a=(f:number)=>dolly([8.32, 5.70, 18.56],[0.0, 2.70, -1.0],pushK(f,1063,0.0017),{fov:45,roll:0});
const S9b=(f:number)=>dolly([-7.07, 5.30, 17.02],[0.0, 2.60, -1.0],pushK(f,1118,0.0017),{fov:43,roll:0.035});
const S10a=(f:number)=>dolly([-8.96, 6.30, 19.84],[0.0, 3.10, -1.0],pushK(f,1174,0.0017),{fov:45,roll:0});
const S10b=(f:number)=>dolly([7.62, 5.90, 18.30],[0.0, 3.00, -1.0],pushK(f,1257,0.0017),{fov:43,roll:-0.035});
const S11a=(f:number)=>dolly([10.24, 7.10, 21.12],[0.0, 3.50, -2.0],pushK(f,1341,0.0017),{fov:45,roll:0});
const S11b=(f:number)=>dolly([-8.70, 6.70, 19.58],[0.0, 3.40, -2.0],pushK(f,1413,0.0017),{fov:43,roll:0.035});
const S12a=(f:number)=>dolly([-6.50, 6.20, 16.88],[0.0, 3.0, 0.0],pushK(f,1485,0.0017),{fov:45,roll:0});
const S12b=(f:number)=>dolly([5.53, 5.80, 15.38],[0.0, 2.9, 0.0],pushK(f,1570,0.0017),{fov:43,roll:-0.035});
const S13a=(f:number)=>dolly([8.96, 6.50, 19.20],[0.0, 3.10, -1.0],pushK(f,1656,0.0017),{fov:45,roll:0});
const S13b=(f:number)=>dolly([-7.62, 6.10, 17.66],[0.0, 3.00, -1.0],pushK(f,1730,0.0017),{fov:43,roll:0.035});
const S14a=(f:number)=>dolly([-10.88, 7.30, 21.76],[0.0, 4.10, -2.0],pushK(f,1804,0.0017),{fov:45,roll:0});
const S14b=(f:number)=>dolly([9.24, 6.90, 20.22],[0.0, 4.00, -2.0],pushK(f,1866,0.0017),{fov:43,roll:-0.035});
const S15a=(f:number)=>dolly([10.88, 7.10, 21.76],[0.0, 3.50, -1.0],pushK(f,1928,0.0017),{fov:45,roll:0});
const S15b=(f:number)=>dolly([-9.24, 6.70, 20.22],[0.0, 3.40, -1.0],pushK(f,2007,0.0017),{fov:43,roll:0.035});
const CAMS: Record<number, Key[]> = {
 1:[{f:0,s:S1a},{f:63,dur:26,s:S1b}],
 2:[{f:126,s:S2a},{f:203,dur:26,s:S2b}],
 3:[{f:280,s:S3a},{f:354,dur:26,s:S3b}],
 4:[{f:428,s:S4a},{f:497,dur:26,s:S4b}],
 5:[{f:566,s:S5a},{f:627,dur:26,s:S5b}],
 6:[{f:689,s:S6a},{f:746,dur:26,s:S6b}],
 7:[{f:804,s:S7a},{f:864,dur:26,s:S7b}],
 8:[{f:924,s:S8a},{f:993,dur:26,s:S8b}],
 9:[{f:1063,s:S9a},{f:1118,dur:26,s:S9b}],
 10:[{f:1174,s:S10a},{f:1257,dur:26,s:S10b}],
 11:[{f:1341,s:S11a},{f:1413,dur:26,s:S11b}],
 12:[{f:1485,s:S12a},{f:1570,dur:26,s:S12b}],
 13:[{f:1656,s:S13a},{f:1730,dur:26,s:S13b}],
 14:[{f:1804,s:S14a},{f:1866,dur:26,s:S14b}],
 15:[{f:1928,s:S15a},{f:2007,dur:26,s:S15b}],
};
const KICKS: [number, number][] = [[HIT, 0.3], [EXPLODE, 0.35]];
export const kickAt = (t: number) => {
  let a = 0;
  for (const [t0, g] of KICKS) {
    const n = Math.floor((t - t0) * FPS + 1e-6);
    if (n >= 0 && n < 7) a += g * (n % 2 ? -1 : 1) * (1 - n / 7) ** 1.5;
  }
  return a;
};
export const camAt = (id: number, f: number): Cam => {
  const c = run(CAMS[id], f), a = kickAt(SHOTS[id - 1].tau(T(f)));
  if (!a) return c;
  const d: V3 = [c.look[0] - c.pos[0], c.look[1] - c.pos[1], c.look[2] - c.pos[2]];
  const L = Math.hypot(...d), h = Math.hypot(d[0], d[2]) || 1;
  const m = (3 / 640) * Math.tan((c.fov * Math.PI) / 360) * L * a;
  return { ...c, look: [c.look[0] - (d[2] / h) * m, c.look[1] + 0.6 * m, c.look[2] + (d[0] / h) * m], roll: c.roll + a * 0.004 };
};
export const keyEnd = (id: number, f: number) => {
  let e = 0;
  for (const k of CAMS[id]) if (f >= k.f) e = k.f + (k.cut ? 0 : k.dur ?? 24);
  return Math.max(f, e);
};
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
export const DOF: Dof[] = [
{f:0,cInf:5,focus:()=>[0,3.0,0]}, {f:126,cInf:0,focus:()=>[0,3.2,0]}, {f:280,cInf:5,focus:()=>[0,3.6,0]}, {f:428,cInf:0,focus:()=>[0,3.8,0]}, {f:566,cInf:0,focus:()=>[0,3.4,0]}, {f:689,cInf:7,focus:()=>[0,2.2,0]}, {f:804,cInf:6,focus:()=>[0,2.2,0]}, {f:924,cInf:8,focus:()=>[0,2.0,0]}, {f:1063,cInf:7,focus:()=>[0,2.0,0]}, {f:1174,cInf:6,focus:()=>[0,2.4,0]}, {f:1341,cInf:5,focus:()=>[0,2.8,0]}, {f:1485,cInf:7,focus:()=>[0,3.0,0]}, {f:1656,cInf:6,focus:()=>[0,2.4,0]}, {f:1804,cInf:5,focus:()=>[0,3.4,0]}, {f:1928,cInf:6,focus:()=>[0,2.8,0]},
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
export const focusAt = (id: number, f: number): V3 => {
  const d = dofAt(f);
  return d.focus ? d.focus(f) : camAt(id, f).look;
};
export type Fg = { a: number; b: number; kit: string; pos: V3; s?: number; yaw?: number };
export const FOREGROUND: Fg[] = [];
