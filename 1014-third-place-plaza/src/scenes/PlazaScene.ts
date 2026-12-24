import Phaser from 'phaser';
import { BUILDING_DEFS, GRID_SIZE } from '../data';
import { DemolishEvent, NeighborhoodSimulation, PlacementEvent } from '../simulation';
import { BuildingType, ThirdPlaceType, TileData } from '../types';
import { PlazaAudio } from '../audio';

interface Pedestrian {
  gx: number;
  gy: number;
  targetGx: number;
  targetGy: number;
  progress: number;
  speed: number;
  shirtColor: number;
  hatColor: number;
  phase: number;
  laneOffsetX: number;
  laneOffsetY: number;
}

interface FloatingLabel {
  text: Phaser.GameObjects.Text;
  vy: number;
  life: number;
  maxLife: number;
}

function lerpChannel(a: number, b: number, t: number): number {
  return Math.round(a + (b - a) * t);
}

function lerpHex(c1: number, c2: number, t: number): number {
  const clamped = Math.max(0, Math.min(1, t));
  const r = lerpChannel((c1 >> 16) & 0xff, (c2 >> 16) & 0xff, clamped);
  const g = lerpChannel((c1 >> 8) & 0xff, (c2 >> 8) & 0xff, clamped);
  const b = lerpChannel(c1 & 0xff, c2 & 0xff, clamped);
  return (r << 16) | (g << 8) | b;
}

export class PlazaScene extends Phaser.Scene {
  private sim!: NeighborhoodSimulation;
  private audio!: PlazaAudio;
  private onReadyCallback?: () => void;

  // Layout geometry (recomputed on resize)
  private tileW = 104;
  private tileH = 52;
  private originX = 640;
  private originY = 170;
  private panX = 0;
  private panY = 0;
  private zoomLevel = 1;

  // Graphics layers
  private bgGraphics!: Phaser.GameObjects.Graphics;
  private groundGraphics!: Phaser.GameObjects.Graphics;
  private groundHighlightGraphics!: Phaser.GameObjects.Graphics;
  private overlayGraphics!: Phaser.GameObjects.Graphics;
  private pedestrianGraphics!: Phaser.GameObjects.Graphics;
  private buildingSprites: Map<string, Phaser.GameObjects.Image> = new Map();
  private ghostSprite?: Phaser.GameObjects.Image;
  private previewLabel?: Phaser.GameObjects.Text;
  private floatingLabels: FloatingLabel[] = [];

  // Pedestrians
  private pedestrians: Pedestrian[] = [];
  private roadTiles: Array<{ gx: number; gy: number }> = [];

  // Input tracking
  private hoveredTile: { gx: number; gy: number } | null = null;
  private isDragging = false;
  private dragStartX = 0;
  private dragStartY = 0;
  private dragOriginPanX = 0;
  private dragOriginPanY = 0;
  private animTime = 0;
  private visualTrust = 32;

  private boundResize?: (gameSize: Phaser.Structs.Size) => void;

  constructor() {
    super({ key: 'PlazaScene' });
  }

  public configure(
    sim: NeighborhoodSimulation,
    audio: PlazaAudio,
    onReady: () => void
  ): void {
    this.sim = sim;
    this.audio = audio;
    this.onReadyCallback = onReady;
  }

  preload(): void {
    const types = Object.keys(BUILDING_DEFS) as BuildingType[];
    for (const key of types) {
      const def = BUILDING_DEFS[key];
      if (!this.textures.exists(def.spriteKey)) {
        this.load.image(def.spriteKey, def.spritePath);
      }
    }
  }

  create(): void {
    this.buildingSprites.clear();
    this.floatingLabels = [];
    this.pedestrians = [];
    this.hoveredTile = null;
    this.panX = 0;
    this.panY = 0;
    this.zoomLevel = 1;
    this.visualTrust = this.sim.state.civicTrust;

    this.bgGraphics = this.add.graphics().setDepth(-100);
    this.groundGraphics = this.add.graphics().setDepth(0);
    this.groundHighlightGraphics = this.add.graphics().setDepth(10);
    this.overlayGraphics = this.add.graphics().setDepth(500);
    this.pedestrianGraphics = this.add.graphics().setDepth(420);

    this.ghostSprite = this.add
      .image(0, 0, BUILDING_DEFS.library.spriteKey)
      .setOrigin(0.5, 0.99)
      .setAlpha(0.62)
      .setVisible(false)
      .setDepth(520);

    this.previewLabel = this.add
      .text(0, 0, '', {
        fontFamily: 'VarelaRound, sans-serif',
        fontSize: '13px',
        color: '#fdf7ec',
        backgroundColor: '#38291ed9',
        padding: { x: 8, y: 4 },
      })
      .setOrigin(0.5, 1)
      .setDepth(900)
      .setVisible(false);

    this.collectRoadTiles();
    this.computeLayout(this.scale.width, this.scale.height);
    this.rebuildBuildingSprites();
    this.spawnInitialPedestrians();

    // Pointer input (tap-to-place & drag-to-pan)
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      this.audio.unlockAndStartBgm();
      this.isDragging = false;
      this.dragStartX = pointer.x;
      this.dragStartY = pointer.y;
      this.dragOriginPanX = this.panX;
      this.dragOriginPanY = this.panY;
      this.updateHover(pointer.x, pointer.y);
    });

    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (pointer.isDown) {
        const dx = pointer.x - this.dragStartX;
        const dy = pointer.y - this.dragStartY;
        if (!this.isDragging && Math.hypot(dx, dy) > 10) {
          this.isDragging = true;
        }
        if (this.isDragging) {
          const maxPan = Math.max(120, this.tileW * 2.5);
          this.panX = Phaser.Math.Clamp(this.dragOriginPanX + dx, -maxPan, maxPan);
          this.panY = Phaser.Math.Clamp(this.dragOriginPanY + dy, -maxPan, maxPan);
          this.repositionAllSprites();
        }
      } else {
        this.updateHover(pointer.x, pointer.y);
      }
    });

    this.input.on('pointerup', (pointer: Phaser.Input.Pointer) => {
      if (this.isDragging) {
        this.isDragging = false;
        return;
      }
      if (this.sim.state.screen !== 'playing' || this.sim.isPaused()) return;
      const cell = this.screenToGrid(pointer.x, pointer.y);
      if (cell) {
        this.handleTileTap(cell.gx, cell.gy);
      }
    });

    this.input.on('wheel', (_p: unknown, _objs: unknown, _dx: number, dy: number) => {
      if (this.sim.state.screen !== 'playing') return;
      const next = Phaser.Math.Clamp(this.zoomLevel - dy * 0.0007, 0.78, 1.45);
      if (Math.abs(next - this.zoomLevel) > 0.001) {
        this.zoomLevel = next;
        this.computeLayout(this.scale.width, this.scale.height);
        this.repositionAllSprites();
      }
    });

    // Simulation events
    const onPlaced = (ev: PlacementEvent) => this.onBuildingPlaced(ev);
    const onDemolished = (ev: DemolishEvent) => this.onBuildingDemolished(ev);
    const onReset = () => {
      this.panX = 0;
      this.panY = 0;
      this.zoomLevel = 1;
      this.collectRoadTiles();
      this.computeLayout(this.scale.width, this.scale.height);
      this.rebuildBuildingSprites();
      this.spawnInitialPedestrians();
    };
    const onIncome = ({ amount }: { amount: number }) => {
      this.audio.playSfx('income');
      this.spawnFloatingText(
        this.originX,
        this.originY - this.tileH * 0.4,
        `+$${amount} Block Funding`,
        '#2e7d47'
      );
    };
    const onProtestStart = () => {
      this.audio.playSfx('protest');
      this.cameras.main.shake(180, 0.003);
    };
    const onProtestEnd = ({ gx, gy }: { gx: number; gy: number }) => {
      this.audio.playSfx('milestone');
      const pos = this.gridToScreen(gx, gy);
      this.spawnFloatingText(pos.x, pos.y - 28, 'Protest Resolved! +5 Trust', '#2e7d47');
    };
    const onTutorialDone = () => {
      this.audio.playSfx('tutorial_done');
    };
    const onCharterWon = () => {
      this.audio.playSfx('tutorial_done', 1.08);
    };

    this.sim.on('placed', onPlaced);
    this.sim.on('demolished', onDemolished);
    this.sim.on('reset', onReset);
    this.sim.on('income', onIncome);
    this.sim.on('protest_start', onProtestStart);
    this.sim.on('protest_end', onProtestEnd);
    this.sim.on('tutorial_done', onTutorialDone);
    this.sim.on('charter_won', onCharterWon);

    this.boundResize = (gameSize: Phaser.Structs.Size) => {
      this.computeLayout(gameSize.width, gameSize.height);
      this.repositionAllSprites();
    };
    this.scale.on('resize', this.boundResize);

    this.events.once('shutdown', () => {
      if (this.boundResize) {
        this.scale.off('resize', this.boundResize);
      }
      this.sim.off('placed', onPlaced);
      this.sim.off('demolished', onDemolished);
      this.sim.off('reset', onReset);
      this.sim.off('income', onIncome);
      this.sim.off('protest_start', onProtestStart);
      this.sim.off('protest_end', onProtestEnd);
      this.sim.off('tutorial_done', onTutorialDone);
      this.sim.off('charter_won', onCharterWon);
    });

    if (this.onReadyCallback) {
      this.onReadyCallback();
    }
  }

  private collectRoadTiles(): void {
    this.roadTiles = [];
    for (let gy = 0; gy < GRID_SIZE; gy++) {
      for (let gx = 0; gx < GRID_SIZE; gx++) {
        const t = this.sim.getTile(gx, gy);
        if (t && t.kind === 'road') {
          this.roadTiles.push({ gx, gy });
        }
      }
    }
  }

  private computeLayout(viewW: number, viewH: number): void {
    const isPortrait = viewH > viewW;
    const topSafe = isPortrait ? 148 : viewH < 460 ? 74 : 112;
    const bottomSafe = isPortrait ? 136 : viewH < 460 ? 96 : 126;
    const availW = Math.max(260, viewW - 36);
    const availH = Math.max(180, viewH - topSafe - bottomSafe);

    // An NxN isometric grid spans width = N * tileW and height = N * tileH + roof headroom (~0.95 * tileW)
    const maxTileWByWidth = availW / (GRID_SIZE + 0.6);
    const maxTileWByHeight = (availH * 2) / (GRID_SIZE + 2.2);
    const baseTileW = Math.min(maxTileWByWidth, maxTileWByHeight, 134);

    this.tileW = Math.max(40, baseTileW * this.zoomLevel);
    this.tileH = this.tileW * 0.5;

    const totalGridH = GRID_SIZE * this.tileH;
    this.originX = viewW * 0.5 + this.panX;
    this.originY = topSafe + (availH - totalGridH) * 0.5 + this.tileH * 0.85 + this.panY;
  }

  private gridToScreen(gx: number, gy: number): { x: number; y: number } {
    return {
      x: this.originX + (gx - gy) * (this.tileW * 0.5),
      y: this.originY + (gx + gy) * (this.tileH * 0.5),
    };
  }

  private screenToGrid(sx: number, sy: number): { gx: number; gy: number } | null {
    const dx = sx - this.originX;
    const dy = sy - this.originY;
    const halfW = this.tileW * 0.5;
    const halfH = this.tileH * 0.5;
    const gx = Math.floor((dx / halfW + dy / halfH) * 0.5);
    const gy = Math.floor((dy / halfH - dx / halfW) * 0.5);
    if (gx < 0 || gy < 0 || gx >= GRID_SIZE || gy >= GRID_SIZE) return null;
    return { gx, gy };
  }

  private updateHover(sx: number, sy: number): void {
    if (this.sim.state.screen !== 'playing' || this.sim.isPaused()) {
      this.hoveredTile = null;
      return;
    }
    const next = this.screenToGrid(sx, sy);
    const prev = this.hoveredTile;
    if (next && (!prev || prev.gx !== next.gx || prev.gy !== next.gy)) {
      this.audio.playSfx('hover');
    }
    this.hoveredTile = next;
  }

  private handleTileTap(gx: number, gy: number): void {
    const tool = this.sim.state.selectedTool;
    const tile = this.sim.getTile(gx, gy);
    if (!tile) return;

    if (tool === 'inspect') {
      this.audio.playSfx('click');
      if (tile.building) {
        const def = BUILDING_DEFS[tile.building];
        this.sim.emit('inspect_tile', { tile, def });
      } else if (this.sim.state.protest.active && gx === this.sim.state.protest.gx && gy === this.sim.state.protest.gy) {
        const card = this.sim.getConcept('protest_triggered');
        if (card) this.sim.emit('concept', card);
      }
      return;
    }

    if (tool === 'demolish') {
      if (this.sim.demolishTile(gx, gy)) {
        this.audio.playSfx('click', 0.8);
      }
      return;
    }

    // Place Third Place
    const check = this.sim.canPlace(gx, gy, tool);
    if (check.ok) {
      this.sim.placeBuilding(gx, gy, tool);
    } else if (check.reason) {
      this.audio.playSfx('click', 0.65);
      const pos = this.gridToScreen(gx, gy);
      this.spawnFloatingText(pos.x, pos.y - 12, check.reason, '#b83b3b');
    }
  }

  private rebuildBuildingSprites(): void {
    for (const spr of this.buildingSprites.values()) {
      spr.destroy();
    }
    this.buildingSprites.clear();

    for (let gy = 0; gy < GRID_SIZE; gy++) {
      for (let gx = 0; gx < GRID_SIZE; gx++) {
        const tile = this.sim.getTile(gx, gy);
        if (tile && tile.building) {
          this.createBuildingSprite(gx, gy, tile.building, false);
        }
      }
    }
  }

  private createBuildingSprite(
    gx: number,
    gy: number,
    type: BuildingType,
    animatePop: boolean
  ): Phaser.GameObjects.Image {
    const def = BUILDING_DEFS[type];
    const key = `${gx},${gy}`;
    const existing = this.buildingSprites.get(key);
    if (existing) existing.destroy();

    const pos = this.gridToScreen(gx, gy);
    const scale = (this.tileW * 1.04) / def.baseWidthPx;

    const spr = this.add
      .image(pos.x, pos.y + this.tileH * 0.52, def.spriteKey)
      .setOrigin(0.5, 0.99)
      .setScale(scale)
      .setDepth(20 + (gx + gy) * 10 + (gy * 0.1));

    this.buildingSprites.set(key, spr);

    if (animatePop) {
      spr.setScale(scale * 0.35, scale * 0.15);
      this.tweens.add({
        targets: spr,
        scaleX: scale * 1.07,
        scaleY: scale * 1.12,
        duration: 150,
        ease: 'Back.easeOut',
        onComplete: () => {
          this.tweens.add({
            targets: spr,
            scaleX: scale,
            scaleY: scale,
            duration: 130,
            ease: 'Sine.easeInOut',
          });
        },
      });
    }

    return spr;
  }

  private repositionAllSprites(): void {
    for (let gy = 0; gy < GRID_SIZE; gy++) {
      for (let gx = 0; gx < GRID_SIZE; gx++) {
        const tile = this.sim.getTile(gx, gy);
        if (!tile || !tile.building) continue;
        const spr = this.buildingSprites.get(`${gx},${gy}`);
        if (!spr) continue;
        const def = BUILDING_DEFS[tile.building];
        const pos = this.gridToScreen(gx, gy);
        const scale = (this.tileW * 1.04) / def.baseWidthPx;
        spr.setPosition(pos.x, pos.y + this.tileH * 0.52);
        spr.setScale(scale);
      }
    }
  }

  private onBuildingPlaced(ev: PlacementEvent): void {
    this.audio.playSfx('place');
    this.createBuildingSprite(ev.gx, ev.gy, ev.type, true);

    const pos = this.gridToScreen(ev.gx, ev.gy);
    this.spawnFloatingText(
      pos.x,
      pos.y - 34,
      `+${ev.proximity.trustDelta}% Trust · +${ev.proximity.safetyDelta}% Safety`,
      '#2e7d47'
    );
    this.spawnFloatingText(pos.x, pos.y - 12, `-$${ev.cost}`, '#b54a2b');

    if (ev.proximity.synergyTiles.length > 0) {
      this.audio.playSfx('milestone', 1.06);
    }

    // Spawn warm celebratory dust puffs
    for (let i = 0; i < 8; i++) {
      const ang = (Math.PI * 2 * i) / 8;
      const puff = this.add
        .circle(pos.x, pos.y + this.tileH * 0.25, 5, 0xffe4a0, 0.9)
        .setDepth(600);
      this.tweens.add({
        targets: puff,
        x: pos.x + Math.cos(ang) * (this.tileW * 0.36),
        y: pos.y + this.tileH * 0.25 + Math.sin(ang) * (this.tileH * 0.36) - 10,
        alpha: 0,
        scale: 0.2,
        duration: 420,
        ease: 'Cubic.easeOut',
        onComplete: () => puff.destroy(),
      });
    }
  }

  private onBuildingDemolished(ev: DemolishEvent): void {
    const key = `${ev.gx},${ev.gy}`;
    const spr = this.buildingSprites.get(key);
    if (spr) {
      spr.destroy();
      this.buildingSprites.delete(key);
    }
    const pos = this.gridToScreen(ev.gx, ev.gy);
    this.spawnFloatingText(pos.x, pos.y - 18, `+$${ev.refund} Refund`, '#8b5e34');
  }

  private spawnFloatingText(
    x: number,
    y: number,
    msg: string,
    color: string,
    skip = false
  ): void {
    if (skip) return;
    const txt = this.add
      .text(x, y, msg, {
        fontFamily: 'LilitaOne, sans-serif',
        fontSize: '17px',
        color,
        stroke: '#fffaf0',
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setDepth(850);
    this.floatingLabels.push({
      text: txt,
      vy: -26,
      life: 0,
      maxLife: 1.45,
    });
  }

  private spawnInitialPedestrians(): void {
    this.pedestrians = [];
    for (let i = 0; i < 12; i++) {
      this.addPedestrian();
    }
  }

  private addPedestrian(): void {
    if (this.roadTiles.length === 0) return;
    const start = this.roadTiles[Math.floor(Math.random() * this.roadTiles.length)];
    const next = this.pickNextRoadNeighbor(start.gx, start.gy);
    const palette = [0xd46a43, 0x4a8db7, 0x5c946e, 0xe2a238, 0x8d5b8c, 0xc75252];
    const hats = [0xf7ebd7, 0x4b382a, 0xe8b954, 0x3b6978];

    this.pedestrians.push({
      gx: start.gx,
      gy: start.gy,
      targetGx: next.gx,
      targetGy: next.gy,
      progress: Math.random(),
      speed: 0.42 + Math.random() * 0.34,
      shirtColor: palette[Math.floor(Math.random() * palette.length)],
      hatColor: hats[Math.floor(Math.random() * hats.length)],
      phase: Math.random() * Math.PI * 2,
      laneOffsetX: (Math.random() - 0.5) * 0.24,
      laneOffsetY: (Math.random() - 0.5) * 0.24,
    });
  }

  private pickNextRoadNeighbor(
    gx: number,
    gy: number,
    avoidGx = -1,
    avoidGy = -1
  ): { gx: number; gy: number } {
    const dirs = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ];
    const options: Array<{ gx: number; gy: number }> = [];
    for (const [dx, dy] of dirs) {
      const t = this.sim.getTile(gx + dx, gy + dy);
      if (t && t.kind === 'road') {
        options.push({ gx: t.gx, gy: t.gy });
      }
    }
    if (options.length === 0) return { gx, gy };
    const filtered = options.filter((o) => !(o.gx === avoidGx && o.gy === avoidGy));
    const pool = filtered.length > 0 ? filtered : options;
    return pool[Math.floor(Math.random() * pool.length)];
  }

  update(_time: number, delta: number): void {
    const dt = Math.min(delta / 1000, 0.1);
    this.animTime += dt;

    // Step simulation
    this.sim.step(dt);

    // Smoothly interpolate visual trust for atmospheric desaturation/bloom
    this.visualTrust += (this.sim.state.civicTrust - this.visualTrust) * Math.min(1, dt * 3.5);

    // Scale pedestrian population with Foot-Traffic Safety & Trust
    const desiredPeds = Math.round(
      8 + ((this.sim.state.footTrafficSafety + this.sim.state.civicTrust) / 200) * 22
    );
    if (this.pedestrians.length < desiredPeds) {
      this.addPedestrian();
    } else if (this.pedestrians.length > desiredPeds) {
      this.pedestrians.pop();
    }

    this.updatePedestrians(dt);
    this.updateFloatingLabels(dt);

    // Render layers
    this.drawBackground();
    this.drawGround();
    this.drawPedestriansAndProtest();
    this.drawHoverAndOverlays();
    this.updateBuildingTints();
  }

  private updatePedestrians(dt: number): void {
    const protest = this.sim.state.protest;
    for (const p of this.pedestrians) {
      let speedMult = 1;
      if (protest.active) {
        const dist = Math.hypot(p.gx - protest.gx, p.gy - protest.gy);
        if (dist < 1.7) {
          speedMult = 0.25; // protest slows foot traffic
        }
      }
      p.progress += p.speed * speedMult * dt;
      p.phase += dt * 9 * speedMult;
      if (p.progress >= 1) {
        const prevGx = p.gx;
        const prevGy = p.gy;
        p.gx = p.targetGx;
        p.gy = p.targetGy;
        p.progress -= 1;
        const next = this.pickNextRoadNeighbor(p.gx, p.gy, prevGx, prevGy);
        p.targetGx = next.gx;
        p.targetGy = next.gy;
      }
    }
  }

  private updateFloatingLabels(dt: number): void {
    for (let i = this.floatingLabels.length - 1; i >= 0; i--) {
      const fl = this.floatingLabels[i];
      fl.life += dt;
      fl.text.y += fl.vy * dt;
      const ratio = fl.life / fl.maxLife;
      fl.text.setAlpha(ratio > 0.65 ? Math.max(0, 1 - (ratio - 0.65) / 0.35) : 1);
      if (fl.life >= fl.maxLife) {
        fl.text.destroy();
        this.floatingLabels.splice(i, 1);
      }
    }
  }

  private drawBackground(): void {
    const w = this.scale.width;
    const h = this.scale.height;
    const warmth = Phaser.Math.Clamp((this.visualTrust - 15) / 70, 0, 1);

    const topCol = lerpHex(0xc9cdd1, 0xf7ecd7, warmth);
    const botCol = lerpHex(0xb8bec4, 0xe8d9be, warmth);

    this.bgGraphics.clear();
    this.bgGraphics.fillGradientStyle(topCol, topCol, botCol, botCol, 1);
    this.bgGraphics.fillRect(0, 0, w, h);

    // Subtle sunlit radial glow when trust is blooming
    if (warmth > 0.35) {
      const glowAlpha = (warmth - 0.35) * 0.22;
      this.bgGraphics.fillStyle(0xfff4c2, glowAlpha);
      this.bgGraphics.fillCircle(w * 0.5, this.originY + GRID_SIZE * this.tileH * 0.4, Math.max(w, h) * 0.42);
    }
  }

  private drawGround(): void {
    const g = this.groundGraphics;
    g.clear();

    const warmth = Phaser.Math.Clamp((this.visualTrust - 15) / 70, 0, 1);
    const hw = this.tileW * 0.5;
    const hh = this.tileH * 0.5;
    const slabDepth = Math.max(10, this.tileH * 0.32);

    // Colors shift from desaturated cool gray-olive to warm sunlit sage & sandstone
    const grassLight = lerpHex(0xa8aba8, 0xb7d49a, warmth);
    const grassDark = lerpHex(0x9ea29e, 0xa8c98a, warmth);
    const grassStroke = lerpHex(0x888d89, 0x8eb074, warmth);

    const roadFill = lerpHex(0x9a9ea3, 0xbab0a0, warmth);
    const sidewalkStroke = lerpHex(0xb7bcc2, 0xe7dcc8, warmth);
    const laneColor = lerpHex(0xc6cbd0, 0xfdf5e6, warmth);

    const earthLeft = lerpHex(0x7c8085, 0xa88b6c, warmth);
    const earthRight = lerpHex(0x696d72, 0x8c7155, warmth);

    // Draw isometric tiles
    for (let gy = 0; gy < GRID_SIZE; gy++) {
      for (let gx = 0; gx < GRID_SIZE; gx++) {
        const tile = this.sim.getTile(gx, gy);
        if (!tile) continue;
        const { x, y } = this.gridToScreen(gx, gy);

        const top = { x, y: y - hh };
        const right = { x: x + hw, y };
        const bottom = { x, y: y + hh };
        const left = { x: x - hw, y };

        if (tile.kind === 'road') {
          // Sidewalk outer border + warm avenue center
          g.fillStyle(sidewalkStroke, 1);
          g.beginPath();
          g.moveTo(top.x, top.y);
          g.lineTo(right.x, right.y);
          g.lineTo(bottom.x, bottom.y);
          g.lineTo(left.x, left.y);
          g.closePath();
          g.fillPath();

          // Inner asphalt/cobble road
          const inset = 0.8;
          g.fillStyle(roadFill, 1);
          g.beginPath();
          g.moveTo(x, y - hh * inset);
          g.lineTo(x + hw * inset, y);
          g.lineTo(x, y + hh * inset);
          g.lineTo(x - hw * inset, y);
          g.closePath();
          g.fillPath();

          // Crisp subtle dashed center line along road axis
          g.lineStyle(1.5, laneColor, 0.55);
          const hasH =
            this.sim.getTile(gx - 1, gy)?.kind === 'road' ||
            this.sim.getTile(gx + 1, gy)?.kind === 'road';
          const hasV =
            this.sim.getTile(gx, gy - 1)?.kind === 'road' ||
            this.sim.getTile(gx, gy + 1)?.kind === 'road';
          if (hasH) {
            g.lineBetween(x - hw * 0.35, y - hh * 0.35, x + hw * 0.35, y + hh * 0.35);
          }
          if (hasV) {
            g.lineBetween(x + hw * 0.35, y - hh * 0.35, x - hw * 0.35, y + hh * 0.35);
          }
        } else {
          const isAlt = (gx + gy) % 2 === 0;
          g.fillStyle(isAlt ? grassLight : grassDark, 1);
          g.beginPath();
          g.moveTo(top.x, top.y);
          g.lineTo(right.x, right.y);
          g.lineTo(bottom.x, bottom.y);
          g.lineTo(left.x, left.y);
          g.closePath();
          g.fillPath();

          g.lineStyle(1, grassStroke, 0.65);
          g.strokePath();

          // Blooming wildflowers on empty lots when Civic Trust is high!
          if (tile.kind === 'empty' && warmth > 0.55) {
            const flowerAlpha = Math.min(1, (warmth - 0.55) * 2.2);
            const seed = (gx * 13 + gy * 7) % 5;
            if (seed < 3) {
              g.fillStyle(seed === 0 ? 0xf7d060 : seed === 1 ? 0xee8572 : 0xfff8e7, flowerAlpha);
              g.fillCircle(x - hw * 0.22 + seed * 6, y - hh * 0.08, 2.3);
              g.fillCircle(x + hw * 0.18 - seed * 4, y + hh * 0.14, 2.0);
            }
          }
        }

        // Diorama 3D slab sides on front edges
        if (gy === GRID_SIZE - 1) {
          g.fillStyle(earthLeft, 1);
          g.beginPath();
          g.moveTo(left.x, left.y);
          g.lineTo(bottom.x, bottom.y);
          g.lineTo(bottom.x, bottom.y + slabDepth);
          g.lineTo(left.x, left.y + slabDepth);
          g.closePath();
          g.fillPath();
        }
        if (gx === GRID_SIZE - 1) {
          g.fillStyle(earthRight, 1);
          g.beginPath();
          g.moveTo(bottom.x, bottom.y);
          g.lineTo(right.x, right.y);
          g.lineTo(right.x, right.y + slabDepth);
          g.lineTo(bottom.x, bottom.y + slabDepth);
          g.closePath();
          g.fillPath();
        }
      }
    }
  }

  private drawPedestriansAndProtest(): void {
    const g = this.pedestrianGraphics;
    g.clear();

    const warmth = Phaser.Math.Clamp((this.visualTrust - 15) / 70, 0, 1);
    const scale = Phaser.Math.Clamp(this.tileW / 100, 0.55, 1.25);

    // Draw lively pedestrians walking sidewalks
    for (const p of this.pedestrians) {
      const fx = p.gx + (p.targetGx - p.gx) * p.progress + p.laneOffsetX;
      const fy = p.gy + (p.targetGy - p.gy) * p.progress + p.laneOffsetY;
      const pos = this.gridToScreen(fx, fy);
      const bob = Math.abs(Math.sin(p.phase)) * 2.6 * scale;

      const coatColor = lerpHex(0x7c8287, p.shirtColor, 0.35 + warmth * 0.65);

      // Ground shadow
      g.fillStyle(0x2d2118, 0.24);
      g.fillEllipse(pos.x, pos.y + 1, 7 * scale, 3.6 * scale);

      // Body
      g.fillStyle(coatColor, 1);
      g.fillRoundedRect(
        pos.x - 3.2 * scale,
        pos.y - 10 * scale - bob,
        6.4 * scale,
        8.5 * scale,
        2.5 * scale
      );

      // Head
      g.fillStyle(0xf5d4b3, 1);
      g.fillCircle(pos.x, pos.y - 12.6 * scale - bob, 2.9 * scale);

      // Hair/Hat accent
      g.fillStyle(p.hatColor, 1);
      g.fillCircle(pos.x, pos.y - 13.7 * scale - bob, 2.3 * scale);
    }

    // Draw Resident Protest roadblock if active!
    const protest = this.sim.state.protest;
    if (protest.active) {
      const pos = this.gridToScreen(protest.gx, protest.gy);
      const pulse = 0.5 + 0.5 * Math.sin(this.animTime * 6);

      // Pulsing red/amber roadblock highlight
      const hw = this.tileW * 0.46;
      const hh = this.tileH * 0.46;
      g.fillStyle(0xd14949, 0.22 + pulse * 0.16);
      g.beginPath();
      g.moveTo(pos.x, pos.y - hh);
      g.lineTo(pos.x + hw, pos.y);
      g.lineTo(pos.x, pos.y + hh);
      g.lineTo(pos.x - hw, pos.y);
      g.closePath();
      g.fillPath();
      g.lineStyle(2.5, 0xd14949, 0.85);
      g.strokePath();

      // Roadblock cones
      const coneOffsets = [
        [-16 * scale, 4 * scale],
        [16 * scale, -4 * scale],
      ];
      for (const [cx, cy] of coneOffsets) {
        g.fillStyle(0xe86a2c, 1);
        g.fillTriangle(
          pos.x + cx,
          pos.y + cy - 9 * scale,
          pos.x + cx - 4.5 * scale,
          pos.y + cy,
          pos.x + cx + 4.5 * scale,
          pos.y + cy
        );
      }

      // 4 animated protesters holding picket signs
      const offsets = [
        [-12, -4, 0],
        [10, -2, 1.5],
        [-3, 6, 3.0],
        [4, -8, 4.5],
      ];
      for (const [ox, oy, ph] of offsets) {
        const px = pos.x + ox * scale;
        const py = pos.y + oy * scale;
        const signBob = Math.sin(this.animTime * 5.5 + ph) * 3 * scale;

        g.fillStyle(0x3a2a20, 0.28);
        g.fillEllipse(px, py + 1, 7 * scale, 3.5 * scale);
        g.fillStyle(0xb8463e, 1);
        g.fillRoundedRect(px - 3 * scale, py - 9.5 * scale, 6 * scale, 8 * scale, 2 * scale);
        g.fillStyle(0xf5d4b3, 1);
        g.fillCircle(px, py - 12 * scale, 2.8 * scale);

        // Picket sign stick & placard
        g.lineStyle(1.6, 0x5c4330, 1);
        g.lineBetween(px + 3 * scale, py - 6 * scale, px + 3 * scale, py - 19 * scale + signBob);
        g.fillStyle(0xfff8e7, 1);
        g.fillRoundedRect(
          px - 4 * scale,
          py - 25 * scale + signBob,
          14 * scale,
          8 * scale,
          2 * scale
        );
        g.lineStyle(1.4, 0xd14949, 1);
        g.strokeRoundedRect(
          px - 4 * scale,
          py - 25 * scale + signBob,
          14 * scale,
          8 * scale,
          2 * scale
        );
      }
    }
  }

  private drawHoverAndOverlays(): void {
    const gh = this.groundHighlightGraphics;
    const g = this.overlayGraphics;
    gh.clear();
    g.clear();
    this.ghostSprite?.setVisible(false);
    this.previewLabel?.setVisible(false);

    if (this.sim.state.screen !== 'playing' || this.sim.isPaused()) return;

    const hw = this.tileW * 0.5;
    const hh = this.tileH * 0.5;

    // Tutorial glowing recommended lots (drawn on ground plane below buildings)
    const step = this.sim.state.tutorialStep;
    if (step === 'place_library' || step === 'place_park') {
      const targetType: ThirdPlaceType = step === 'place_library' ? 'library' : 'park';
      const spots = this.sim.getRecommendedTutorialTiles(targetType);
      const pulse = 0.45 + 0.4 * Math.sin(this.animTime * 4.2);

      for (const s of spots) {
        const { x, y } = this.gridToScreen(s.gx, s.gy);
        gh.fillStyle(0xf4b942, 0.2 + pulse * 0.16);
        gh.beginPath();
        gh.moveTo(x, y - hh * 0.92);
        gh.lineTo(x + hw * 0.92, y);
        gh.lineTo(x, y + hh * 0.92);
        gh.lineTo(x - hw * 0.92, y);
        gh.closePath();
        gh.fillPath();
        gh.lineStyle(2.5, 0xe89f2c, 0.75 + pulse * 0.25);
        gh.strokePath();
      }
    }

    if (!this.hoveredTile) return;
    const { gx, gy } = this.hoveredTile;
    const tile = this.sim.getTile(gx, gy);
    if (!tile) return;

    const pos = this.gridToScreen(gx, gy);
    const tool = this.sim.state.selectedTool;

    if (tool === 'inspect' || tool === 'demolish') {
      const col = tool === 'demolish' && !tile.starter && tile.building ? 0xd14949 : 0x4a8db7;
      gh.lineStyle(3, col, 0.9);
      gh.beginPath();
      gh.moveTo(pos.x, pos.y - hh);
      gh.lineTo(pos.x + hw, pos.y);
      gh.lineTo(pos.x, pos.y + hh);
      gh.lineTo(pos.x - hw, pos.y);
      gh.closePath();
      gh.strokePath();
      return;
    }

    // Placement preview for Third Place tool
    const check = this.sim.canPlace(gx, gy, tool);
    const strokeColor = check.ok ? 0x439c62 : 0xd14949;
    const fillColor = check.ok ? 0x5c946e : 0xd14949;

    gh.fillStyle(fillColor, 0.24);
    gh.beginPath();
    gh.moveTo(pos.x, pos.y - hh);
    gh.lineTo(pos.x + hw, pos.y);
    gh.lineTo(pos.x, pos.y + hh);
    gh.lineTo(pos.x - hw, pos.y);
    gh.closePath();
    gh.fillPath();
    gh.lineStyle(3, strokeColor, 0.95);
    gh.strokePath();

    if (check.ok) {
      const def = BUILDING_DEFS[tool];
      const evalRes = this.sim.evaluatePlacement(gx, gy, tool);

      // Draw golden synergy links to adjacent Homes/Offices/Third Places
      for (const syn of evalRes.synergyTiles) {
        const target = this.gridToScreen(syn.gx, syn.gy);
        g.lineStyle(3, 0xf2b53b, 0.9);
        g.lineBetween(pos.x, pos.y, target.x, target.y);
        g.fillStyle(0xf2b53b, 0.95);
        g.fillCircle(target.x, target.y, 4.5);
      }

      if (this.ghostSprite) {
        const scale = (this.tileW * 1.04) / def.baseWidthPx;
        this.ghostSprite
          .setTexture(def.spriteKey)
          .setPosition(pos.x, pos.y + this.tileH * 0.52)
          .setScale(scale)
          .setVisible(true);
      }

      if (this.previewLabel) {
        const bonusTag = evalRes.synergyTiles.length > 0 ? ' ★ Synergy!' : '';
        this.previewLabel
          .setText(`-$${def.cost} · +${evalRes.trustDelta}% Trust · +${evalRes.safetyDelta}% Safety${bonusTag}`)
          .setPosition(pos.x, pos.y - this.tileH * 1.15)
          .setVisible(true);
      }
    }
  }

  private updateBuildingTints(): void {
    // Subtle cool desaturation tint when Civic Trust is low; pure warm sunlit white when Trust >= 55%
    const warmth = Phaser.Math.Clamp((this.visualTrust - 20) / 45, 0, 1);
    const tintColor = lerpHex(0xc8cfd6, 0xffffff, warmth);
    for (const spr of this.buildingSprites.values()) {
      if (warmth >= 0.98) {
        spr.clearTint();
      } else {
        spr.setTint(tintColor);
      }
    }
  }
}
