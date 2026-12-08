import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { staticFile } from "remotion";

const INK_MAT = new THREE.MeshBasicMaterial({ color: 0x1a1423, side: THREE.BackSide });
const GLB_MAGIC = 0x46546c67; // "glTF" little-endian

export interface ToonModelOpts {
  targetHeight?: number;
  maxSize?: number;
  inkWidth?: number;
  rotY?: number;
  yOffset?: number;
}

/**
 * Load an optional `.glb` asset from `public/`, normalize its size & pivot,
 * enable shadows, and wrap meshes with a dark toon outline. Returns `null`
 * safely when the file is absent so callers can keep procedural fallbacks.
 */
export async function loadToonModel(
  relPath: string,
  opts: ToonModelOpts = {}
): Promise<THREE.Group | null> {
  try {
    const res = await fetch(staticFile(relPath));
    if (!res.ok) return null;
    const buf = await res.arrayBuffer();
    if (buf.byteLength < 12) return null;
    const magic = new DataView(buf).getUint32(0, true);
    if (magic !== GLB_MAGIC) return null;

    const loader = new GLTFLoader();
    const gltf = await loader.parseAsync(buf, "");
    const model = gltf.scene;

    const inkWidth = opts.inkWidth ?? 0.04;

    const rawBox = new THREE.Box3().setFromObject(model);
    const rawSize = new THREE.Vector3();
    rawBox.getSize(rawSize);
    const scale =
      opts.maxSize !== undefined
        ? opts.maxSize / Math.max(rawSize.x, rawSize.y, rawSize.z, 0.001)
        : (opts.targetHeight ?? 2.0) / Math.max(rawSize.y, 0.001);
    model.scale.multiplyScalar(scale);
    model.updateMatrixWorld(true);

    const normBox = new THREE.Box3().setFromObject(model);
    const center = new THREE.Vector3();
    normBox.getCenter(center);
    model.position.x -= center.x;
    model.position.z -= center.z;
    model.position.y -= normBox.min.y;

    const meshes: THREE.Mesh[] = [];
    model.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        meshes.push(obj as THREE.Mesh);
      }
    });

    for (const m of meshes) {
      m.castShadow = true;
      m.receiveShadow = true;
      if (inkWidth > 0 && m.geometry) {
        m.geometry.computeBoundingBox();
        const s = new THREE.Vector3();
        m.geometry.boundingBox?.getSize(s);
        if (s.lengthSq() > 0) {
          const localInk = inkWidth / Math.max(scale, 0.01);
          const k = (v: number) => Math.min(1.25, 1 + (2 * localInk) / Math.max(v, 0.01));
          const outline = new THREE.Mesh(m.geometry, INK_MAT);
          outline.scale.set(k(s.x), k(s.y), k(s.z));
          m.add(outline);
        }
      }
    }

    const root = new THREE.Group();
    root.add(model);
    if (opts.rotY !== undefined) root.rotation.y = opts.rotY;
    if (opts.yOffset !== undefined) root.position.y = opts.yOffset;
    return root;
  } catch {
    return null;
  }
}
