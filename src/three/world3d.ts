import * as THREE from "three";
import {
  createBeanCard,
  createComicBubble,
  type BeanCard,
  type BeanOpts,
  type BeanPose,
  type BubbleKind,
} from "./beanToon";
import type { FrameState } from "./timeline";

const INK = 0x1a1423;
export const ZONE_DX = 40;

type LookName = "day" | "mind" | "golden";

interface Look {
  top: number;
  horizon: number;
  fog: number;
  fogNear: number;
  fogFar: number;
  sun: number;
  sunI: number;
  hemiSky: number;
  hemiGround: number;
  hemiI: number;
  sunPos: [number, number, number];
}

const LOOKS: Record<LookName, Look> = {
  day: {
    top: 0x5e93d9,
    horizon: 0xd2e4f5,
    fog: 0xd2e4f5,
    fogNear: 30,
    fogFar: 170,
    sun: 0xfff0d6,
    sunI: 2.6,
    hemiSky: 0xbfd6f2,
    hemiGround: 0x9a8a78,
    hemiI: 1.05,
    sunPos: [9, 15, 10],
  },
  mind: {
    top: 0x6a62c4,
    horizon: 0xcbc6f2,
    fog: 0xcbc6f2,
    fogNear: 24,
    fogFar: 120,
    sun: 0xe2e6ff,
    sunI: 1.9,
    hemiSky: 0xc9c2f2,
    hemiGround: 0x7a6aa8,
    hemiI: 1.15,
    sunPos: [-8, 14, 10],
  },
  golden: {
    top: 0x6b5b8e,
    horizon: 0xffc47c,
    fog: 0xf6c08a,
    fogNear: 28,
    fogFar: 150,
    sun: 0xffb36b,
    sunI: 2.9,
    hemiSky: 0xffc890,
    hemiGround: 0x6b5b8e,
    hemiI: 0.95,
    sunPos: [-6, 7, 12],
  },
};

const ZONE_LOOK: LookName[] = ["day", "mind", "day", "golden"];

const inkMat = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide });

function addMesh(
  parent: THREE.Object3D,
  geo: THREE.BufferGeometry,
  color: string | number,
  x = 0,
  y = 0,
  z = 0,
  ink = 0.06,
  material?: THREE.Material
): THREE.Mesh {
  const m = new THREE.Mesh(geo, material ?? new THREE.MeshLambertMaterial({ color }));
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  if (ink > 0) {
    geo.computeBoundingBox();
    const s = new THREE.Vector3();
    geo.boundingBox!.getSize(s);
    const k = (v: number) => Math.min(1.5, 1 + (2 * ink) / Math.max(v, 0.001));
    const o = new THREE.Mesh(geo, inkMat);
    o.scale.set(k(s.x), k(s.y), k(s.z));
    m.add(o);
  }
  parent.add(m);
  return m;
}

const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);
const cyl = (rt: number, rb: number, h: number, seg = 24) =>
  new THREE.CylinderGeometry(rt, rb, h, seg);
const sph = (r: number) => new THREE.SphereGeometry(r, 24, 16);

function makeStar(color: string, size: number): THREE.Sprite {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const x = c.getContext("2d")!;
  x.translate(64, 64);
  x.fillStyle = color;
  x.strokeStyle = "#241726";
  x.lineWidth = 6;
  x.lineJoin = "round";
  x.beginPath();
  for (let i = 0; i < 8; i++) {
    const r = i % 2 === 0 ? 54 : 16;
    const a = (i * Math.PI) / 4 - Math.PI / 2;
    const px = Math.cos(a) * r;
    const py = Math.sin(a) * r;
    if (i === 0) x.moveTo(px, py);
    else x.lineTo(px, py);
  }
  x.closePath();
  x.fill();
  x.stroke();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: tex, transparent: true, toneMapped: false, fog: false })
  );
  sp.scale.set(size, size, 1);
  return sp;
}

interface Char {
  card: BeanCard;
  base: Omit<BeanOpts, "pose" | "frame" | "isSpeaking">;
}

function makeChar(
  parent: THREE.Object3D,
  x: number,
  z: number,
  base: Char["base"],
  height = 2.9
): Char {
  const card = createBeanCard(height, {
    ...base,
    pose: "deadpan",
    frame: 0,
    isSpeaking: false,
  });
  card.mesh.position.set(x, 0, z);
  parent.add(card.mesh);
  const blob = new THREE.Mesh(
    new THREE.CircleGeometry(0.62, 28),
    new THREE.MeshBasicMaterial({
      color: 0x241726,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
    })
  );
  blob.rotation.x = -Math.PI / 2;
  blob.position.set(x, 0.03, z);
  parent.add(blob);
  return { card, base };
}

function drawChar(c: Char, f: number, pose: BeanPose, speaking: boolean) {
  c.card.update({ ...c.base, pose, frame: f, isSpeaking: speaking });
}

function building(
  g: THREE.Group,
  x: number,
  z: number,
  w: number,
  h: number,
  d: number,
  color: string,
  roof: string
) {
  addMesh(g, box(w, h, d), color, x, h / 2, z);
  addMesh(g, box(w + 0.6, 0.5, d + 0.6), roof, x, h + 0.25, z);
  addMesh(g, box(0.7, 1.2, 0.7), "#b9795f", x + w * 0.3, h + 0.9, z - 0.3);
  for (const wy of [0.42, 0.74]) {
    for (const wx of [-0.24, 0.24]) {
      addMesh(g, box(0.95, 1.25, 0.14), "#a9cde8", x + wx * w, h * wy, z + d / 2 + 0.05, 0.05);
    }
  }
  addMesh(g, box(1.15, 2.1, 0.16), "#8a5a3c", x, 1.05, z + d / 2 + 0.07, 0.05);
  addMesh(g, box(1.7, 0.2, 0.7), "#cfc2a8", x, 0.1, z + d / 2 + 0.4, 0.04);
}

function tree(g: THREE.Group, x: number, z: number, s: number) {
  addMesh(g, cyl(0.25 * s, 0.35 * s, 2.2 * s, 12), "#8a5a3c", x, 1.1 * s, z);
  addMesh(g, sph(1.4 * s), "#6fae5a", x, 2.9 * s, z);
  addMesh(g, sph(1.0 * s), "#5c9c4d", x + 0.9 * s, 2.5 * s, z + 0.3 * s);
  addMesh(g, sph(1.1 * s), "#79b863", x - 0.9 * s, 2.6 * s, z - 0.2 * s);
}

function cafeTable(g: THREE.Group, x: number, z: number) {
  addMesh(g, cyl(0.85, 0.85, 0.1, 28), "#f3e7d3", x, 1.05, z);
  addMesh(g, cyl(0.08, 0.08, 1.0, 10), "#6b4b36", x, 0.5, z);
  addMesh(g, cyl(0.42, 0.45, 0.07, 20), "#6b4b36", x, 0.04, z);
  addMesh(g, cyl(0.06, 0.06, 2.0, 8), "#6b4b36", x, 1.1, z - 0.9);
  addMesh(g, new THREE.ConeGeometry(1.8, 0.7, 14), "#e05a47", x, 2.35, z - 0.9);
}

interface Zone {
  group: THREE.Group;
  chars: Char[];
  anim: (s: FrameState, f: number) => void;
}

interface CamKey {
  t: number;
  pos: [number, number, number];
  look: [number, number, number];
  fov: number;
  roll: number;
}

const CAMS: CamKey[][] = [
  [
    { t: 0, pos: [-0.6, 1.7, 9.8], look: [0, 1.5, 0.8], fov: 58, roll: 0 },
    { t: 0.46, pos: [0.4, 1.6, 8.4], look: [0, 1.5, 1.2], fov: 56, roll: 0 },
    { t: 0.53, pos: [0, 1.4, 5.9], look: [0, 1.15, 2.0], fov: 52, roll: 4.5 },
    { t: 1, pos: [0.15, 1.4, 5.4], look: [0, 1.15, 2.0], fov: 50, roll: 4.5 },
  ],
  [
    { t: 0, pos: [0, 2.7, 13.5], look: [0, 2.4, -0.5], fov: 58, roll: 0 },
    { t: 0.44, pos: [-0.8, 2.5, 10.5], look: [-1.4, 2.8, -1.2], fov: 54, roll: 0 },
    { t: 0.5, pos: [0.4, 1.5, 7.2], look: [0.4, 1.2, 3.2], fov: 52, roll: -3.5 },
    { t: 1, pos: [0.7, 1.45, 6.6], look: [0.4, 1.2, 3.2], fov: 50, roll: -3.5 },
  ],
  [
    { t: 0, pos: [-3.1, 2.3, 10.2], look: [-3, 1.7, 0], fov: 52, roll: 0 },
    { t: 0.38, pos: [-2.7, 2.25, 9.4], look: [-3, 1.7, 0], fov: 50, roll: 0 },
    { t: 0.45, pos: [3.5, 2.5, 9.2], look: [3.3, 2.4, 0], fov: 54, roll: -3 },
    { t: 0.72, pos: [3.2, 2.45, 8.4], look: [3.3, 2.4, 0], fov: 52, roll: -3 },
    { t: 0.78, pos: [0, 2.3, 14.5], look: [0, 1.8, 0.5], fov: 58, roll: 0 },
    { t: 1, pos: [0, 2.2, 13.2], look: [0, 1.8, 0.5], fov: 56, roll: 0 },
  ],
  [
    { t: 0, pos: [0, 1.9, 9.2], look: [0, 2.4, -0.5], fov: 56, roll: 0 },
    { t: 0.43, pos: [1.2, 2.0, 7.4], look: [0, 2.6, -1], fov: 52, roll: 0 },
    { t: 0.5, pos: [-1.4, 1.5, 8.8], look: [0, 1.9, 1.2], fov: 52, roll: 4 },
    { t: 0.76, pos: [-1.0, 1.5, 8.2], look: [0, 1.9, 1.2], fov: 50, roll: 4 },
    { t: 0.82, pos: [0, 1.7, 8.6], look: [0, 1.9, 1.5], fov: 54, roll: -3 },
    { t: 1, pos: [0, 1.7, 7.9], look: [0, 1.9, 1.5], fov: 52, roll: -3 },
  ],
];

const smoother = (x: number) => x * x * x * (x * (x * 6 - 15) + 10);
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

export class ToonWorld {
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(50, 1080 / 1920, 0.2, 2000);
  private sky: THREE.Mesh;
  private skyGeo: THREE.SphereGeometry;
  private topC = new THREE.Color();
  private horC = new THREE.Color();
  private tmpC = new THREE.Color();
  private skyKey = "";
  private sun: THREE.DirectionalLight;
  private hemi: THREE.HemisphereLight;
  private zones: Zone[] = [];
  private tmp = new THREE.Vector3();
  private cardsToDispose: BeanCard[] = [];

  constructor() {
    this.scene.fog = new THREE.Fog(0xffffff, 30, 170);

    this.skyGeo = new THREE.SphereGeometry(900, 24, 16);
    this.skyGeo.setAttribute(
      "color",
      new THREE.BufferAttribute(new Float32Array(this.skyGeo.attributes.position.count * 3), 3)
    );
    const skyMat = new THREE.MeshBasicMaterial({
      vertexColors: true,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
    });
    this.sky = new THREE.Mesh(this.skyGeo, skyMat);
    this.sky.renderOrder = -10;
    this.sky.frustumCulled = false;
    this.scene.add(this.sky);

    this.hemi = new THREE.HemisphereLight(0xffffff, 0x888888, 1);
    this.scene.add(this.hemi);
    this.sun = new THREE.DirectionalLight(0xffffff, 2.5);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    const sc = this.sun.shadow.camera;
    sc.left = -18;
    sc.right = 18;
    sc.top = 18;
    sc.bottom = -18;
    sc.near = 1;
    sc.far = 70;
    this.sun.shadow.bias = -0.0006;
    this.sun.shadow.normalBias = 0.04;
    this.scene.add(this.sun);
    this.scene.add(this.sun.target);

    this.zones = [this.zonePlaza(0), this.zoneMind(1), this.zoneBakery(2), this.zoneGolden(3)];
    this.zones.forEach((z, i) => {
      z.group.position.x = i * ZONE_DX;
      this.scene.add(z.group);
      z.chars.forEach((c) => this.cardsToDispose.push(c.card));
    });
  }

  private zonePlaza(_i: number): Zone {
    const g = new THREE.Group();
    addMesh(g, cyl(26, 26, 0.6, 64), "#d8c3a2", 0, -0.3, 0, 0);
    addMesh(g, cyl(8, 8, 0.08, 48), "#ecdcbd", 0, 0.03, 1.5, 0);
    const cols = ["#f0dfbc", "#d98a68", "#e3b366", "#c9d6b0"];
    const xs = [-10.5, -3.6, 3.4, 10.4];
    const hs = [7, 8.4, 9.8, 7.6];
    xs.forEach((x, i) =>
      building(g, x, -9.5, 5.4, hs[i], 4.4, cols[i], i % 2 ? "#8f4a3b" : "#a85a43")
    );
    cafeTable(g, -5.6, 2.4);
    cafeTable(g, 5.8, 2.6);
    tree(g, -12, -3, 1.1);
    tree(g, 12.5, -2, 1.0);
    tree(g, -8.4, -6, 0.9);

    const hero = makeChar(g, 0, 2.0, { facing: 1, shirt: "#E85D4A", hat: "hair", hatColor: "#4A3426", seed: 1 });
    const fa = makeChar(g, -1.9, 0.6, { facing: 1, shirt: "#3B82F6", hat: "cap", hatColor: "#2B4E8C", seed: 2 }, 2.8);
    const fb = makeChar(g, 1.9, 0.6, { facing: -1, shirt: "#14B8A6", hat: "hair", hatColor: "#2D2A32", seed: 3 }, 2.8);

    const b1 = createComicBubble("...", "#3B82F6", 0.95);
    b1.position.set(-1.9, 3.1, 0.6);
    const b2 = createComicBubble("?", "#EF4444", 0.95);
    b2.position.set(1.9, 3.1, 0.6);
    const b3 = createComicBubble("?!", "#EF4444", 1.1);
    b3.position.set(0.9, 3.5, 2.0);
    g.add(b1, b2, b3);

    return {
      group: g,
      chars: [hero, fa, fb],
      anim: (s, f) => {
        drawChar(hero, f, s.pose, s.isSpeaking);
        drawChar(fa, f, "explaining", Math.floor(f / 22) % 2 === 0);
        drawChar(fb, f, "deadpan", Math.floor(f / 22) % 2 === 1);
        b1.position.y = 3.1 + Math.sin(f / 7) * 0.12;
        b2.position.y = 3.1 + Math.cos(f / 8) * 0.12;
        b3.visible = s.pose === "shocked";
        b3.position.y = 3.5 + Math.sin(f / 5) * 0.1;
      },
    };
  }

  private zoneMind(_i: number): Zone {
    const g = new THREE.Group();
    addMesh(g, cyl(17, 17, 0.6, 64), "#cdc4ee", 0, -0.3, 0, 0);
    addMesh(g, box(40, 18, 0.8), "#b8c6f4", 0, 9, -9, 0);
    const dotMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    for (let i = 0; i < 14; i++) {
      const m = new THREE.Mesh(sph(0.16 + (i % 3) * 0.06), dotMat);
      m.position.set(-14 + i * 2.1, 5 + ((i * 7) % 6), -8.5);
      g.add(m);
    }

    const brain = new THREE.Group();
    brain.position.set(-2.6, 3.0, -1.5);
    for (const sx of [-1, 1]) {
      addMesh(brain, sph(1.1), "#f4a6b8", sx * 0.7, 0, 0, 0.07);
      addMesh(brain, sph(0.8), "#f08fa8", sx * 0.95, 0.55, 0.4, 0.07);
      addMesh(brain, sph(0.8), "#f4a6b8", sx * 0.55, -0.45, 0.5, 0.07);
      addMesh(brain, sph(0.7), "#f08fa8", sx * 1.2, -0.1, -0.3, 0.07);
    }
    addMesh(brain, cyl(0.3, 0.42, 0.8, 16), "#e98aa0", 0, -1.1, 0, 0.06);
    for (const sx of [-1, 1]) {
      addMesh(brain, sph(0.2), "#ffffff", sx * 0.4, 0.15, 1.2, 0.04);
      addMesh(brain, sph(0.1), "#241726", sx * 0.4, 0.15, 1.38, 0);
    }
    g.add(brain);

    const cab = new THREE.Group();
    cab.position.set(3.0, 1.9, -1.5);
    addMesh(cab, box(2.2, 3.8, 1.7), "#b3bccb", 0, 0, 0);
    for (const dy of [-1.2, 1.2]) {
      addMesh(cab, box(1.9, 1.0, 0.1), "#cfd6e2", 0, dy, 0.9, 0.04);
      addMesh(cab, box(0.5, 0.1, 0.12), "#6b7385", 0, dy, 1.0, 0.02);
    }
    addMesh(cab, box(1.9, 0.9, 1.4), "#e1e6ef", 0, 0, 1.1, 0.04);
    addMesh(cab, box(1.7, 0.06, 1.2), "#7a8296", 0, 0.47, 1.1, 0);
    g.add(cab);

    const noteCols = ["#fde047", "#93c5fd", "#f9a8d4", "#86efac"];
    const notes: THREE.Mesh[] = [];
    for (let i = 0; i < 8; i++) {
      notes.push(addMesh(g, box(0.55, 0.55, 0.03), noteCols[i % 4], 3, 2, 0.5, 0.03));
    }

    const hero = makeChar(g, 0, 3.2, { facing: 1, shirt: "#E85D4A", hat: "hair", hatColor: "#4A3426", seed: 1 });
    const qb = createComicBubble("?", "#3B82F6", 1.0);
    qb.position.set(1.1, 3.3, 3.2);
    g.add(qb);

    return {
      group: g,
      chars: [hero],
      anim: (s, f) => {
        drawChar(hero, f, s.pose, s.isSpeaking);
        brain.rotation.y = Math.sin(f / 40) * 0.5;
        brain.position.y = 3.0 + Math.sin(f / 18) * 0.2;
        notes.forEach((n, i) => {
          const t = (f * 0.011 + i / 8) % 1;
          n.position.set(
            3 - t * 6.4 + Math.sin(t * 8 + i) * 0.4,
            2.1 + t * 2.6 + Math.sin(t * 9 + i) * 0.3,
            0.5 + Math.sin(i + t * 5) * 0.7
          );
          n.rotation.set(t * 3, t * 4 + i, t * 6 + i);
          n.scale.setScalar(Math.max(0.01, Math.sin(Math.PI * t)));
        });
        qb.position.y = 3.3 + Math.sin(f / 7) * 0.12;
        qb.visible = s.pose === "confused";
      },
    };
  }

  private zoneBakery(_i: number): Zone {
    const g = new THREE.Group();
    addMesh(g, cyl(26, 26, 0.6, 64), "#ecdcb8", 0, -0.3, 0, 0);
    addMesh(g, box(30, 10, 0.6), "#f2e2c6", 0, 5, -3.6, 0);
    addMesh(g, box(2.2, 1.6, 0.14), "#a9cde8", -3, 3.6, -3.25, 0.05);
    addMesh(g, box(1.8, 1.2, 0.14), "#a9cde8", 8, 4.2, -3.25, 0.05);

    // Bakery counter
    addMesh(g, box(2.6, 1.2, 1.4), "#a8683f", -3, 0.6, 0.3);
    addMesh(g, box(2.8, 0.14, 1.6), "#d9a066", -3, 1.25, 0.3, 0.04);
    for (let i = 0; i < 3; i++) {
      const b = addMesh(g, cyl(0.14, 0.14, 1.1, 14), "#e3a64b", -3.7 + i * 0.12, 1.45 + i * 0.16, 0.3 + i * 0.05, 0.04);
      b.rotation.z = Math.PI / 2;
    }
    for (let i = 0; i < 3; i++) {
      const l = addMesh(g, sph(0.27), "#e8b25a", -2.5 + i * 0.5, 1.5, 0.55, 0.04);
      l.scale.set(1, 0.7, 1);
    }
    for (const px of [-4.4, -1.6]) addMesh(g, cyl(0.07, 0.07, 3.2, 10), "#6b4b36", px, 1.6, 1.1, 0.03);
    for (let i = 0; i < 6; i++) {
      const s = addMesh(g, box(0.5, 0.12, 1.4), i % 2 ? "#ffffff" : "#ef4444", -4.15 + i * 0.5, 3.2, 0.4, 0.03);
      s.rotation.x = 0.25;
    }

    // Name tag slab
    const tag = new THREE.Group();
    tag.position.set(3.3, 2.4, 0);
    addMesh(tag, box(2.4, 1.6, 0.14), "#fafafa", 0, 0, 0);
    addMesh(tag, box(2.4, 0.42, 0.16), "#ef4444", 0, 0.59, 0.01, 0.04);
    for (const dx of [-0.8, -0.27, 0.27, 0.8]) addMesh(tag, box(0.35, 0.09, 0.16), "#9aa0aa", dx, -0.1, 0.02, 0.02);
    for (const dx of [-0.5, 0, 0.5]) addMesh(tag, box(0.3, 0.09, 0.16), "#c1c6cf", dx, -0.4, 0.02, 0.02);
    g.add(tag);

    const q1 = createComicBubble("?", "#F59E0B", 0.9);
    q1.position.set(1.8, 4.6, 0.6);
    const q2 = createComicBubble("?", "#F59E0B", 0.9);
    q2.position.set(4.9, 4.4, 0.8);
    const q3 = createComicBubble("...", "#EF4444", 0.85);
    q3.position.set(3.3, 5.0, 0);
    g.add(q1, q2, q3);

    const baker = makeChar(g, -3, -0.9, { facing: 1, shirt: "#F4F4F4", hat: "chef", seed: 7 });
    const hero = makeChar(g, 0, 2.2, { facing: 1, shirt: "#E85D4A", hat: "hair", hatColor: "#4A3426", seed: 1 });

    return {
      group: g,
      chars: [baker, hero],
      anim: (s, f) => {
        drawChar(baker, f, "happy", Math.floor(f / 26) % 2 === 0);
        drawChar(hero, f, s.pose, s.isSpeaking);
        tag.position.y = 2.4 + Math.sin(f / 16) * 0.14;
        tag.rotation.y = Math.sin(f / 24) * 0.18;
        q1.position.y = 4.6 + Math.sin(f / 7) * 0.14;
        q2.position.y = 4.4 + Math.cos(f / 8) * 0.14;
        q3.position.y = 5.0 + Math.sin(f / 9) * 0.1;
      },
    };
  }

  private zoneGolden(_i: number): Zone {
    const g = new THREE.Group();
    addMesh(g, cyl(30, 30, 0.6, 64), "#e9c9a2", 0, -0.3, 0, 0);
    const hillCols = [0x8a6f8a, 0x9b7d93, 0x7d6483, 0xa88c9c, 0x8a6f8a];
    hillCols.forEach((c, i) => {
      const h = new THREE.Mesh(sph(16 + i * 2), new THREE.MeshLambertMaterial({ color: c }));
      h.scale.y = 0.5;
      h.position.set(-48 + i * 24, 0, -52 - (i % 2) * 8);
      g.add(h);
    });
    const sunDisc = new THREE.Mesh(
      sph(7),
      new THREE.MeshBasicMaterial({ color: 0xffcf9e, fog: false })
    );
    sunDisc.position.set(-6, 10, -75);
    g.add(sunDisc);

    addMesh(g, cyl(1.6, 1.9, 1.0, 32), "#c9a37a", 0, 0.5, -2);
    const bulb = new THREE.Group();
    bulb.position.set(0, 3.6, -2);
    addMesh(
      bulb,
      sph(1.25),
      0xffe27a,
      0,
      0,
      0,
      0.07,
      new THREE.MeshStandardMaterial({ color: 0xffe27a, emissive: 0xffd24a, emissiveIntensity: 0.9 })
    );
    addMesh(bulb, cyl(0.55, 0.5, 0.7, 20), "#b8bcc6", 0, -1.5, 0, 0.05);
    addMesh(bulb, cyl(0.52, 0.52, 0.12, 20), "#8e93a0", 0, -1.2, 0, 0.03);
    const rays: THREE.Mesh[] = [];
    const rayMat = new THREE.MeshBasicMaterial({ color: 0xff9b3d });
    for (let i = 0; i < 8; i++) {
      const r = new THREE.Mesh(box(0.14, 0.9, 0.05), rayMat);
      const a = (i / 8) * Math.PI * 2;
      r.position.set(Math.cos(a) * 2.1, Math.sin(a) * 2.1, 0);
      r.rotation.z = a - Math.PI / 2;
      bulb.add(r);
      rays.push(r);
    }
    const glow = new THREE.PointLight(0xffbf66, 60, 22);
    bulb.add(glow);
    g.add(bulb);

    // Name badge + smile icons
    const badge = new THREE.Group();
    badge.position.set(2.8, 2.5, 2.4);
    addMesh(badge, box(1.3, 0.85, 0.08), "#ffffff", 0, 0, 0, 0.04);
    addMesh(badge, box(1.3, 0.26, 0.1), "#ef4444", 0, 0.3, 0.01, 0.03);
    addMesh(badge, box(0.8, 0.07, 0.1), "#241726", 0, -0.12, 0.02, 0.01);
    g.add(badge);
    const smile = new THREE.Group();
    smile.position.set(-2.8, 2.6, 2.4);
    const disc = addMesh(smile, cyl(0.55, 0.55, 0.1, 32), "#bbf7d0", 0, 0, 0, 0.04);
    disc.rotation.x = Math.PI / 2;
    addMesh(smile, sph(0.07), "#241726", -0.18, 0.12, 0.1, 0);
    addMesh(smile, sph(0.07), "#241726", 0.18, 0.12, 0.1, 0);
    const arc = new THREE.Mesh(
      new THREE.TorusGeometry(0.24, 0.04, 8, 20, Math.PI),
      new THREE.MeshBasicMaterial({ color: INK })
    );
    arc.rotation.z = Math.PI;
    arc.position.set(0, -0.02, 0.1);
    smile.add(arc);
    g.add(smile);

    const stars = [makeStar("#FDE047", 0.9), makeStar("#FFFFFF", 0.7), makeStar("#FDBA74", 0.8), makeStar("#FDE047", 0.6)];
    const starPos: [number, number, number][] = [[-1.8, 3.6, 2.6], [1.9, 3.9, 2.6], [-2.6, 1.4, 3.2], [2.5, 1.2, 3.2]];
    stars.forEach((st, i) => {
      st.position.set(...starPos[i]);
      g.add(st);
    });

    const hero = makeChar(g, 0, 2.5, { facing: 1, shirt: "#E85D4A", hat: "hair", hatColor: "#4A3426", seed: 1 });

    return {
      group: g,
      chars: [hero],
      anim: (s, f) => {
        drawChar(hero, f, s.pose, s.isSpeaking);
        const pulse = 0.85 + Math.sin(f / 6) * 0.2;
        const mat = (bulb.children[0] as THREE.Mesh).material as THREE.MeshStandardMaterial;
        mat.emissiveIntensity = 0.9 * pulse;
        glow.intensity = 60 * pulse;
        rays.forEach((r, i) => r.scale.y = 0.8 + Math.abs(Math.sin(f / 5 + i)) * 0.7);
        bulb.rotation.z = Math.sin(f / 30) * 0.05;
        badge.position.y = 2.5 + Math.sin(f / 12) * 0.12;
        badge.rotation.y = -0.35 + Math.sin(f / 20) * 0.1;
        smile.position.y = 2.6 + Math.cos(f / 12) * 0.12;
        smile.rotation.y = 0.35 + Math.sin(f / 20) * 0.1;
        stars.forEach((st, i) => {
          const k = 0.7 + Math.abs(Math.sin(f / 5 + i * 1.3)) * 0.6;
          st.scale.set(k * (0.6 + i * 0.05) * 1.4, k * (0.6 + i * 0.05) * 1.4, 1);
          st.material.rotation = f / 20 + i;
        });
      },
    };
  }

  update(s: FrameState) {
    const zi = s.sceneIndex;
    this.zones.forEach((z, i) => (z.group.visible = i === zi));
    const look = LOOKS[ZONE_LOOK[zi]];
    const zx = zi * ZONE_DX;

    const key = `${look.top}-${look.horizon}`;
    if (key !== this.skyKey) {
      this.skyKey = key;
      this.topC.set(look.top);
      this.horC.set(look.horizon);
      const pos = this.skyGeo.attributes.position;
      const col = this.skyGeo.attributes.color;
      for (let i = 0; i < pos.count; i++) {
        const h = Math.pow(Math.min(1, Math.max(0, (pos.getY(i) / 900) * 1.5 + 0.04)), 0.75);
        this.tmpC.lerpColors(this.horC, this.topC, h);
        col.setXYZ(i, this.tmpC.r, this.tmpC.g, this.tmpC.b);
      }
      col.needsUpdate = true;
    }
    const fog = this.scene.fog as THREE.Fog;
    fog.color.set(look.fog);
    fog.near = look.fogNear;
    fog.far = look.fogFar;
    this.hemi.color.set(look.hemiSky);
    this.hemi.groundColor.set(look.hemiGround);
    this.hemi.intensity = look.hemiI * 1.45;
    this.sun.color.set(look.sun);
    this.sun.intensity = look.sunI * 1.6;
    this.sun.position.set(zx + look.sunPos[0], look.sunPos[1], look.sunPos[2]);
    this.sun.target.position.set(zx, 0, 0);
    this.sun.target.updateMatrixWorld();

    // camera glide: smootherstep between keys + slow creep push-in
    const keys = CAMS[zi];
    let a = keys[0];
    let b = keys[0];
    let k = 0;
    if (s.ratio >= keys[keys.length - 1].t) {
      a = b = keys[keys.length - 1];
    } else {
      for (let i = 0; i < keys.length - 1; i++) {
        if (s.ratio >= keys[i].t && s.ratio < keys[i + 1].t) {
          a = keys[i];
          b = keys[i + 1];
          k = smoother((s.ratio - a.t) / (b.t - a.t));
          break;
        }
      }
    }
    const pos = [0, 1, 2].map((i) => lerp(a.pos[i], b.pos[i], k));
    const tgt = [0, 1, 2].map((i) => lerp(a.look[i], b.look[i], k));
    const creep = Math.min(0.12, 0.0007 * s.sceneFrame);
    const px = pos[0] + (tgt[0] - pos[0]) * creep;
    const py = pos[1] + (tgt[1] - pos[1]) * creep;
    const pz = pos[2] + (tgt[2] - pos[2]) * creep;
    this.camera.position.set(zx + px, py, pz);
    const roll = (lerp(a.roll, b.roll, k) * Math.PI) / 180;
    this.camera.up.set(Math.sin(roll), Math.cos(roll), 0);
    this.camera.fov = lerp(a.fov, b.fov, k);
    this.camera.updateProjectionMatrix();
    this.camera.lookAt(zx + tgt[0], tgt[1], tgt[2]);
    this.sky.position.copy(this.camera.position);

    const zone = this.zones[zi];
    zone.anim(s, s.sceneFrame);
    zone.group.updateMatrixWorld(true);
    zone.chars.forEach((c) => {
      c.card.mesh.getWorldPosition(this.tmp);
      c.card.mesh.rotation.y = Math.atan2(
        this.camera.position.x - this.tmp.x,
        this.camera.position.z - this.tmp.z
      );
    });
  }

  dispose() {
    this.cardsToDispose.forEach((c) => c.dispose());
  }
}

export type { BubbleKind };
