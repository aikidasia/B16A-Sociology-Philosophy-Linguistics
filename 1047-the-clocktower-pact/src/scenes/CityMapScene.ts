import Phaser from 'phaser';
import { LANDMARK_CATALOG, SCENARIOS } from '../data/scenarios';
import { gameEvents } from '../events';
import { sound } from '../audio';
import type { LandmarkId, RoundPhase, ScenarioConfig, ScenarioLandmarkState, SignalType } from '../types';

const MAP_W = 2048;
const MAP_H = 1024;

interface LandmarkVisual {
  id: LandmarkId;
  state: ScenarioLandmarkState;
  x: number;
  y: number;
  container: Phaser.GameObjects.Container;
  sprite: Phaser.GameObjects.Image;
  glowRing: Phaser.GameObjects.Arc;
  selectRing: Phaser.GameObjects.Arc;
  beaconBeam: Phaser.GameObjects.Graphics;
  labelBg: Phaser.GameObjects.Graphics;
  labelText: Phaser.GameObjects.Text;
  badgeText: Phaser.GameObjects.Text | null;
  baseScale: number;
}

export class CityMapScene extends Phaser.Scene {
  private mapImage: Phaser.GameObjects.Image | null = null;
  private landmarksLayer: Phaser.GameObjects.Container | null = null;
  private fxGraphics: Phaser.GameObjects.Graphics | null = null;
  private weatherGraphics: Phaser.GameObjects.Graphics | null = null;
  private landmarkVisuals = new Map<LandmarkId, LandmarkVisual>();

  private currentScenario: ScenarioConfig = SCENARIOS[0];
  private phase: RoundPhase = 'intro';
  private selectedLandmark: LandmarkId | null = null;
  private hoveredLandmark: LandmarkId | null = null;
  private tutorialHighlight: LandmarkId | null = null;
  private hintActive = false;

  private playerSignal: { landmarkId: LandmarkId | null; type: SignalType } = {
    landmarkId: null,
    type: 'none',
  };
  private energy = 0;
  private totalScore = 0;

  // Resolution animation state
  private resolveTimer = 0;
  private resolveDuration = 1.35;
  private resolveData: {
    matched: boolean;
    playerLandmark: LandmarkId;
    partnerLandmark: LandmarkId;
    partnerThought: string;
    pointsEarned: number;
    emitted: boolean;
  } | null = null;

  // Ambient animation clock
  private elapsed = 0;
  private rainDrops: Array<{ x: number; y: number; len: number; speed: number }> = [];
  private festivalMotes: Array<{ x: number; y: number; r: number; phase: number; color: number }> = [];

  // Camera drag pan state (for narrow/portrait viewports)
  private isDragging = false;
  private dragMoved = false;
  private dragStartX = 0;
  private dragStartY = 0;
  private camStartScrollX = 0;
  private camStartScrollY = 0;

  private isSceneReady = false;
  private pendingScenario: { scenario: ScenarioConfig; isTitlePreview: boolean } | null = null;
  private resizeHandler?: () => void;

  constructor() {
    super({ key: 'CityMapScene' });
  }

  preload(): void {
    if (!this.textures.exists('city_map')) {
      this.load.image('city_map', 'assets/backgrounds/city_map.png');
    }
    for (const meta of Object.values(LANDMARK_CATALOG)) {
      if (!this.textures.exists(meta.textureKey)) {
        this.load.image(meta.textureKey, meta.spritePath);
      }
    }
  }

  create(): void {
    // Reset per-run state safely for singleton scene restarts
    this.isSceneReady = true;
    this.elapsed = 0;
    this.selectedLandmark = null;
    this.hoveredLandmark = null;
    this.tutorialHighlight = null;
    this.hintActive = false;
    this.resolveData = null;
    this.landmarkVisuals.clear();

    // Background city map
    this.mapImage = this.add.image(MAP_W / 2, MAP_H / 2, 'city_map').setOrigin(0.5, 0.5);
    this.mapImage.setDepth(0);

    // Subtle warm vignette / atmospheric tint graphics behind landmarks
    this.fxGraphics = this.add.graphics().setDepth(5);
    this.landmarksLayer = this.add.container(0, 0).setDepth(10);
    this.weatherGraphics = this.add.graphics().setDepth(25);

    // Initialize weather particle pools
    this.rainDrops = [];
    for (let i = 0; i < 85; i++) {
      this.rainDrops.push({
        x: Math.random() * MAP_W,
        y: Math.random() * MAP_H,
        len: 18 + Math.random() * 18,
        speed: 480 + Math.random() * 240,
      });
    }
    this.festivalMotes = [];
    const festColors = [0xf2b84b, 0xffdf80, 0x2fb3b8, 0xf27d65];
    for (let i = 0; i < 48; i++) {
      this.festivalMotes.push({
        x: Math.random() * MAP_W,
        y: Math.random() * MAP_H,
        r: 3 + Math.random() * 4.5,
        phase: Math.random() * Math.PI * 2,
        color: festColors[i % festColors.length],
      });
    }

    // Camera bounds & responsive layout
    this.cameras.main.setBounds(0, 0, MAP_W, MAP_H);
    this.updateCameraLayout();

    this.resizeHandler = () => {
      if (this.scene && this.cameras?.main) {
        this.updateCameraLayout();
      }
    };
    this.scale.on('resize', this.resizeHandler);

    // Pointer drag-to-pan for portrait/zoomed phones
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      this.isDragging = true;
      this.dragMoved = false;
      this.dragStartX = pointer.x;
      this.dragStartY = pointer.y;
      this.camStartScrollX = this.cameras.main.scrollX;
      this.camStartScrollY = this.cameras.main.scrollY;
    });

    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (!this.isDragging || !pointer.isDown) return;
      const dx = pointer.x - this.dragStartX;
      const dy = pointer.y - this.dragStartY;
      if (Math.hypot(dx, dy) > 8) {
        this.dragMoved = true;
        const zoom = this.cameras.main.zoom || 1;
        this.cameras.main.scrollX = this.camStartScrollX - dx / zoom;
        this.cameras.main.scrollY = this.camStartScrollY - dy / zoom;
      }
    });

    this.input.on('pointerup', () => {
      this.isDragging = false;
    });

    this.events.once('shutdown', () => {
      this.isSceneReady = false;
      if (this.resizeHandler) {
        this.scale.off('resize', this.resizeHandler);
      }
    });

    // Apply queued scenario if startLevel was invoked early, otherwise show Level 1 title preview
    if (this.pendingScenario) {
      const queued = this.pendingScenario;
      this.pendingScenario = null;
      this.loadScenario(queued.scenario, queued.isTitlePreview);
    } else {
      this.loadScenario(SCENARIOS[0], true);
    }
    gameEvents.emit('scene:ready');
  }

  public updateCameraLayout(): void {
    const cam = this.cameras.main;
    const vw = Math.max(320, this.scale.width);
    const vh = Math.max(280, this.scale.height);

    const scaleX = vw / MAP_W;
    const scaleY = vh / MAP_H;

    // Fill viewport cleanly across desktop, landscape phone, and portrait phone (drag-pan enabled on portrait)
    const isPortrait = vh > vw * 1.15;
    const zoom = isPortrait ? Math.max(scaleY, scaleX * 1.55) : Math.max(scaleX, scaleY);

    cam.setZoom(Phaser.Math.Clamp(zoom, 0.35, 1.35));
    cam.centerOn(MAP_W * (isPortrait ? 0.42 : 0.5), MAP_H * 0.48);
  }

  public loadScenario(scenario: ScenarioConfig, isTitlePreview = false): void {
    this.currentScenario = scenario;
    if (!this.isSceneReady) {
      this.pendingScenario = { scenario, isTitlePreview };
      return;
    }
    this.selectedLandmark = null;
    this.hoveredLandmark = null;
    this.tutorialHighlight = scenario.tutorialSteps?.[1]?.highlightLandmark ?? null;
    this.hintActive = false;
    this.playerSignal = { landmarkId: null, type: 'none' };
    this.energy = scenario.startingEnergy;
    this.resolveData = null;
    this.resolveTimer = 0;

    this.setPhase(isTitlePreview ? 'intro' : scenario.playerCanSignal ? 'signal' : 'choose');

    // Clear previous landmarks
    if (this.landmarksLayer) {
      this.landmarksLayer.removeAll(true);
    }
    this.landmarkVisuals.clear();

    // Build landmarks for this scenario
    for (const lmState of scenario.landmarks) {
      this.createLandmarkVisual(lmState);
    }

    this.updateCameraLayout();
  }

  public setPhase(phase: RoundPhase): void {
    this.phase = phase;
    gameEvents.emit('phase:changed', phase);
  }

  public setTutorialHighlight(landmarkId: LandmarkId | null): void {
    this.tutorialHighlight = landmarkId;
  }

  public revealHint(): void {
    this.hintActive = true;
    sound.playSfx('popup');
  }

  public getEnergy(): number {
    return this.energy;
  }

  public getSelectedLandmark(): LandmarkId | null {
    return this.selectedLandmark;
  }

  public getPlayerSignal(): { landmarkId: LandmarkId | null; type: SignalType } {
    return { ...this.playerSignal };
  }

  public getPhase(): RoundPhase {
    return this.phase;
  }

  public getCurrentScenario(): ScenarioConfig {
    return this.currentScenario;
  }

  public getTotalScore(): number {
    return this.totalScore;
  }

  public setTotalScore(score: number): void {
    this.totalScore = score;
  }

  public selectLandmarkById(id: LandmarkId): void {
    const vis = this.landmarkVisuals.get(id);
    if (!vis) return;
    if (this.phase === 'resolving' || this.phase === 'debrief') return;

    this.selectedLandmark = id;
    sound.playSfx('select');
    gameEvents.emit('landmark:selected', id);

    // Subtle bounce feedback on selection
    this.tweens.add({
      targets: vis.sprite,
      scaleX: vis.baseScale * 1.12,
      scaleY: vis.baseScale * 1.12,
      duration: 130,
      yoyo: true,
      ease: 'Back.easeOut',
    });
  }

  public sendPlayerSignal(type: SignalType): boolean {
    if (!this.selectedLandmark) return false;
    if (this.phase !== 'signal' && this.phase !== 'choose') return false;
    const vis = this.landmarkVisuals.get(this.selectedLandmark);
    if (!vis || vis.state.closed) return false;

    if (type === 'costly_signal') {
      if (this.energy < this.currentScenario.costlySignalCost) return false;
      this.energy -= this.currentScenario.costlySignalCost;
      sound.playSfx('costly_signal');
    } else if (type === 'cheap_talk') {
      sound.playSfx('cheap_talk');
    }

    this.playerSignal = { landmarkId: this.selectedLandmark, type };
    this.setPhase('choose');

    gameEvents.emit('signal:sent', {
      landmarkId: this.selectedLandmark,
      type,
      energyLeft: this.energy,
    });

    // Update badge text on the landmark
    this.refreshLandmarkBadges();
    return true;
  }

  public confirmMeetingChoice(): boolean {
    if (!this.selectedLandmark) return false;
    if (this.phase !== 'choose' && this.phase !== 'signal') return false;
    const vis = this.landmarkVisuals.get(this.selectedLandmark);
    if (!vis || vis.state.closed) return false;

    const partnerResult = this.currentScenario.resolvePartnerChoice(this.playerSignal);
    const matched = partnerResult.partnerLandmark === this.selectedLandmark;
    const pointsEarned = matched ? (this.playerSignal.type === 'costly_signal' ? 150 : 100) : 0;

    if (matched) {
      this.totalScore += pointsEarned;
      sound.playSfx('sync_success');
    } else {
      sound.playSfx('sync_miss');
    }

    this.resolveData = {
      matched,
      playerLandmark: this.selectedLandmark,
      partnerLandmark: partnerResult.partnerLandmark,
      partnerThought: partnerResult.partnerThought,
      pointsEarned,
      emitted: false,
    };
    this.resolveTimer = 0;
    this.setPhase('resolving');

    // Floating feedback text right over the chosen landmark
    const targetVis = this.landmarkVisuals.get(this.selectedLandmark);
    if (targetVis) {
      const floatText = this.add
        .text(
          targetVis.x,
          targetVis.y - 74,
          matched ? `+${pointsEarned} SYNC!` : 'MISSED!',
          {
            fontFamily: 'Spectral, Georgia, serif',
            fontSize: '34px',
            fontStyle: 'bold',
            color: matched ? '#fff8d6' : '#ffd2cc',
            stroke: matched ? '#1b6f73' : '#7d2820',
            strokeThickness: 6,
          },
        )
        .setOrigin(0.5)
        .setDepth(35);

      this.tweens.add({
        targets: floatText,
        y: targetVis.y - 138,
        alpha: 0,
        duration: 1300,
        ease: 'Cubic.easeOut',
        onComplete: () => floatText.destroy(),
      });
    }

    return true;
  }

  private createLandmarkVisual(lmState: ScenarioLandmarkState): void {
    const meta = LANDMARK_CATALOG[lmState.id];
    const x = Math.round(meta.nx * MAP_W);
    const y = Math.round(meta.ny * MAP_H);
    const displayName = lmState.displayName ?? meta.name;

    const container = this.add.container(x, y);

    // Subtle ground glow ring
    const glowRing = this.add.circle(0, 12, 66, 0xf2b84b, 0.0);
    glowRing.setStrokeStyle(3, 0xf2b84b, 0.3);

    // Active selection ring
    const selectRing = this.add.circle(0, 12, 74, 0x2fb3b8, 0.0);
    selectRing.setStrokeStyle(5, 0xf2b84b, 0.0);

    // Beacon beam graphics (drawn dynamically per frame)
    const beaconBeam = this.add.graphics();

    // Landmark sprite
    const sprite = this.add.image(0, 0, meta.textureKey).setOrigin(0.5, 0.56);
    sprite.setScale(meta.baseScale);
    if (lmState.closed) {
      sprite.setTint(0x9a8f82);
      sprite.setAlpha(0.75);
    }

    // Crisp label pill below landmark
    const labelText = this.add
      .text(0, 74, displayName, {
        fontFamily: 'VarelaRound, sans-serif',
        fontSize: '20px',
        color: '#fbf6eb',
        align: 'center',
      })
      .setOrigin(0.5, 0.5);

    const padX = 14;
    const padY = 6;
    const lw = labelText.width + padX * 2;
    const lh = labelText.height + padY * 2;

    const labelBg = this.add.graphics();
    labelBg.fillStyle(lmState.closed ? 0x4a3533 : 0x1a2232, 0.9);
    labelBg.lineStyle(2, lmState.closed ? 0xc95247 : 0xf2b84b, 0.78);
    labelBg.fillRoundedRect(-lw / 2, 74 - lh / 2, lw, lh, 10);
    labelBg.strokeRoundedRect(-lw / 2, 74 - lh / 2, lw, lh, 10);

    // Optional top status badge (Closed / Incoming Signal)
    let badgeText: Phaser.GameObjects.Text | null = null;
    const initialBadge = this.getBadgeLabel(lmState);
    if (initialBadge) {
      badgeText = this.add
        .text(0, -82, initialBadge.text, {
          fontFamily: 'VarelaRound, sans-serif',
          fontSize: '17px',
          color: '#ffffff',
          backgroundColor: initialBadge.bg,
          padding: { x: 10, y: 4 },
        })
        .setOrigin(0.5, 0.5);
    }

    container.add([glowRing, selectRing, beaconBeam, sprite, labelBg, labelText]);
    if (badgeText) container.add(badgeText);

    // Generous interactive hit area for mouse & touch
    const hitZone = this.add.circle(0, 8, 86, 0xffffff, 0.001).setInteractive({ useHandCursor: true });
    container.add(hitZone);

    hitZone.on('pointerover', () => {
      this.hoveredLandmark = lmState.id;
      gameEvents.emit('landmark:hovered', lmState.id);
    });
    hitZone.on('pointerout', () => {
      if (this.hoveredLandmark === lmState.id) {
        this.hoveredLandmark = null;
        gameEvents.emit('landmark:hovered', null);
      }
    });
    hitZone.on('pointerup', () => {
      if (this.dragMoved) return;
      this.selectLandmarkById(lmState.id);
    });

    this.landmarksLayer?.add(container);

    this.landmarkVisuals.set(lmState.id, {
      id: lmState.id,
      state: lmState,
      x,
      y,
      container,
      sprite,
      glowRing,
      selectRing,
      beaconBeam,
      labelBg,
      labelText,
      badgeText,
      baseScale: meta.baseScale,
    });
  }

  private getBadgeLabel(lmState: ScenarioLandmarkState): { text: string; bg: string } | null {
    if (lmState.closed) {
      return { text: `🚧 ${lmState.closedReason ?? 'Closed'}`, bg: '#9e382f' };
    }
    if (this.playerSignal.landmarkId === lmState.id && this.playerSignal.type === 'costly_signal') {
      return { text: '🔥 Your Costly Beacon', bg: '#b87114' };
    }
    if (this.playerSignal.landmarkId === lmState.id && this.playerSignal.type === 'cheap_talk') {
      return { text: '💬 Your Cheap Talk', bg: '#556075' };
    }
    if (lmState.incomingSignal === 'costly_signal') {
      return { text: '🔥 Costly Beacon (2 ⚡)', bg: '#b87114' };
    }
    if (lmState.incomingSignal === 'cheap_talk') {
      return { text: '💬 Cheap Talk (0 ⚡)', bg: '#556075' };
    }
    return null;
  }

  private refreshLandmarkBadges(): void {
    for (const vis of this.landmarkVisuals.values()) {
      const info = this.getBadgeLabel(vis.state);
      if (vis.badgeText) {
        vis.badgeText.destroy();
        vis.badgeText = null;
      }
      if (info) {
        vis.badgeText = this.add
          .text(0, -82, info.text, {
            fontFamily: 'VarelaRound, sans-serif',
            fontSize: '17px',
            color: '#ffffff',
            backgroundColor: info.bg,
            padding: { x: 10, y: 4 },
          })
          .setOrigin(0.5, 0.5);
        vis.container.add(vis.badgeText);
      }
    }
  }

  public stepSimulation(dt: number): void {
    this.elapsed += dt;

    // Animate each landmark
    for (const vis of this.landmarkVisuals.values()) {
      const isSelected = this.selectedLandmark === vis.id;
      const isHovered = this.hoveredLandmark === vis.id;
      const hasCostly =
        vis.state.incomingSignal === 'costly_signal' ||
        (this.playerSignal.landmarkId === vis.id && this.playerSignal.type === 'costly_signal');
      const hasCheap =
        vis.state.incomingSignal === 'cheap_talk' ||
        (this.playerSignal.landmarkId === vis.id && this.playerSignal.type === 'cheap_talk');
      const isHinted =
        !vis.state.closed &&
        ((this.hintActive && vis.state.subtleHint) ||
          this.tutorialHighlight === vis.id ||
          (this.currentScenario.id === 1 && vis.state.subtleHint));

      const pulse = 0.5 + 0.5 * Math.sin(this.elapsed * 3.1 + vis.x * 0.01);

      // Ambient subtle hint ring
      if (isHinted) {
        vis.glowRing.setScale(0.95 + pulse * 0.22);
        vis.glowRing.setFillStyle(0xf2b84b, 0.1 + pulse * 0.14);
        vis.glowRing.setStrokeStyle(3.5, 0xf2b84b, 0.45 + pulse * 0.4);
      } else if (isHovered && !vis.state.closed) {
        vis.glowRing.setScale(1.06);
        vis.glowRing.setFillStyle(0x2fb3b8, 0.14);
        vis.glowRing.setStrokeStyle(3, 0x2fb3b8, 0.65);
      } else {
        vis.glowRing.setScale(1);
        vis.glowRing.setFillStyle(0xf2b84b, 0);
        vis.glowRing.setStrokeStyle(2, 0xf2b84b, 0.12);
      }

      // Selection ring
      if (isSelected) {
        vis.selectRing.setScale(1.0 + Math.sin(this.elapsed * 5) * 0.04);
        vis.selectRing.setStrokeStyle(5, 0x2fb3b8, 0.95);
        vis.selectRing.setFillStyle(0x2fb3b8, 0.14);
      } else {
        vis.selectRing.setStrokeStyle(0, 0x2fb3b8, 0);
        vis.selectRing.setFillStyle(0x2fb3b8, 0);
      }

      // Signal beacon graphics
      vis.beaconBeam.clear();
      if (hasCostly) {
        // Tall radiant golden-amber beacon pillar + steady concentric waves
        const wave = (this.elapsed * 0.7) % 1;
        vis.beaconBeam.fillStyle(0xf2b84b, 0.22 + 0.08 * pulse);
        vis.beaconBeam.fillTriangle(-24, -10, 24, -10, 0, -210);
        vis.beaconBeam.fillStyle(0xfff1b8, 0.34);
        vis.beaconBeam.fillTriangle(-10, -10, 10, -10, 0, -185);
        vis.beaconBeam.lineStyle(4, 0xf2b84b, (1 - wave) * 0.85);
        vis.beaconBeam.strokeCircle(0, 10, 48 + wave * 76);
      } else if (hasCheap) {
        // Flickering, noisy cheap talk ring
        const flicker = Math.sin(this.elapsed * 19) > -0.2 ? 0.55 : 0.15;
        const r = 56 + ((this.elapsed * 40) % 34);
        vis.beaconBeam.lineStyle(2.5, 0x9aa6bd, flicker);
        vis.beaconBeam.strokeCircle(0, 10, r);
      }
    }

    // Draw world FX (resolution beams & rings)
    if (this.fxGraphics) {
      this.fxGraphics.clear();
      if (this.resolveData) {
        this.resolveTimer += dt;
        const progress = Phaser.Math.Clamp(this.resolveTimer / this.resolveDuration, 0, 1);
        const pVis = this.landmarkVisuals.get(this.resolveData.playerLandmark);
        const sVis = this.landmarkVisuals.get(this.resolveData.partnerLandmark);

        if (pVis && sVis) {
          if (this.resolveData.matched) {
            // Radiant synchronization bursts!
            const r1 = 40 + progress * 220;
            const r2 = 20 + Math.max(0, progress - 0.18) * 190;
            this.fxGraphics.lineStyle(8, 0xf2b84b, (1 - progress) * 0.95);
            this.fxGraphics.strokeCircle(pVis.x, pVis.y, r1);
            this.fxGraphics.lineStyle(6, 0x2fb3b8, (1 - progress) * 0.9);
            this.fxGraphics.strokeCircle(pVis.x, pVis.y, r2);
            // Vertical light spire
            this.fxGraphics.fillStyle(0xfff4c2, (1 - progress * 0.65) * 0.42);
            this.fxGraphics.fillRect(pVis.x - 28, 0, 56, pVis.y);
          } else {
            // Mismatch arc connecting player pick to stranger's pick
            this.fxGraphics.lineStyle(5, 0xc95247, 0.85);
            this.fxGraphics.strokeCircle(pVis.x, pVis.y, 76 + Math.sin(this.elapsed * 6) * 5);
            this.fxGraphics.lineStyle(5, 0x2fb3b8, 0.95);
            this.fxGraphics.strokeCircle(sVis.x, sVis.y, 82 + Math.sin(this.elapsed * 6) * 5);

            // Animated dashed line from player to stranger
            const steps = 16;
            const drawnSteps = Math.floor(steps * Math.min(1, progress * 1.4));
            this.fxGraphics.lineStyle(4, 0x2fb3b8, 0.85);
            for (let i = 0; i < drawnSteps; i += 2) {
              const t0 = i / steps;
              const t1 = Math.min(1, (i + 1) / steps);
              const x0 = Phaser.Math.Linear(pVis.x, sVis.x, t0);
              const y0 = Phaser.Math.Linear(pVis.y, sVis.y, t0) - Math.sin(t0 * Math.PI) * 70;
              const x1 = Phaser.Math.Linear(pVis.x, sVis.x, t1);
              const y1 = Phaser.Math.Linear(pVis.y, sVis.y, t1) - Math.sin(t1 * Math.PI) * 70;
              this.fxGraphics.lineBetween(x0, y0, x1, y1);
            }
          }
        }

        if (progress >= 1 && !this.resolveData.emitted) {
          this.resolveData.emitted = true;
          this.setPhase('debrief');
          gameEvents.emit('round:resolved', {
            matched: this.resolveData.matched,
            playerLandmark: this.resolveData.playerLandmark,
            partnerLandmark: this.resolveData.partnerLandmark,
            partnerThought: this.resolveData.partnerThought,
            pointsEarned: this.resolveData.pointsEarned,
            totalScore: this.totalScore,
            scenario: this.currentScenario,
          });
        }
      }
    }

    // Weather / atmosphere layer
    if (this.weatherGraphics) {
      this.weatherGraphics.clear();
      if (this.currentScenario.weather === 'rain') {
        // Subtle cool storm wash
        this.weatherGraphics.fillStyle(0x1b2d45, 0.22);
        this.weatherGraphics.fillRect(0, 0, MAP_W, MAP_H);
        this.weatherGraphics.lineStyle(2, 0xbcd8f5, 0.5);
        for (const drop of this.rainDrops) {
          drop.x -= drop.speed * 0.28 * dt;
          drop.y += drop.speed * dt;
          if (drop.y > MAP_H + 20) {
            drop.y = -20;
            drop.x = Math.random() * (MAP_W + 200);
          }
          this.weatherGraphics.lineBetween(drop.x, drop.y, drop.x - drop.len * 0.28, drop.y + drop.len);
        }
      } else if (this.currentScenario.weather === 'festival') {
        for (const mote of this.festivalMotes) {
          const glow = 0.35 + 0.45 * Math.sin(this.elapsed * 2.2 + mote.phase);
          const dy = Math.sin(this.elapsed * 1.1 + mote.phase) * 14;
          this.weatherGraphics.fillStyle(mote.color, glow);
          this.weatherGraphics.fillCircle(mote.x, mote.y + dy, mote.r);
        }
      }
    }
  }

  update(_time: number, delta: number): void {
    const dt = Math.min(delta / 1000, 0.05);
    this.stepSimulation(dt);
  }
}
