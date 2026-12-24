import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { extractTriangles, SilhouetteMatcher, type ExtractedMeshData, type ProjectionParams } from './silhouette';
import type { PuzzleStep, WorldStage } from './types';
import { warmupShaders } from './shaderWarmup';

const OBJECT_POS = new THREE.Vector3(0, 1.85, 0.35);
const LIGHT_POS = new THREE.Vector3(0, 1.72, 3.65);
const WALL_Z = -3.15;
const WALL_CENTER_Y = 2.05;
const WALL_HALF_W = 2.55;
const WALL_HALF_H = 2.55;

export interface LoadedModelEntry {
  scene: THREE.Group;
  meshData: ExtractedMeshData;
}

export class CaveWorld {
  public renderer: THREE.WebGLRenderer;
  public scene: THREE.Scene;
  public camera: THREE.PerspectiveCamera;
  public matcher: SilhouetteMatcher;

  // Constant light rig (never toggled visible during gameplay to prevent shader recompiles)
  private hemiLight: THREE.HemisphereLight;
  private shadowSpot: THREE.SpotLight;
  private firePoint: THREE.PointLight;
  private rimLight: THREE.DirectionalLight;

  // Environment meshes
  private caveGroup: THREE.Group;
  private sunlightGroup: THREE.Group;
  private shadowWallMat: THREE.MeshStandardMaterial;
  private caveRockTex!: THREE.Texture;
  private sunlitMarbleTex!: THREE.Texture;
  private decalMesh: THREE.Mesh;

  // Sculpture stage
  private sculpturePivot: THREE.Group;
  private glintGroup: THREE.Group;
  private glintMeshes: THREE.Mesh[] = [];
  private glintMat: THREE.MeshStandardMaterial;

  // Fire & ember particles (InstancedMesh)
  private emberMesh: THREE.InstancedMesh;
  private emberData: Array<{ x: number; y: number; z: number; vy: number; phase: number; scale: number }> = [];
  private flameCore: THREE.Mesh;
  private flameCoreMat: THREE.MeshBasicMaterial;

  // Model cache
  private models = new Map<string, LoadedModelEntry>();
  private activeModelEntry: LoadedModelEntry | null = null;
  private activeScale = 1;
  private targetQuat = new THREE.Quaternion();
  private currentQuat = new THREE.Quaternion();
  private desiredQuat = new THREE.Quaternion();
  private lastDecalHighlight = false;

  // Environment blend state: 0 = Cave chiaroscuro, 1 = Vibrant Sunlight
  private sunlightBlend = 0;
  private targetSunlightBlend = 0;
  private time = 0;
  private hintBoostTimer = 0;
  private solveCelebrateTimer = 0;

  private readonly caveBg = new THREE.Color(0x160d08);
  private readonly sunBg = new THREE.Color(0x7cc4f5);
  private readonly caveFogColor = new THREE.Color(0x1a0f09);
  private readonly sunFogColor = new THREE.Color(0xc7e6ff);
  private readonly tmpColor = new THREE.Color();
  private readonly tmpMat4 = new THREE.Matrix4();
  private readonly tmpPos = new THREE.Vector3();
  private readonly tmpScale = new THREE.Vector3();
  private readonly tmpQuat = new THREE.Quaternion();

  public readonly projectionParams: ProjectionParams = {
    lightPos: LIGHT_POS,
    objectPos: OBJECT_POS,
    wallZ: WALL_Z,
    wallCenterY: WALL_CENTER_Y,
    wallHalfWidth: WALL_HALF_W,
    wallHalfHeight: WALL_HALF_H,
  };

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;

    this.scene = new THREE.Scene();
    this.scene.background = this.caveBg.clone();
    this.scene.fog = new THREE.FogExp2(this.caveFogColor.getHex(), 0.045);

    this.camera = new THREE.PerspectiveCamera(48, window.innerWidth / Math.max(1, window.innerHeight), 0.1, 80);
    this.camera.position.set(0, 2.25, 4.95);
    this.camera.lookAt(0, 1.92, -1.6);

    this.matcher = new SilhouetteMatcher();

    // 1. Constant Light Rig (generous chiaroscuro fill >= 0.95 so dark cave stays legible!)
    this.hemiLight = new THREE.HemisphereLight(0xffcb8c, 0x3b2416, 1.05);
    this.scene.add(this.hemiLight);

    // Primary shadow-casting projection light (firelight in cave -> golden sunbeam in sunlight)
    this.shadowSpot = new THREE.SpotLight(0xffa448, 82, 24, Math.PI * 0.28, 0.35, 1.4);
    this.shadowSpot.position.copy(LIGHT_POS);
    this.shadowSpot.target.position.set(0, WALL_CENTER_Y, WALL_Z);
    this.shadowSpot.castShadow = true;
    this.shadowSpot.shadow.mapSize.set(1024, 1024);
    this.shadowSpot.shadow.camera.near = 1.0;
    this.shadowSpot.shadow.camera.far = 14.0;
    this.shadowSpot.shadow.bias = -0.0005;
    this.scene.add(this.shadowSpot);
    this.scene.add(this.shadowSpot.target);

    // Local flickering brazier glow
    this.firePoint = new THREE.PointLight(0xff7b29, 14, 10, 1.6);
    this.firePoint.position.set(0, 1.32, 3.15);
    this.scene.add(this.firePoint);

    // Rim / Sunlight fill directional light
    this.rimLight = new THREE.DirectionalLight(0xffe6b3, 1.2);
    this.rimLight.position.set(4.5, 6.5, 4.0);
    this.scene.add(this.rimLight);

    // 2. Shadow Wall & Target Silhouette Decal
    this.shadowWallMat = new THREE.MeshStandardMaterial({
      color: 0xd9bfa0,
      roughness: 0.88,
      metalness: 0.04,
    });
    const shadowWall = new THREE.Mesh(new THREE.PlaneGeometry(11, 7.2), this.shadowWallMat);
    shadowWall.position.set(0, 2.3, WALL_Z);
    shadowWall.receiveShadow = true;
    this.scene.add(shadowWall);

    const decalMat = new THREE.MeshBasicMaterial({
      map: this.matcher.decalTexture,
      transparent: true,
      depthWrite: false,
      opacity: 0.94,
    });
    this.decalMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(WALL_HALF_W * 2, WALL_HALF_H * 2),
      decalMat
    );
    this.decalMesh.position.set(0, WALL_CENTER_Y, WALL_Z + 0.025);
    this.scene.add(this.decalMesh);

    // 3. Cave Enclosure Group
    this.caveGroup = new THREE.Group();
    this.scene.add(this.caveGroup);

    // 4. Sunlight Observatory Group (starts subtle/retracted, revealed in Stage 3)
    this.sunlightGroup = new THREE.Group();
    this.sunlightGroup.visible = false;
    this.scene.add(this.sunlightGroup);

    // 5. Sculpture Pivot & Subtle Glint Markers
    this.sculpturePivot = new THREE.Group();
    this.sculpturePivot.position.copy(OBJECT_POS);
    this.scene.add(this.sculpturePivot);

    this.glintGroup = new THREE.Group();
    this.sculpturePivot.add(this.glintGroup);

    this.glintMat = new THREE.MeshStandardMaterial({
      color: 0xfff3c4,
      emissive: 0xffb703,
      emissiveIntensity: 2.0,
      roughness: 0.2,
      metalness: 0.2,
      transparent: true,
      opacity: 0.92,
    });
    const glintGeo = new THREE.OctahedronGeometry(0.065, 0);
    for (let i = 0; i < 4; i++) {
      const m = new THREE.Mesh(glintGeo, this.glintMat);
      m.castShadow = false;
      this.glintGroup.add(m);
      this.glintMeshes.push(m);
    }

    // 6. Brazier Flame & Rising Embers
    this.flameCoreMat = new THREE.MeshBasicMaterial({
      color: 0xffb347,
      transparent: true,
      opacity: 0.85,
    });
    this.flameCore = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.56, 8), this.flameCoreMat);
    this.flameCore.position.set(0, 1.05, 3.1);
    this.caveGroup.add(this.flameCore);

    const emberGeo = new THREE.OctahedronGeometry(0.032, 0);
    const emberMat = new THREE.MeshBasicMaterial({ color: 0xffb74d });
    this.emberMesh = new THREE.InstancedMesh(emberGeo, emberMat, 28);
    for (let i = 0; i < 28; i++) {
      this.emberData.push({
        x: (Math.random() - 0.5) * 0.75,
        y: 0.95 + Math.random() * 2.2,
        z: 3.1 + (Math.random() - 0.5) * 0.55,
        vy: 0.35 + Math.random() * 0.45,
        phase: Math.random() * Math.PI * 2,
        scale: 0.5 + Math.random() * 0.9,
      });
    }
    this.caveGroup.add(this.emberMesh);

    this.handleResize();
  }

  public async loadAssets(modelPaths: string[]): Promise<void> {
    const texLoader = new THREE.TextureLoader();
    const loadTex = (url: string, repeatX: number, repeatY: number): Promise<THREE.Texture> =>
      new Promise((resolve, reject) => {
        texLoader.load(
          url,
          (t) => {
            t.colorSpace = THREE.SRGBColorSpace;
            t.wrapS = THREE.RepeatWrapping;
            t.wrapT = THREE.RepeatWrapping;
            t.repeat.set(repeatX, repeatY);
            resolve(t);
          },
          undefined,
          reject
        );
      });

    const [caveTex, marbleTex] = await Promise.all([
      loadTex('assets/textures/cave_rock.png', 2.4, 1.6),
      loadTex('assets/textures/sunlit_marble.png', 2.4, 1.6),
    ]);
    this.caveRockTex = caveTex;
    this.sunlitMarbleTex = marbleTex;
    this.shadowWallMat.map = this.caveRockTex;
    this.shadowWallMat.needsUpdate = true;

    this.buildEnvironments();

    // Load GLB models in parallel
    const gltfLoader = new GLTFLoader();
    const loadGlb = (url: string): Promise<THREE.Group> =>
      new Promise((resolve, reject) => {
        gltfLoader.load(url, (gltf) => resolve(gltf.scene), undefined, reject);
      });

    const uniquePaths = Array.from(new Set(['assets/models/cave_pedestal.glb', ...modelPaths]));
    const loaded = await Promise.all(uniquePaths.map((p) => loadGlb(p).then((scene) => ({ p, scene }))));

    const deferredForWarmup: THREE.Object3D[] = [];
    for (const { p, scene } of loaded) {
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.castShadow = true;
          obj.receiveShadow = true;
        }
      });

      if (p === 'assets/models/cave_pedestal.glb') {
        scene.position.set(0, 0, 3.1);
        scene.scale.setScalar(0.88);
        this.caveGroup.add(scene);
      } else {
        const meshData = extractTriangles(scene);
        this.models.set(p, { scene, meshData });
        deferredForWarmup.push(scene);
      }
    }

    await warmupShaders({
      renderer: this.renderer,
      scene: this.scene,
      camera: this.camera,
      deferredObjects: deferredForWarmup,
      textures: [this.caveRockTex, this.sunlitMarbleTex, this.matcher.decalTexture],
    });
  }

  private buildEnvironments(): void {
    // --- Cave Architecture ---
    const caveMat = new THREE.MeshStandardMaterial({
      map: this.caveRockTex,
      color: 0x8f735b,
      roughness: 0.92,
      metalness: 0.04,
    });

    // Cave floor
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(18, 16), caveMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, 0, 1.2);
    floor.receiveShadow = true;
    this.caveGroup.add(floor);

    // Flanking cavern stone walls & rocky ceiling arch
    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(1.8, 7.5, 14), caveMat);
    leftWall.position.set(-5.6, 3.2, 1.5);
    leftWall.rotation.y = 0.14;
    this.caveGroup.add(leftWall);

    const rightWall = new THREE.Mesh(new THREE.BoxGeometry(1.8, 7.5, 14), caveMat);
    rightWall.position.set(5.6, 3.2, 1.5);
    rightWall.rotation.y = -0.14;
    this.caveGroup.add(rightWall);

    const ceiling = new THREE.Mesh(new THREE.BoxGeometry(13.5, 1.4, 14), caveMat);
    ceiling.position.set(0, 6.2, 1.5);
    this.caveGroup.add(ceiling);

    // Small glowing hearth embers bed on pedestal
    const coalMat = new THREE.MeshStandardMaterial({
      color: 0x3b1206,
      emissive: 0xff5a1f,
      emissiveIntensity: 1.9,
      roughness: 0.8,
    });
    const coals = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.35, 0.12, 10), coalMat);
    coals.position.set(0, 0.92, 3.1);
    this.caveGroup.add(coals);

    // --- Sunlight Observatory Architecture ---
    const marbleMat = new THREE.MeshStandardMaterial({
      map: this.sunlitMarbleTex,
      color: 0xfff8eb,
      roughness: 0.55,
      metalness: 0.06,
    });
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xf4c44e,
      roughness: 0.28,
      metalness: 0.72,
    });
    const grassMat = new THREE.MeshStandardMaterial({
      color: 0x4e8c45,
      roughness: 0.9,
      metalness: 0.0,
    });

    const terrace = new THREE.Mesh(new THREE.CylinderGeometry(7.2, 7.8, 0.4, 24), marbleMat);
    terrace.position.set(0, -0.2, 1.2);
    terrace.receiveShadow = true;
    this.sunlightGroup.add(terrace);

    // Classical framing columns on left & right of the sunlit wall
    for (const sx of [-4.4, 4.4]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.4, 5.4, 16), marbleMat);
      col.position.set(sx, 2.7, -2.5);
      col.castShadow = true;
      col.receiveShadow = true;
      this.sunlightGroup.add(col);

      const cap = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.28, 1.05), goldMat);
      cap.position.set(sx, 5.45, -2.5);
      this.sunlightGroup.add(cap);
    }

    // Golden pediment lintel above the sunlit sundial wall
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.42, 0.8), marbleMat);
    lintel.position.set(0, 5.72, -2.6);
    this.sunlightGroup.add(lintel);

    // Distant sunlit Mediterranean rolling hills
    for (const [hx, hz, hr] of [[-12, -16, 8], [13, -18, 9], [0, -24, 14]]) {
      const hill = new THREE.Mesh(new THREE.SphereGeometry(hr, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.5), grassMat);
      hill.position.set(hx, -2.2, hz);
      hill.scale.set(1.4, 0.65, 1.0);
      this.sunlightGroup.add(hill);
    }
  }

  public loadPuzzle(step: PuzzleStep): void {
    // Remove previous sculpture
    if (this.activeModelEntry) {
      this.sculpturePivot.remove(this.activeModelEntry.scene);
    }

    const entry = this.models.get(step.modelPath);
    if (!entry) return;

    this.activeModelEntry = entry;
    this.activeScale = step.scale * 0.64;
    entry.scene.scale.setScalar(this.activeScale);
    this.sculpturePivot.add(entry.scene);

    // Set start and target orientations
    const startEuler = new THREE.Euler(step.startEuler[0], step.startEuler[1], step.startEuler[2], 'XYZ');
    const targetEuler = new THREE.Euler(step.targetEuler[0], step.targetEuler[1], step.targetEuler[2], 'XYZ');
    this.currentQuat.setFromEuler(startEuler);
    this.desiredQuat.copy(this.currentQuat);
    this.targetQuat.setFromEuler(targetEuler);
    this.sculpturePivot.quaternion.copy(this.currentQuat);

    // Position subtle pivot glint markers
    for (let i = 0; i < this.glintMeshes.length; i++) {
      const pt = step.glintPoints[i];
      if (pt) {
        this.glintMeshes[i].visible = true;
        this.glintMeshes[i].position.set(
          pt[0] * this.activeScale,
          pt[1] * this.activeScale,
          pt[2] * this.activeScale
        );
      } else {
        this.glintMeshes[i].visible = false;
      }
    }

    // Compute exact target silhouette mask & wall decal
    const isSunlight = step.stage === 'sunlight';
    this.lastDecalHighlight = false;
    this.matcher.setTarget(
      entry.meshData,
      this.targetQuat,
      this.activeScale,
      this.projectionParams,
      isSunlight
    );
  }

  public applyRotationDelta(deltaYaw: number, deltaPitch: number, deltaRoll = 0): void {
    const qYaw = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), deltaYaw);
    const qPitch = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), deltaPitch);
    const qRoll = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), deltaRoll);

    this.desiredQuat.premultiply(qYaw).premultiply(qPitch);
    if (deltaRoll !== 0) this.desiredQuat.premultiply(qRoll);
    this.desiredQuat.normalize();
  }

  public triggerHintNudge(): void {
    // Gently nudge 38% toward the target orientation and brighten the pivot glints
    this.desiredQuat.slerp(this.targetQuat, 0.38);
    this.hintBoostTimer = 2.0;
  }

  public snapToPerfectTarget(): void {
    this.desiredQuat.copy(this.targetQuat);
    this.currentQuat.copy(this.targetQuat);
    this.sculpturePivot.quaternion.copy(this.targetQuat);
    this.solveCelebrateTimer = 1.4;
  }

  public setStageEnvironment(stage: WorldStage, instant = false): void {
    const target = stage === 'sunlight' ? 1 : 0;
    this.targetSunlightBlend = target;
    if (instant) {
      this.sunlightBlend = target;
      this.applyEnvironmentBlend();
    }
  }

  public getEuler(): THREE.Euler {
    return new THREE.Euler().setFromQuaternion(this.currentQuat, 'XYZ');
  }

  public computeCurrentAlignment(): number {
    if (!this.activeModelEntry) return 0;
    const align = this.matcher.computeAlignment(
      this.activeModelEntry.meshData,
      this.currentQuat,
      this.activeScale,
      this.projectionParams
    );

    const highlighted = align >= 0.85;
    if (highlighted !== this.lastDecalHighlight) {
      this.lastDecalHighlight = highlighted;
      this.matcher.renderTargetDecal(
        this.activeModelEntry.meshData,
        this.targetQuat,
        this.activeScale,
        this.projectionParams,
        this.sunlightBlend > 0.5,
        align
      );
    }
    return align;
  }

  private applyEnvironmentBlend(): void {
    const b = this.sunlightBlend;
    const isSun = b > 0.5;

    // Swap geometry visibility cleanly at midpoint (during blinding whiteout)
    this.caveGroup.visible = !isSun;
    this.sunlightGroup.visible = isSun;

    const targetMap = isSun ? this.sunlitMarbleTex : this.caveRockTex;
    if (this.shadowWallMat.map !== targetMap) {
      this.shadowWallMat.map = targetMap;
      this.shadowWallMat.color.setHex(isSun ? 0xfffaf0 : 0xd9bfa0);
      this.shadowWallMat.roughness = isSun ? 0.55 : 0.88;
      this.shadowWallMat.needsUpdate = true;
    }

    // Smooth color & light intensity transitions (no light visibility toggles!)
    this.tmpColor.copy(this.caveBg).lerp(this.sunBg, b);
    (this.scene.background as THREE.Color).copy(this.tmpColor);

    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.color.copy(this.caveFogColor).lerp(this.sunFogColor, b);
      this.scene.fog.density = THREE.MathUtils.lerp(0.045, 0.012, b);
    }

    // Hemisphere fill: warm amber cave -> crisp azure sky + sunlit marble bounce
    this.hemiLight.color.setHex(0xffcb8c).lerp(new THREE.Color(0xdbf0ff), b);
    this.hemiLight.groundColor.setHex(0x3b2416).lerp(new THREE.Color(0x96a868), b);
    this.hemiLight.intensity = THREE.MathUtils.lerp(1.05, 1.85, b);

    // Shadow spot: flickering amber firelight -> crisp golden sunlight
    this.shadowSpot.color.setHex(0xffa448).lerp(new THREE.Color(0xfff5d6), b);
    this.rimLight.intensity = THREE.MathUtils.lerp(1.15, 2.4, b);
    this.renderer.toneMappingExposure = THREE.MathUtils.lerp(1.15, 1.24, b);
  }

  public update(dt: number, alignment: number, titleIdle: boolean): void {
    this.time += dt;

    if (this.hintBoostTimer > 0) this.hintBoostTimer = Math.max(0, this.hintBoostTimer - dt);
    if (this.solveCelebrateTimer > 0) this.solveCelebrateTimer = Math.max(0, this.solveCelebrateTimer - dt);

    // Smoothly blend environment if needed
    if (Math.abs(this.sunlightBlend - this.targetSunlightBlend) > 0.001) {
      this.sunlightBlend = THREE.MathUtils.lerp(this.sunlightBlend, this.targetSunlightBlend, Math.min(1, dt * 3.5));
      this.applyEnvironmentBlend();
    }

    // Title screen gentle sculpture showcase spin
    if (titleIdle) {
      this.applyRotationDelta(dt * 0.35, dt * 0.14, 0);
    }

    // Smooth quaternion damping
    this.currentQuat.slerp(this.desiredQuat, Math.min(1, dt * 11));
    this.sculpturePivot.quaternion.copy(this.currentQuat);

    // Subtle floating breath on sculpture
    this.sculpturePivot.position.y = OBJECT_POS.y + Math.sin(this.time * 1.8) * 0.03;

    // Flickering cave firelight vs steady golden sunlight
    const flicker =
      Math.sin(this.time * 9.3) * 0.06 +
      Math.sin(this.time * 17.1) * 0.035 +
      Math.cos(this.time * 5.2) * 0.04;
    const caveWeight = 1 - this.sunlightBlend;

    this.shadowSpot.intensity =
      THREE.MathUtils.lerp(82 * (1 + flicker), 115, this.sunlightBlend);
    this.firePoint.intensity = caveWeight * 14 * (1 + flicker * 1.8);

    // Animate brazier flame & rising embers in cave
    if (this.caveGroup.visible) {
      this.flameCore.scale.set(1 + flicker * 0.8, 1 + flicker * 1.4, 1 + flicker * 0.8);
      this.flameCoreMat.opacity = 0.78 + flicker * 0.5;

      for (let i = 0; i < this.emberData.length; i++) {
        const e = this.emberData[i];
        e.y += e.vy * dt;
        if (e.y > 3.2) {
          e.y = 0.95;
          e.x = (Math.random() - 0.5) * 0.65;
          e.z = 3.1 + (Math.random() - 0.5) * 0.45;
        }
        const sway = Math.sin(this.time * 2.4 + e.phase) * 0.09;
        const lifeScale = e.scale * Math.max(0.15, 1 - (e.y - 0.95) / 2.3);
        this.tmpPos.set(e.x + sway, e.y, e.z);
        this.tmpScale.setScalar(lifeScale);
        this.tmpMat4.compose(this.tmpPos, this.tmpQuat, this.tmpScale);
        this.emberMesh.setMatrixAt(i, this.tmpMat4);
      }
      this.emberMesh.instanceMatrix.needsUpdate = true;
    }

    // Subtle pivot glints pulse softly and brighten as alignment approaches target or when Hint is active
    const pulse = 0.85 + 0.3 * Math.sin(this.time * 4.2);
    const boost = this.hintBoostTimer > 0 ? 1.7 : 1.0;
    const alignGlow = 1.0 + alignment * 1.6 + (this.solveCelebrateTimer > 0 ? 2.0 : 0);
    this.glintMat.emissiveIntensity = 1.25 * pulse * boost * alignGlow;
    this.glintMat.emissive.setHex(alignment >= 0.85 || this.solveCelebrateTimer > 0 ? 0x6ee7b7 : 0xffb703);

    for (let i = 0; i < this.glintMeshes.length; i++) {
      const m = this.glintMeshes[i];
      if (!m.visible) continue;
      const s = (0.75 + 0.25 * Math.sin(this.time * 3.8 + i * 1.4)) * (this.hintBoostTimer > 0 ? 1.45 : 1.0);
      m.scale.setScalar(s);
      m.rotation.y += dt * 1.6;
    }
  }

  public render(): void {
    this.renderer.render(this.scene, this.camera);
  }

  public handleResize(): void {
    const w = window.innerWidth;
    const h = Math.max(1, window.innerHeight);
    const aspect = w / h;
    this.camera.aspect = aspect;
    // Pull camera back slightly on narrow portrait phones so the full shadow wall and sculpture stay framed!
    const zDist = aspect < 0.8 ? 6.9 : aspect < 1.15 ? 5.8 : 5.15;
    const fov = aspect < 0.8 ? 58 : 50;
    this.camera.fov = fov;
    this.camera.position.set(0, 2.15, zDist);
    this.camera.lookAt(0, 2.12, -1.6);
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  }

  public dispose(): void {
    this.matcher.dispose();
    this.renderer.dispose();
  }
}
