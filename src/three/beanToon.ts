import * as THREE from "three";

export type BeanPose =
  | "waving"
  | "shocked"
  | "explaining"
  | "confused"
  | "pointing"
  | "thinking"
  | "happy"
  | "deadpan";

export type BeanHat = "none" | "cap" | "hair" | "chef";

export interface BeanOpts {
  pose: BeanPose;
  frame: number;
  isSpeaking: boolean;
  facing: -1 | 1;
  shirt: string;
  pants?: string;
  skin?: string;
  hat?: BeanHat;
  hatColor?: string;
  tie?: string;
  sunglasses?: boolean;
  seed?: number;
}

export const CARD_W = 600;
export const CARD_H = 1000;
const INK = "#241726";

function shade(hex: string, k: number): string {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, Math.round(((n >> 16) & 255) * k));
  const g = Math.min(255, Math.round(((n >> 8) & 255) * k));
  const b = Math.min(255, Math.round((n & 255) * k));
  return `rgb(${r},${g},${b})`;
}

function rnd(seed: number, i: number): number {
  const x = Math.sin(seed * 127.1 + i * 311.7) * 43758.5453;
  return x - Math.floor(x);
}

/** Superellipse bean head contour (egg taper, crown/jaw exponents, side bulge). */
function headPath(
  cx: number,
  cy: number,
  w: number,
  facing: number,
  tilt: number
): [number, number][] {
  const h = w * 0.94;
  const egg = -0.12;
  const nTop = 1.75;
  const nBot = 2.3;
  const asym = 0.08;
  const pts: [number, number][] = [];
  const steps = 72;
  const cr = Math.cos(tilt);
  const sr = Math.sin(tilt);
  for (let i = 0; i < steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    const c = Math.cos(a);
    const s = Math.sin(a);
    const n = s < 0 ? nTop : nBot;
    let X = Math.sign(c) * Math.pow(Math.abs(c), 2 / n);
    const Y = Math.sign(s) * Math.pow(Math.abs(s), 2 / n);
    X *= (1 + egg * Y) * (1 + asym * facing * Math.sign(X));
    const x = (X * w) / 2;
    const y = (Y * h) / 2;
    pts.push([cx + x * cr - y * sr, cy + x * sr + y * cr]);
  }
  return pts;
}

function tracePath(ctx: CanvasRenderingContext2D, pts: [number, number][]) {
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  ctx.closePath();
}

/** Thick-thin plum outline: contour is stroked at several offsets so the bottom/shadow side is heavier. */
function inkOutline(
  ctx: CanvasRenderingContext2D,
  pts: [number, number][],
  base: number,
  shadowAngle = Math.PI * 0.36
) {
  ctx.strokeStyle = INK;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  const n = pts.length;
  for (let i = 0; i < n; i++) {
    const [x0, y0] = pts[i];
    const [x1, y1] = pts[(i + 1) % n];
    const mx = (x0 + x1) / 2;
    const my = (y0 + y1) / 2;
    let cx = 0;
    let cy = 0;
    for (const [px, py] of pts) {
      cx += px;
      cy += py;
    }
    cx /= n;
    cy /= n;
    const ang = Math.atan2(my - cy, mx - cx);
    const wk = 1 + 0.45 * Math.cos(ang - shadowAngle);
    ctx.lineWidth = base * wk * 1.15;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
  }
}

function drawBeanBody(
  ctx: CanvasRenderingContext2D,
  cx: number,
  top: number,
  bottom: number,
  w: number,
  color: string
) {
  const mid = top + (bottom - top) * 0.55;
  const grad = ctx.createLinearGradient(cx - w / 2, top, cx + w / 2, bottom);
  grad.addColorStop(0, color);
  grad.addColorStop(0.55, color);
  grad.addColorStop(1, shade(color, 0.62));
  ctx.beginPath();
  ctx.moveTo(cx - w * 0.36, top);
  ctx.bezierCurveTo(cx - w * 0.5, mid - 20, cx - w * 0.58, mid + 20, cx - w * 0.44, bottom - 10);
  ctx.quadraticCurveTo(cx, bottom + 24, cx + w * 0.44, bottom - 10);
  ctx.bezierCurveTo(cx + w * 0.58, mid + 20, cx + w * 0.5, mid - 20, cx + w * 0.36, top);
  ctx.closePath();
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.lineWidth = 8;
  ctx.strokeStyle = INK;
  ctx.lineJoin = "round";
  ctx.stroke();
}

function limb(
  ctx: CanvasRenderingContext2D,
  pts: [number, number][],
  lw = 11
) {
  ctx.strokeStyle = INK;
  ctx.lineWidth = lw;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  ctx.stroke();
}

function dot(ctx: CanvasRenderingContext2D, x: number, y: number, r = 10) {
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

export function drawBeanCharacter(
  canvas: HTMLCanvasElement,
  o: BeanOpts
): void {
  const ctx = canvas.getContext("2d")!;
  ctx.clearRect(0, 0, CARD_W, CARD_H);
  const f = o.frame;
  const fc = o.facing;
  const seed = o.seed ?? 1;
  const skin = o.skin ?? "#FCE6D4";
  const pants = o.pants ?? "#3B3A4F";

  const jump = o.pose === "happy" ? Math.abs(Math.sin(f / 5.5)) * 46 : 0;
  const bob = Math.sin(f / 8 + seed) * 4 + (o.isSpeaking ? Math.sin(f * 0.85) * 3 : 0);
  const oy = -jump + bob;

  const headW = 220;
  const headCx = 300 + fc * 4;
  const headCy = 335 + oy;
  const neckY = headCy + headW * 0.47;
  const torsoTop = neckY - 4;
  const torsoBottom = torsoTop + headW * 1.05 + 20;
  const hipY = torsoBottom - 10;
  const soleY = 955 - jump * 0.15;

  // ground contact shadow
  ctx.fillStyle = "rgba(36,23,38,0.22)";
  ctx.beginPath();
  ctx.ellipse(300, 962, 105 - jump * 0.5, 17 - jump * 0.1, 0, 0, Math.PI * 2);
  ctx.fill();

  // Legs (thin single strokes)
  const kneeBend = o.pose === "happy" ? Math.abs(Math.sin(f / 5.5)) * 22 : 0;
  limb(ctx, [[258, hipY], [246 - kneeBend, (hipY + soleY) / 2], [238, soleY - 6]]);
  limb(ctx, [[342, hipY], [354 + kneeBend, (hipY + soleY) / 2], [362, soleY - 6]]);
  limb(ctx, [[238, soleY - 6], [212 + fc * 6, soleY - 2]], 10);
  limb(ctx, [[362, soleY - 6], [388 + fc * 6, soleY - 2]], 10);

  // Bean torso
  drawBeanBody(ctx, 300, torsoTop, torsoBottom, 172, o.shirt);
  // Optional suit collar & tie
  if (o.tie) {
    ctx.fillStyle = "#FFFFFF";
    ctx.strokeStyle = INK;
    ctx.lineWidth = 5;
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(272, torsoTop + 2);
    ctx.lineTo(300, torsoTop + 44);
    ctx.lineTo(328, torsoTop + 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = o.tie;
    ctx.beginPath();
    ctx.moveTo(291, torsoTop + 14);
    ctx.lineTo(309, torsoTop + 14);
    ctx.lineTo(314, torsoTop + 132);
    ctx.lineTo(300, torsoTop + 154);
    ctx.lineTo(286, torsoTop + 132);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  // pants hint under torso
  ctx.fillStyle = pants;
  ctx.beginPath();
  ctx.ellipse(300, torsoBottom - 6, 70, 15, 0, 0, Math.PI * 2);
  ctx.fill();

  // Arms
  const shoulderL: [number, number] = [232, torsoTop + 36];
  const shoulderR: [number, number] = [368, torsoTop + 36];
  const sp = o.isSpeaking ? Math.sin(f / 3.6) * 22 : Math.sin(f / 9) * 6;
  const wave = Math.sin(f / 3) * 24;
  let armL: [number, number][] = [shoulderL, [190, torsoTop + 120], [172, torsoTop + 190]];
  let armR: [number, number][] = [shoulderR, [410, torsoTop + 120], [428, torsoTop + 190]];
  switch (o.pose) {
    case "waving":
      armL = [shoulderL, [196, torsoTop + 110], [236, torsoTop + 150]];
      armR = [shoulderR, [430, torsoTop + 20], [452 + wave, torsoTop - 90]];
      break;
    case "shocked":
      armL = [shoulderL, [182, torsoTop - 6], [236, headCy + 40]];
      armR = [shoulderR, [418, torsoTop - 6], [364, headCy + 40]];
      break;
    case "pointing":
      armL = [shoulderL, [198, torsoTop + 130], [184 + sp * 0.3, torsoTop + 200]];
      armR = [shoulderR, [450, torsoTop - 10], [506, torsoTop - 120 + Math.sin(f / 4.5) * 10]];
      break;
    case "explaining":
      armL = [shoulderL, [168, torsoTop + 92], [122, torsoTop + 80 + sp]];
      armR = [shoulderR, [432, torsoTop + 92], [478, torsoTop + 80 - sp]];
      break;
    case "confused":
      armL = [shoulderL, [190, torsoTop + 110], [160, torsoTop + 60]];
      armR = [shoulderR, [420, torsoTop - 4], [388 + Math.sin(f / 2.8) * 12, headCy - 60]];
      break;
    case "thinking":
      armL = [shoulderL, [200, torsoTop + 150], [262, torsoTop + 176]];
      armR = [shoulderR, [410, torsoTop + 120], [348, headCy + 78 + Math.sin(f / 6) * 4]];
      break;
    case "happy":
      armL = [shoulderL, [168, torsoTop - 10], [146, torsoTop - 100 - jump * 0.3]];
      armR = [shoulderR, [432, torsoTop - 10], [454, torsoTop - 100 - jump * 0.3]];
      break;
    default:
      break;
  }
  limb(ctx, armL);
  limb(ctx, armR);
  const hl = armL[armL.length - 1];
  const hr = armR[armR.length - 1];
  dot(ctx, hl[0], hl[1]);
  dot(ctx, hr[0], hr[1]);

  // Head
  const tiltBase =
    o.pose === "confused" ? 0.14 + Math.sin(f / 9) * 0.04 :
    o.pose === "thinking" ? -0.08 :
    o.pose === "shocked" ? Math.sin(f * 1.9) * 0.05 :
    (o.isSpeaking ? Math.sin(f * 0.7) * 0.05 : 0) + (rnd(seed, 3) - 0.5) * 0.07;
  const pts = headPath(headCx, headCy, headW, fc, tiltBase);
  tracePath(ctx, pts);
  ctx.fillStyle = skin;
  ctx.fill();

  // crescent shading on shadow side
  ctx.save();
  tracePath(ctx, pts);
  ctx.clip();
  ctx.fillStyle = "rgba(155,130,175,0.18)";
  ctx.beginPath();
  ctx.arc(headCx - fc * 34 - 18, headCy + 26, headW * 0.62, 0, Math.PI * 2);
  ctx.arc(headCx - fc * 6 + 14, headCy - 10, headW * 0.58, 0, Math.PI * 2, true);
  ctx.fill("evenodd");
  ctx.restore();

  // Hat / hair
  const hat = o.hat ?? "none";
  const hc = o.hatColor ?? "#4A3426";
  if (hat === "hair" || hat === "cap") {
    ctx.save();
    tracePath(ctx, pts);
    ctx.clip();
    ctx.fillStyle = hc;
    ctx.beginPath();
    ctx.rect(headCx - headW, headCy - headW, headW * 2, headW * 0.5 + (hat === "cap" ? 8 : 18));
    ctx.fill();
    ctx.restore();
    if (hat === "cap") {
      ctx.fillStyle = shade(hc, 0.8);
      ctx.beginPath();
      ctx.ellipse(headCx + fc * 36, headCy - headW * 0.3, 54, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 5;
      ctx.strokeStyle = INK;
      ctx.stroke();
    }
  }
  inkOutline(ctx, pts, 8);
  if (hat === "chef") {
    ctx.fillStyle = "#FFFFFF";
    ctx.strokeStyle = INK;
    ctx.lineWidth = 7;
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.rect(headCx - 66, headCy - headW * 0.5 - 22, 132, 36);
    ctx.fill();
    ctx.stroke();
    for (const [dx, r] of [[-50, 40], [0, 52], [50, 40]] as const) {
      ctx.beginPath();
      ctx.arc(headCx + dx, headCy - headW * 0.5 - 52, r * 0.62, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(headCx - 60, headCy - headW * 0.5 - 20, 120, 30);
  }

  // Face (features slide toward facing side)
  const fx = headCx + fc * headW * 0.08;
  const ex = headW * 0.13;
  const ey = headCy - headW * 0.04;
  const blinkPhase = (f + Math.floor(seed * 37)) % 92;
  const blink = blinkPhase >= 86 && blinkPhase <= 90;
  const mouthOpen = o.isSpeaking ? (Math.sin(f * 0.95) + 1) * 0.5 : 0;
  ctx.strokeStyle = INK;
  ctx.fillStyle = INK;
  ctx.lineCap = "round";

  const browLine = (x: number, y: number, dx: number, dy: number, w = 7) => {
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(x - dx, y + dy);
    ctx.lineTo(x + dx, y - dy);
    ctx.stroke();
  };

  if (o.pose === "shocked" && !blink) {
    for (const sx of [-1, 1]) {
      const x = fx + sx * headW * 0.11;
      ctx.fillStyle = "#FFFFFF";
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.ellipse(x, ey, 22, 26, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(x + Math.sin(f * 1.6 + sx) * 3, ey + 2, 7, 0, Math.PI * 2);
      ctx.fill();
    }
    browLine(fx - ex, ey - 48, 20, 7, 8);
    browLine(fx + ex, ey - 48, 20, -7, 8);
  } else if (o.pose === "happy" && !blink) {
    ctx.lineWidth = 9;
    for (const sx of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(fx + sx * ex, ey + 6, 17, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
    }
  } else {
    const lid = o.pose === "deadpan" || o.pose === "confused" || o.pose === "explaining";
    const gx = o.pose === "pointing" ? 3 : o.pose === "confused" ? -3 : 0;
    const gy = o.pose === "pointing" || o.pose === "thinking" ? -5 : 0;
    for (const sx of [-1, 1]) {
      const x = fx + sx * ex + gx;
      if (blink) {
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.moveTo(x - 12, ey + 4);
        ctx.lineTo(x + 12, ey + 4);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.ellipse(x, ey + gy, 11, lid ? 8 : 14, 0, 0, Math.PI * 2);
        ctx.fill();
        if (lid) {
          ctx.lineWidth = 7;
          ctx.beginPath();
          ctx.moveTo(x - 17, ey - 6);
          ctx.lineTo(x + 17, ey - 6);
          ctx.stroke();
        }
      }
    }
    if (o.pose === "confused") {
      browLine(fx - ex, ey - 34, 18, 6, 7);
      browLine(fx + ex, ey - 28, 18, -2, 7);
    } else if (o.pose === "thinking") {
      browLine(fx - ex, ey - 30, 17, 0, 7);
      browLine(fx + ex, ey - 36, 17, -7, 7);
    } else {
      browLine(fx - ex, ey - 32, 16, 3, 7);
      browLine(fx + ex, ey - 32, 16, -3, 7);
    }
  }

  // Optional iconic dark wrap-around sunglasses
  if (o.sunglasses) {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 6;
    ctx.lineJoin = "round";
    const gw = 40;
    const gh = 26;
    for (const sx of [-1, 1]) {
      const gx = fx + sx * (ex + 2);
      ctx.fillStyle = "#1E1B24";
      ctx.beginPath();
      ctx.roundRect(gx - gw / 2, ey - gh / 2, gw, gh, 9);
      ctx.fill();
      ctx.stroke();
    }
    ctx.strokeStyle = "#383447";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(fx - (ex + 2) + gw / 2 - 2, ey - 4);
    ctx.lineTo(fx + (ex + 2) - gw / 2 + 2, ey - 4);
    ctx.stroke();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(fx - (ex + 2) + gw / 2, ey - 2);
    ctx.lineTo(fx + (ex + 2) - gw / 2, ey - 2);
    ctx.stroke();
  }

  // Mouth
  const my = headCy + headW * 0.27;
  const mx = fx + fc * headW * 0.06;
  if (o.pose === "shocked") {
    ctx.beginPath();
    ctx.ellipse(mx, my + 6, 17, 20 + mouthOpen * 8, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (o.pose === "happy" || o.pose === "waving") {
    if (o.isSpeaking) {
      ctx.beginPath();
      ctx.moveTo(mx - 28, my - 4);
      ctx.quadraticCurveTo(mx, my + 26 + mouthOpen * 20, mx + 28, my - 4);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(mx - 28, my - 4);
      ctx.quadraticCurveTo(mx, my + 28, mx + 28, my - 4);
      ctx.stroke();
    }
  } else if (o.pose === "confused") {
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(mx - 24, my + 4);
    ctx.quadraticCurveTo(mx - 10, my - 8, mx, my + 4);
    ctx.quadraticCurveTo(mx + 12, my + 14, mx + 26, my);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.ellipse(mx, my, o.isSpeaking ? 15 : 17, o.isSpeaking ? 5 + mouthOpen * 12 : 3.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Sweat drop for shocked
  if (o.pose === "shocked") {
    const t = (f % 24) / 24;
    const sy = headCy - 40 + t * 70;
    ctx.globalAlpha = 1 - t * 0.7;
    ctx.fillStyle = "#38BDF8";
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    const sx = headCx - fc * headW * 0.58;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.bezierCurveTo(sx - 14, sy + 22, sx - 14, sy + 34, sx, sy + 34);
    ctx.bezierCurveTo(sx + 14, sy + 34, sx + 14, sy + 22, sx, sy);
    ctx.fill();
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
}

export interface BeanCard {
  mesh: THREE.Mesh;
  update: (opts: BeanOpts) => void;
  dispose: () => void;
}

/** Camera-facing billboard card (world height `height` meters). Lit by scene light, no emissive. */
export function createBeanCard(height: number, initial: BeanOpts): BeanCard {
  const canvas = document.createElement("canvas");
  canvas.width = CARD_W;
  canvas.height = CARD_H;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    alphaTest: 0.04,
    side: THREE.DoubleSide,
    toneMapped: false,
  });
  const geo = new THREE.PlaneGeometry((height * CARD_W) / CARD_H, height);
  geo.translate(0, height / 2, 0);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = 5;
  const update = (opts: BeanOpts) => {
    drawBeanCharacter(canvas, opts);
    tex.needsUpdate = true;
  };
  update(initial);
  return {
    mesh,
    update,
    dispose: () => {
      tex.dispose();
      mat.dispose();
      geo.dispose();
    },
  };
}

export type BubbleKind = "?" | "?!" | "..." | "!";

/** Flat 2D cartoon comic bubble sprite for placing inside the 3D scene. */
export function createComicBubble(kind: BubbleKind, accent: string, size = 1.2): THREE.Sprite {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#FFFFFF";
  ctx.strokeStyle = INK;
  ctx.lineWidth = 10;
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.roundRect(24, 30, 208, 150, 52);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(86, 176);
  ctx.lineTo(70, 236);
  ctx.lineTo(130, 178);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = accent;
  ctx.font = "900 110px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(kind, 128, 108);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, toneMapped: false });
  const sp = new THREE.Sprite(mat);
  sp.scale.set(size, size, 1);
  return sp;
}
