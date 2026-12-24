import Phaser from 'phaser';
import {
  MISSIONS,
  ROLE_VISUALS,
  buildCombinedSurface,
  buildGlossString,
  getRegionById,
} from '../data/curriculum';
import { gameBus } from '../events';
import { sound } from '../audio';
import { MissionDef, MorphemeTileDef } from '../types';

interface SlotVisual {
  index: number;
  container: Phaser.GameObjects.Container;
  bg: Phaser.GameObjects.Graphics;
  label: Phaser.GameObjects.Text;
  glossLabel: Phaser.GameObjects.Text;
  x: number;
  y: number;
  w: number;
  h: number;
  filledTile: TileVisual | null;
}

interface TileVisual {
  def: MorphemeTileDef;
  container: Phaser.GameObjects.Container;
  bg: Phaser.GameObjects.Graphics;
  glowRing: Phaser.GameObjects.Graphics;
  homeX: number;
  homeY: number;
  w: number;
  h: number;
  placedSlotIndex: number | null;
  dragStartX: number;
  dragStartY: number;
  isDragging: boolean;
}

export class WorkbenchScene extends Phaser.Scene {
  private bgSprite?: Phaser.GameObjects.Image;
  private mascot?: Phaser.GameObjects.Image;
  private railContainer?: Phaser.GameObjects.Container;
  private trayContainer?: Phaser.GameObjects.Container;
  private previewText?: Phaser.GameObjects.Text;
  private previewPlate?: Phaser.GameObjects.Graphics;
  private tutorialRing?: Phaser.GameObjects.Graphics;
  private dustParticles: Array<{
    sprite: Phaser.GameObjects.Arc;
    vx: number;
    vy: number;
    baseAlpha: number;
    phase: number;
  }> = [];

  private currentMission: MissionDef = MISSIONS[0];
  private movesLeft = 5;
  private placed: (MorphemeTileDef | null)[] = [];
  private slotVisuals: SlotVisual[] = [];
  private tileVisuals: TileVisual[] = [];
  private tutorialStepIndex = 0;
  private missionSolved = false;
  private inputLocked = false;
  private simTime = 0;

  // Callbacks to read/update shared progression managed in main.ts
  private onMissionWon?: (
    mission: MissionDef,
    movesLeft: number,
  ) => { rewardLP: number; bonusLP: number; isFirstClear: boolean };

  constructor() {
    super({ key: 'WorkbenchScene' });
  }

  public bindProgression(
    onMissionWon: (
      mission: MissionDef,
      movesLeft: number,
    ) => { rewardLP: number; bonusLP: number; isFirstClear: boolean },
  ): void {
    this.onMissionWon = onMissionWon;
  }

  preload(): void {
    this.load.image('studio_bg', 'assets/backgrounds/studio_bg.png');
    this.load.image('valley_bg', 'assets/backgrounds/valley_bg.png');
    this.load.image('archipelago_bg', 'assets/backgrounds/archipelago_bg.png');
    this.load.image('linguist_mascot', 'assets/sprites/linguist_mascot.png');
  }

  create(): void {
    // Reset per-run flags cleanly
    this.missionSolved = false;
    this.inputLocked = false;
    this.slotVisuals = [];
    this.tileVisuals = [];
    this.dustParticles = [];
    this.simTime = 0;

    // Generate crisp reusable sparkle texture if missing
    if (!this.textures.exists('sparkle_star')) {
      const g = this.make.graphics({ x: 0, y: 0 });
      g.fillStyle(0xffffff, 1);
      g.beginPath();
      const cx = 16;
      const cy = 16;
      for (let i = 0; i < 8; i++) {
        const r = i % 2 === 0 ? 15 : 5;
        const a = (i * Math.PI) / 4;
        const px = cx + Math.cos(a) * r;
        const py = cy + Math.sin(a) * r;
        if (i === 0) g.moveTo(px, py);
        else g.lineTo(px, py);
      }
      g.closePath();
      g.fillPath();
      g.generateTexture('sparkle_star', 32, 32);
      g.destroy();
    }

    // Background image
    this.bgSprite = this.add.image(this.scale.width / 2, this.scale.height / 2, 'studio_bg');
    this.bgSprite.setDepth(0);

    // Subtle floating sunlight dust motes
    for (let i = 0; i < 18; i++) {
      const r = Phaser.Math.FloatBetween(2, 4.5);
      const dot = this.add.circle(
        Phaser.Math.Between(0, Math.max(320, this.scale.width)),
        Phaser.Math.Between(0, Math.max(320, this.scale.height)),
        r,
        0xfffbeb,
        Phaser.Math.FloatBetween(0.18, 0.45),
      );
      dot.setDepth(2);
      this.dustParticles.push({
        sprite: dot,
        vx: Phaser.Math.FloatBetween(-8, 12),
        vy: Phaser.Math.FloatBetween(-10, -3),
        baseAlpha: dot.alpha,
        phase: Phaser.Math.FloatBetween(0, Math.PI * 2),
      });
    }

    // Mascot in lower-left studio corner (responsive visibility)
    this.mascot = this.add.image(0, 0, 'linguist_mascot');
    this.mascot.setOrigin(0.5, 1);
    this.mascot.setDepth(5);

    // Assembly Rail + Preview + Tray containers
    this.railContainer = this.add.container(0, 0).setDepth(10);
    this.previewPlate = this.add.graphics().setDepth(11);
    this.previewText = this.add
      .text(0, 0, '', {
        fontFamily: 'SpaceMono, monospace',
        fontSize: '18px',
        color: '#fef3c7',
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setDepth(12);

    this.trayContainer = this.add.container(0, 0).setDepth(20);
    this.tutorialRing = this.add.graphics().setDepth(35);

    this.scale.on('resize', this.handleResize, this);
    const onKeyDown = (e: KeyboardEvent) => {
      if (this.inputLocked || this.missionSolved) return;
      if (e.code === 'Space' || e.code === 'Enter') {
        // Snap the next recommended/unplaced tile so keyboard play flows smoothly
        const unplaced = this.tileVisuals.filter((t) => t.placedSlotIndex === null);
        if (unplaced.length === 0) return;
        const tutSteps = this.currentMission.tutorialSteps;
        if (tutSteps && this.tutorialStepIndex < tutSteps.length) {
          const step = tutSteps[this.tutorialStepIndex];
          const target = unplaced.find((t) => t.def.id === step.tileId);
          if (target) {
            sound.unlockAndStart();
            this.handleTapToSnap(target);
            return;
          }
        }
        sound.unlockAndStart();
        this.handleTapToSnap(unplaced[0]);
      } else if (e.code.startsWith('Digit')) {
        const num = parseInt(e.code.replace('Digit', ''), 10) - 1;
        const tv = this.tileVisuals[num];
        if (tv && tv.placedSlotIndex === null) {
          sound.unlockAndStart();
          this.handleTapToSnap(tv);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);

    this.events.once('shutdown', () => {
      this.scale.off('resize', this.handleResize, this);
      window.removeEventListener('keydown', onKeyDown);
    });

    this.layoutBackgroundAndMascot();
    gameBus.emit('scene:ready');
  }

  public setInputLocked(locked: boolean): void {
    this.inputLocked = locked;
  }

  public getRuntimeSnapshot(): {
    missionIndex: number;
    missionId: string;
    regionId: MissionDef['regionId'];
    movesLeft: number;
    placedCount: number;
    totalSlots: number;
    mascotX: number;
    mascotY: number;
  } {
    return {
      missionIndex: this.currentMission.index,
      missionId: this.currentMission.id,
      regionId: this.currentMission.regionId,
      movesLeft: this.movesLeft,
      placedCount: this.placed.filter(Boolean).length,
      totalSlots: this.currentMission.slots.length,
      mascotX: Math.round(this.mascot?.x ?? 0),
      mascotY: Math.round(this.mascot?.y ?? 0),
    };
  }

  public loadMission(missionIndex: number): void {
    const safeIdx = Math.max(0, Math.min(MISSIONS.length - 1, missionIndex));
    this.currentMission = MISSIONS[safeIdx];
    this.movesLeft = this.currentMission.budget;
    this.placed = this.currentMission.slots.map(() => null);
    this.tutorialStepIndex = 0;
    this.missionSolved = false;

    const region = getRegionById(this.currentMission.regionId);
    if (this.bgSprite && this.textures.exists(region.bgKey)) {
      this.bgSprite.setTexture(region.bgKey);
    }

    this.emitBoardUpdate('scene:missionLoaded');
    this.rebuildBoard();
  }

  public giveSmartHint(): boolean {
    if (this.missionSolved) return false;
    // Find first unfilled slot and pulse its matching tile
    const emptyIdx = this.placed.findIndex((p) => p === null);
    if (emptyIdx === -1) return false;
    const slotDef = this.currentMission.slots[emptyIdx];
    const matchingTile = this.tileVisuals.find(
      (tv) => tv.def.id === slotDef.acceptedTileId && tv.placedSlotIndex === null,
    );
    const slotVis = this.slotVisuals[emptyIdx];
    if (!matchingTile || !slotVis) return false;

    sound.play('sparkle', 1.15);
    this.spawnSparkleBurst(matchingTile.container.x, matchingTile.container.y, 0xfbbf24, 10);
    this.tweens.add({
      targets: matchingTile.container,
      scaleX: 1.14,
      scaleY: 1.14,
      duration: 180,
      yoyo: true,
      repeat: 2,
      ease: 'Sine.easeInOut',
    });
    gameBus.emit('scene:feedback', {
      message: `💡 Hint: ${slotDef.slotHint}`,
      kind: 'info',
    });
    return true;
  }

  public solveCurrentForTest(): void {
    if (this.missionSolved) return;
    this.currentMission.slots.forEach((slotDef, idx) => {
      if (this.placed[idx]) return;
      const tv = this.tileVisuals.find(
        (t) => t.def.id === slotDef.acceptedTileId && t.placedSlotIndex === null,
      );
      if (tv) {
        this.snapTileToSlot(tv, this.slotVisuals[idx], true);
      }
    });
  }

  private handleResize(): void {
    this.layoutBackgroundAndMascot();
    if (this.slotVisuals.length > 0) {
      this.rebuildBoard(true);
    }
  }

  private layoutBackgroundAndMascot(): void {
    const w = this.scale.width;
    const h = this.scale.height;

    if (this.bgSprite) {
      this.bgSprite.setPosition(w / 2, h / 2);
      const tex = this.bgSprite.texture.getSourceImage() as HTMLImageElement | undefined;
      const bw = tex?.width || 2048;
      const bh = tex?.height || 1024;
      const scale = Math.max(w / bw, h / bh);
      this.bgSprite.setScale(scale);
    }

    if (this.mascot) {
      const compactPhone = w < 620 || h < 420;
      this.mascot.setVisible(!compactPhone);
      if (!compactPhone) {
        const targetH = Math.min(220, h * 0.34);
        const s = targetH / 320;
        this.mascot.setScale(s);
        this.mascot.setPosition(Math.max(76, w * 0.085), h + 14);
      }
    }
  }

  private rebuildBoard(preservePlaced = false): void {
    const prevPlacedIds = preservePlaced
      ? this.placed.map((p) => (p ? p.id : null))
      : this.currentMission.slots.map(() => null);

    this.railContainer?.removeAll(true);
    this.trayContainer?.removeAll(true);
    this.slotVisuals = [];
    this.tileVisuals = [];

    const w = this.scale.width;
    const h = this.scale.height;
    const isPortrait = h > w;
    const isShortLandscape = h < 440;

    // Measure actual DOM header bottom dynamically so the rail never overlaps HUD/Banner/Tutorial
    const hasTutorial = Boolean(
      this.currentMission.tutorialSteps &&
        this.tutorialStepIndex < this.currentMission.tutorialSteps.length,
    );
    const fallbackTop = isShortLandscape
      ? hasTutorial ? 172 : 148
      : isPortrait
        ? hasTutorial ? 320 : 265
        : hasTutorial ? 242 : 204;
    const headerEl = document.getElementById('mission-header-wrap');
    const headerRect = headerEl && !headerEl.classList.contains('hidden')
      ? headerEl.getBoundingClientRect()
      : null;
    const measuredTop = headerRect && headerRect.bottom > 60 ? Math.ceil(headerRect.bottom) + 12 : fallbackTop;
    const topSafe = Math.max(measuredTop, isShortLandscape ? 132 : 170);
    const availH = Math.max(200, h - topSafe - 16);

    const slotCount = this.currentMission.slots.length;
    const isIsolating = this.currentMission.joiner === ' ';

    // Responsive slot sizing
    const maxRailW = Math.min(w - (w > 700 ? 180 : 28), 760);
    const slotGap = isIsolating ? (isPortrait ? 14 : 28) : (isPortrait ? 8 : 14);
    const slotW = Math.min(
      isShortLandscape ? 118 : 152,
      Math.floor((maxRailW - slotGap * (slotCount - 1)) / slotCount),
    );
    const slotH = isShortLandscape ? 64 : isPortrait ? 78 : 88;
    const railY = topSafe + slotH / 2 + 22;

    // Draw workbench wooden/slate rail backdrop plate
    const totalRailW = slotCount * slotW + (slotCount - 1) * slotGap;
    const platePadX = 20;
    const platePadY = 16;
    const plateBg = this.add.graphics();
    plateBg.fillStyle(0x0f172a, 0.72);
    plateBg.lineStyle(3, isIsolating ? 0xf43f5e : 0x8b5cf6, 0.88);
    plateBg.fillRoundedRect(
      w / 2 - totalRailW / 2 - platePadX,
      railY - slotH / 2 - platePadY,
      totalRailW + platePadX * 2,
      slotH + platePadY * 2,
      20,
    );
    plateBg.strokeRoundedRect(
      w / 2 - totalRailW / 2 - platePadX,
      railY - slotH / 2 - platePadY,
      totalRailW + platePadX * 2,
      slotH + platePadY * 2,
      20,
    );
    this.railContainer?.add(plateBg);

    // Create Slots
    const startX = w / 2 - totalRailW / 2 + slotW / 2;
    for (let i = 0; i < slotCount; i++) {
      const sx = startX + i * (slotW + slotGap);
      const slotDef = this.currentMission.slots[i];
      const roleVis = ROLE_VISUALS[slotDef.role];

      // Draw connector between slots for Agglutinative/Affix chains
      if (!isIsolating && i < slotCount - 1) {
        const conn = this.add.graphics();
        const midX = sx + slotW / 2 + slotGap / 2;
        conn.fillStyle(0xfbbf24, 0.9);
        conn.fillRoundedRect(midX - slotGap / 2 - 4, railY - 6, slotGap + 8, 12, 4);
        this.railContainer?.add(conn);
      }

      const c = this.add.container(sx, railY);
      const bg = this.add.graphics();
      this.drawSlotGraphics(bg, slotW, slotH, roleVis.fillHex, isIsolating, false);

      const glossLabel = this.add
        .text(0, -10, `[${slotDef.gloss}]`, {
          fontFamily: 'SpaceMono, monospace',
          fontSize: slotW < 110 ? '12px' : '14px',
          color: '#e2e8f0',
          fontStyle: 'bold',
        })
        .setOrigin(0.5);

      const label = this.add
        .text(0, 14, roleVis.shortLabel, {
          fontFamily: 'VarelaRound, sans-serif',
          fontSize: slotW < 110 ? '11px' : '12px',
          color: '#cbd5e1',
        })
        .setOrigin(0.5);

      c.add([bg, glossLabel, label]);
      this.railContainer?.add(c);

      this.slotVisuals.push({
        index: i,
        container: c,
        bg,
        label,
        glossLabel,
        x: sx,
        y: railY,
        w: slotW,
        h: slotH,
        filledTile: null,
      });
    }

    // Position Combined Word Preview Strip below the rail
    const previewY = railY + slotH / 2 + (isShortLandscape ? 26 : 38);
    this.previewText?.setFontSize(w < 520 ? '13px' : '17px');
    this.previewText?.setWordWrapWidth(Math.max(240, w - 48), true);
    this.previewText?.setAlign('center');
    this.previewText?.setPosition(w / 2, previewY);
    this.updatePreviewStrip();

    // Create Tray Tiles (responsive 1 or 2 rows)
    const tiles = this.currentMission.trayTiles;
    const cols = isPortrait ? Math.min(3, tiles.length) : tiles.length;
    const rows = Math.ceil(tiles.length / cols);
    const trayMaxW = Math.min(w - (w > 760 ? 200 : 24), 820);
    const tileGapX = isPortrait ? 10 : 14;
    const tileGapY = isShortLandscape ? 8 : 14;
    const tileW = Math.min(
      isShortLandscape ? 116 : 142,
      Math.floor((trayMaxW - tileGapX * (cols - 1)) / cols),
    );
    const tileH = isShortLandscape ? 60 : isPortrait ? 76 : 84;

    const trayCenterY = Math.min(
      h - tileH / 2 - (isShortLandscape ? 14 : 26),
      previewY + (isShortLandscape ? 54 : 84) + ((rows - 1) * (tileH + tileGapY)) / 2,
    );

    tiles.forEach((def, idx) => {
      const row = Math.floor(idx / cols);
      const col = idx % cols;
      const itemsInRow = row === rows - 1 ? tiles.length - row * cols : cols;
      const rowW = itemsInRow * tileW + (itemsInRow - 1) * tileGapX;
      const tx = w / 2 - rowW / 2 + tileW / 2 + col * (tileW + tileGapX);
      const ty = trayCenterY - ((rows - 1) * (tileH + tileGapY)) / 2 + row * (tileH + tileGapY);

      const tv = this.createTileVisual(def, tx, ty, tileW, tileH, isIsolating);
      this.tileVisuals.push(tv);
      this.trayContainer?.add(tv.container);
    });

    // Re-apply placed tiles if resizing mid-mission
    if (preservePlaced) {
      prevPlacedIds.forEach((tid, slotIdx) => {
        if (!tid) return;
        const tv = this.tileVisuals.find((t) => t.def.id === tid);
        const sv = this.slotVisuals[slotIdx];
        if (tv && sv) {
          this.placed[slotIdx] = tv.def;
          sv.filledTile = tv;
          tv.placedSlotIndex = slotIdx;
          tv.container.setPosition(sv.x, sv.y);
          this.drawSlotGraphics(sv.bg, sv.w, sv.h, ROLE_VISUALS[tv.def.role].fillHex, isIsolating, true);
        }
      });
      this.updatePreviewStrip();
    }

    this.drawTutorialSpotlight();
  }

  private drawSlotGraphics(
    g: Phaser.GameObjects.Graphics,
    w: number,
    h: number,
    accentHex: number,
    isIsolating: boolean,
    filled: boolean,
  ): void {
    g.clear();
    g.fillStyle(filled ? 0x1e293b : 0x0f172a, filled ? 0.95 : 0.72);
    g.lineStyle(filled ? 3 : 2.5, accentHex, filled ? 1 : 0.75);
    g.fillRoundedRect(-w / 2, -h / 2, w, h, isIsolating ? 16 : 12);
    g.strokeRoundedRect(-w / 2, -h / 2, w, h, isIsolating ? 16 : 12);

    // Subtle Lego stud indicators on top of agglutinative/affix slots
    if (!isIsolating) {
      g.fillStyle(accentHex, filled ? 0.9 : 0.45);
      g.fillRoundedRect(-w * 0.26, -h / 2 - 5, w * 0.18, 6, 3);
      g.fillRoundedRect(w * 0.08, -h / 2 - 5, w * 0.18, 6, 3);
    }
  }

  private createTileVisual(
    def: MorphemeTileDef,
    x: number,
    y: number,
    w: number,
    h: number,
    isIsolating: boolean,
  ): TileVisual {
    const roleVis = ROLE_VISUALS[def.role];
    const container = this.add.container(x, y);

    const glowRing = this.add.graphics();
    const bg = this.add.graphics();

    // Draw vibrant Lego-style or stepping-stone tile
    const radius = isIsolating ? 16 : 12;
    // Shadow
    bg.fillStyle(0x000000, 0.28);
    bg.fillRoundedRect(-w / 2, -h / 2 + 5, w, h, radius);
    // Main base (darker bevel)
    bg.fillStyle(roleVis.darkHex, 1);
    bg.fillRoundedRect(-w / 2, -h / 2, w, h, radius);
    // Bright top face
    bg.fillStyle(roleVis.fillHex, 1);
    bg.fillRoundedRect(-w / 2 + 2, -h / 2 + 2, w - 4, h - 8, radius - 2);
    // Glossy top highlight strip
    bg.fillStyle(0xffffff, 0.22);
    bg.fillRoundedRect(-w / 2 + 8, -h / 2 + 5, w - 16, 8, 4);

    // Lego studs for bound/agglutinative pieces
    if (def.bound || !isIsolating) {
      bg.fillStyle(roleVis.fillHex, 1);
      bg.lineStyle(2, roleVis.darkHex, 1);
      bg.fillRoundedRect(-w * 0.28, -h / 2 - 6, w * 0.2, 8, 3);
      bg.strokeRoundedRect(-w * 0.28, -h / 2 - 6, w * 0.2, 8, 3);
      bg.fillRoundedRect(w * 0.08, -h / 2 - 6, w * 0.2, 8, 3);
      bg.strokeRoundedRect(w * 0.08, -h / 2 - 6, w * 0.2, 8, 3);
    }

    const surfaceTxt = this.add
      .text(0, -14, def.surface, {
        fontFamily: 'LilitaOne, sans-serif',
        fontSize: w < 110 ? '19px' : '23px',
        color: '#ffffff',
        stroke: '#0f172a',
        strokeThickness: 3,
      })
      .setOrigin(0.5);

    const glossTxt = this.add
      .text(0, 10, `[${def.gloss}]`, {
        fontFamily: 'SpaceMono, monospace',
        fontSize: w < 110 ? '11px' : '12px',
        color: '#0f172a',
        backgroundColor: 'rgba(255,255,255,0.88)',
        padding: { x: 5, y: 1 },
      })
      .setOrigin(0.5);

    const meaningTxt = this.add
      .text(0, h / 2 - 11, def.meaning, {
        fontFamily: 'VarelaRound, sans-serif',
        fontSize: '10px',
        color: '#fffbeb',
      })
      .setOrigin(0.5);

    container.add([glowRing, bg, surfaceTxt, glossTxt, meaningTxt]);
    container.setSize(w, h);
    container.setInteractive({ useHandCursor: true, draggable: true });

    const tv: TileVisual = {
      def,
      container,
      bg,
      glowRing,
      homeX: x,
      homeY: y,
      w,
      h,
      placedSlotIndex: null,
      dragStartX: x,
      dragStartY: y,
      isDragging: false,
    };

    container.on('pointerdown', () => {
      if (this.inputLocked || this.missionSolved) return;
      sound.unlockAndStart();

      // If already placed in a locked correct slot, allow gentle pulse
      if (tv.placedSlotIndex !== null) return;

      tv.dragStartX = container.x;
      tv.dragStartY = container.y;
      tv.isDragging = true;
      this.trayContainer?.bringToTop(container);
      sound.play('pickup');
      this.tweens.add({
        targets: container,
        scaleX: 1.08,
        scaleY: 1.08,
        duration: 90,
        ease: 'Back.easeOut',
      });
    });

    container.on('drag', (_pointer: Phaser.Input.Pointer, dragX: number, dragY: number) => {
      if (this.inputLocked || this.missionSolved || tv.placedSlotIndex !== null) return;
      container.x = dragX;
      container.y = dragY;
    });

    container.on('pointerup', () => {
      if (!tv.isDragging) return;
      tv.isDragging = false;
      if (this.inputLocked || this.missionSolved || tv.placedSlotIndex !== null) return;

      this.tweens.add({
        targets: container,
        scaleX: 1,
        scaleY: 1,
        duration: 100,
      });

      const distMoved = Phaser.Math.Distance.Between(
        tv.dragStartX,
        tv.dragStartY,
        container.x,
        container.y,
      );

      if (distMoved <= 12) {
        // Tap / Click-to-snap!
        this.handleTapToSnap(tv);
      } else {
        // Drag release: check nearest slot
        this.handleDropSnap(tv);
      }
    });

    return tv;
  }

  private handleTapToSnap(tv: TileVisual): void {
    // During tutorial, guide to the active tutorial slot if it's the requested tile
    const tutSteps = this.currentMission.tutorialSteps;
    if (tutSteps && this.tutorialStepIndex < tutSteps.length) {
      const step = tutSteps[this.tutorialStepIndex];
      if (tv.def.id === step.tileId) {
        this.tryPlaceTileInSlot(tv, this.slotVisuals[step.slotIndex]);
        return;
      }
      // Clicked wrong tile during tutorial -> gentle guidance without losing moves
      this.wobbleTileHome(tv);
      sound.play('error');
      gameBus.emit('scene:feedback', {
        message: step.prompt,
        kind: 'warn',
      });
      return;
    }

    // Find first empty slot that accepts this exact tile
    const exactSlot = this.slotVisuals.find(
      (sv) =>
        sv.filledTile === null &&
        this.currentMission.slots[sv.index].acceptedTileId === tv.def.id,
    );
    if (exactSlot) {
      this.tryPlaceTileInSlot(tv, exactSlot);
      return;
    }

    // Otherwise try the first empty slot so the player receives constructive feedback
    const firstEmpty = this.slotVisuals.find((sv) => sv.filledTile === null);
    if (firstEmpty) {
      this.tryPlaceTileInSlot(tv, firstEmpty);
    } else {
      this.wobbleTileHome(tv);
    }
  }

  private handleDropSnap(tv: TileVisual): void {
    let closestSlot: SlotVisual | null = null;
    let bestDist = Infinity;

    for (const sv of this.slotVisuals) {
      if (sv.filledTile !== null) continue;
      const d = Phaser.Math.Distance.Between(tv.container.x, tv.container.y, sv.x, sv.y);
      if (d < Math.max(sv.w, sv.h) * 0.95 && d < bestDist) {
        bestDist = d;
        closestSlot = sv;
      }
    }

    if (closestSlot) {
      this.tryPlaceTileInSlot(tv, closestSlot);
    } else {
      this.returnTileHome(tv);
    }
  }

  private tryPlaceTileInSlot(tv: TileVisual, sv: SlotVisual): void {
    const slotDef = this.currentMission.slots[sv.index];

    if (slotDef.acceptedTileId === tv.def.id) {
      this.snapTileToSlot(tv, sv, false);
    } else {
      // Wrong tile or wrong slot!
      this.movesLeft = Math.max(0, this.movesLeft - 1);
      sound.play('error');
      this.wobbleTileHome(tv);

      // Give clear, encouraging K-12 diagnostic hint
      const belongsElsewhere = this.currentMission.slots.some(
        (s) => s.acceptedTileId === tv.def.id,
      );
      const hintMsg = belongsElsewhere
        ? `Close! "${tv.def.surface}" belongs in a different slot. ${slotDef.slotHint}`
        : `Not quite! "${tv.def.surface}" [${tv.def.gloss}] isn't needed here. ${slotDef.slotHint}`;

      gameBus.emit('scene:feedback', { message: hintMsg, kind: 'warn' });
      this.emitBoardUpdate('scene:chainUpdated');

      if (this.movesLeft <= 0) {
        this.inputLocked = true;
        this.time.delayedCall(350, () => {
          gameBus.emit('scene:outOfMoves', { mission: this.currentMission });
        });
      }
    }
  }

  private snapTileToSlot(tv: TileVisual, sv: SlotVisual, instant: boolean): void {
    tv.placedSlotIndex = sv.index;
    sv.filledTile = tv;
    this.placed[sv.index] = tv.def;
    const isIsolating = this.currentMission.joiner === ' ';
    const roleVis = ROLE_VISUALS[tv.def.role];

    this.drawSlotGraphics(sv.bg, sv.w, sv.h, roleVis.fillHex, isIsolating, true);

    if (instant) {
      tv.container.setPosition(sv.x, sv.y);
    } else {
      this.tweens.add({
        targets: tv.container,
        x: sv.x,
        y: sv.y,
        duration: 180,
        ease: 'Back.easeOut',
      });
    }

    // Sparkle Glow Pulse + Chime!
    const filledCount = this.placed.filter(Boolean).length;
    if (!instant) {
      sound.play('snap', 0.96 + filledCount * 0.06);
      sound.play('sparkle', 1.0 + filledCount * 0.08);
      this.triggerSparkleGlow(tv, roleVis.fillHex);
      this.bounceMascot();
    }

    // Advance tutorial step if applicable
    if (this.currentMission.tutorialSteps) {
      while (
        this.tutorialStepIndex < this.currentMission.tutorialSteps.length &&
        this.placed[this.currentMission.tutorialSteps[this.tutorialStepIndex].slotIndex] !== null
      ) {
        this.tutorialStepIndex++;
      }
    }

    this.updatePreviewStrip();
    this.drawTutorialSpotlight();
    this.emitBoardUpdate('scene:chainUpdated');

    // Check if full chain is complete!
    if (this.placed.every((p) => p !== null)) {
      this.handleMissionComplete(instant);
    }
  }

  private triggerSparkleGlow(tv: TileVisual, colorHex: number): void {
    // Bright color pulse ring around tile
    tv.glowRing.clear();
    tv.glowRing.lineStyle(6, 0xffffff, 0.95);
    tv.glowRing.strokeRoundedRect(-tv.w / 2 - 4, -tv.h / 2 - 4, tv.w + 8, tv.h + 8, 16);
    tv.glowRing.setAlpha(1);

    this.tweens.add({
      targets: tv.glowRing,
      alpha: 0,
      duration: 460,
      ease: 'Quad.easeOut',
    });

    this.tweens.add({
      targets: tv.container,
      scaleX: 1.12,
      scaleY: 1.12,
      duration: 130,
      yoyo: true,
      ease: 'Quad.easeOut',
    });

    this.spawnSparkleBurst(tv.container.x, tv.container.y, colorHex, 14);
  }

  private spawnSparkleBurst(x: number, y: number, colorHex: number, count: number): void {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + Phaser.Math.FloatBetween(-0.2, 0.2);
      const dist = Phaser.Math.FloatBetween(36, 92);
      const star = this.add.image(x, y, 'sparkle_star');
      star.setDepth(40);
      star.setTint(i % 2 === 0 ? 0xfef08a : colorHex);
      star.setScale(Phaser.Math.FloatBetween(0.35, 0.75));
      this.tweens.add({
        targets: star,
        x: x + Math.cos(angle) * dist,
        y: y + Math.sin(angle) * dist,
        alpha: 0,
        scale: 0.1,
        angle: Phaser.Math.Between(-180, 180),
        duration: Phaser.Math.Between(360, 620),
        ease: 'Cubic.easeOut',
        onComplete: () => star.destroy(),
      });
    }
  }

  private bounceMascot(): void {
    if (!this.mascot || !this.mascot.visible) return;
    this.tweens.add({
      targets: this.mascot,
      y: this.scale.height - 6,
      duration: 160,
      yoyo: true,
      ease: 'Sine.easeOut',
    });
  }

  private returnTileHome(tv: TileVisual): void {
    this.tweens.add({
      targets: tv.container,
      x: tv.homeX,
      y: tv.homeY,
      duration: 200,
      ease: 'Back.easeOut',
    });
  }

  private wobbleTileHome(tv: TileVisual): void {
    this.tweens.add({
      targets: tv.container,
      x: tv.container.x + 12,
      duration: 55,
      yoyo: true,
      repeat: 2,
      onComplete: () => this.returnTileHome(tv),
    });
  }

  private updatePreviewStrip(): void {
    if (!this.previewText || !this.previewPlate) return;
    const combined = buildCombinedSurface(this.currentMission, this.placed);
    const label = combined
      ? this.currentMission.joiner === ' '
        ? `Phrase:  ${combined}`
        : `Word Chain:  ${combined}`
      : this.currentMission.joiner === ' '
        ? 'Snap free helper words onto the stones above!'
        : 'Snap morpheme Lego bricks into the chain above!';

    this.previewText.setText(label);
    const bounds = this.previewText.getBounds();
    this.previewPlate.clear();
    this.previewPlate.fillStyle(0x0f172a, 0.82);
    this.previewPlate.lineStyle(2, combined ? 0xfbbf24 : 0x475569, 0.9);
    this.previewPlate.fillRoundedRect(
      bounds.x - 16,
      bounds.y - 6,
      bounds.width + 32,
      bounds.height + 12,
      12,
    );
    this.previewPlate.strokeRoundedRect(
      bounds.x - 16,
      bounds.y - 6,
      bounds.width + 32,
      bounds.height + 12,
      12,
    );
  }

  private drawTutorialSpotlight(): void {
    if (!this.tutorialRing) return;
    this.tutorialRing.clear();
    const steps = this.currentMission.tutorialSteps;
    if (!steps || this.tutorialStepIndex >= steps.length) return;

    const step = steps[this.tutorialStepIndex];
    const targetTile = this.tileVisuals.find((t) => t.def.id === step.tileId);
    const targetSlot = this.slotVisuals[step.slotIndex];
    if (!targetTile || !targetSlot) return;

    const pulse = 0.55 + 0.45 * Math.sin(this.simTime * 6);
    this.tutorialRing.lineStyle(4, 0xfef08a, pulse);
    this.tutorialRing.strokeRoundedRect(
      targetTile.container.x - targetTile.w / 2 - 6,
      targetTile.container.y - targetTile.h / 2 - 6,
      targetTile.w + 12,
      targetTile.h + 12,
      16,
    );
    this.tutorialRing.strokeRoundedRect(
      targetSlot.x - targetSlot.w / 2 - 6,
      targetSlot.y - targetSlot.h / 2 - 6,
      targetSlot.w + 12,
      targetSlot.h + 12,
      16,
    );
  }

  private handleMissionComplete(instant: boolean): void {
    this.missionSolved = true;
    this.inputLocked = true;
    this.tutorialRing?.clear();

    const combinedSurface = buildCombinedSurface(this.currentMission, this.placed);
    const glossString = buildGlossString(this.currentMission, this.placed);

    const prog = this.onMissionWon
      ? this.onMissionWon(this.currentMission, this.movesLeft)
      : { rewardLP: this.currentMission.rewardLP, bonusLP: 0, isFirstClear: true };

    if (!instant) {
      sound.play('complete');
      // Cascade sparkle wave across the completed word chain!
      this.slotVisuals.forEach((sv, idx) => {
        this.time.delayedCall(idx * 120, () => {
          if (sv.filledTile) {
            this.triggerSparkleGlow(sv.filledTile, ROLE_VISUALS[sv.filledTile.def.role].fillHex);
          }
        });
      });
    }

    const delay = instant ? 50 : 720;
    this.time.delayedCall(delay, () => {
      gameBus.emit('scene:missionComplete', {
        mission: this.currentMission,
        combinedSurface,
        glossString,
        rewardLP: prog.rewardLP,
        bonusLP: prog.bonusLP,
        isFirstClear: prog.isFirstClear,
        hasNext: this.currentMission.index < MISSIONS.length - 1,
      });
    });
  }

  private emitBoardUpdate(event: 'scene:missionLoaded' | 'scene:chainUpdated'): void {
    const steps = this.currentMission.tutorialSteps;
    const tutorialPrompt =
      steps && this.tutorialStepIndex < steps.length
        ? steps[this.tutorialStepIndex].prompt
        : null;

    gameBus.emit(event, {
      mission: this.currentMission,
      movesLeft: this.movesLeft,
      placed: [...this.placed],
      tutorialPrompt,
    });
    gameBus.emit('state:changed');
  }

  update(_time: number, delta: number): void {
    const dt = Math.min(delta / 1000, 0.05);
    this.simTime += dt;

    // Animate warm floating dust motes
    const w = this.scale.width;
    const h = this.scale.height;
    for (const p of this.dustParticles) {
      p.sprite.x += p.vx * dt;
      p.sprite.y += p.vy * dt;
      p.sprite.alpha = p.baseAlpha * (0.65 + 0.35 * Math.sin(this.simTime * 2 + p.phase));
      if (p.sprite.y < -10) p.sprite.y = h + 10;
      if (p.sprite.x < -10) p.sprite.x = w + 10;
      if (p.sprite.x > w + 10) p.sprite.x = -10;
    }

    // Pulse tutorial spotlight ring smoothly
    if (
      this.currentMission.tutorialSteps &&
      this.tutorialStepIndex < this.currentMission.tutorialSteps.length &&
      !this.missionSolved
    ) {
      this.drawTutorialSpotlight();
    }
  }
}
