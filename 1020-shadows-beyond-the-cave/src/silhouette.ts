import * as THREE from 'three';

const MASK_SIZE = 64;
const DECAL_SIZE = 512;

export interface ExtractedMeshData {
  /** Flat array of local-space triangle vertices [x0,y0,z0, x1,y1,z1, x2,y2,z2, ...] */
  triangles: Float32Array;
  triCount: number;
}

/**
 * Extracts world/local triangle coordinates from a loaded GLTF scene (assumed centered at origin).
 */
export function extractTriangles(root: THREE.Object3D): ExtractedMeshData {
  root.updateMatrixWorld(true);
  const invRoot = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const v = new THREE.Vector3();
  const out: number[] = [];

  root.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    const geom = obj.geometry as THREE.BufferGeometry;
    const pos = geom.getAttribute('position');
    if (!pos) return;
    const localMat = new THREE.Matrix4().multiplyMatrices(invRoot, obj.matrixWorld);
    const index = geom.getIndex();

    if (index) {
      for (let i = 0; i < index.count; i += 3) {
        for (let k = 0; k < 3; k++) {
          v.fromBufferAttribute(pos, index.getX(i + k)).applyMatrix4(localMat);
          out.push(v.x, v.y, v.z);
        }
      }
    } else {
      for (let i = 0; i < pos.count; i += 3) {
        for (let k = 0; k < 3; k++) {
          v.fromBufferAttribute(pos, i + k).applyMatrix4(localMat);
          out.push(v.x, v.y, v.z);
        }
      }
    }
  });

  return {
    triangles: new Float32Array(out),
    triCount: Math.floor(out.length / 9),
  };
}

export interface ProjectionParams {
  lightPos: THREE.Vector3;
  objectPos: THREE.Vector3;
  wallZ: number;
  wallCenterY: number;
  wallHalfWidth: number;
  wallHalfHeight: number;
}

/**
 * Real-time 3D-to-2D silhouette projection & IoU matcher.
 * Projects a rotated 3D mesh from `lightPos` onto the plane `z = wallZ`
 * and compares its binary mask against the target silhouette mask.
 */
export class SilhouetteMatcher {
  private maskCanvas: HTMLCanvasElement;
  private maskCtx: CanvasRenderingContext2D;
  private decalCanvas: HTMLCanvasElement;
  private decalCtx: CanvasRenderingContext2D;
  public decalTexture: THREE.CanvasTexture;

  private targetMask: Uint8Array = new Uint8Array(MASK_SIZE * MASK_SIZE);
  private targetPixels = 0;

  private tmpMat = new THREE.Matrix4();
  private tmpScale = new THREE.Vector3();
  private tmpV = new THREE.Vector3();

  constructor() {
    this.maskCanvas = document.createElement('canvas');
    this.maskCanvas.width = MASK_SIZE;
    this.maskCanvas.height = MASK_SIZE;
    this.maskCtx = this.maskCanvas.getContext('2d', { willReadFrequently: true })!;

    this.decalCanvas = document.createElement('canvas');
    this.decalCanvas.width = DECAL_SIZE;
    this.decalCanvas.height = DECAL_SIZE;
    this.decalCtx = this.decalCanvas.getContext('2d')!;

    this.decalTexture = new THREE.CanvasTexture(this.decalCanvas);
    this.decalTexture.colorSpace = THREE.SRGBColorSpace;
  }

  private renderProjectedMask(
    meshData: ExtractedMeshData,
    quat: THREE.Quaternion,
    scale: number,
    params: ProjectionParams,
    ctx: CanvasRenderingContext2D,
    size: number,
    fillStyle: string
  ): void {
    ctx.clearRect(0, 0, size, size);
    ctx.fillStyle = fillStyle;

    this.tmpScale.set(scale, scale, scale);
    this.tmpMat.compose(params.objectPos, quat, this.tmpScale);

    const lx = params.lightPos.x;
    const ly = params.lightPos.y;
    const lz = params.lightPos.z;
    const wz = params.wallZ;
    const wcy = params.wallCenterY;
    const hw = params.wallHalfWidth;
    const hh = params.wallHalfHeight;

    const tris = meshData.triangles;
    const count = meshData.triCount;
    const e = this.tmpMat.elements;

    ctx.beginPath();
    for (let i = 0; i < count; i++) {
      const base = i * 9;
      let sx0 = 0, sy0 = 0, sx1 = 0, sy1 = 0, sx2 = 0, sy2 = 0;
      let valid = true;

      for (let k = 0; k < 3; k++) {
        const vx = tris[base + k * 3];
        const vy = tris[base + k * 3 + 1];
        const vz = tris[base + k * 3 + 2];

        const wx = e[0] * vx + e[4] * vy + e[8] * vz + e[12];
        const wy = e[1] * vx + e[5] * vy + e[9] * vz + e[13];
        const wzp = e[2] * vx + e[6] * vy + e[10] * vz + e[14];

        const dz = wzp - lz;
        if (Math.abs(dz) < 0.05) {
          valid = false;
          break;
        }
        const t = (wz - lz) / dz;
        const px = lx + (wx - lx) * t;
        const py = ly + (wy - ly) * t;

        // Map world (px, py) onto canvas [0..size]
        const u = (px / hw) * 0.5 + 0.5;
        const v = 0.5 - ((py - wcy) / hh) * 0.5;
        const cx = u * size;
        const cy = v * size;

        if (k === 0) { sx0 = cx; sy0 = cy; }
        else if (k === 1) { sx1 = cx; sy1 = cy; }
        else { sx2 = cx; sy2 = cy; }
      }

      if (!valid) continue;
      // Enforce consistent positive 2D winding so front and back faces of closed 3D meshes never cancel out
      const cross = (sx1 - sx0) * (sy2 - sy0) - (sy1 - sy0) * (sx2 - sx0);
      if (Math.abs(cross) < 0.01) continue;
      ctx.moveTo(sx0, sy0);
      if (cross > 0) {
        ctx.lineTo(sx1, sy1);
        ctx.lineTo(sx2, sy2);
      } else {
        ctx.lineTo(sx2, sy2);
        ctx.lineTo(sx1, sy1);
      }
      ctx.closePath();
    }
    ctx.fill();
  }

  /**
   * Computes and stores the target mask and renders the stylized glowing target outline onto `decalTexture`.
   */
  public setTarget(
    meshData: ExtractedMeshData,
    targetQuat: THREE.Quaternion,
    scale: number,
    params: ProjectionParams,
    isSunlight: boolean
  ): void {
    // 1. Render 64x64 binary mask for fast IoU
    this.renderProjectedMask(meshData, targetQuat, scale, params, this.maskCtx, MASK_SIZE, '#ffffff');
    const img = this.maskCtx.getImageData(0, 0, MASK_SIZE, MASK_SIZE).data;
    let count = 0;
    for (let i = 0; i < MASK_SIZE * MASK_SIZE; i++) {
      const filled = img[i * 4 + 3] > 100 ? 1 : 0;
      this.targetMask[i] = filled;
      count += filled;
    }
    this.targetPixels = Math.max(1, count);

    // 2. Render crisp stylized 512x512 target silhouette decal on the wall
    this.renderTargetDecal(meshData, targetQuat, scale, params, isSunlight, 0);
  }

  public renderTargetDecal(
    meshData: ExtractedMeshData,
    targetQuat: THREE.Quaternion,
    scale: number,
    params: ProjectionParams,
    isSunlight: boolean,
    alignment: number
  ): void {
    const ctx = this.decalCtx;
    ctx.clearRect(0, 0, DECAL_SIZE, DECAL_SIZE);

    // Draw filled silhouette into an offscreen scratch or directly with edge detection
    const off = document.createElement('canvas');
    off.width = DECAL_SIZE;
    off.height = DECAL_SIZE;
    const octx = off.getContext('2d')!;
    this.renderProjectedMask(meshData, targetQuat, scale, params, octx, DECAL_SIZE, '#ffffff');

    // Subtle interior tint
    ctx.save();
    ctx.globalAlpha = isSunlight ? 0.14 : 0.12;
    ctx.drawImage(off, 0, 0);
    ctx.globalCompositeOperation = 'source-in';
    ctx.fillStyle = alignment >= 0.85 ? '#6ee7b7' : (isSunlight ? '#2563eb' : '#f59e0b');
    ctx.fillRect(0, 0, DECAL_SIZE, DECAL_SIZE);
    ctx.restore();

    // Glowing outline via 8-direction offset dilation minus interior
    const outlineCanvas = document.createElement('canvas');
    outlineCanvas.width = DECAL_SIZE;
    outlineCanvas.height = DECAL_SIZE;
    const lctx = outlineCanvas.getContext('2d')!;
    const r = 5;
    for (let a = 0; a < 8; a++) {
      const ang = (a / 8) * Math.PI * 2;
      lctx.drawImage(off, Math.cos(ang) * r, Math.sin(ang) * r);
    }
    lctx.globalCompositeOperation = 'destination-out';
    lctx.drawImage(off, 0, 0);
    lctx.globalCompositeOperation = 'source-in';
    const strokeColor =
      alignment >= 0.85
        ? (isSunlight ? '#059669' : '#86efac')
        : isSunlight
          ? '#1d4ed8'
          : '#ffcf70';
    lctx.fillStyle = strokeColor;
    lctx.fillRect(0, 0, DECAL_SIZE, DECAL_SIZE);

    // Glow pass + crisp outline pass
    ctx.save();
    ctx.shadowColor = strokeColor;
    ctx.shadowBlur = isSunlight ? 8 : 14;
    ctx.drawImage(outlineCanvas, 0, 0);
    ctx.shadowBlur = 0;
    ctx.drawImage(outlineCanvas, 0, 0);
    ctx.restore();

    // Subtle framing reticle corners around the projection area
    ctx.save();
    ctx.strokeStyle = isSunlight ? 'rgba(29, 78, 216, 0.45)' : 'rgba(255, 207, 112, 0.35)';
    ctx.lineWidth = 3;
    const m = 28;
    const len = 32;
    const corners = [
      [m, m, 1, 1],
      [DECAL_SIZE - m, m, -1, 1],
      [m, DECAL_SIZE - m, 1, -1],
      [DECAL_SIZE - m, DECAL_SIZE - m, -1, -1],
    ];
    for (const [cx, cy, dx, dy] of corners) {
      ctx.beginPath();
      ctx.moveTo(cx + dx * len, cy);
      ctx.lineTo(cx, cy);
      ctx.lineTo(cx, cy + dy * len);
      ctx.stroke();
    }
    ctx.restore();

    this.decalTexture.needsUpdate = true;
  }

  /**
   * Computes current 2D silhouette match score in [0..1] using Intersection over Union (IoU).
   */
  public computeAlignment(
    meshData: ExtractedMeshData,
    currentQuat: THREE.Quaternion,
    scale: number,
    params: ProjectionParams
  ): number {
    this.renderProjectedMask(meshData, currentQuat, scale, params, this.maskCtx, MASK_SIZE, '#ffffff');
    const img = this.maskCtx.getImageData(0, 0, MASK_SIZE, MASK_SIZE).data;

    let intersection = 0;
    let union = 0;
    const total = MASK_SIZE * MASK_SIZE;
    for (let i = 0; i < total; i++) {
      const cur = img[i * 4 + 3] > 100 ? 1 : 0;
      const tgt = this.targetMask[i];
      if (cur | tgt) {
        union++;
        if (cur & tgt) intersection++;
      }
    }

    if (union === 0 || this.targetPixels === 0) return 0;
    return intersection / union;
  }

  public dispose(): void {
    this.decalTexture.dispose();
  }
}
