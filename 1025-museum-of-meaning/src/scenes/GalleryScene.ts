import Phaser from 'phaser';
import { AESTHETIC_LENSES, ARTWORKS, getArtworkById } from '../data/content';
import type { GalleryGameState } from '../state';
import type { RoomSlotConfig, VisitorKind } from '../types';

interface StationVisual {
  config: RoomSlotConfig;
  container: Phaser.GameObjects.Container;
  frameBg: Phaser.GameObjects.Graphics;
  pulseRing: Phaser.GameObjects.Arc;
  plusLabel: Phaser.GameObjects.Text;
  artSprite: Phaser.GameObjects.Image | null;
  lensBadge: Phaser.GameObjects.Arc;
  plaqueRect: Phaser.GameObjects.Rectangle;
  spotlight: Phaser.GameObjects.Graphics;
  hitZone: Phaser.GameObjects.Zone;
}

interface VisitorVisual {
  slotId: string;
  kind: VisitorKind;
  container: Phaser.GameObjects.Container;
  sprite: Phaser.GameObjects.Image;
  bubbleBg: Phaser.GameObjects.Graphics;
  bubbleText: Phaser.GameObjects.Text;
  hitZone: Phaser.GameObjects.Zone;
  targetX: number;
  targetY: number;
  arrived: boolean;
  answered: boolean;
  bobPhase: number;
}

export class GalleryScene extends Phaser.Scene {
  private gameState!: GalleryGameState;
  private floorTile!: Phaser.GameObjects.TileSprite;
  private archGfx!: Phaser.GameObjects.Graphics;
  private roomBannerText!: Phaser.GameObjects.Text;
  private plants: Phaser.GameObjects.Image[] = [];
  private curatorContainer!: Phaser.GameObjects.Container;
  private curatorSprite!: Phaser.GameObjects.Image;
  private curatorTarget = { x: 640, y: 480 };
  private curatorBob = 0;
  private stations = new Map<string, StationVisual>();
  private visitors = new Map<string, VisitorVisual>();
  private sparkleGfx!: Phaser.GameObjects.Graphics;
  private sparkles: { x: number; y: number; vx: number; vy: number; life: number; color: number; size: number }[] = [];
  private elapsed = 0;

  // Room world bounds computed dynamically on resize
  private roomRect = { x: 60, y: 76, w: 1160, h: 580 };
  private onResizeBound?: () => void;
  private unsubscribers: (() => void)[] = [];

  constructor() {
    super('GalleryScene');
  }

  init(data: { gameState: GalleryGameState }): void {
    this.gameState = data.gameState;
    this.stations.clear();
    this.visitors.clear();
    this.plants = [];
    this.sparkles = [];
    this.unsubscribers = [];
  }

  preload(): void {
    this.load.image('gallery_floor', 'assets/backgrounds/gallery_floor.png');
    this.load.image('curator', 'assets/sprites/curator.png');
    this.load.image('visitor_student', 'assets/sprites/visitor_student.png');
    this.load.image('visitor_skeptic', 'assets/sprites/visitor_skeptic.png');
    this.load.image('visitor_lover', 'assets/sprites/visitor_lover.png');
    this.load.image('pedestal', 'assets/sprites/pedestal.png');
    this.load.image('plant', 'assets/sprites/plant.png');

    for (const art of ARTWORKS) {
      this.load.image(art.textureKey, `assets/artworks/${art.textureKey}.png`);
    }
  }

  create(): void {
    const w = this.scale.width;
    const h = this.scale.height;

    this.floorTile = this.add.tileSprite(0, 0, w, h, 'gallery_floor').setOrigin(0, 0);
    this.floorTile.setTileScale(0.32, 0.32);

    this.archGfx = this.add.graphics();
    this.roomBannerText = this.add
      .text(w / 2, 100, '', {
        fontFamily: 'SpectralDisplay, Georgia, serif',
        fontSize: '20px',
        color: '#6b5b47',
      })
      .setOrigin(0.5, 0.5)
      .setAlpha(0.82);

    // Decorative potted plants
    for (let i = 0; i < 2; i++) {
      const p = this.add.image(0, 0, 'plant').setOrigin(0.5, 0.96);
      this.plants.push(p);
    }

    // Curator character
    this.curatorContainer = this.add.container(w * 0.5, h * 0.72).setDepth(35);
    const shadow = this.add.ellipse(0, 0, 44, 14, 0x1a140f, 0.25);
    this.curatorSprite = this.add.image(0, 2, 'curator').setOrigin(0.5, 0.98);
    this.curatorContainer.add([shadow, this.curatorSprite]);

    this.sparkleGfx = this.add.graphics().setDepth(60);

    // Click on floor to walk curator around
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer, currentlyOver: Phaser.GameObjects.GameObject[]) => {
      if (this.gameState.screen !== 'playing' || this.gameState.activeModal) return;
      if (currentlyOver.length > 0) return;
      const clampedX = Phaser.Math.Clamp(pointer.x, this.roomRect.x + 48, this.roomRect.x + this.roomRect.w - 48);
      const clampedY = Phaser.Math.Clamp(pointer.y, this.roomRect.y + this.roomRect.h * 0.34, this.roomRect.y + this.roomRect.h - 36);
      this.curatorTarget.x = clampedX;
      this.curatorTarget.y = clampedY;
    });

    this.buildRoomStations();
    this.layoutScene();

    this.onResizeBound = () => this.layoutScene();
    this.scale.on('resize', this.onResizeBound);

    // Bind gameState events
    const onRoomChanged = () => {
      this.buildRoomStations();
      this.layoutScene();
    };
    const onSlotCurated = (payload: { slotId: string; artworkId: string; lensId: string }) => {
      this.refreshStationVisual(payload.slotId);
      this.spawnVisitorForSlot(payload.slotId);
      const st = this.stations.get(payload.slotId);
      if (st) {
        this.emitSparkles(st.container.x, st.container.y - 20, 0xc4933b, 14);
      }
    };
    const onCritiqueResolved = (payload: { slotId: string }) => {
      const vis = this.visitors.get(payload.slotId);
      if (vis) {
        vis.answered = true;
        this.drawVisitorBubble(vis);
        this.emitSparkles(vis.container.x, vis.container.y - 72, 0xe8b94d, 22);
      }
      this.refreshStationVisual(payload.slotId);
    };

    this.gameState.on('roomChanged', onRoomChanged);
    this.gameState.on('slotCurated', onSlotCurated);
    this.gameState.on('critiqueResolved', onCritiqueResolved);

    this.unsubscribers.push(
      () => this.gameState.off('roomChanged', onRoomChanged),
      () => this.gameState.off('slotCurated', onSlotCurated),
      () => this.gameState.off('critiqueResolved', onCritiqueResolved),
    );

    this.events.once('shutdown', () => {
      if (this.onResizeBound) {
        this.scale.off('resize', this.onResizeBound);
      }
      for (const unsub of this.unsubscribers) unsub();
      this.unsubscribers = [];
    });

    this.events.emit('sceneReady');
  }

  private clearRoomObjects(): void {
    for (const st of this.stations.values()) {
      st.spotlight.destroy();
      st.container.destroy();
      st.hitZone.destroy();
    }
    this.stations.clear();

    for (const vis of this.visitors.values()) {
      vis.container.destroy();
      vis.hitZone.destroy();
    }
    this.visitors.clear();
  }

  private buildRoomStations(): void {
    this.clearRoomObjects();
    const room = this.gameState.currentRoom;

    for (const slotCfg of room.slots) {
      const spotlight = this.add.graphics().setDepth(5);
      const container = this.add.container(0, 0).setDepth(slotCfg.displayType === 'wall' ? 12 : 24);
      const frameBg = this.add.graphics();
      const pulseRing = this.add.circle(0, 0, 30, 0xc4933b, 0.18).setStrokeStyle(2.5, 0xc4933b, 0.85);
      const plusLabel = this.add
        .text(0, 0, '+', {
          fontFamily: 'SpectralDisplay, Georgia, serif',
          fontSize: '30px',
          color: '#9c7023',
        })
        .setOrigin(0.5, 0.5);

      const lensBadge = this.add.circle(38, 38, 9, 0x2b679b, 1).setStrokeStyle(2, 0xffffff, 1).setVisible(false);
      const plaqueRect = this.add
        .rectangle(58, 12, 22, 15, 0xfffdf9, 0.95)
        .setStrokeStyle(1.2, 0xbfb29d, 1)
        .setVisible(false);

      container.add([frameBg, pulseRing, plusLabel, plaqueRect, lensBadge]);

      const hitZone = this.add
        .zone(0, 0, 120, 120)
        .setOrigin(0.5, 0.5)
        .setInteractive({ useHandCursor: true })
        .setDepth(30);

      hitZone.on('pointerdown', () => {
        if (this.gameState.screen !== 'playing' || this.gameState.activeModal) return;
        this.curatorTarget.x = container.x;
        this.curatorTarget.y = Math.min(this.roomRect.y + this.roomRect.h - 46, container.y + 92);
        this.gameState.emit('requestOpenCuration', slotCfg.id);
      });

      const visual: StationVisual = {
        config: slotCfg,
        container,
        frameBg,
        pulseRing,
        plusLabel,
        artSprite: null,
        lensBadge,
        plaqueRect,
        spotlight,
        hitZone,
      };
      this.stations.set(slotCfg.id, visual);
      this.refreshStationVisual(slotCfg.id);
    }
  }

  private refreshStationVisual(slotId: string): void {
    const st = this.stations.get(slotId);
    const slotState = this.gameState.getSlot(slotId);
    if (!st || !slotState) return;

    const isPedestal = st.config.displayType === 'pedestal';
    const scaleFactor = this.getScaleFactor();
    const frameW = Math.round((isPedestal ? 92 : 112) * scaleFactor);
    const frameH = Math.round((isPedestal ? 92 : 104) * scaleFactor);

    st.frameBg.clear();
    if (isPedestal) {
      // Soft floor shadow + pedestal visual drawn via image or subtle base
      st.frameBg.fillStyle(0x1f1912, 0.16);
      st.frameBg.fillEllipse(0, 32 * scaleFactor, 92 * scaleFactor, 26 * scaleFactor);
    } else {
      // Geometric wall alcove frame
      st.frameBg.fillStyle(0x1f1912, 0.14);
      st.frameBg.fillRoundedRect(-frameW / 2 + 4, -frameH / 2 + 5, frameW, frameH, 8);
      st.frameBg.fillStyle(0xfffdf9, 1);
      st.frameBg.fillRoundedRect(-frameW / 2, -frameH / 2, frameW, frameH, 8);
      const borderCol = slotState.lensId ? AESTHETIC_LENSES[slotState.lensId].colorInt : 0xc4933b;
      st.frameBg.lineStyle(slotState.artworkId ? 3.5 : 2.5, borderCol, slotState.artworkId ? 1 : 0.72);
      st.frameBg.strokeRoundedRect(-frameW / 2, -frameH / 2, frameW, frameH, 8);
    }

    // Ensure pedestal sprite exists under pedestal slot
    const existingPed = st.container.getByName('pedestal_base') as Phaser.GameObjects.Image | null;
    if (isPedestal) {
      if (!existingPed) {
        const ped = this.add.image(0, 34 * scaleFactor, 'pedestal').setOrigin(0.5, 0.96).setName('pedestal_base');
        st.container.addAt(ped, 1);
        ped.setScale(0.36 * scaleFactor);
      } else {
        existingPed.setPosition(0, 34 * scaleFactor);
        existingPed.setScale(0.36 * scaleFactor);
      }
    }

    const artwork = getArtworkById(slotState.artworkId);
    if (artwork) {
      st.pulseRing.setVisible(false);
      st.plusLabel.setVisible(false);

      if (!st.artSprite) {
        st.artSprite = this.add.image(0, 0, artwork.textureKey).setOrigin(0.5, 0.5);
        st.container.add(st.artSprite);
      } else {
        st.artSprite.setTexture(artwork.textureKey);
      }

      // Padded power-of-two textures have bottom-anchored opaque artwork regions;
      // align using each texture's true opaque center and opaque size (~320px).
      const opaqueCenterY: Record<string, number> = {
        art_fresco: 0.50,
        art_bowl: 0.50,
        art_mural: 0.53,
        art_pixel: 0.68,
        art_textile: 0.69,
        art_kinetic: 0.69,
        art_monochrome: 0.68,
        art_mask: 0.68,
      };
      const originY = opaqueCenterY[artwork.textureKey] ?? 0.5;
      st.artSprite.setOrigin(0.5, originY);

      const targetSize = (isPedestal ? 74 : 84) * scaleFactor;
      const artScale = targetSize / 320;
      st.artSprite.setScale(artScale);
      st.artSprite.setPosition(0, isPedestal ? -44 * scaleFactor : 0);
      st.artSprite.setVisible(true);

      if (slotState.lensId) {
        const lens = AESTHETIC_LENSES[slotState.lensId];
        st.lensBadge
          .setFillStyle(lens.colorInt, 1)
          .setPosition(frameW * 0.44, frameH * 0.44)
          .setVisible(true);
        st.container.bringToTop(st.lensBadge);
      }

      st.plaqueRect
        .setPosition(frameW * 0.5 + 16 * scaleFactor, 12 * scaleFactor)
        .setVisible(Boolean(slotState.plaqueText));
    } else {
      if (st.artSprite) {
        st.artSprite.setVisible(false);
      }
      st.lensBadge.setVisible(false);
      st.plaqueRect.setVisible(false);
      st.pulseRing.setPosition(0, isPedestal ? -28 * scaleFactor : 0).setVisible(true);
      st.plusLabel.setPosition(0, isPedestal ? -28 * scaleFactor : 0).setVisible(true);
    }
  }

  private spawnVisitorForSlot(slotId: string): void {
    const slotState = this.gameState.getSlot(slotId);
    const st = this.stations.get(slotId);
    if (!slotState?.artworkId || !st) return;

    const artwork = getArtworkById(slotState.artworkId);
    if (!artwork) return;

    const existing = this.visitors.get(slotId);
    if (existing) {
      existing.container.destroy();
      existing.hitZone.destroy();
      this.visitors.delete(slotId);
    }

    const kind = artwork.critique.visitorKind;
    const texKey = `visitor_${kind}`;
    const startX = this.roomRect.x + this.roomRect.w * 0.5 + Phaser.Math.Between(-50, 50);
    const startY = this.roomRect.y + this.roomRect.h - 14;
    const scaleFactor = this.getScaleFactor();

    const container = this.add.container(startX, startY).setDepth(32);
    const shadow = this.add.ellipse(0, 0, 42 * scaleFactor, 13 * scaleFactor, 0x1a140f, 0.24);
    const sprite = this.add.image(0, 2, texKey).setOrigin(0.5, 0.98).setScale(0.36 * scaleFactor);
    const bubbleBg = this.add.graphics();
    const bubbleText = this.add
      .text(0, -112 * scaleFactor, '?', {
        fontFamily: 'SpectralDisplay, Georgia, serif',
        fontSize: `${Math.round(20 * scaleFactor)}px`,
        color: '#fffdf9',
      })
      .setOrigin(0.5, 0.5);

    container.add([shadow, sprite, bubbleBg, bubbleText]);

    const hitZone = this.add
      .zone(startX, startY - 52 * scaleFactor, 86 * scaleFactor, 124 * scaleFactor)
      .setOrigin(0.5, 0.5)
      .setInteractive({ useHandCursor: true })
      .setDepth(42);

    hitZone.on('pointerdown', () => {
      if (this.gameState.screen !== 'playing' || this.gameState.activeModal) return;
      const vis = this.visitors.get(slotId);
      if (!vis || !vis.arrived) return;
      this.curatorTarget.x = Phaser.Math.Clamp(vis.container.x + 56 * scaleFactor, this.roomRect.x + 50, this.roomRect.x + this.roomRect.w - 50);
      this.curatorTarget.y = vis.container.y + 8;
      this.gameState.emit('requestOpenCritique', slotId);
    });

    const targetOffsetX = st.config.nx < 0.4 ? 36 * scaleFactor : st.config.nx > 0.6 ? -36 * scaleFactor : -44 * scaleFactor;
    const targetOffsetY = st.config.displayType === 'pedestal' ? 88 * scaleFactor : 112 * scaleFactor;

    const visitorVisual: VisitorVisual = {
      slotId,
      kind,
      container,
      sprite,
      bubbleBg,
      bubbleText,
      hitZone,
      targetX: st.container.x + targetOffsetX,
      targetY: Math.min(this.roomRect.y + this.roomRect.h - 42, st.container.y + targetOffsetY),
      arrived: false,
      answered: false,
      bobPhase: Math.random() * Math.PI * 2,
    };

    this.drawVisitorBubble(visitorVisual);
    this.visitors.set(slotId, visitorVisual);
  }

  private drawVisitorBubble(vis: VisitorVisual): void {
    const sf = this.getScaleFactor();
    const by = -112 * sf;
    vis.bubbleBg.clear();
    if (!vis.arrived) {
      vis.bubbleText.setVisible(false);
      return;
    }
    const bgCol = vis.answered ? 0x2b7a57 : 0xc44a3f;
    vis.bubbleBg.fillStyle(bgCol, 1);
    vis.bubbleBg.lineStyle(2, 0xfffdf9, 1);
    vis.bubbleBg.fillCircle(0, by, 18 * sf);
    vis.bubbleBg.strokeCircle(0, by, 18 * sf);
    vis.bubbleText
      .setPosition(0, by)
      .setText(vis.answered ? '★' : '?')
      .setVisible(true);
  }

  private getScaleFactor(): number {
    const w = this.scale.width;
    const h = this.scale.height;
    return Phaser.Math.Clamp(Math.min(w / 1180, h / 680), 0.56, 1.15);
  }

  private layoutScene(): void {
    const w = this.scale.width;
    const h = this.scale.height;
    const sf = this.getScaleFactor();

    this.floorTile.setSize(w, h);

    // Reserve clean top margin for HUD & bottom margin for Guide Banner
    const isNarrow = w < 680;
    const topPad = isNarrow ? Math.max(122, h * 0.15) : Math.max(66, h * 0.11);
    const botPad = Math.max(76, h * 0.13);
    const sidePad = Math.max(18, w * 0.04);
    this.roomRect = {
      x: sidePad,
      y: topPad,
      w: Math.max(300, w - sidePad * 2),
      h: Math.max(260, h - topPad - botPad),
    };

    const r = this.roomRect;
    const wallH = Math.round(r.h * 0.34);

    // Architectural modern museum walls, wainscoting, brass rail & bench
    this.archGfx.clear();

    // Subtle outer vignette shadow
    this.archGfx.fillStyle(0x211b15, 0.35);
    this.archGfx.fillRoundedRect(r.x - 10, r.y - 10, r.w + 20, r.h + 20, 18);

    // Warm gallery back wall (cream plaster)
    this.archGfx.fillStyle(0xf5efe4, 1);
    this.archGfx.fillRoundedRect(r.x, r.y, r.w, wallH, { tl: 14, tr: 14, bl: 0, br: 0 });

    // Subtle vertical architectural wall panels
    this.archGfx.lineStyle(1, 0xe2d8c7, 0.8);
    const panelCount = 6;
    for (let i = 1; i < panelCount; i++) {
      const px = r.x + (r.w / panelCount) * i;
      this.archGfx.lineBetween(px, r.y + 8, px, r.y + wallH - 12);
    }

    // Warm brass picture rail & wooden baseboard
    this.archGfx.fillStyle(0xd9cdb9, 1);
    this.archGfx.fillRect(r.x, r.y + wallH - 12, r.w, 12);
    this.archGfx.fillStyle(0xc4933b, 0.9);
    this.archGfx.fillRect(r.x + 12, r.y + 14, r.w - 24, 3);

    // Floor contact shadow under back wall
    this.archGfx.fillStyle(0x1f1912, 0.12);
    this.archGfx.fillRect(r.x, r.y + wallH, r.w, 14);

    // Outer architectural border around gallery floor
    this.archGfx.lineStyle(3, 0xb89f7d, 0.85);
    this.archGfx.strokeRoundedRect(r.x, r.y, r.w, r.h, 14);

    // Sleek modern wooden museum bench near bottom center
    const benchW = Math.round(156 * sf);
    const benchH = Math.round(32 * sf);
    const benchX = r.x + r.w * 0.5 - benchW / 2;
    const benchY = r.y + r.h * 0.81;
    this.archGfx.fillStyle(0x1a140f, 0.16);
    this.archGfx.fillRoundedRect(benchX + 4, benchY + 6, benchW, benchH, 8);
    this.archGfx.fillStyle(0x7c593b, 1);
    this.archGfx.fillRoundedRect(benchX, benchY, benchW, benchH, 7);
    this.archGfx.lineStyle(2, 0x593d26, 1);
    this.archGfx.strokeRoundedRect(benchX, benchY, benchW, benchH, 7);
    this.archGfx.lineStyle(1, 0x9b7552, 0.65);
    this.archGfx.lineBetween(benchX + 10, benchY + benchH * 0.35, benchX + benchW - 10, benchY + benchH * 0.35);
    this.archGfx.lineBetween(benchX + 10, benchY + benchH * 0.65, benchX + benchW - 10, benchY + benchH * 0.65);

    // Subtle architectural room title engraved on top wall
    this.roomBannerText
      .setText(this.gameState.currentRoom.title.toUpperCase())
      .setFontSize(`${Math.round(14 * sf + 4)}px`)
      .setPosition(r.x + r.w * 0.5, r.y + 30 * sf);

    // Position potted plants in corners of the gallery
    if (this.plants.length >= 2) {
      this.plants[0]
        .setPosition(r.x + 42 * sf, r.y + wallH + 22 * sf)
        .setScale(0.38 * sf)
        .setDepth(18);
      this.plants[1]
        .setPosition(r.x + r.w - 42 * sf, r.y + wallH + 22 * sf)
        .setScale(0.38 * sf)
        .setDepth(18);
    }

    // Position stations & warm track-light spotlights
    for (const st of this.stations.values()) {
      const sx = r.x + r.w * st.config.nx;
      const sy =
        st.config.displayType === 'wall'
          ? r.y + wallH * 0.58
          : r.y + r.h * Math.max(0.52, st.config.ny);

      st.container.setPosition(sx, sy);
      st.hitZone.setPosition(sx, sy).setSize(130 * sf, 124 * sf);

      // Draw warm ceiling spotlight cone
      st.spotlight.clear();
      st.spotlight.fillStyle(0xfff5d6, 0.16);
      st.spotlight.beginPath();
      st.spotlight.moveTo(sx - 18 * sf, r.y + 10);
      st.spotlight.lineTo(sx + 18 * sf, r.y + 10);
      st.spotlight.lineTo(sx + 78 * sf, sy + 64 * sf);
      st.spotlight.lineTo(sx - 78 * sf, sy + 64 * sf);
      st.spotlight.closePath();
      st.spotlight.fillPath();

      this.refreshStationVisual(st.config.id);
    }

    // Reposition curator inside room bounds
    this.curatorSprite.setScale(0.38 * sf);
    if (this.curatorContainer.x < r.x + 40 || this.curatorContainer.x > r.x + r.w - 40) {
      this.curatorContainer.x = r.x + r.w * 0.5;
      this.curatorTarget.x = this.curatorContainer.x;
    }
    if (this.curatorContainer.y < r.y + wallH + 20 || this.curatorContainer.y > r.y + r.h - 30) {
      this.curatorContainer.y = r.y + r.h * 0.72;
      this.curatorTarget.y = this.curatorContainer.y;
    }

    // Update visitor positions/scales on resize
    for (const vis of this.visitors.values()) {
      vis.sprite.setScale(0.36 * sf);
      const st = this.stations.get(vis.slotId);
      if (st) {
        const targetOffsetX = st.config.nx < 0.4 ? 36 * sf : st.config.nx > 0.6 ? -36 * sf : -44 * sf;
        const targetOffsetY = st.config.displayType === 'pedestal' ? 88 * sf : 112 * sf;
        vis.targetX = st.container.x + targetOffsetX;
        vis.targetY = Math.min(r.y + r.h - 42, st.container.y + targetOffsetY);
        if (vis.arrived) {
          vis.container.setPosition(vis.targetX, vis.targetY);
        }
      }
      vis.hitZone.setPosition(vis.container.x, vis.container.y - 52 * sf).setSize(86 * sf, 124 * sf);
      this.drawVisitorBubble(vis);
    }
  }

  private emitSparkles(x: number, y: number, color: number, count: number): void {
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = 45 + Math.random() * 85;
      this.sparkles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 25,
        life: 0.7 + Math.random() * 0.45,
        color,
        size: 3 + Math.random() * 3.5,
      });
    }
  }

  stepSimulation(dtSec: number): void {
    this.elapsed += dtSec;

    // Pulse empty station rings gently
    const pulseScale = 1 + Math.sin(this.elapsed * 3.2) * 0.08;
    for (const st of this.stations.values()) {
      if (st.pulseRing.visible) {
        st.pulseRing.setScale(pulseScale);
      }
    }

    // Smooth curator movement
    const dx = this.curatorTarget.x - this.curatorContainer.x;
    const dy = this.curatorTarget.y - this.curatorContainer.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 3) {
      const speed = 260;
      const step = Math.min(dist, speed * dtSec);
      this.curatorContainer.x += (dx / dist) * step;
      this.curatorContainer.y += (dy / dist) * step;
      this.curatorBob += dtSec * 12;
      this.curatorSprite.y = 2 - Math.abs(Math.sin(this.curatorBob)) * 5;
      this.curatorSprite.setFlipX(dx < -2);
    } else {
      this.curatorSprite.y = 2 + Math.sin(this.elapsed * 2.2) * 1.2;
    }
    this.gameState.playerPos.x = this.curatorContainer.x;
    this.gameState.playerPos.y = this.curatorContainer.y;

    // Visitor movement & gentle bounce on speech bubbles
    const sf = this.getScaleFactor();
    for (const vis of this.visitors.values()) {
      if (!vis.arrived) {
        const vdx = vis.targetX - vis.container.x;
        const vdy = vis.targetY - vis.container.y;
        const vdist = Math.hypot(vdx, vdy);
        if (vdist <= 4) {
          vis.container.setPosition(vis.targetX, vis.targetY);
          vis.arrived = true;
          this.drawVisitorBubble(vis);
          this.gameState.markVisitorArrived(vis.slotId);
        } else {
          const vStep = Math.min(vdist, 195 * dtSec);
          vis.container.x += (vdx / vdist) * vStep;
          vis.container.y += (vdy / vdist) * vStep;
          vis.bobPhase += dtSec * 11;
          vis.sprite.y = 2 - Math.abs(Math.sin(vis.bobPhase)) * 4.5;
          vis.sprite.setFlipX(vdx < -2);
        }
      } else {
        const bob = Math.sin(this.elapsed * 3.5 + vis.bobPhase) * 3.2 * sf;
        vis.bubbleBg.y = vis.answered ? 0 : bob;
        vis.bubbleText.y = -112 * sf + (vis.answered ? 0 : bob);
        vis.sprite.y = 2;
      }
      vis.hitZone.setPosition(vis.container.x, vis.container.y - 52 * sf);
    }

    // Update celebration sparkles
    this.sparkleGfx.clear();
    for (let i = this.sparkles.length - 1; i >= 0; i--) {
      const p = this.sparkles[i];
      p.life -= dtSec;
      if (p.life <= 0) {
        this.sparkles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dtSec;
      p.y += p.vy * dtSec;
      p.vy += 90 * dtSec;
      const alpha = Phaser.Math.Clamp(p.life, 0, 1);
      this.sparkleGfx.fillStyle(p.color, alpha);
      this.sparkleGfx.fillCircle(p.x, p.y, p.size * alpha);
    }
  }

  update(_time: number, delta: number): void {
    const dtSec = Math.min(delta / 1000, 0.05);
    this.stepSimulation(dtSec);
  }
}
