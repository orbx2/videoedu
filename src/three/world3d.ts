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
import { loadToonModel, type ToonModelOpts } from "./modelLoader";

const INK = 0x1a1423;
export const ZONE_DX = 40;

type LookName = "day" | "cabin" | "storm" | "golden";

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
  rim: number;
  rimI: number;
  rimPos: [number, number, number];
}

const LOOKS: Record<LookName, Look> = {
  day: {
    top: 0x4e89d4,
    horizon: 0xcfe3f5,
    fog: 0xcfe3f5,
    fogNear: 32,
    fogFar: 175,
    sun: 0xfff0d6,
    sunI: 2.5,
    hemiSky: 0xbfd6f2,
    hemiGround: 0x8d8378,
    hemiI: 1.05,
    sunPos: [9, 15, 10],
    rim: 0xcfe9ff,
    rimI: 1.4,
    rimPos: [-8, 9, -12],
  },
  cabin: {
    top: 0x3d4c7a,
    horizon: 0xb8c7e8,
    fog: 0xb8c7e8,
    fogNear: 20,
    fogFar: 95,
    sun: 0xffecd2,
    sunI: 2.1,
    hemiSky: 0xdce4f7,
    hemiGround: 0x8b6e66,
    hemiI: 1.25,
    sunPos: [2, 11, 10],
    rim: 0x7dd3fc,
    rimI: 1.8,
    rimPos: [0, 7, -10],
  },
  storm: {
    top: 0x31396b,
    horizon: 0x7a84b8,
    fog: 0x7a84b8,
    fogNear: 22,
    fogFar: 130,
    sun: 0xd8e6ff,
    sunI: 2.2,
    hemiSky: 0x9ba7de,
    hemiGround: 0x475569,
    hemiI: 1.25,
    sunPos: [-7, 14, 12],
    rim: 0x93c5fd,
    rimI: 2.2,
    rimPos: [-6, 11, -12],
  },
  golden: {
    top: 0x6b5b8e,
    horizon: 0xffc47c,
    fog: 0xf6c08a,
    fogNear: 28,
    fogFar: 155,
    sun: 0xffb36b,
    sunI: 2.8,
    hemiSky: 0xffc890,
    hemiGround: 0x6b5b8e,
    hemiI: 1.0,
    sunPos: [-6, 8, 12],
    rim: 0xff9e44,
    rimI: 2.6,
    rimPos: [-6, 8, -14],
  },
};

const ZONE_LOOK: LookName[] = ["day", "cabin", "storm", "golden"];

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
const cone = (r: number, h: number, seg = 16) => new THREE.ConeGeometry(r, h, seg);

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
  blob: THREE.Mesh;
  base: Omit<BeanOpts, "pose" | "frame" | "isSpeaking">;
}

function makeChar(
  parent: THREE.Object3D,
  x: number,
  z: number,
  base: Char["base"],
  height = 2.85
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
    new THREE.CircleGeometry(0.58, 28),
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
  return { card, blob, base };
}

function drawChar(c: Char, f: number, pose: BeanPose, speaking: boolean) {
  c.card.update({ ...c.base, pose, frame: f, isSpeaking: speaking });
}

function pineTree(g: THREE.Group, x: number, y: number, z: number, s: number): THREE.Group {
  const t = new THREE.Group();
  t.position.set(x, y, z);
  t.scale.setScalar(s);
  addMesh(t, cyl(0.2, 0.3, 1.5, 10), "#5c4033", 0, 0.75, 0, 0.05);
  addMesh(t, cone(1.35, 2.2, 12), "#2d6a4f", 0, 2.2, 0, 0.06);
  addMesh(t, cone(1.05, 1.9, 12), "#3a7d5c", 0, 3.2, 0, 0.06);
  addMesh(t, cone(0.75, 1.5, 12), "#4a916d", 0, 4.1, 0, 0.05);
  g.add(t);
  return t;
}

/** Outlined 3D toon Boeing 727-100 (white fuselage, red Northwest tail fin & cheatline, 3 rear engines). */
function makeBoeing727(scale = 1): THREE.Group {
  const p = new THREE.Group();
  // Fuselage
  const fuse = addMesh(p, cyl(1.25, 1.25, 11.2, 24), "#f8fafc", 0, 1.9, 0, 0.07);
  fuse.rotation.z = Math.PI / 2;
  // Nose cone
  const nose = addMesh(p, sph(1.24), "#f8fafc", 5.6, 1.9, 0, 0.07);
  nose.scale.set(1.5, 1, 1);
  // Cockpit windshield
  const win = addMesh(p, box(0.9, 0.48, 1.45), "#1e293b", 5.95, 2.32, 0, 0.04);
  win.rotation.z = -0.35;
  // Red Northwest cheatline
  addMesh(p, box(10.8, 0.24, 2.54), "#dc2626", -0.1, 1.85, 0, 0.02);
  // Passenger windows
  for (let i = -4.2; i <= 4.2; i += 0.85) {
    addMesh(p, box(0.32, 0.32, 2.55), "#1e293b", i, 2.22, 0, 0.02);
  }
  // Swept main wings
  for (const sz of [-1, 1]) {
    const w = addMesh(p, box(2.4, 0.18, 5.2), "#cbd5e1", -0.5, 1.45, sz * 3.4, 0.06);
    w.rotation.y = sz * -0.35;
  }
  // Rear T-tail vertical fin (red) + top horizontal stabilizer
  const fin = addMesh(p, box(2.4, 3.1, 0.26), "#dc2626", -4.7, 3.8, 0, 0.07);
  fin.rotation.z = 0.28;
  addMesh(p, box(1.5, 0.2, 4.4), "#f8fafc", -5.2, 5.2, 0, 0.06);
  // 3 Rear-mounted jet engines (2 side pods + 1 center tail intake)
  for (const sz of [-1, 1]) {
    const eng = addMesh(p, cyl(0.42, 0.38, 2.1, 16), "#94a3b8", -3.9, 2.3, sz * 1.45, 0.05);
    eng.rotation.z = Math.PI / 2;
    addMesh(p, cyl(0.34, 0.34, 0.2, 16), "#1e293b", -2.85, 2.3, sz * 1.45, 0.02).rotation.z = Math.PI / 2;
  }
  const topEng = addMesh(p, cyl(0.38, 0.36, 1.8, 16), "#94a3b8", -4.1, 3.25, 0, 0.05);
  topEng.rotation.z = Math.PI / 2;
  // Landing gear
  for (const [gx, gz] of [[4.2, 0], [-0.4, -1.2], [-0.4, 1.2]]) {
    addMesh(p, cyl(0.09, 0.09, 0.85, 8), "#475569", gx, 0.45, gz, 0.03);
    addMesh(p, cyl(0.32, 0.32, 0.2, 14), "#1e293b", gx, 0.32, gz, 0.04).rotation.x = Math.PI / 2;
  }
  p.scale.setScalar(scale);
  return p;
}

function makeBriefcase(x: number, y: number, z: number): THREE.Group {
  const b = new THREE.Group();
  b.position.set(x, y, z);
  addMesh(b, box(0.95, 0.65, 0.32), "#27272a", 0, 0.33, 0, 0.04);
  addMesh(b, box(0.34, 0.14, 0.1), "#27272a", 0, 0.71, 0, 0.03);
  addMesh(b, box(0.12, 0.1, 0.35), "#fbbf24", -0.26, 0.56, 0, 0.02);
  addMesh(b, box(0.12, 0.1, 0.35), "#fbbf24", 0.26, 0.56, 0, 0.02);
  addMesh(b, box(0.42, 0.16, 0.22), "#22c55e", 0.15, 0.68, 0.02, 0.03);
  return b;
}

interface Zone {
  group: THREE.Group;
  chars: Char[];
  anim: (s: FrameState, f: number) => void;
}

interface CamShot {
  t0: number;
  t1: number;
  fromPos: [number, number, number];
  toPos: [number, number, number];
  fromLook: [number, number, number];
  toLook: [number, number, number];
  fromFov: number;
  toFov: number;
  fromRoll: number;
  toRoll: number;
  ease?: "smooth" | "linear" | "snap";
}

// 19 fast-cut shots (~1.8-2.3s each) across 4 zones, keeping every head/prop inside 9:16 safe margins
const SHOTS: CamShot[][] = [
  // Zone 0: Tarmac Hook (4 shots)
  [
    {
      t0: 0,
      t1: 0.26,
      fromPos: [-0.2, 1.85, 11.0],
      toPos: [0.1, 1.75, 10.2],
      fromLook: [0.05, 1.5, 0.5],
      toLook: [0.05, 1.5, 0.6],
      fromFov: 58,
      toFov: 56,
      fromRoll: 0,
      toRoll: 0,
      ease: "smooth",
    },
    {
      t0: 0.26,
      t1: 0.48,
      fromPos: [1.35, 1.6, 5.9],
      toPos: [1.35, 1.52, 5.3],
      fromLook: [1.32, 1.32, 1.3],
      toLook: [1.32, 1.32, 1.3],
      fromFov: 50,
      toFov: 48,
      fromRoll: -2.0,
      toRoll: -2.0,
      ease: "snap",
    },
    {
      t0: 0.48,
      t1: 0.74,
      fromPos: [-0.85, 1.65, 5.6],
      toPos: [-0.9, 1.55, 5.0],
      fromLook: [-0.92, 1.42, 1.9],
      toLook: [-0.92, 1.42, 1.9],
      fromFov: 50,
      toFov: 47,
      fromRoll: 4.5,
      toRoll: 4.5,
      ease: "snap",
    },
    {
      t0: 0.74,
      t1: 1.0,
      fromPos: [0, 1.65, 8.8],
      toPos: [0.1, 1.55, 8.1],
      fromLook: [0.05, 1.4, 1.1],
      toLook: [0.08, 1.4, 1.1],
      fromFov: 54,
      toFov: 52,
      fromRoll: 2.5,
      toRoll: 2.5,
      ease: "linear",
    },
  ],
  // Zone 1: Cabin Seat 18E Hijack (5 shots)
  [
    {
      t0: 0,
      t1: 0.22,
      fromPos: [0, 1.85, 9.6],
      toPos: [0, 1.78, 8.9],
      fromLook: [0, 1.55, 0.6],
      toLook: [0, 1.55, 0.7],
      fromFov: 56,
      toFov: 54,
      fromRoll: 0,
      toRoll: 0,
      ease: "smooth",
    },
    {
      t0: 0.22,
      t1: 0.44,
      fromPos: [-0.95, 1.7, 5.0],
      toPos: [-1.0, 1.65, 4.5],
      fromLook: [-1.02, 1.5, 1.05],
      toLook: [-1.02, 1.5, 1.05],
      fromFov: 48,
      toFov: 46,
      fromRoll: 0,
      toRoll: 0,
      ease: "snap",
    },
    {
      t0: 0.44,
      t1: 0.62,
      fromPos: [0.15, 1.8, 5.5],
      toPos: [0.05, 1.68, 4.9],
      fromLook: [0, 1.62, 0.4],
      toLook: [0, 1.6, 0.4],
      fromFov: 50,
      toFov: 48,
      fromRoll: 3.5,
      toRoll: 3.5,
      ease: "snap",
    },
    {
      t0: 0.62,
      t1: 0.76,
      fromPos: [0.95, 1.7, 5.0],
      toPos: [1.0, 1.65, 4.5],
      fromLook: [1.02, 1.52, 1.15],
      toLook: [1.02, 1.52, 1.15],
      fromFov: 49,
      toFov: 47,
      fromRoll: -4.2,
      toRoll: -4.2,
      ease: "snap",
    },
    {
      t0: 0.76,
      t1: 1.0,
      fromPos: [0, 1.75, 9.2],
      toPos: [0, 1.7, 8.4],
      fromLook: [0, 1.58, 0.6],
      toLook: [0, 1.58, 0.6],
      fromFov: 55,
      toFov: 53,
      fromRoll: 2.0,
      toRoll: 2.0,
      ease: "linear",
    },
  ],
  // Zone 2: Storm Jump (5 shots)
  [
    {
      t0: 0,
      t1: 0.24,
      fromPos: [-0.8, 2.2, 9.2],
      toPos: [-1.1, 2.5, 8.4],
      fromLook: [-1.5, 3.3, -1.0],
      toLook: [-1.4, 3.2, -1.0],
      fromFov: 56,
      toFov: 54,
      fromRoll: -3.0,
      toRoll: -2.0,
      ease: "smooth",
    },
    {
      t0: 0.24,
      t1: 0.46,
      fromPos: [-0.9, 1.65, 6.2],
      toPos: [-1.0, 1.7, 5.6],
      fromLook: [-1.05, 1.6, 2.0],
      toLook: [-1.05, 1.6, 2.0],
      fromFov: 52,
      toFov: 49,
      fromRoll: 0,
      toRoll: 0,
      ease: "snap",
    },
    {
      t0: 0.46,
      t1: 0.7,
      fromPos: [0.3, 2.2, 9.8],
      toPos: [0.15, 2.05, 9.0],
      fromLook: [0, 2.1, -0.2],
      toLook: [0.1, 2.0, 0.0],
      fromFov: 56,
      toFov: 54,
      fromRoll: 4.2,
      toRoll: 3.5,
      ease: "snap",
    },
    {
      t0: 0.7,
      t1: 0.86,
      fromPos: [0.75, 1.85, 6.2],
      toPos: [0.85, 1.7, 5.6],
      fromLook: [0.9, 1.55, 0.2],
      toLook: [0.92, 1.5, 0.2],
      fromFov: 50,
      toFov: 48,
      fromRoll: -2.5,
      toRoll: -2.5,
      ease: "linear",
    },
    {
      t0: 0.86,
      t1: 1.0,
      fromPos: [-0.15, 1.9, 9.6],
      toPos: [-0.05, 1.85, 9.0],
      fromLook: [0, 1.8, 0.8],
      toLook: [0, 1.8, 0.8],
      fromFov: 54,
      toFov: 52,
      fromRoll: 2.0,
      toRoll: 2.0,
      ease: "linear",
    },
  ],
  // Zone 3: Golden Tena Bar & FBI Case Board (5 shots)
  [
    {
      t0: 0,
      t1: 0.24,
      fromPos: [-0.2, 1.9, 10.2],
      toPos: [-0.1, 1.8, 9.5],
      fromLook: [0, 1.6, 0.4],
      toLook: [0, 1.6, 0.5],
      fromFov: 56,
      toFov: 54,
      fromRoll: 0,
      toRoll: 0,
      ease: "smooth",
    },
    {
      t0: 0.24,
      t1: 0.46,
      fromPos: [-1.7, 1.65, 4.8],
      toPos: [-1.88, 1.5, 4.1],
      fromLook: [-2.1, 0.85, 0.2],
      toLook: [-2.1, 0.85, 0.2],
      fromFov: 48,
      toFov: 45,
      fromRoll: -3.0,
      toRoll: -2.5,
      ease: "snap",
    },
    {
      t0: 0.46,
      t1: 0.68,
      fromPos: [0.9, 1.85, 6.2],
      toPos: [0.85, 1.8, 5.7],
      fromLook: [0.75, 1.75, 0.2],
      toLook: [0.75, 1.75, 0.2],
      fromFov: 52,
      toFov: 50,
      fromRoll: 2.5,
      toRoll: 2.0,
      ease: "smooth",
    },
    {
      t0: 0.68,
      t1: 0.84,
      fromPos: [-0.85, 1.65, 5.8],
      toPos: [-0.9, 1.6, 5.2],
      fromLook: [-0.95, 1.45, 2.15],
      toLook: [-0.95, 1.45, 2.15],
      fromFov: 49,
      toFov: 46,
      fromRoll: -3.2,
      toRoll: -3.2,
      ease: "snap",
    },
    {
      t0: 0.84,
      t1: 1.0,
      fromPos: [0, 1.75, 9.2],
      toPos: [0, 1.7, 8.6],
      fromLook: [0.05, 1.62, 0.7],
      toLook: [0.05, 1.62, 0.7],
      fromFov: 54,
      toFov: 52,
      fromRoll: 2.5,
      toRoll: 2.5,
      ease: "linear",
    },
  ],
];

const smoother = (x: number) => x * x * x * (x * (x * 6 - 15) + 10);
const snapEase = (x: number) => {
  const c = Math.max(0, Math.min(1, x));
  if (c < 0.22) return smoother(c / 0.22) * 0.72;
  return 0.72 + ((c - 0.22) / 0.78) * 0.28;
};
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

export class ToonWorld {
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(50, 1080 / 1920, 0.2, 2000);
  readonly ready: Promise<void>;
  private sky: THREE.Mesh;
  private skyGeo: THREE.SphereGeometry;
  private topC = new THREE.Color();
  private horC = new THREE.Color();
  private tmpC = new THREE.Color();
  private skyKey = "";
  private sun: THREE.DirectionalLight;
  private rim: THREE.DirectionalLight;
  private hemi: THREE.HemisphereLight;
  private zones: Zone[] = [];
  private tmp = new THREE.Vector3();
  private cardsToDispose: BeanCard[] = [];
  private pineSlots: THREE.Group[] = [];
  private pendingLoads: Promise<void>[] = [];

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

    this.rim = new THREE.DirectionalLight(0xffffff, 1.4);
    this.scene.add(this.rim);
    this.scene.add(this.rim.target);

    this.zones = [
      this.zoneTarmac(0),
      this.zoneCabin(1),
      this.zoneStormJump(2),
      this.zoneMystery(3),
    ];
    this.zones.forEach((z, i) => {
      z.group.position.x = i * ZONE_DX;
      this.scene.add(z.group);
      z.chars.forEach((c) => this.cardsToDispose.push(c.card));
    });

    if (this.pineSlots.length > 0) {
      this.pendingLoads.push(
        loadToonModel("models/pine.glb", { targetHeight: 4.8, inkWidth: 0.02 }).then((m) => {
          if (!m) return;
          for (const slot of this.pineSlots) {
            slot.clear();
            slot.add(m.clone());
          }
        })
      );
    }

    this.ready = Promise.all(this.pendingLoads).then(() => undefined);
  }

  private queueOptionalGlb(
    slot: THREE.Group,
    relPath: string,
    opts: ToonModelOpts
  ) {
    this.pendingLoads.push(
      loadToonModel(relPath, opts).then((m) => {
        if (!m) return;
        slot.clear();
        slot.add(m);
      })
    );
  }

  private zoneTarmac(_i: number): Zone {
    const g = new THREE.Group();
    // Tarmac ground & runway
    addMesh(g, cyl(28, 28, 0.6, 64), "#7c8596", 0, -0.3, 0, 0);
    addMesh(g, box(36, 0.08, 6.5), "#475569", 0, 0.02, -4.5, 0);
    for (let sx = -14; sx <= 14; sx += 3.6) {
      addMesh(g, box(1.8, 0.1, 0.26), "#facc15", sx, 0.04, -4.5, 0.02);
    }

    // Distant airport terminal & control tower
    addMesh(g, box(12, 3.6, 4.0), "#e2e8f0", -6.5, 1.8, -14.5, 0.06);
    addMesh(g, box(12.4, 0.4, 4.4), "#64748b", -6.5, 3.75, -14.5, 0.05);
    for (let wx = -10.5; wx <= -2.5; wx += 2.0) {
      addMesh(g, box(1.4, 1.7, 0.15), "#60a5fa", wx, 2.0, -12.45, 0.04);
    }
    // Control tower
    addMesh(g, cyl(0.95, 1.25, 8.2, 16), "#e2e8f0", 8.5, 4.1, -15, 0.06);
    addMesh(g, cyl(1.9, 1.35, 1.5, 16), "#38bdf8", 8.5, 8.6, -15, 0.06);
    addMesh(g, cyl(2.15, 2.15, 0.35, 16), "#475569", 8.5, 9.5, -15, 0.05);
    const beacon = addMesh(
      g,
      sph(0.28),
      "#ef4444",
      8.5,
      10.0,
      -15,
      0.04,
      new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xff3b30, emissiveIntensity: 1.8 })
    );

    // Evergreen hills in far background
    for (let i = 0; i < 4; i++) {
      const h = new THREE.Mesh(sph(12 + i * 2), new THREE.MeshLambertMaterial({ color: "#4d7c6f" }));
      h.scale.y = 0.45;
      h.position.set(-22 + i * 15, -0.5, -34 - (i % 2) * 5);
      g.add(h);
    }

    // Boeing 727 parked mid-background (swaps to public/models/boeing727.glb if provided)
    const jetSlot = new THREE.Group();
    jetSlot.position.set(0.3, 0, -4.2);
    jetSlot.rotation.y = -0.26;
    jetSlot.add(makeBoeing727(0.74));
    g.add(jetSlot);
    this.queueOptionalGlb(jetSlot, "models/boeing727.glb", { maxSize: 10.5, inkWidth: 0.03 });

    // $200k briefcase beside Cooper (swaps to public/models/briefcase.glb if provided)
    const bag = new THREE.Group();
    bag.position.set(1.85, 0, 1.4);
    bag.rotation.y = -0.4;
    bag.add(makeBriefcase(0, 0, 0));
    g.add(bag);
    this.queueOptionalGlb(bag, "models/briefcase.glb", { maxSize: 0.78, inkWidth: 0.02 });

    // Cast: Narrator + D. B. Cooper
    const hero = makeChar(g, -0.95, 1.9, {
      facing: 1,
      shirt: "#E85D4A",
      hat: "hair",
      hatColor: "#4A3426",
      seed: 1,
    });
    const cooper = makeChar(g, 1.15, 1.25, {
      facing: -1,
      shirt: "#232530",
      pants: "#18181B",
      hat: "hair",
      hatColor: "#1F1D24",
      tie: "#18181B",
      sunglasses: true,
      seed: 5,
    });

    const bShock = createComicBubble("?!", "#EF4444", 0.85);
    bShock.position.set(-0.25, 2.8, 1.9);
    const bGhost = createComicBubble("?", "#EF4444", 0.82);
    bGhost.position.set(1.1, 2.85, 1.25);
    g.add(bShock, bGhost);

    const poofStars = [
      makeStar("#FDE047", 0.55),
      makeStar("#FFFFFF", 0.48),
      makeStar("#F87171", 0.5),
    ];
    poofStars.forEach((st) => g.add(st));

    return {
      group: g,
      chars: [hero, cooper],
      anim: (s, f) => {
        drawChar(hero, f, s.pose, s.isSpeaking);
        const vanish = Math.max(0, Math.min(1, (s.ratio - 0.56) / 0.36));
        const cooperMat = cooper.card.mesh.material as THREE.MeshBasicMaterial;
        cooperMat.opacity = 1 - vanish * 0.72;
        (cooper.blob.material as THREE.MeshBasicMaterial).opacity = 0.28 * (1 - vanish * 0.75);
        cooper.card.mesh.position.y = vanish * 0.28 + Math.sin(f / 9) * 0.04;
        drawChar(cooper, f, vanish > 0.2 ? "waving" : "deadpan", false);

        bag.position.y = Math.sin(f / 8) * 0.05;
        beacon.scale.setScalar(0.85 + Math.abs(Math.sin(f / 6)) * 0.45);
        bShock.visible = s.pose === "shocked";
        bShock.position.y = 2.8 + Math.sin(f / 5) * 0.1;
        bGhost.visible = s.ratio >= 0.52;
        bGhost.position.y = 2.85 + Math.cos(f / 6) * 0.12;
        poofStars.forEach((st, idx) => {
          st.visible = vanish > 0.08;
          const a = f * 0.09 + idx * 2.1;
          // Orbit beside Cooper's torso/sides so face & sunglasses remain 100% clear
          st.position.set(1.8 + Math.cos(a) * 0.35, 0.95 + idx * 0.38 + Math.sin(f / 6 + idx) * 0.12, 1.45);
          st.material.rotation = f / 12 + idx;
        });
      },
    };
  }

  private zoneCabin(_i: number): Zone {
    const g = new THREE.Group();
    // Cabin floor & burgundy aisle carpet
    addMesh(g, box(14, 0.4, 14), "#cbd5e1", 0, -0.2, 0, 0);
    addMesh(g, box(2.4, 0.06, 12), "#991b1b", 0, 0.03, 0, 0.03);
    // Curved cream back bulkhead & side fuselage panels
    addMesh(g, box(14, 9, 0.6), "#f3ede2", 0, 4.5, -4.6, 0);
    addMesh(g, box(0.6, 9, 12), "#e7dfd1", -4.8, 4.5, 0, 0.04);
    addMesh(g, box(0.6, 9, 12), "#e7dfd1", 4.8, 4.5, 0, 0.04);
    // Cabin oval windows on back/side walls
    for (const wx of [-3.1, -1.3, 1.3, 3.1]) {
      addMesh(g, box(1.15, 1.5, 0.14), "#ffffff", wx, 3.2, -4.25, 0.05);
      addMesh(
        g,
        box(0.88, 1.2, 0.16),
        "#93c5fd",
        wx,
        3.2,
        -4.22,
        0.03,
        new THREE.MeshBasicMaterial({ color: 0x93c5fd })
      );
    }
    // Overhead luggage bins
    addMesh(g, box(3.2, 1.1, 2.2), "#ded6c5", -3.2, 4.7, -2.5, 0.05);
    addMesh(g, box(3.2, 1.1, 2.2), "#ded6c5", 3.2, 4.7, -2.5, 0.05);
    // Retro blue seats (behind characters, framing row 18E)
    for (const sz of [-1.4, -3.1]) {
      for (const sx of [-2.4, 2.4]) {
        addMesh(g, box(1.75, 0.55, 1.1), "#3b5284", sx, 0.65, sz, 0.05);
        addMesh(g, box(1.75, 1.45, 0.32), "#334773", sx, 1.45, sz - 0.38, 0.05);
        addMesh(g, box(1.9, 0.14, 0.8), "#d6d3d1", sx, 0.96, sz, 0.03);
      }
    }

    // Floating Ransom Note Slab
    const note = new THREE.Group();
    note.position.set(0, 2.42, 0.3);
    addMesh(note, box(1.45, 1.05, 0.08), "#ffffff", 0, 0, 0, 0.05);
    addMesh(note, box(1.45, 0.26, 0.1), "#ef4444", 0, 0.38, 0.01, 0.03);
    addMesh(note, box(1.0, 0.08, 0.1), "#241726", 0, 0.06, 0.02, 0.01);
    addMesh(note, box(0.85, 0.08, 0.1), "#475569", -0.05, -0.14, 0.02, 0.01);
    addMesh(note, box(0.7, 0.08, 0.1), "#475569", -0.12, -0.32, 0.02, 0.01);
    g.add(note);

    // Briefcase with red bomb sticks on cabin tray/pedestal
    const bombCase = new THREE.Group();
    bombCase.position.set(-0.05, 0.88, 0.45);
    addMesh(bombCase, cyl(0.52, 0.6, 0.88, 20), "#d6d3d1", 0, -0.44, 0, 0.04);
    addMesh(bombCase, box(1.25, 0.24, 0.88), "#1f2937", 0, 0.12, 0, 0.05);
    // 3 Red sticks + yellow wire
    for (const dx of [-0.24, 0, 0.24]) {
      const stick = addMesh(bombCase, cyl(0.08, 0.08, 0.52, 12), "#dc2626", dx, 0.28, 0.06, 0.03);
      stick.rotation.z = Math.PI / 2;
    }
    addMesh(bombCase, box(0.7, 0.08, 0.14), "#facc15", 0, 0.34, -0.16, 0.02);
    const bombLed = addMesh(
      bombCase,
      sph(0.065),
      "#ff2222",
      0.32,
      0.34,
      -0.16,
      0.01,
      new THREE.MeshStandardMaterial({ color: 0xff2222, emissive: 0xff2222, emissiveIntensity: 2.0 })
    );
    const lid = new THREE.Group();
    lid.position.set(0, 0.24, -0.42);
    addMesh(lid, box(1.25, 0.12, 0.88), "#111827", 0, 0.06, 0.42, 0.04);
    bombCase.add(lid);
    g.add(bombCase);

    // Ransom Cash & Orange Parachute Pack (rises at beat 2)
    const ransomLoot = new THREE.Group();
    ransomLoot.position.set(0.05, 2.0, 0.35);
    const cabinCash = new THREE.Group();
    cabinCash.position.set(-0.48, -0.2, 0);
    addMesh(cabinCash, box(0.75, 0.42, 0.45), "#22c55e", 0, 0.2, 0, 0.05);
    addMesh(cabinCash, box(0.75, 0.12, 0.47), "#fef08a", 0, 0.22, 0, 0.02);
    ransomLoot.add(cabinCash);
    this.queueOptionalGlb(cabinCash, "models/cash.glb", { maxSize: 0.95, inkWidth: 0.008 });
    addMesh(ransomLoot, box(0.72, 0.88, 0.48), "#f97316", 0.48, 0.1, 0, 0.05);
    addMesh(ransomLoot, box(0.76, 0.16, 0.52), "#fef3c7", 0.48, 0.26, 0, 0.03);
    g.add(ransomLoot);

    // Cast: D. B. Cooper & Flight Attendant
    const cooper = makeChar(g, -1.05, 1.05, {
      facing: 1,
      shirt: "#232530",
      pants: "#18181B",
      hat: "hair",
      hatColor: "#1F1D24",
      tie: "#18181B",
      sunglasses: true,
      seed: 5,
    });
    const attendant = makeChar(g, 1.05, 1.15, {
      facing: -1,
      shirt: "#0E7490",
      pants: "#0C4A6E",
      hat: "hair",
      hatColor: "#4A3426",
      seed: 4,
    });

    const bShock = createComicBubble("?!", "#EF4444", 0.85);
    bShock.position.set(1.05, 2.95, 1.15);
    g.add(bShock);

    return {
      group: g,
      chars: [cooper, attendant],
      anim: (s, f) => {
        const cooperPose: BeanPose = s.ratio < 0.42 ? "explaining" : s.ratio < 0.72 ? "deadpan" : "pointing";
        drawChar(cooper, f, cooperPose, s.isSpeaking && s.ratio < 0.44);

        const attShock = s.ratio >= 0.42;
        const attPose: BeanPose = attShock ? (s.ratio >= 0.74 ? "confused" : "shocked") : "thinking";
        drawChar(attendant, f, attPose, !attShock && Math.floor(f / 20) % 2 === 1);

        // Lid opens before beat 1
        const openK = Math.max(0, Math.min(1, (s.ratio - 0.34) / 0.12));
        lid.rotation.x = -openK * 1.45;
        const ledMat = bombLed.material as THREE.MeshStandardMaterial;
        ledMat.emissiveIntensity = 1.2 + Math.abs(Math.sin(f / 3.5)) * 1.4;
        note.position.y = 2.42 + Math.sin(f / 10) * 0.08;
        note.rotation.y = Math.sin(f / 18) * 0.15;

        const lootK = Math.max(0.01, Math.min(1, (s.ratio - 0.68) / 0.14));
        ransomLoot.visible = s.ratio >= 0.68;
        ransomLoot.scale.setScalar(lootK);
        ransomLoot.position.y = 1.95 + Math.sin(f / 8) * 0.1;

        bShock.visible = attShock;
        bShock.position.y = 2.95 + Math.sin(f / 5) * 0.12;
      },
    };
  }

  private zoneStormJump(_i: number): Zone {
    const g = new THREE.Group();
    // Pine forest terrain & rocky overlook
    addMesh(g, cyl(30, 30, 0.6, 64), "#2b4c42", 0, -0.3, 0, 0);
    // Foreground cliff ledge for Narrator
    addMesh(g, cyl(1.9, 2.3, 0.5, 14), "#64748b", -1.1, 0.0, 2.0, 0.06);

    // Rolling PNW hills
    for (let i = 0; i < 5; i++) {
      const h = new THREE.Mesh(sph(14 + i * 2), new THREE.MeshLambertMaterial({ color: i % 2 ? "#2d5a4c" : "#23473c" }));
      h.scale.y = 0.48;
      h.position.set(-28 + i * 14, -0.8, -22 - (i % 2) * 6);
      g.add(h);
    }

    // Pine trees
    const treeCoords: [number, number, number][] = [
      [-6.5, -5.5, 1.15],
      [-4.2, -8.5, 1.35],
      [-1.5, -6.5, 1.05],
      [1.8, -7.8, 1.3],
      [4.5, -5.0, 1.15],
      [6.8, -9.2, 1.4],
      [-8.5, -10.5, 1.4],
      [0.2, -11.5, 1.5],
      [3.4, -12.0, 1.35],
      [-3.0, -13.0, 1.45],
    ];
    treeCoords.forEach(([tx, tz, ts]) => this.pineSlots.push(pineTree(g, tx, 0, tz, ts)));

    // Glowing moon & storm clouds
    const moon = new THREE.Mesh(sph(3.2), new THREE.MeshBasicMaterial({ color: 0xfffbeb, fog: false }));
    moon.position.set(-4.8, 10.2, -42);
    g.add(moon);
    for (const [cx, cy, cz] of [[-5.5, 9.2, -16], [0.5, 10.2, -18], [5.8, 9.0, -15]]) {
      addMesh(g, sph(2.2), "#64748b", cx, cy, cz, 0.05);
      addMesh(g, sph(1.6), "#475569", cx + 1.8, cy - 0.3, cz, 0.05);
    }

    // Boeing 727 rear fuselage + lowered aft airstair in upper-left sky
    const tail = new THREE.Group();
    tail.position.set(-3.2, 5.8, -1.8);
    tail.rotation.z = 0.08;
    const rearFuse = addMesh(tail, cyl(1.2, 0.95, 5.4, 20), "#f8fafc", -1.4, 0, 0, 0.07);
    rearFuse.rotation.z = Math.PI / 2;
    addMesh(tail, box(4.6, 0.24, 2.46), "#dc2626", -1.5, -0.05, 0, 0.02);
    const tailFin = addMesh(tail, box(2.2, 2.9, 0.24), "#dc2626", -2.3, 1.8, 0, 0.07);
    tailFin.rotation.z = 0.28;
    addMesh(tail, box(1.4, 0.2, 4.0), "#f8fafc", -2.8, 3.1, 0, 0.06);
    // Lowered aft airstair
    const stair = addMesh(tail, box(0.75, 2.8, 0.16), "#94a3b8", 1.15, -1.4, 0, 0.05);
    stair.rotation.z = 0.58;
    g.add(tail);

    // Outlined 3D Parachute Canopy (swaps to public/models/parachute.glb if provided)
    const chute = new THREE.Group();
    addMesh(chute, new THREE.SphereGeometry(1.45, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.52), "#f97316", 0, 0, 0, 0.06);
    addMesh(chute, new THREE.SphereGeometry(1.47, 18, 10, 0, Math.PI * 0.5, 0, Math.PI * 0.5), "#fef3c7", 0, 0.02, 0, 0.04);
    for (const [sx, sz] of [[-1.05, 0.5], [1.05, 0.5], [-0.55, -0.8], [0.55, -0.8]]) {
      const line = addMesh(chute, cyl(0.025, 0.025, 2.1, 6), "#241726", sx * 0.52, -0.95, sz * 0.52, 0);
      line.rotation.z = sx * 0.44;
      line.rotation.x = -sz * 0.35;
    }
    g.add(chute);
    this.queueOptionalGlb(chute, "models/parachute.glb", { targetHeight: 2.8, yOffset: -1.45, inkWidth: 0.02 });

    // Diagonal rain streaks
    const rain: THREE.Mesh[] = [];
    const rainMat = new THREE.MeshBasicMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.7 });
    for (let i = 0; i < 20; i++) {
      const drop = new THREE.Mesh(box(0.045, 0.95, 0.045), rainMat);
      drop.rotation.z = -0.25;
      g.add(drop);
      rain.push(drop);
    }

    // Cast: Narrator on cliff + Parachuting Cooper
    const hero = makeChar(g, -1.1, 2.0, {
      facing: 1,
      shirt: "#E85D4A",
      hat: "hair",
      hatColor: "#4A3426",
      seed: 1,
    });
    hero.card.mesh.position.y = 0.25;
    hero.blob.position.y = 0.28;

    const cooper = makeChar(g, 1.0, 0.2, {
      facing: -1,
      shirt: "#232530",
      pants: "#18181B",
      hat: "hair",
      hatColor: "#1F1D24",
      tie: "#18181B",
      sunglasses: true,
      seed: 5,
    }, 2.1);
    cooper.blob.visible = false;

    const q1 = createComicBubble("?", "#F59E0B", 0.85);
    q1.position.set(1.4, 2.0, -1.2);
    const q2 = createComicBubble("?", "#F59E0B", 0.8);
    q2.position.set(-0.2, 2.4, -2.5);
    g.add(q1, q2);

    return {
      group: g,
      chars: [hero, cooper],
      anim: (s, f) => {
        drawChar(hero, f, s.pose, s.isSpeaking);
        // Cooper drops from airstair (-1.1, 2.75, -1.0) down toward (0.95, 0.95, 0.2)
        const fallT = Math.min(1, s.ratio * 1.05);
        const sway = Math.sin(f / 9) * 0.22;
        const cx = lerp(-1.0, 0.95, smoother(fallT)) + sway;
        const cy = lerp(2.75, 0.95, smoother(fallT)) + Math.sin(f / 7) * 0.06;
        const cz = lerp(-1.0, 0.2, smoother(fallT));
        cooper.card.mesh.position.set(cx, cy, cz);
        drawChar(cooper, f, fallT > 0.4 ? "deadpan" : "waving", false);

        // Parachute blooms around ratio 0.40, scaled to stay cleanly below top badge pill
        const openK = Math.max(0, Math.min(1, (s.ratio - 0.38) / 0.14));
        chute.visible = openK > 0.02;
        const cs = (0.2 + 0.8 * openK) * 0.72;
        chute.scale.set(cs, cs, cs);
        chute.position.set(cx, cy + 2.3, cz);
        chute.rotation.z = sway * 0.35;

        // Rain loop kept behind characters (z <= -1.6) so drops never cross Cooper's face
        rain.forEach((drop, i) => {
          const rt = (f * 0.045 + i / 20) % 1;
          drop.position.set(
            -5 + ((i * 2.3) % 10) - rt * 2.4,
            9.5 - rt * 10.5,
            -5.5 + (i % 4) * 1.1
          );
        });

        // Mystery bubbles in dark forest
        const showQ = s.ratio >= 0.68;
        q1.visible = showQ;
        q2.visible = showQ;
        q1.position.y = 2.0 + Math.sin(f / 6) * 0.14;
        q2.position.y = 2.4 + Math.cos(f / 7) * 0.14;
      },
    };
  }

  private zoneMystery(_i: number): Zone {
    const g = new THREE.Group();
    // Columbia Riverbank & distant hills
    addMesh(g, cyl(30, 30, 0.6, 64), "#e6c597", 0, -0.3, 0, 0);
    addMesh(g, box(60, 0.16, 12), "#5ba4cf", 0, 0.02, -10.5, 0);
    const hillCols = [0x8a6f8a, 0x9b7d93, 0x7d6483, 0xa88c9c];
    hillCols.forEach((c, i) => {
      const h = new THREE.Mesh(sph(15 + i * 2), new THREE.MeshLambertMaterial({ color: c }));
      h.scale.y = 0.48;
      h.position.set(-36 + i * 24, 0, -48 - (i % 2) * 7);
      g.add(h);
    });
    const sunDisc = new THREE.Mesh(sph(6.8), new THREE.MeshBasicMaterial({ color: 0xffe0b2, fog: false }));
    sunDisc.position.set(-6, 10, -75);
    g.add(sunDisc);

    this.pineSlots.push(pineTree(g, -6.2, 0, -4.5, 1.0));
    this.pineSlots.push(pineTree(g, 6.4, 0, -4.8, 1.05));

    // Tena Bar river rock + $5,800 weathered cash bundle (swaps to public/models/cash.glb)
    addMesh(g, cyl(1.05, 1.25, 0.72, 16), "#94a3b8", -2.1, 0.36, 0.2, 0.06);
    const cash = new THREE.Group();
    cash.position.set(-2.1, 0.85, 0.2);
    addMesh(cash, box(0.7, 0.24, 0.42), "#4ade80", 0, 0, 0, 0.04);
    addMesh(cash, box(0.65, 0.2, 0.38), "#86efac", 0.08, 0.22, -0.05, 0.04);
    addMesh(cash, box(0.72, 0.07, 0.44), "#fef08a", 0, 0.02, 0, 0.02);
    g.add(cash);
    this.queueOptionalGlb(cash, "models/cash.glb", { maxSize: 0.95, yOffset: -0.12, inkWidth: 0.008 });

    // FBI Case Board Easel (A-frame legs placed behind board at z = -0.22)
    const board = new THREE.Group();
    board.position.set(0.15, 0, -1.25);
    for (const lx of [-1.05, 1.05]) {
      const leg = addMesh(board, box(0.16, 3.6, 0.16), "#78350f", lx, 1.75, -0.22, 0.04);
      leg.rotation.z = lx > 0 ? 0.14 : -0.14;
    }
    addMesh(board, box(3.0, 2.2, 0.16), "#78350f", 0, 2.75, 0, 0.06);
    addMesh(board, box(2.75, 1.95, 0.18), "#d9a066", 0, 2.75, 0.02, 0.04);
    // Red FBI header & Cooper silhouette wanted card
    addMesh(board, box(2.35, 0.36, 0.2), "#ef4444", 0, 3.45, 0.05, 0.03);
    addMesh(board, box(0.95, 1.15, 0.2), "#ffffff", -0.65, 2.55, 0.06, 0.04);
    addMesh(board, sph(0.24), "#241726", -0.65, 2.78, 0.16, 0);
    addMesh(board, box(0.48, 0.12, 0.06), "#1e1b24", -0.65, 2.82, 0.38, 0);
    addMesh(board, box(0.56, 0.34, 0.08), "#241726", -0.65, 2.35, 0.16, 0);
    // Map card + red pins & strings
    addMesh(board, box(1.0, 0.95, 0.2), "#fef3c7", 0.65, 2.58, 0.06, 0.04);
    addMesh(board, sph(0.09), "#ef4444", -0.65, 3.05, 0.18, 0.02);
    addMesh(board, sph(0.09), "#ef4444", 0.65, 2.82, 0.18, 0.02);
    const yarn = addMesh(board, box(1.32, 0.05, 0.05), "#ef4444", 0, 2.93, 0.18, 0);
    yarn.rotation.z = -0.18;
    g.add(board);

    const bigQ = createComicBubble("?", "#F59E0B", 0.95);
    bigQ.position.set(0.15, 4.45, -1.1);
    const fbiQ = createComicBubble("...", "#10B981", 0.82);
    fbiQ.position.set(1.2, 3.15, 1.3);
    g.add(bigQ, fbiQ);

    const stars = [
      makeStar("#FDE047", 0.45),
      makeStar("#FFFFFF", 0.38),
      makeStar("#FDBA74", 0.42),
    ];
    stars.forEach((st) => g.add(st));

    // Cast: Narrator + Confused FBI Agent
    const hero = makeChar(g, -0.95, 2.15, {
      facing: 1,
      shirt: "#E85D4A",
      hat: "hair",
      hatColor: "#4A3426",
      seed: 1,
    });
    const fbi = makeChar(g, 1.2, 1.3, {
      facing: -1,
      shirt: "#1E3A5F",
      pants: "#172554",
      hat: "hair",
      hatColor: "#4B5563",
      tie: "#B91C1C",
      seed: 8,
    });

    return {
      group: g,
      chars: [hero, fbi],
      anim: (s, f) => {
        drawChar(hero, f, s.pose, s.isSpeaking);
        const fbiPose: BeanPose = Math.floor(f / 34) % 2 === 0 ? "confused" : "thinking";
        drawChar(fbi, f, fbiPose, false);

        cash.position.y = 0.88 + Math.sin(f / 9) * 0.06;
        bigQ.position.y = 4.45 + Math.sin(f / 7) * 0.12;
        fbiQ.position.y = 3.15 + Math.cos(f / 8) * 0.1;

        stars.forEach((st, i) => {
          const a = f * 0.06 + i * 2.1;
          st.position.set(-2.1 + Math.cos(a) * 0.42, 1.15 + i * 0.2 + Math.sin(f / 6 + i) * 0.1, 0.25);
          const k = 0.75 + Math.abs(Math.sin(f / 5 + i)) * 0.45;
          st.scale.set(k * 0.65, k * 0.65, 1);
          st.material.rotation = f / 18 + i;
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
    const lightning =
      zi === 2 && s.ratio >= 0.455 && s.ratio <= 0.49
        ? 1 + 0.9 * Math.sin(((s.ratio - 0.455) / 0.035) * Math.PI)
        : 1;
    this.hemi.color.set(look.hemiSky);
    this.hemi.groundColor.set(look.hemiGround);
    this.hemi.intensity = look.hemiI * 0.95 * lightning;
    this.sun.color.set(look.sun);
    this.sun.intensity = look.sunI * 1.65 * lightning;
    this.sun.position.set(zx + look.sunPos[0], look.sunPos[1], look.sunPos[2]);
    this.sun.target.position.set(zx, 0, 0);
    this.sun.target.updateMatrixWorld();

    this.rim.color.set(look.rim);
    this.rim.intensity = look.rimI * lightning;
    this.rim.position.set(zx + look.rimPos[0], look.rimPos[1], look.rimPos[2]);
    this.rim.target.position.set(zx, 1.2, 0.5);
    this.rim.target.updateMatrixWorld();

    // Fast-cut shot evaluation (continuous motion inside every cut, no static hold)
    const shots = SHOTS[zi];
    let shot = shots[shots.length - 1];
    for (const sh of shots) {
      if (s.ratio >= sh.t0 && s.ratio < sh.t1) {
        shot = sh;
        break;
      }
    }
    const rawU = Math.max(0, Math.min(1, (s.ratio - shot.t0) / Math.max(0.001, shot.t1 - shot.t0)));
    const k = shot.ease === "snap" ? snapEase(rawU) : shot.ease === "linear" ? rawU : smoother(rawU);
    const pos = [0, 1, 2].map((i) => lerp(shot.fromPos[i], shot.toPos[i], k));
    const tgt = [0, 1, 2].map((i) => lerp(shot.fromLook[i], shot.toLook[i], k));
    const creep = Math.min(0.06, 0.0008 * s.sceneFrame);
    const px = pos[0] + (tgt[0] - pos[0]) * creep;
    const py = pos[1] + (tgt[1] - pos[1]) * creep;
    const pz = pos[2] + (tgt[2] - pos[2]) * creep;
    this.camera.position.set(zx + px, py, pz);
    const roll = (lerp(shot.fromRoll, shot.toRoll, k) * Math.PI) / 180;
    this.camera.up.set(Math.sin(roll), Math.cos(roll), 0);
    this.camera.fov = lerp(shot.fromFov, shot.toFov, k);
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
