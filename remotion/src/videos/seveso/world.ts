// Seveso Disaster (1976): ICMESA plant in Meda, reactor runaway, white
// dioxin cloud over Seveso gardens, chloracne clinic (gentle, no graphic
// illness), three zones + evacuation, picnic-blanket analogy, soil
// cleanup, oak forest park, Seveso Directive. Respectful throughout.
// update(id,f,camera) poses all (pure). Bridge look values unchanged.
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { staticFile } from "remotion";
import { Batch, boxGeo, V, lam, prop, Kit, kitClone } from "./build";
import { beam, ctex, planksHD, grassHD, cloudHD, roofHD } from "./paint";
import { LIGHTS, LOOK, LightPreset } from "./lights";
import { TONE, CHAR, twoTone, untone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx, stage, splashFx, sparkFx } from "./cast";
import { FPS, D0, SHOTS, camAt, smooth, clamp01, FOREGROUND, ShotDef } from "./story";

const KENNEY = ["tree_oak", "tree_default", "tree_fat", "tree_cone", "tree-high-round", "plant_bushLarge",
  "plant_bush", "hedge", "flower_redA", "flower_yellowA", "flower_purpleA", "grass_large", "grass"];
let kitP: Promise<Kit> | null = null;
export const loadKit = () => {
  if (!kitP) {
    const loader = new GLTFLoader();
    kitP = Promise.all(KENNEY.map((n) => loader.loadAsync(staticFile(`bridge/kenney/${n}.glb`)).then((g) => [n, g.scene] as const).catch(() => [n, null] as const)))
      .then((list) => Object.fromEntries(list.filter((e) => e[1]).map(([n, s]) => [n, s!])) as Kit);
  }
  return kitP;
};
const discTex = () => ctex("sunDisc", 128, 128, (g) => {
  const gr = g.createRadialGradient(64, 64, 58, 64, 64, 64); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 128 - 128, 128, 128);
});
const haloTex = () => ctex("sunHalo", 256, 256, (g) => {
  const im = g.createImageData(256, 256);
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
    const u = Math.hypot(x - 127.5, y - 127.5) / 128;
    const a = (0.55 * Math.exp(-((u / 0.25) ** 2)) + 0.35 * Math.exp(-((u / 0.6) ** 2))) * (1 - Math.min(1, Math.max(0, (u - 0.8) / 0.2)));
    const i = (y * 256 + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = 255; im.data[i + 3] = Math.round(255 * Math.min(1, a));
  }
  g.putImageData(im, 0, 0);
});
const SUN_SHOT: Record<number, { az?: number; el?: number }> = {
  14: { az: 165, el: 20 }, 15: { az: 165, el: 18 },
};
function quadUp(x0: number, x1: number, z0: number, z1: number, u: number, v: number, dy = 0) {
  const y = D0 + dy, g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute([x0, y, z1, x1, y, z1, x1, y, z0, x0, y, z1, x1, y, z0, x0, y, z0], 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, u, 0, u, v, 0, 0, u, v, 0, v], 2));
  return g;
}
const mesh = (geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0) => {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true;
  return m;
};
const bx = (mat: THREE.Material, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) =>
  mesh(boxGeo(V(x0, y0, z0), V(x1, y1, z1), 0), mat);
const sph = (mat: THREE.Material, r: number, x: number, y: number, z: number, sx = 1, sy = 1, sz = 1) => {
  const m = mesh(new THREE.SphereGeometry(r, 18, 14), mat, x, y, z); m.scale.set(sx, sy, sz); return m;
};
const cyl = (mat: THREE.Material, r0: number, r1: number, h: number, x: number, y: number, z: number, seg = 16) =>
  mesh(new THREE.CylinderGeometry(r0, r1, h, seg), mat, x, y, z);

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private actors: Actor[] = [];
  private fxs: Fx[] = [];
  private hemi: THREE.HemisphereLight; private sun: THREE.DirectionalLight; private fill: THREE.DirectionalLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#bccbec", 25, 420);
  private sunDisc: THREE.Sprite; private sunHalo: THREE.Sprite;
  private sunCache = new Map<number, THREE.Vector3>();
  private cloudMaps: Record<"day" | "golden", THREE.Texture[]>;
  private clouds: THREE.Mesh[] = [];
  private fgs: { o: THREE.Object3D; a: number; b: number }[] = [];
  private town = new THREE.Group(); private kitchen = new THREE.Group();
  private capitol = new THREE.Group(); private museum = new THREE.Group();
  private car = new THREE.Group(); private pot = new THREE.Group(); private lid = new THREE.Group();
  private inversion = new THREE.Group(); private parade = new THREE.Group();
  private oxygen = new THREE.Group(); private candles = new THREE.Group();
  private flag = new THREE.Group(); private italyFlag = new THREE.Group();
  private plant = new THREE.Group(); private reactor = new THREE.Group();
  private clinic = new THREE.Group(); private lab = new THREE.Group();
  private zones = new THREE.Group(); private cleanup = new THREE.Group();
  private picnic = new THREE.Group(); private oaks = new THREE.Group();
  private garden = new THREE.Group(); private gaugeNeedle = new THREE.Group();
  private disc = new THREE.Group(); private excavArm = new THREE.Group();
  private smog: THREE.Mesh[] = []; private smoke: THREE.Mesh[] = []; private rain: THREE.Mesh[] = [];
  private potSmoke: THREE.Mesh[] = [];
  private frustum = new THREE.Frustum();
  private m4 = new THREE.Matrix4(); private v = new THREE.Vector3(); private sph2 = new THREE.Sphere();

  constructor(kit: Kit) {
    const R = this.root;
    this.skyMat = new THREE.ShaderMaterial({
      uniforms: { c0: { value: new THREE.Color() }, c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() },
        c3: { value: new THREE.Color() }, c4: { value: new THREE.Color() }, e: { value: new THREE.Vector4() } },
      vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform vec3 c0, c1, c2, c3, c4; uniform vec4 e; varying vec3 vP;
        void main(){ float el = asin(clamp(normalize(vP).y, -1.0, 1.0));
          vec3 c = mix(c0, c1, smoothstep(0.0, e.x, el));
          c = mix(c, c2, smoothstep(e.x, e.y, el));
          c = mix(c, c3, smoothstep(e.y, e.z, el));
          c = mix(c, c4, smoothstep(e.z, e.w, el));
          gl_FragColor = vec4(c, 1.0); }`,
      side: THREE.BackSide, depthWrite: false, fog: false,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1100, 48, 24), this.skyMat);
    this.sky.renderOrder = -1; this.sky.frustumCulled = false; this.sky.layers.set(NOINK);
    R.add(this.sky);
    this.sunDisc = new THREE.Sprite(new THREE.SpriteMaterial({ map: discTex(), color: new THREE.Color(6.0, 4.4, 2.4), fog: false, depthWrite: false }));
    this.sunHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(1, 1, 1), fog: false, depthWrite: false, depthTest: true,
      transparent: true, blending: THREE.AdditiveBlending }));
    this.sunDisc.renderOrder = -0.5; this.sunHalo.renderOrder = 5;
    for (const m of [this.sunDisc, this.sunHalo]) { m.frustumCulled = false; m.layers.set(NOINK); R.add(m); }
    this.hemi = new THREE.HemisphereLight("#cfe6ff", "#6c5c8c", 1.1);
    this.sun = new THREE.DirectionalLight("#fff0d6", 2.6);
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(4096, 4096);
    this.fill = new THREE.DirectionalLight("#9fb8ff", 0.35);
    R.add(this.hemi, this.sun, this.sun.target, this.fill, this.fill.target);
    this.cloudMaps = { day: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.day.cloud)), golden: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.golden.cloud)) };
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + 0.3, d = 620 + (i % 3) * 60;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.cloudMaps.day[i % 4], color: new THREE.Color(1.1, 1.1, 1.1), transparent: true, depthWrite: false, fog: false }));
      const w = 130 + (i % 4) * 30;
      m.position.set(Math.cos(a) * d, 120 + (i % 4) * 38, Math.sin(a) * d); m.scale.set(w, w / 2, 1);
      m.layers.set(NOINK); this.clouds.push(m); R.add(m);
    }
    const M = (key: string, color: string) => lam(key, () => ({ color }));
    const cream = M("cream", "#f2e3c2"), white = M("white", "#f7f2e4"), stone = M("stoneGrey", "#b8ab94");
    const steelD = M("steelDark", "#3d444c"), black = M("nearBlack", "#23262e");
    const steel = twoTone(new THREE.MeshPhongMaterial({ color: "#7e8894", specular: "#d8dde2", shininess: 45 }), 0.15);
    const wood = lam("woodBeam", () => ({ map: beam() }));
    const planks = lam("planksHD", () => ({ map: planksHD() }));
    const glassSolid = M("glassSolid", "#7fb6c9");
    const red = M("signalRed", "#c0353a"), yellow = M("ochre", "#e8b93a");
    const brick = M("plantWall", "#cfd4d2"), brick2 = M("plantTrim", "#8a9aa2");
    const teal = M("gardenGreen", "#6f9a4e"), brass = M("brass", "#b07a3a");
    const houseCols = ["#e8d9b8", "#d9b48f", "#c9d4dc", "#e3c2a8", "#d8cfae", "#e6cfa0"];
    const makeHouse = (G: THREE.Group, x: number, z: number, w: number, h: number, ci: number, doorCol = "#6e4a3a") => {
      const hg = new THREE.Group(); hg.position.set(x, 0, z);
      hg.add(bx(M("house" + (ci % 6), houseCols[ci % 6]), -w / 2, 0, -2.2, w / 2, h, 2.2));
      const rf = mesh(new THREE.ConeGeometry(w * 0.72, 2.3, 4), lam("houseRoof" + (ci % 2), () => ({ map: roofHD(ci % 2 ? "#8f97a8" : "#a34a3a", ci % 2 === 1) })), 0, h + 1.15, 0);
      rf.rotation.y = Math.PI / 4; rf.scale.set(1.12, 1, 0.82); hg.add(rf);
      hg.add(bx(M("door" + doorCol, doorCol), -0.55, 0, 2.2, 0.55, 2.2, 2.34));
      hg.add(sph(brass, 0.09, 0.36, 1.1, 2.4));
      for (const wx of [-w / 4 - 0.5, w / 4 + 0.5]) {
        hg.add(bx(glassSolid, wx - 0.5, h * 0.45, 2.2, wx + 0.5, h * 0.45 + 1.25, 2.32));
        hg.add(bx(white, wx - 0.58, h * 0.45 - 0.12, 2.2, wx + 0.58, h * 0.45, 2.36));
      }
      hg.add(bx(white, -w / 2 - 0.15, h - 0.28, 2.2, w / 2 + 0.15, h, 2.38)); // cornice
      hg.add(bx(brick2, w / 4, h + 0.6, -0.9, w / 4 + 0.7, h + 2.1, -0.2)); // chimney
      G.add(hg);
      return hg;
    };

    // ---------- Seveso town: gardens, road, houses, plant sheds, hills ----------
    {
      const G = this.town, b = new Batch();
      b.add(quadUp(-70, 70, -55, 30, 46, 28, -0.06), lam("townGrass", () => ({ map: grassHD() })));
      b.build(G, false);
      G.add(bx(M("road", "#6a707c"), -34, -0.02, -1.6, 34, 0.08, 1.4)); // main street
      for (let i = 0; i < 9; i++) G.add(bx(white, -30 + i * 7.5, 0.09, -0.18, -27.6 + i * 7.5, 0.13, 0.18));
      G.add(bx(M("pavement", "#b8ab94"), -34, 0.0, 1.4, 34, 0.12, 5.2));
      const river = mesh(new THREE.PlaneGeometry(160, 22), teal, 0, -0.55, 17);
      river.rotation.x = -Math.PI / 2; river.castShadow = false; G.add(river);
      for (let i = 0; i < 10; i++) {
        const wcap = sph(white, 1, -36 + ((i * 53) % 72), -0.42, 11 + ((i * 29) % 12), 2.2, 0.14, 0.7);
        wcap.castShadow = false; G.add(wcap);
      }
      // houses row
      for (let i = 0; i < 7; i++) makeHouse(G, -21 + i * 7, -8.5 - (i % 2) * 1.6, 5.6, 5 + ((i * 41) % 3) * 0.7, i);
      // mills behind houses: long brick sheds + tall chimneys
      for (const [mx, mw, mh] of [[-13, 17, 6.5], [11, 19, 7.5]] as const) {
        const mill = new THREE.Group(); mill.position.set(mx, 0, -17);
        mill.add(bx(brick, -mw / 2, 0, -3.4, mw / 2, mh, 3.4));
        const rf = mesh(new THREE.ConeGeometry(mw * 0.58, 2.6, 4), lam("millRoof", () => ({ map: roofHD("#6a707c", true) })), 0, mh + 1.3, 0);
        rf.rotation.y = Math.PI / 4; rf.scale.set(1.05, 1, 0.42); mill.add(rf);
        for (let i = 0; i < 6; i++) mill.add(bx(glassSolid, -mw / 2 + 1.6 + i * (mw - 3) / 5 - 0.65, mh * 0.42, 3.4, -mw / 2 + 1.6 + i * (mw - 3) / 5 + 0.65, mh * 0.42 + 1.9, 3.52));
        G.add(mill);
      }
      for (const cx of [-17, -9, 6, 14]) {
        G.add(cyl(brick2, 0.85, 1.25, 13.5, cx, 6.75, -19.5, 18));
        G.add(cyl(steelD, 0.95, 0.95, 0.7, cx, 13.7, -19.5, 18));
        G.add(cyl(white, 1.02, 1.08, 0.55, cx, 12.4, -19.5, 18));
      }
      // valley hills both sides + behind
      for (let i = 0; i < 6; i++) {
        const hill = sph(M("hill" + (i % 3), ["#7d8c5a", "#8a9668", "#6e7f52"][i % 3]), 15, -48 + i * 19, -2.2, -34 - (i % 2) * 7, 1.35, 0.5, 0.72);
        hill.castShadow = false; G.add(hill);
      }
      for (const sx of [-1, 1]) {
        const side = sph(M("hillSide", "#75875a"), 16, sx * 34, -1.2, -10, 0.85, 0.55, 1.25);
        side.castShadow = false; G.add(side);
      }
      const b2 = new Batch();
      for (let i = 0; i < 14; i++) {
        const x = -30 + i * 4.6; if (Math.abs(x) < 9) continue;
        prop(b2, kit, i % 3 ? "tree_oak" : "tree_cone", x, 0, -4.6 - (i % 3), 5.5 + (i % 4));
      }
      for (let i = 0; i < 8; i++) prop(b2, kit, i % 2 ? "flower_redA" : "flower_yellowA", -18 + i * 5.1, 0, 4.9, 0.9);
      b2.build(G, false);
      // street lamps (glow in smog)
      for (const lx of [-12, -4, 4, 12]) {
        G.add(cyl(steelD, 0.09, 0.12, 4.4, lx, 2.2, 1.9, 10));
        const bulb = sph(new THREE.MeshBasicMaterial({ color: "#ffe2a8" }), 0.34, lx, 4.65, 1.9);
        bulb.castShadow = false; G.add(bulb);
        G.add(mesh(new THREE.ConeGeometry(0.62, 0.55, 12), steelD, lx, 5.15, 1.9));
      }
      R.add(G);
    }
    // smog puffs (yellow-grey, translucent, NOINK) + chimney smoke
    for (let i = 0; i < 30; i++) {
      const m = sph(new THREE.MeshBasicMaterial({ color: i % 3 ? "#f4f6f2" : "#e4e9e2", transparent: true, opacity: 0.3, depthWrite: false }),
        1, 0, 0, 0, 3.2, 1.15, 1.7);
      m.castShadow = false; m.receiveShadow = false; m.layers.set(NOINK); m.renderOrder = 4;
      this.smog.push(m); R.add(m);
    }
    for (let i = 0; i < 28; i++) {
      const m = sph(new THREE.MeshBasicMaterial({ color: "#eef1ec", transparent: true, opacity: 0.42, depthWrite: false }),
        1, 0, 0, 0, 1, 0.85, 1);
      m.castShadow = false; m.receiveShadow = false; m.layers.set(NOINK); m.renderOrder = 4;
      this.smoke.push(m); R.add(m);
    }
    // inversion layers (shot 4): warm slab above, cold dirty slab below
    {
      const warm = bx(new THREE.MeshBasicMaterial({ color: "#c0353a", transparent: true, opacity: 0.28, depthWrite: false }), -24, 7.6, -22, 24, 9.4, 4);
      const cold = bx(new THREE.MeshBasicMaterial({ color: "#e8b93a", transparent: true, opacity: 0.25, depthWrite: false }), -24, 0.4, -22, 24, 5.4, 4);
      for (const m of [warm, cold]) { m.castShadow = false; m.receiveShadow = false; m.layers.set(NOINK); m.renderOrder = 3; this.inversion.add(m); }
      R.add(this.inversion);
    }
    // parade props: pumpkins + football (shot 7)
    {
      const G = this.parade;
      for (const [px, pz] of [[-5.8, 3.4], [5.8, 3.4], [-4.9, 4.4], [4.9, 4.4]] as const) {
        G.add(sph(M("pumpkin", "#e8762a"), 0.52, px, 0.42, pz, 1, 0.82, 1));
        G.add(cyl(M("pumpStem", "#4c7a3a"), 0.09, 0.12, 0.4, px, 0.95, pz, 8));
      }
      const ball = sph(M("football", "#8a5a3c"), 0.34, 0, 0.36, 0.2, 1.35, 0.9, 0.9);
      ball.rotation.z = 0.5; G.add(ball);
      G.add(bx(white, -0.08, 0.52, 0.44, 0.24, 0.64, 0.52));
      const buntCols = ["#e8762a", "#f7f2e4", "#2c3a5c", "#e8b93a"];
      for (let i = 0; i < 20; i++) {
        const tri = mesh(new THREE.ConeGeometry(0.3, 0.68, 3), M("bunt" + (i % 4), buntCols[i % 4]), -13 + i * 1.36, 6.6 - Math.sin((i / 19) * Math.PI) * 0.8, -3.5);
        tri.rotation.x = Math.PI; tri.scale.z = 0.18; G.add(tri);
      }
      R.add(G);
    }
    // oxygen tanks (shot 8)
    {
      const G = this.oxygen;
      for (const [ox, oz] of [[-0.9, 3.9], [1.7, 4.1], [3.9, 3.7]] as const) {
        G.add(cyl(M("oxygenGreen", "#3e8c6a"), 0.34, 0.34, 1.7, ox, 0.85, oz, 16));
        G.add(sph(M("oxygenGreen2", "#357a5c"), 0.34, ox, 1.7, oz, 1, 0.7, 1));
        G.add(cyl(brass, 0.1, 0.1, 0.34, ox, 2.05, oz, 10));
        G.add(cyl(white, 0.36, 0.36, 0.3, ox, 1.25, oz, 16));
      }
      R.add(G);
    }
    // 1940s car in fog (shot 9), headlights on
    {
      const C = this.car; C.position.set(0.6, 0, -0.4); C.rotation.y = 0.12;
      const body = M("busBody", "#e8762a");
      C.add(bx(body, -3.4, 0.55, -1.15, 3.4, 1.55, 1.15));
      C.add(bx(body, -1.9, 1.55, -1.02, 1.5, 2.75, 1.02));
      C.add(bx(glassSolid, -1.7, 1.95, -1.04, 1.3, 2.55, 1.04));
      C.add(bx(body, -2.05, 2.72, -1.1, 1.65, 2.95, 1.1));
      for (const [wx, wz] of [[-2.3, 1.18], [2.3, 1.18], [-2.3, -1.18], [2.3, -1.18]] as const) {
        const wheel = cyl(black, 0.62, 0.62, 0.34, wx, 0.62, wz, 20); wheel.rotation.x = Math.PI / 2; C.add(wheel);
        const hub = cyl(cream, 0.28, 0.28, 0.38, wx, 0.62, wz, 16); hub.rotation.x = Math.PI / 2; C.add(hub);
      }
      for (const hz of [-0.78, 0.78]) {
        const lamp = sph(new THREE.MeshBasicMaterial({ color: "#fff2c2" }), 0.3, 3.45, 1.25, hz);
        lamp.castShadow = false; C.add(lamp);
        const beamM = mesh(new THREE.ConeGeometry(0.95, 5.5, 16, 1, true),
          new THREE.MeshBasicMaterial({ color: "#ffe9a8", transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide }), 6.2, 1.2, hz);
        beamM.rotation.z = Math.PI / 2; beamM.castShadow = false; beamM.layers.set(NOINK); C.add(beamM);
      }
      C.add(bx(steel, 3.4, 0.45, -1.2, 3.75, 0.75, 1.2));
      C.traverse((o) => { o.frustumCulled = false; });
      R.add(C);
    }
    // candles in windows (shot 10, quiet remembrance)
    {
      const G = this.candles;
      for (let i = 0; i < 7; i++) for (const off of [-1.9, 1.9]) {
        const fl = sph(new THREE.MeshBasicMaterial({ color: "#ffd98a" }), 0.22, -21 + i * 7 + off, 3.1, -6.1 - (i % 2) * 1.6);
        fl.castShadow = false; G.add(fl);
      }
      R.add(G);
    }
    // rain streaks (shot 11)
    for (let i = 0; i < 90; i++) {
      const m = cyl(new THREE.MeshBasicMaterial({ color: "#bcd9ea", transparent: true, opacity: 0.55 }), 0.022, 0.022, 1.15, 0, 0, 0, 5);
      m.castShadow = false; m.receiveShadow = false; m.layers.set(NOINK); m.rotation.z = 0.16;
      this.rain.push(m); R.add(m);
    }
    // ---------- kitchen analogy: soup pot + lid ----------
    {
      const G = this.kitchen;
      G.add(bx(M("kitchenFloor", "#b98d5f"), -16, -0.35, -8, 16, 0, 10));
      G.add(bx(M("kitchenWall", "#f2dfc0"), -16, 0, -8.2, 16, 10.5, -7.6));
      G.add(bx(glassSolid, -11, 3.8, -7.65, -6, 8.2, -7.5));
      G.add(bx(white, -8.65, 3.8, -7.58, -8.35, 8.2, -7.46));
      G.add(bx(M("curtainRed", "#b54a52"), -11.7, 3.6, -7.55, -10.7, 8.5, -7.35));
      G.add(bx(M("curtainRed2", "#b54a52"), -6.3, 3.6, -7.55, -5.3, 8.5, -7.35));
      G.add(bx(wood, 6.2, 5.4, -7.62, 10.4, 8.2, -7.48));
      G.add(bx(M("pictureTown", "#a8c8dc"), 6.5, 5.7, -7.5, 10.1, 7.9, -7.42));
      G.add(bx(brick, 7.1, 5.9, -7.4, 7.7, 7.3, -7.34));
      G.add(bx(M("pictureHill", "#7d8c5a"), 6.5, 5.7, -7.4, 10.1, 6.2, -7.34));
      // stove table
      G.add(bx(planks, -4.8, 1.8, -2.8, 4.8, 2.15, 2.4));
      for (const [lx, lz] of [[-4.2, -2.2], [4.2, -2.2], [-4.2, 1.8], [4.2, 1.8]] as const)
        G.add(bx(wood, lx - 0.22, 0, lz - 0.22, lx + 0.22, 1.8, lz + 0.22));
      G.add(cyl(black, 1.75, 1.75, 0.18, 0, 2.24, -0.2, 28)); // burner
      const rug = cyl(M("rug", "#2c6aa8"), 4.4, 4.4, 0.08, 0, 0.05, 3.6, 28); rug.scale.z = 0.66; G.add(rug);
      // giant soup pot
      const P = this.pot; P.position.set(0, 2.33, -0.2);
      const potSteel = twoTone(new THREE.MeshPhongMaterial({ color: "#9aa4ae", specular: "#ffffff", shininess: 70 }), 0.12);
      P.add(cyl(potSteel, 1.85, 1.6, 2.3, 0, 1.15, 0, 28));
      const soup = cyl(M("soup", "#e8762a"), 1.72, 1.72, 0.16, 0, 2.28, 0, 28); P.add(soup);
      for (const sx of [-1, 1]) {
        const handle = mesh(new THREE.TorusGeometry(0.5, 0.12, 10, 20, Math.PI), steelD, sx * 1.92, 1.85, 0);
        handle.rotation.z = sx > 0 ? -Math.PI / 2 : Math.PI / 2; P.add(handle);
      }
      G.add(P);
      // lid (animated: settles over the pot, smoke trapped beneath)
      const L = this.lid;
      L.add(cyl(potSteel, 0.7, 1.95, 0.85, 0, 0.42, 0, 28));
      L.add(sph(black, 0.34, 0, 1.05, 0));
      L.add(cyl(steelD, 0.13, 0.13, 0.4, 0, 0.82, 0, 10));
      L.traverse((o) => { o.frustumCulled = false; });
      G.add(L);
      for (let i = 0; i < 16; i++) {
        const m = sph(new THREE.MeshBasicMaterial({ color: "#cfc8bc", transparent: true, opacity: 0.5, depthWrite: false }), 1, 0, 0, 0, 1, 0.8, 1);
        m.castShadow = false; m.layers.set(NOINK); m.renderOrder = 4;
        this.potSmoke.push(m); G.add(m);
      }
      R.add(G);
    }
    // ---------- capitol (clean-air laws) ----------
    {
      const G = this.capitol, b = new Batch();
      b.add(quadUp(-70, 70, -55, 30, 46, 28, -0.06), lam("capGrass", () => ({ map: grassHD() })));
      for (let i = 0; i < 12; i++) {
        const x = -32 + i * 5.8; if (Math.abs(x) < 13) continue;
        prop(b, kit, i % 3 ? "tree_oak" : "tree_fat", x, 0, -6 - (i % 3) * 2, 6.5 + (i % 4));
      }
      b.build(G, false);
      G.add(bx(stone, -15, 0, -0.5, 15, 0.3, 1.8)); // plaza steps
      G.add(bx(cream, -13, 0.3, 0.2, 13, 0.55, 1.8));
      const hall = new THREE.Group(); hall.position.set(0, 0.7, -7);
      hall.add(bx(white, -11, 0, -3.6, 11, 6.2, 3.6));
      hall.add(bx(cream, -11.6, 6.2, -4.1, 11.6, 7.0, 4.1));
      const ped = mesh(new THREE.ConeGeometry(7.6, 2.6, 4), cream, 0, 8.3, 0.6);
      ped.rotation.y = Math.PI / 4; ped.scale.set(1.45, 1, 0.55); hall.add(ped);
      for (let i = 0; i < 8; i++) {
        const cx = -9.1 + i * 2.6;
        hall.add(cyl(white, 0.52, 0.58, 5.6, cx, 3.1, 4.35, 16));
        hall.add(bx(cream, cx - 0.68, 5.85, 3.8, cx + 0.68, 6.25, 4.9));
        hall.add(bx(cream, cx - 0.68, 0.1, 3.8, cx + 0.68, 0.5, 4.9));
      }
      hall.add(bx(M("capDoor", "#5a4632"), -1.1, 0, 3.6, 1.1, 3.6, 3.78));
      for (const wx of [-7.5, -4.6, 4.6, 7.5]) hall.add(bx(glassSolid, wx - 0.7, 2.4, 3.6, wx + 0.7, 4.6, 3.72));
      // dome
      hall.add(cyl(white, 3.1, 3.4, 1.6, 0, 7.8, -0.6, 24));
      hall.add(sph(M("domeTeal", "#3e7d8c"), 3.15, 0, 8.6, -0.6, 1, 0.95, 1));
      hall.add(cyl(white, 0.5, 0.7, 1.5, 0, 11.9, -0.6, 14));
      hall.add(sph(yellow, 0.45, 0, 12.95, -0.6));
      G.add(hall);
      R.add(G);
    }
    // ---------- museum (shot 15, in front of town) ----------
    {
      const G = this.museum;
      makeHouse(G, 0, -7.5, 8.5, 6.2, 0, "#2c6aa8");
      G.add(bx(brass, -2.2, 3.55, -5.15, 2.2, 4.45, -5.02)); // blank plaque, no labels
      G.add(bx(white, -3.4, 0, -4.6, 3.4, 0.32, -2.6)); // porch step
      const b = new Batch();
      for (let i = 0; i < 10; i++) prop(b, kit, ["flower_redA", "flower_yellowA", "flower_purpleA"][i % 3], -7.5 + i * 1.65, 0, -3.4, 1.0);
      b.build(G, false);
      R.add(G);
    }
    // EU flag (shot 14): blue field, ring of yellow stars, no text
    {
      const F = this.flag;
      F.add(cyl(steelD, 0.06, 0.08, 7.5, 0, 3.75, 0, 8));
      F.add(bx(M("euBlue", "#2456a8"), 0.08, 5.0, -0.04, 3.2, 7.1, 0.04));
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        F.add(sph(yellow, 0.13, 1.64 + Math.cos(a) * 0.72, 6.05 + Math.sin(a) * 0.72, 0.08, 1, 1, 0.4));
      }
      R.add(F);
    }
    // Italian flag (shots 2, 15)
    {
      const F = this.italyFlag;
      F.add(cyl(steelD, 0.06, 0.08, 7.5, 0, 3.75, 0, 8));
      F.add(bx(M("itGreen", "#2e8c5a"), 0.08, 5.1, -0.04, 1.1, 7.1, 0.04));
      F.add(bx(white, 1.1, 5.1, -0.04, 2.12, 7.1, 0.04));
      F.add(bx(red, 2.12, 5.1, -0.04, 3.14, 7.1, 0.04));
      R.add(F);
    }

    // ---------- chemical plant extras: tanks, pipes, barrels, reactor vessel ----------
    {
      const G = this.plant;
      for (const [tx, tz, tr, th] of [[-7.5, -12.5, 2.2, 8.6], [-2.5, -13.5, 1.7, 7.0], [8.5, -12.5, 2.4, 9.4], [13.5, -13.5, 1.6, 6.4]] as const) {
        G.add(cyl(white, tr, tr, th, tx, th / 2, tz, 24));
        G.add(sph(steel, tr, tx, th, tz, 1, 0.38, 1));
        G.add(cyl(red, tr + 0.04, tr + 0.04, 0.5, tx, th * 0.62, tz, 24));
        G.add(cyl(steelD, 0.16, 0.16, th + 1.2, tx + tr + 0.5, (th + 1.2) / 2, tz, 10));
      }
      // horizontal pipe run + valve wheels
      const pipe = cyl(steel, 0.32, 0.32, 24, 0, 4.6, -11.2, 14); pipe.rotation.z = Math.PI / 2; G.add(pipe);
      const pipe2 = cyl(steel, 0.24, 0.24, 24, 0, 3.7, -11.2, 14); pipe2.rotation.z = Math.PI / 2; G.add(pipe2);
      for (const vx of [-6, 0, 6]) {
        const wheel = mesh(new THREE.TorusGeometry(0.55, 0.11, 10, 22), red, vx, 3.0, -10.6);
        G.add(wheel); G.add(cyl(steelD, 0.1, 0.1, 0.9, vx, 3.45, -10.9, 8));
      }
      // barrels in foreground yard
      for (const [bx2, bz, col] of [[-5.2, 1.6, "#2f6f8f"], [-4.2, 1.9, "#e8b93a"], [4.6, 1.7, "#3e8c6a"], [5.6, 1.4, "#c0353a"]] as const) {
        G.add(cyl(M("barrel" + col, col), 0.44, 0.44, 1.1, bx2, 0.55, bz, 18));
        G.add(cyl(white, 0.46, 0.46, 0.2, bx2, 0.8, bz, 18));
      }
      // safety disc stack on central vessel (shot 6 burst point)
      G.add(cyl(steel, 1.5, 1.7, 5.6, 0, 2.8, -13, 24));
      G.add(sph(steel, 1.5, 0, 5.6, -13, 1, 0.45, 1));
      G.add(cyl(steelD, 0.42, 0.42, 2.6, 0, 7.2, -13, 14));
      const D = this.disc; D.position.set(0, 8.6, -13);
      D.add(cyl(red, 0.62, 0.62, 0.28, 0, 0, 0, 18));
      D.add(cyl(yellow, 0.3, 0.3, 0.4, 0, 0.3, 0, 12));
      G.add(D);
      R.add(G);
    }
    // ---------- reactor interior (shots 4-5): vessel, gauge, pipes, heat glow ----------
    {
      const G = this.reactor;
      G.add(bx(M("reactorFloor", "#7d94a8"), -16, -0.35, -8, 16, 0, 10));
      G.add(bx(M("reactorWall", "#e8dcc0"), -16, 0, -8.2, 16, 11, -7.6));
      G.add(bx(M("reactorStripe", "#c0353a"), -16, 5.2, -7.62, 16, 5.75, -7.5));
      for (let i = 0; i < 5; i++) G.add(bx(glassSolid, -13 + i * 6.5 - 1.6, 6.4, -7.65, -13 + i * 6.5 + 1.6, 9.4, -7.5));
      // big vessel centre
      G.add(cyl(steel, 2.6, 2.6, 6.4, 0, 3.6, -2.5, 28));
      G.add(sph(steel, 2.6, 0, 6.8, -2.5, 1, 0.5, 1));
      G.add(sph(steel, 2.6, 0, 0.5, -2.5, 1, 0.45, 1));
      G.add(cyl(steelD, 2.3, 2.5, 0.85, 0, 0.42, -2.5, 28)); // vessel skirt to floor
      G.add(cyl(red, 2.66, 2.66, 0.7, 0, 4.9, -2.5, 28));
      const glow = sph(new THREE.MeshBasicMaterial({ color: "#ff9a3c", transparent: true, opacity: 0.55, depthWrite: false }), 2.2, 0, 0.55, -2.5, 1.25, 0.35, 1.25); glow.castShadow = false; glow.layers.set(NOINK); G.add(glow);
      G.add(cyl(steelD, 0.5, 0.5, 2.2, 0, 8.4, -2.5, 14));
      for (const sx of [-1, 1]) {
        const p = cyl(steel, 0.34, 0.34, 7.5, sx * 5.2, 3.75, -2.5, 14); G.add(p);
        const h = cyl(steel, 0.34, 0.34, 5.4, sx * 2.7, 6.9, -2.5, 14); h.rotation.z = Math.PI / 2; G.add(h);
        const wheel = mesh(new THREE.TorusGeometry(0.7, 0.13, 10, 24), red, sx * 5.2, 2.2, -1.4); G.add(wheel);
        G.add(cyl(M("sideTank" + sx, sx < 0 ? "#2f6f8f" : "#3e8c6a"), 1.25, 1.25, 3.6, sx * 8.6, 1.8, -3.2, 20));
        G.add(sph(white, 1.25, sx * 8.6, 3.6, -3.2, 1, 0.4, 1));
      }
      // pressure gauge with animated needle
      G.add(cyl(white, 1.35, 1.35, 0.3, 0, 5.7, 0.35, 28)).children;
      const gauge = G.children[G.children.length - 1] as THREE.Mesh; gauge.rotation.x = Math.PI / 2;
      const rim = mesh(new THREE.TorusGeometry(1.35, 0.15, 10, 30), steelD, 0, 5.7, 0.55); G.add(rim);
      for (let i = 0; i < 7; i++) {
        const a = Math.PI * 0.78 - i * Math.PI * 0.26;
        G.add(sph(i > 4 ? red : black, 0.14, Math.cos(a) * 1.05, 5.7 + Math.sin(a) * 1.05, 0.56, 1, 1, 0.4));
      }
      const N = this.gaugeNeedle; N.position.set(0, 5.7, 0.62);
      N.add(bx(red, -0.08, 0, -0.04, 0.08, 1.1, 0.04));
      N.add(sph(black, 0.16, 0, 0, 0.03, 1, 1, 0.5));
      G.add(N);
      R.add(G);
    }
    // ---------- garden props: tomato plants, coop, wilted leaves ----------
    {
      const G = this.garden;
      for (let i = 0; i < 8; i++) {
        const x = -11 + i * 3.1, z = -0.4 + (i % 2) * 0.7;
        G.add(cyl(wood, 0.07, 0.09, 1.9, x, 0.95, z, 8));
        G.add(sph(M("leafGreen", "#4c8c4a"), 0.5, x, 1.35, z, 1, 1.15, 1));
        G.add(sph(M("leafGreen2", "#5da354"), 0.45, x + 0.4, 1.0, z + 0.2, 1, 1, 1));
        for (let j = 0; j < 3; j++) G.add(sph(red, 0.17, x + Math.sin(i * 3 + j * 2.1) * 0.55, 1.1 + j * 0.35, z + 0.5, 1, 1, 1));
      }
      // empty chicken coop (animals lost, never shown)
      const coop = new THREE.Group(); coop.position.set(7.8, 0, 2.2); coop.rotation.y = -0.3;
      coop.add(bx(wood, -1.5, 0.7, -1.1, 1.5, 2.3, 1.1));
      const crf = mesh(new THREE.ConeGeometry(2.2, 1.1, 4), lam("coopRoof", () => ({ map: roofHD("#a34a3a", false) })), 0, 2.85, 0);
      crf.rotation.y = Math.PI / 4; crf.scale.set(1.1, 1, 0.8); coop.add(crf);
      coop.add(bx(black, -0.55, 0.8, 1.1, 0.55, 1.9, 1.2));
      const ramp = bx(planks, -0.45, 0.05, 1.15, 0.45, 0.16, 2.6); ramp.rotation.x = 0.32; coop.add(ramp);
      for (const [lx, lz] of [[-1.3, -0.9], [1.3, -0.9], [-1.3, 0.9], [1.3, 0.9]] as const)
        coop.add(bx(wood, lx - 0.1, 0, lz - 0.1, lx + 0.1, 0.75, lz + 0.1));
      G.add(coop);
      R.add(G);
    }
    // ---------- clinic (shot 9): beds, cross sign (no text), bottles ----------
    {
      const G = this.clinic;
      G.add(bx(M("clinicFloor", "#9db8b2"), -16, -0.35, -8, 16, 0, 10));
      G.add(bx(M("clinicWall", "#eef2ea"), -16, 0, -8.2, 16, 10.5, -7.6));
      G.add(bx(white, -1.5, 6.2, -7.62, 1.5, 9.2, -7.5));
      G.add(bx(red, -0.42, 6.55, -7.52, 0.42, 8.85, -7.42));
      G.add(bx(red, -1.15, 7.28, -7.52, 1.15, 8.12, -7.42));
      for (const bx3 of [-6.8, 6.8]) {
        G.add(bx(steel, bx3 - 2.2, 0.55, -4.6, bx3 + 2.2, 0.85, -2.4));
        G.add(bx(white, bx3 - 2.1, 0.85, -4.5, bx3 + 2.1, 1.15, -2.5));
        G.add(bx(M("blanketBlue", "#7fb6c9"), bx3 - 0.4, 1.12, -4.5, bx3 + 2.1, 1.32, -2.5));
        G.add(bx(white, bx3 - 2.0, 1.15, -4.3, bx3 - 0.9, 1.42, -2.7));
        for (const [lx, lz] of [[-2, -4.4], [2, -4.4], [-2, -2.6], [2, -2.6]] as const)
          G.add(cyl(steelD, 0.08, 0.08, 0.6, bx3 + lx, 0.3, lz, 8));
      }
      for (let i = 0; i < 6; i++)
        G.add(cyl(M("medBottle" + (i % 3), ["#3e8c6a", "#2f6f8f", "#e8b93a"][i % 3]), 0.24, 0.24, 0.85, -5.5 + i * 0.85, 2.35, -6.9, 12));
      G.add(bx(wood, -6.2, 1.85, -7.2, -0.6, 2.0, -6.5));
      R.add(G);
    }
    // ---------- lab + zone map board (shot 10, no text) ----------
    {
      const G = this.lab;
      G.add(bx(planks, -5.2, 1.75, -3.4, 5.2, 2.1, -0.6));
      for (const [lx, lz] of [[-4.7, -3.1], [4.7, -3.1], [-4.7, -0.9], [4.7, -0.9]] as const)
        G.add(bx(wood, lx - 0.2, 0, lz - 0.2, lx + 0.2, 1.75, lz + 0.2));
      for (let i = 0; i < 5; i++) {
        const fx2 = -3.8 + i * 1.5;
        G.add(cyl(glassSolid, 0.34, 0.46, 1.0, fx2, 2.6, -2.0, 14));
        G.add(cyl(M("flaskLiquid" + (i % 3), ["#7b5ac9", "#3e8c6a", "#e8762a"][i % 3]), 0.36, 0.43, 0.45, fx2, 2.35, -2.0, 14));
        G.add(cyl(glassSolid, 0.13, 0.13, 0.55, fx2, 3.35, -2.0, 10));
      }
      // microscope-ish prop
      G.add(bx(black, 3.4, 2.1, -2.5, 4.5, 2.35, -1.6));
      const tube = cyl(steelD, 0.17, 0.2, 1.5, 3.95, 3.2, -2.05, 12); tube.rotation.z = 0.5; G.add(tube);
      // map board behind: three coloured zones, no labels
      G.add(bx(wood, -7.6, 2.6, -6.4, 7.6, 8.6, -6.05));
      G.add(bx(M("mapPaper", "#f2e8ce"), -7.2, 3.0, -6.08, 7.2, 8.2, -5.95));
      G.add(cyl(M("zoneR", "#a8c8dc"), 3.4, 3.4, 0.14, 0, 5.6, -5.9, 32)).children;
      const zr = G.children[G.children.length - 1] as THREE.Mesh; zr.rotation.x = Math.PI / 2; zr.scale.set(1.7, 1, 0.72);
      G.add(cyl(M("zoneB", "#e8b93a"), 2.1, 2.1, 0.16, -0.6, 5.7, -5.86, 32)).children;
      const zb = G.children[G.children.length - 1] as THREE.Mesh; zb.rotation.x = Math.PI / 2; zb.scale.set(1.7, 1, 0.72);
      G.add(cyl(M("zoneA", "#c0353a"), 1.15, 1.15, 0.18, -1.2, 5.9, -5.82, 32)).children;
      const za = G.children[G.children.length - 1] as THREE.Mesh; za.rotation.x = Math.PI / 2; za.scale.set(1.6, 1, 0.75);
      G.add(bx(black, -1.45, 6.6, -5.85, -0.95, 7.35, -5.7)); // plant mark
      R.add(G);
    }
    // ---------- zone fences + suitcases (shot 11) ----------
    {
      const G = this.zones;
      for (const [fz, col] of [[-3.4, "#c0353a"], [-0.6, "#e8b93a"]] as const) {
        for (let i = 0; i < 11; i++) G.add(cyl(steelD, 0.07, 0.07, 2.3, -13 + i * 2.6, 1.15, fz, 8));
        for (const fy of [0.7, 1.45, 2.2]) {
          const rail = cyl(M("fence" + col, col), 0.06, 0.06, 26.5, 0, fy, fz, 8); rail.rotation.z = Math.PI / 2; G.add(rail);
        }
      }
      for (const [sx2, sz, col] of [[-2.2, 4.3, "#8a5a3c"], [0.4, 4.6, "#2c6aa8"], [2.8, 4.3, "#b54a52"], [4.6, 4.7, "#3e8c6a"]] as const) {
        G.add(bx(M("case" + col, col), sx2 - 0.55, 0, sz - 0.22, sx2 + 0.55, 0.95, sz + 0.22));
        G.add(bx(black, sx2 - 0.3, 0.95, sz - 0.07, sx2 + 0.3, 1.14, sz + 0.07));
        G.add(bx(white, sx2 - 0.57, 0.4, sz - 0.24, sx2 + 0.57, 0.56, sz + 0.24));
      }
      R.add(G);
    }
    // ---------- cleanup: excavator, soil piles, saplings (shot 13) ----------
    {
      const G = this.cleanup;
      for (const [px, pz, pr] of [[-7.5, -2.5, 2.6], [-4.2, -4.2, 1.9], [7.8, -3.4, 2.3]] as const)
        G.add(mesh(new THREE.ConeGeometry(pr, pr * 0.85, 18), M("soilPile", "#6e4a3a"), px, pr * 0.42, pz));
      const ex = new THREE.Group(); ex.position.set(4.8, 0, -2.6); ex.rotation.y = 2.75;
      ex.add(bx(black, -2.0, 0.15, -1.05, 2.0, 0.85, 1.05));
      ex.add(bx(yellow, -1.7, 0.85, -0.95, 1.2, 2.15, 0.95));
      ex.add(bx(glassSolid, -1.55, 1.35, 0.96, -0.2, 2.05, 1.02));
      const A = this.excavArm; A.position.set(1.1, 1.9, 0);
      const boom = bx(yellow, 0, -0.28, -0.3, 3.6, 0.28, 0.3); boom.rotation.z = 0.55; boom.position.set(1.5, 0.85, 0); A.add(boom);
      const stick = bx(yellow, 0, -0.22, -0.24, 2.7, 0.22, 0.24); stick.rotation.z = -0.85; stick.position.set(3.7, 0.9, 0); A.add(stick);
      A.add(bx(steelD, 4.35, -0.75, -0.55, 5.25, 0.05, 0.55));
      ex.add(A); G.add(ex);
      // sealed soil drums
      for (const [dx, dz] of [[-6.2, 3.9], [-5.0, 4.3], [6.4, 4.1]] as const) {
        G.add(cyl(M("soilDrum", "#5a6a72"), 0.55, 0.55, 1.3, dx, 0.65, dz, 16));
        G.add(cyl(yellow, 0.57, 0.57, 0.24, dx, 1.05, dz, 16));
      }
      R.add(G);
    }
    // ---------- picnic blanket analogy (shot 12) ----------
    {
      const G = this.picnic;
      const b = new Batch();
      for (let i = 0; i < 8; i++) {
        const x = -24 + i * 6.8; if (Math.abs(x) < 8) continue;
        prop(b, kit, i % 2 ? "tree_oak" : "tree_fat", x, 0, -9 - (i % 3) * 2.5, 7 + (i % 3));
      }
      b.build(G, false);
      G.traverse((o) => { o.receiveShadow = false; });
            // chequered blanket
      for (let i = 0; i < 8; i++) for (let j = 0; j < 6; j++)
        G.add(bx((i + j) % 2 ? red : white, -3.6 + i * 0.9, 0.02, -1.6 + j * 0.9, -2.7 + i * 0.9, 0.12, -0.7 + j * 0.9));
      // basket + food (dust settles on it)
      G.add(bx(M("basket", "#b98d5f"), -1.3, 0.12, -0.5, 0.5, 1.05, 0.9));
      G.add(bx(wood, -1.4, 1.05, -0.6, 0.6, 1.28, 1.0));
      const bh = mesh(new THREE.TorusGeometry(0.85, 0.1, 10, 22, Math.PI), wood, -0.4, 1.28, 0.2); G.add(bh);
      for (const [fx3, fz, col] of [[1.6, 0.6, "#e2453c"], [2.3, -0.4, "#e8b93a"], [1.2, -1.0, "#7b5ac9"]] as const)
        G.add(sph(M("fruit" + col, col), 0.34, fx3, 0.42, fz, 1, 0.92, 1));
      G.add(cyl(white, 0.62, 0.5, 0.14, 2.6, 0.18, 1.3, 20));
      G.add(sph(M("bread", "#d9a45f"), 0.5, 2.6, 0.45, 1.3, 1.25, 0.7, 0.85));
      R.add(G);
    }
    // ---------- oak forest park (shots 13, 15) ----------
    {
      const G = this.oaks, b = new Batch();
      for (let i = 0; i < 11; i++) {
        const x = -24 + i * 4.9; if (Math.abs(x) < 6.5) continue;
        prop(b, kit, "tree_oak", x, 0, -6.5 - (i % 3) * 2.2, 8.5 + (i % 4) * 1.2);
      }
      for (let i = 0; i < 9; i++) prop(b, kit, ["flower_redA", "flower_yellowA", "flower_purpleA"][i % 3], -13 + i * 3.2, 0, 5.4, 1.0);
      b.build(G, false);
      // one tall surviving poplar centre-back
      G.add(cyl(wood, 0.32, 0.45, 6.5, 0, 3.25, -11, 12));
      G.add(sph(M("poplarLeaf", "#4c8c4a"), 1.7, 0, 8.6, -11, 0.75, 1.9, 0.75));
      G.add(sph(M("poplarLeaf2", "#5da354"), 1.25, 0.5, 6.9, -11, 0.8, 1.5, 0.8));
      R.add(G);
    }
    for (const fg of FOREGROUND) {
      const o = kitClone(kit, fg.kit, fg.s ?? 1);
      if (!o) continue;
      o.position.set(...fg.pos); o.rotation.y = fg.yaw ?? 0; o.visible = false;
      this.fgs.push({ o, a: fg.a, b: fg.b }); R.add(o);
    }
  }

  private shotSun(id: number, s: ShotDef, L: LightPreset) {
    let v = this.sunCache.get(id);
    if (v) return v;
    let fx = 0, fz = 0;
    for (let f = s.a; f < s.b; f += 3) {
      const c = camAt(id, f), x = c.look[0] - c.pos[0], z = c.look[2] - c.pos[2], n = Math.hypot(x, z) || 1;
      fx += x / n; fz += z / n;
    }
    const n = Math.hypot(fx, fz) || 1; fx /= n; fz /= n;
    const az = THREE.MathUtils.degToRad(SUN_SHOT[id]?.az ?? L.az), el = THREE.MathUtils.degToRad(SUN_SHOT[id]?.el ?? L.el);
    const hx = fx * Math.cos(az) - fz * Math.sin(az), hz = fz * Math.cos(az) + fx * Math.sin(az);
    v = new THREE.Vector3(hx * Math.cos(el), Math.sin(el), hz * Math.cos(el)).normalize();
    this.sunCache.set(id, v);
    return v;
  }
  private actor(i: number) { while (this.actors.length <= i) this.actors.push(new Actor(this.root)); return this.actors[i]; }
  private fx(i: number) { while (this.fxs.length <= i) this.fxs.push(new Fx(this.root)); return this.fxs[i]; }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const t = f / FPS, s = SHOTS[id - 1], tau = s.tau(t), L = LIGHTS[s.light];
    const c = camAt(id, f);
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll);
    cam.fov = c.fov; cam.near = 0.2; cam.far = 1500; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const focus = V(...c.look), dist = cam.position.distanceTo(focus);
    cam.layers.enable(NOINK);
    const K = LOOK[s.light], sunDir = this.shotSun(id, s, L);
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    let Rr = THREE.MathUtils.clamp(dist * 1.15 + 7, 12, 95);
    if (s.light === "golden") Rr = Math.max(Rr, 30);
    this.sun.position.copy(focus).addScaledVector(sunDir, 220); this.sun.target.position.copy(focus);
    const sc = this.sun.shadow.camera;
    sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 20; sc.far = 480; sc.updateProjectionMatrix();
    this.sun.shadow.bias = L.bias; this.sun.shadow.normalBias = L.normalBias * (Rr / 12);
    this.fill.intensity = 0;
    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term; TONE.uBounce.value.set(...LOOK[s.light].bounce); TONE.uSat.value = LOOK[s.light].sat;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);
    const su = this.skyMat.uniforms;
    K.sky.c.forEach((h, i) => untone(h, su["c" + i].value));
    const e = K.sky.e.map((deg) => THREE.MathUtils.degToRad(deg));
    su.e.value.set(e[1], e[2], e[3], e[4]);
    this.sky.position.copy(cam.position);
    untone(L.fog, this.fog.color); this.fog.near = L.fogNear; this.fog.far = L.fogFar;
    scene.fog = this.fog; scene.background = null;
    const showSun = s.light === "golden";
    this.sunDisc.visible = this.sunHalo.visible = showSun;
    if (showSun) {
      this.sunDisc.position.copy(cam.position).addScaledVector(sunDir, 900);
      this.sunDisc.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(1.7)));
      this.sunHalo.position.copy(this.sunDisc.position); this.sunHalo.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(24)));
      (this.sunHalo.material as THREE.SpriteMaterial).color.set(L.sunDisc).multiplyScalar(1.3);
    }
    for (let i = 0; i < this.clouds.length; i++) {
      const m = this.clouds[i], mat = m.material as THREE.MeshBasicMaterial;
      m.lookAt(cam.position.x, m.position.y, cam.position.z);
      mat.map = this.cloudMaps[s.light][i % 4];
      m.visible = ![4, 5, 9].includes(id);
    }
    for (const g of this.fgs) g.o.visible = f >= g.a && f < g.b && g.a < s.b && g.b > s.a;

    // ---- sets per shot ----
    this.town.visible = ![4, 5, 9, 14].includes(id);
    this.kitchen.visible = false;
    this.capitol.visible = id === 14;
    this.museum.visible = false;
    this.inversion.visible = id === 10 || id === 11;
    this.inversion.position.y = -6.8; // zone slabs lie over the ground
    this.parade.visible = false;
    this.oxygen.visible = false;
    this.car.visible = id === 11;
    this.candles.visible = false;
    this.plant.visible = [1, 3, 6, 7, 10, 11, 15].includes(id);
    this.reactor.visible = id === 4 || id === 5;
    this.garden.visible = [1, 2, 7, 8, 12, 15].includes(id);
    this.clinic.visible = id === 9;
    this.lab.visible = id === 10; this.lab.position.y = -0.85;
    this.zones.visible = id === 11;
    this.cleanup.visible = id === 13;
    this.picnic.visible = id === 12;
    this.oaks.visible = id === 13 || id === 15;
    this.flag.visible = id === 14;
    this.flag.position.set(7.0, 0, 1.5);
    this.flag.rotation.y = Math.sin(t * 1.8) * 0.14;
    this.italyFlag.visible = id === 2 || id === 15;
    this.italyFlag.position.set(5.0, 0, -2.6);
    this.italyFlag.rotation.y = Math.sin(t * 1.8) * 0.14;
    if (id === 11) { // evacuation bus waits, families march to it
      this.car.position.set(0.4, 0, -1.8);
      this.car.rotation.y = 0.05;
      this.car.scale.set(1.25, 1.12, 1.05);
    }
    // reactor gauge needle climbs (shots 4-5); vessel trembles in 5
    if (id === 4 || id === 5) {
      const u = id === 4 ? smooth((tau - 15.8) / 3.0) * 0.45 : 0.45 + smooth((tau - 18.87) / 3.6) * 0.55;
      this.gaugeNeedle.rotation.z = 2.35 - u * 4.1 + (id === 5 ? Math.sin(t * 31) * 0.03 * u : 0);
      this.reactor.position.x = id === 5 ? Math.sin(t * 27) * 0.035 * u : 0;
    }
    // safety disc pops off at "burst" (24.39)
    {
      const u = clamp01((tau - 24.39) / 0.9);
      this.disc.position.set(u * 3.4, 8.6 + Math.sin(u * Math.PI) * 3.2 - u * u * 6.5, -13 + u * 2.2);
      this.disc.rotation.set(u * 5.2, 0, u * 3.1);
    }
    // excavator arm digs (shot 13)
    if (id === 13) this.excavArm.rotation.z = Math.sin(t * 1.15) * 0.17 - 0.05;

    // ---- smog density per shot (0 clear .. 1 thickest) ----
    const rainClear = id === 13 ? smooth((tau - 55.2) / 2.0) : 0;
    const SMOG: Record<number, number> = { 1: 0.85, 2: 0.05, 3: 0.12, 4: 0, 5: 0, 6: 0.55, 7: 0.8, 8: 0.45, 9: 0, 10: 0.35, 11: 0.3, 12: 0.18, 13: 0.22, 14: 0.03, 15: 0.03 };
    const density = (SMOG[id] ?? 0) * (1 - rainClear * 0.92);
    if (density > 0.45) { untone("#e8ece6", this.fog.color); this.fog.near = 18; this.fog.far = 110; }
    else if (density > 0.2) { untone("#dde4da", this.fog.color); this.fog.near = 22; this.fog.far = 150; }
    this.smog.forEach((m, i) => {
      m.visible = density > 0.03 && ![4, 5, 9, 14].includes(id);
      if (!m.visible) return;
      const drift = Math.sin(t * 0.22 + i * 1.7) * 1.6;
      m.position.set(-20 + ((i * 61) % 400) / 10 + drift + (id === 6 ? smooth((tau - 24.39) / 2.2) * 3 : 0), 2.2 + ((i * 37) % 46) / 10, -14 + ((i * 43) % 180) / 10 + (id === 6 ? smooth((tau - 24.39) / 2.2) * 5 : 0));
      const sc2 = (0.75 + ((i * 29) % 10) / 14) * (0.55 + density * 0.65);
      m.scale.set(3.2 * sc2, 1.15 * sc2, 1.7 * sc2);
      (m.material as THREE.MeshBasicMaterial).opacity = 0.42 * density * (0.7 + ((i * 17) % 10) / 22);
    });
    // chimney smoke: rises then spreads sideways under the inversion
    const chimneys = [-17, -9, 6, 14];
    this.smoke.forEach((m, i) => {
      m.visible = [1, 3, 6, 7].includes(id);
      if (!m.visible) return;
      const cyc = ((t * (id === 6 ? 0.3 : 0.11) + i / 28) % 1);
      const venting = id === 6 && tau > 24.39;
      const cx = venting ? 0 : chimneys[i % 4];
      const spread = cyc * (venting ? 7.5 : 2.2);
      m.position.set(cx + spread * 0.55 + Math.sin(i * 2.1 + t) * 0.3,
        (venting ? 8.9 : 14.1) + cyc * (venting ? 4.6 : 3.2), (venting ? -13 : -19.5) + cyc * (venting ? 6.5 : 2.2));
      const sc2 = 0.7 + cyc * 2.4;
      m.scale.set(sc2, sc2 * 0.82, sc2);
      (m.material as THREE.MeshBasicMaterial).opacity = 0.5 * Math.sin(Math.min(1, cyc * 1.15) * Math.PI) * (id === 6 && tau <= 24.39 ? 0.25 : 1);
    });
    // rain (shot 11)
    this.rain.forEach((m, i) => {
      m.visible = id === 7 || id === 12;
      if (!m.visible) return;
      const cyc = ((t * 0.16 + i / 90) % 1);
      m.position.set(-17 + ((i * 61) % 340) / 10, 9.5 - cyc * 9.5, -10 + ((i * 43) % 160) / 10);
      (m.material as THREE.MeshBasicMaterial).opacity = 0.3; m.scale.set(1.6, 0.32, 1.6);
    });
    // pot smoke: escapes before the lid, trapped wisps after
    this.potSmoke.forEach((m, i) => {
      m.visible = false;
      if (!m.visible) return;
      const cyc = ((t * 0.24 + i / 16) % 1);
      const trapped = smooth((tau - 48.5) / 0.8);
      m.position.set(Math.sin(i * 2.4 + t * 1.6) * (0.5 + cyc * 0.9) * (1 - trapped * 0.55),
        4.75 + cyc * (3.4 - trapped * 2.2), -0.2 + Math.cos(i * 1.9) * 0.5);
      const sc2 = (0.45 + cyc * 1.15) * (1 - trapped * 0.35);
      m.scale.set(sc2, sc2 * 0.8, sc2);
      (m.material as THREE.MeshBasicMaterial).opacity = 0.5 * Math.sin(cyc * Math.PI);
    });

    // ---- cast + effects ----
    const right = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0);
    const st = stage(id, t, { pos: cam.position, right }, 0);
    splashFx(tau, st); sparkFx(tau, st, 0);
    this.frustum.setFromProjectionMatrix(this.m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    const tint = s.light === "golden" ? "#ffcf9e" : "#ffffff";
    let ai = 0;
    const used: Actor[] = [];
    for (const p of st.places) {
      const sc2 = p.scale ?? 1;
      if (!this.frustum.intersectsSphere(this.sph2.set(this.v.set(p.x, p.y + 1.1 * sc2, p.z), 3.5))) continue;
      const a = this.actor(ai++);
      const [w, h, k] = p.size ?? [300, 500, 0.5];
      a.r = this.pool.req(p.key, w, h, k, p.draw);
      a.mesh.visible = true;
      a.mesh.position.set(p.x, p.y, p.z);
      a.mesh.rotation.set(0, p.yaw ?? Math.atan2(cam.position.x - p.x, cam.position.z - p.z), p.roll ?? 0);
      a.mesh.scale.set(p.mirror ? -sc2 : sc2, sc2, sc2);
      if (a.mat.emissiveMap) a.mat.emissive.set(tint);
      a.mesh.castShadow = L.actorShadow;
      used.push(a);
    }
    for (let i = ai; i < this.actors.length; i++) this.actors[i].mesh.visible = false;
    let fi = 0;
    const fused: Fx[] = [];
    for (const p of st.fx) {
      if (!this.frustum.intersectsSphere(this.sph2.set(this.v.set(p.x, p.y, p.z), Math.max(p.w, p.h)))) continue;
      const e2 = this.fx(fi++);
      e2.r = this.pool.req(p.key, p.cw, p.ch, 1, p.draw);
      e2.use(!!p.soft);
      e2.mesh.visible = true;
      e2.mesh.position.set(p.x, p.y, p.z);
      if (p.flat) e2.mesh.rotation.set(-Math.PI / 2, 0, p.rot ?? 0);
      else { e2.mesh.quaternion.copy(cam.quaternion); e2.mesh.rotateZ(p.rot ?? 0); }
      e2.mesh.scale.set(p.w, p.h, 1);
      fused.push(e2);
    }
    for (let i = fi; i < this.fxs.length; i++) this.fxs[i].mesh.visible = false;
    this.pool.flush();
    for (const a of used) a.bind();
    for (const e2 of fused) e2.bind();
    return focus;
  }
}
