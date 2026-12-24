import Phaser from 'phaser';
import type { DeskId } from '../types';
import { DESK_META, TUTORIAL_STEPS } from '../data/content';
import type { GameStore } from '../state/gameState';

interface DeskNode {
  id: DeskId;
  container: Phaser.GameObjects.Container;
  sprite: Phaser.GameObjects.Image;
  ring: Phaser.GameObjects.Arc;
  pulseRing: Phaser.GameObjects.Arc;
  badgeBg: Phaser.GameObjects.Graphics;
  nameText: Phaser.GameObjects.Text;
  statusText: Phaser.GameObjects.Text;
  baseX: number;
  baseY: number;
  colorNum: number;
}

interface DataPacket {
  dot: Phaser.GameObjects.Arc;
  deskId: DeskId;
  progress: number;
  speed: number;
  dir: 1 | -1;
}

export class StudioScene extends Phaser.Scene {
  private store!: GameStore;
  private onDeskSelect!: (desk: DeskId) => void;

  private bg!: Phaser.GameObjects.Image;
  private vignette!: Phaser.GameObjects.Graphics;
  private conduitGfx!: Phaser.GameObjects.Graphics;
  private cityContainer!: Phaser.GameObjects.Container;
  private citySprite!: Phaser.GameObjects.Image;
  private cityHalo!: Phaser.GameObjects.Arc;
  private cityPulseText!: Phaser.GameObjects.Text;
  private desks: Map<DeskId, DeskNode> = new Map();
  private packets: DataPacket[] = [];
  private motes: { arc: Phaser.GameObjects.Arc; vx: number; vy: number }[] = [];
  private elapsed = 0;

  private boundResize?: (gameSize: Phaser.Structs.Size) => void;
  private boundStoreChange?: () => void;

  constructor() {
    super({ key: 'StudioScene' });
  }

  public bindDependencies(store: GameStore, onDeskSelect: (desk: DeskId) => void): void {
    this.store = store;
    this.onDeskSelect = onDeskSelect;
  }

  public preload(): void {
    if (!this.textures.exists('studio_bg')) {
      this.load.image('studio_bg', 'assets/backgrounds/studio_bg.png');
    }
    if (!this.textures.exists('city_hub')) {
      this.load.image('city_hub', 'assets/sprites/city_hub.png');
    }
    if (!this.textures.exists('desk_psych')) {
      this.load.image('desk_psych', 'assets/sprites/desk_psych.png');
    }
    if (!this.textures.exists('desk_media')) {
      this.load.image('desk_media', 'assets/sprites/desk_media.png');
    }
    if (!this.textures.exists('desk_ethics')) {
      this.load.image('desk_ethics', 'assets/sprites/desk_ethics.png');
    }
    if (!this.textures.exists('desk_ling')) {
      this.load.image('desk_ling', 'assets/sprites/desk_ling.png');
    }
  }

  public create(): void {
    this.desks.clear();
    this.packets = [];
    this.motes = [];
    this.elapsed = 0;

    // 1. Studio floor background
    this.bg = this.add.image(0, 0, 'studio_bg').setOrigin(0.5);
    this.vignette = this.add.graphics();
    this.conduitGfx = this.add.graphics();

    // 2. Ambient civic sentiment motes
    for (let i = 0; i < 24; i++) {
      const arc = this.add.circle(
        Phaser.Math.Between(40, Math.max(200, this.scale.width - 40)),
        Phaser.Math.Between(40, Math.max(200, this.scale.height - 40)),
        Phaser.Math.Between(2, 4),
        0x38bdf8,
        0.35,
      );
      this.motes.push({
        arc,
        vx: Phaser.Math.FloatBetween(-12, 12),
        vy: Phaser.Math.FloatBetween(-14, -4),
      });
    }

    // 3. Central City Holo-Table
    this.cityContainer = this.add.container(0, 0);
    this.cityHalo = this.add.circle(0, 6, 118, 0x22d3ee, 0.14).setStrokeStyle(2.5, 0x38bdf8, 0.7);
    this.citySprite = this.add.image(0, 0, 'city_hub').setOrigin(0.5);
    this.cityPulseText = this.add
      .text(0, 108, 'METROVALE HUB', {
        fontFamily: 'ChakraPetch, sans-serif',
        fontSize: '13px',
        color: '#e2f1ff',
        backgroundColor: '#0c182c',
        padding: { x: 10, y: 4 },
      })
      .setOrigin(0.5);
    this.cityContainer.add([this.cityHalo, this.citySprite, this.cityPulseText]);

    // 4. Four Interconnected Humanities Desks (matched to studio_bg conduit colors!)
    const deskConfigs: { id: DeskId; tex: string }[] = [
      { id: 'media', tex: 'desk_media' },   // Top-left cyan conduit
      { id: 'psych', tex: 'desk_psych' },   // Top-right amber conduit
      { id: 'ethics', tex: 'desk_ethics' }, // Bottom-left violet conduit
      { id: 'ling', tex: 'desk_ling' },     // Bottom-right emerald conduit
    ];

    for (const cfg of deskConfigs) {
      const meta = DESK_META[cfg.id];
      const container = this.add.container(0, 0);

      const pulseRing = this.add
        .circle(0, 10, 74, meta.colorNum, 0.08)
        .setStrokeStyle(2.5, meta.colorNum, 0.75);
      const ring = this.add
        .circle(0, 10, 64, meta.colorNum, 0.14)
        .setStrokeStyle(2, meta.colorNum, 0.85);

      const sprite = this.add.image(0, 0, cfg.tex).setOrigin(0.5);

      const badgeBg = this.add.graphics();
      const nameText = this.add
        .text(0, 72, meta.shortName.toUpperCase(), {
          fontFamily: 'ChakraPetch, sans-serif',
          fontSize: '14px',
          color: '#ffffff',
          stroke: '#07101f',
          strokeThickness: 3,
        })
        .setOrigin(0.5);

      const statusText = this.add
        .text(0, 91, 'NEW TASK', {
          fontFamily: 'ChakraPetch, sans-serif',
          fontSize: '11px',
          color: '#fde68a',
          backgroundColor: '#17253d',
          padding: { x: 8, y: 2 },
        })
        .setOrigin(0.5);

      container.add([pulseRing, ring, sprite, badgeBg, nameText, statusText]);

      const hitArea = new Phaser.Geom.Circle(0, 8, 86);
      container.setInteractive(hitArea, Phaser.Geom.Circle.Contains);
      if (container.input) {
        container.input.cursor = 'pointer';
      }

      container.on('pointerover', () => {
        this.tweens.add({ targets: sprite, scale: sprite.scale * 1.06, duration: 130, ease: 'Quad.easeOut' });
        ring.setFillStyle(meta.colorNum, 0.28);
      });
      container.on('pointerout', () => {
        this.layoutStudio(this.scale.width, this.scale.height);
        ring.setFillStyle(meta.colorNum, 0.14);
      });
      container.on('pointerdown', () => {
        if (this.store.screen === 'playing') {
          this.onDeskSelect(cfg.id);
        }
      });

      this.desks.set(cfg.id, {
        id: cfg.id,
        container,
        sprite,
        ring,
        pulseRing,
        badgeBg,
        nameText,
        statusText,
        baseX: 0,
        baseY: 0,
        colorNum: meta.colorNum,
      });

      // 2 data packets per desk conduit
      for (let p = 0; p < 2; p++) {
        const dot = this.add.circle(0, 0, 4.5, meta.colorNum, 0.9);
        this.packets.push({
          dot,
          deskId: cfg.id,
          progress: p * 0.5,
          speed: 0.28 + p * 0.06,
          dir: p % 2 === 0 ? 1 : -1,
        });
      }
    }

    // Initial layout & sync
    this.layoutStudio(this.scale.width, this.scale.height);
    this.syncVisualState();

    // Listeners (cleaned up on shutdown)
    this.boundResize = (gameSize: Phaser.Structs.Size) => {
      if (!this.sys || !this.sys.isActive()) return;
      this.layoutStudio(gameSize.width, gameSize.height);
    };
    this.scale.on('resize', this.boundResize);

    this.boundStoreChange = () => {
      if (!this.sys || !this.sys.isActive()) return;
      this.syncVisualState();
    };
    this.store.on('change', this.boundStoreChange);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      if (this.boundResize) this.scale.off('resize', this.boundResize);
      if (this.boundStoreChange) this.store.off('change', this.boundStoreChange);
    });
  }

  private layoutStudio(w: number, h: number): void {
    const cx = w * 0.5;
    const cy = h * 0.51;
    const isPortrait = h > w * 1.05;
    const minDim = Math.min(w, h);

    // Background cover
    if (this.bg) {
      const bgScale = Math.max(w / 2048, h / 1024);
      this.bg.setPosition(cx, cy).setScale(bgScale);
    }

    // Subtle dark edge vignette so HUD always pops
    if (this.vignette) {
      this.vignette.clear();
      this.vignette.fillStyle(0x070d18, 0.34);
      this.vignette.fillRect(0, 0, w, h);
    }

    // Central city table
    const hubScale = Phaser.Math.Clamp(minDim / 960, 0.36, 0.62);
    if (this.cityContainer) {
      this.cityContainer.setPosition(cx, cy);
      this.citySprite.setScale(hubScale);
      this.cityHalo.setScale(hubScale * 1.45);
      this.cityPulseText.setY(Math.round(135 * hubScale + 18));
    }

    // 4 desk positions (safe from top HUD and bottom dock on both desktop & mobile)
    const dx = isPortrait ? w * 0.27 : Math.min(w * 0.29, 360);
    const dy = isPortrait ? h * 0.21 : Math.min(h * 0.23, 175);
    const deskScale = Phaser.Math.Clamp(minDim / 900, 0.42, 0.72);

    const coords: Record<DeskId, [number, number]> = {
      media: [cx - dx, cy - dy],
      psych: [cx + dx, cy - dy],
      ethics: [cx - dx, cy + dy],
      ling: [cx + dx, cy + dy],
    };

    for (const [id, node] of this.desks.entries()) {
      const [px, py] = coords[id];
      node.baseX = px;
      node.baseY = py;
      node.container.setPosition(px, py);
      node.sprite.setScale(deskScale);
      node.ring.setScale(deskScale * 1.15);
      node.pulseRing.setScale(deskScale * 1.25);

      const labelY = Math.round(92 * deskScale + 16);
      node.nameText.setY(labelY);
      node.statusText.setY(labelY + 21);

      node.badgeBg.clear();
      node.badgeBg.fillStyle(0x091325, 0.82);
      node.badgeBg.fillRoundedRect(-64, labelY - 12, 128, 44, 10);
      node.badgeBg.lineStyle(1.5, node.colorNum, 0.55);
      node.badgeBg.strokeRoundedRect(-64, labelY - 12, 128, 44, 10);
    }

    // Glowing conduit lines connecting each desk to central city hub
    if (this.conduitGfx) {
      this.conduitGfx.clear();
      for (const node of this.desks.values()) {
        this.conduitGfx.lineStyle(4, node.colorNum, 0.22);
        this.conduitGfx.beginPath();
        this.conduitGfx.moveTo(cx, cy);
        this.conduitGfx.lineTo(node.baseX, node.baseY);
        this.conduitGfx.strokePath();

        this.conduitGfx.lineStyle(1.5, node.colorNum, 0.65);
        this.conduitGfx.beginPath();
        this.conduitGfx.moveTo(cx, cy);
        this.conduitGfx.lineTo(node.baseX, node.baseY);
        this.conduitGfx.strokePath();
      }
    }
  }

  public syncVisualState(): void {
    if (!this.store || !this.cityHalo) return;

    // Shift city halo color based on Trust vs Polarization
    const harmony = (this.store.publicTrust + (100 - this.store.polarization)) / 200;
    const haloColor = harmony >= 0.65 ? 0x34d399 : harmony >= 0.45 ? 0x38bdf8 : 0xf59e0b;
    this.cityHalo.setFillStyle(haloColor, 0.16);
    this.cityHalo.setStrokeStyle(3, haloColor, 0.8);
    this.cityPulseText.setText(`METROVALE · TRUST ${this.store.publicTrust}%`);

    const tutStep =
      this.store.tutorialStep >= 0 && this.store.tutorialStep < TUTORIAL_STEPS.length
        ? TUTORIAL_STEPS[this.store.tutorialStep]
        : null;

    for (const [id, node] of this.desks.entries()) {
      const taskId = this.store.getTaskIdForDesk(id);
      const done = this.store.isTaskCompleted(taskId);
      const isSpotlight = tutStep?.highlightDesk === id;

      if (done) {
        node.statusText.setText('COMPLETE ✓');
        node.statusText.setColor('#6ee7b7');
      } else if (isSpotlight) {
        node.statusText.setText('START HERE ★');
        node.statusText.setColor('#fde047');
      } else {
        node.statusText.setText('ACTIVE TASK');
        node.statusText.setColor('#fde68a');
      }
    }
  }

  public update(_time: number, delta: number): void {
    const dt = Math.min(delta / 1000, 0.1);
    this.elapsed += dt;

    const cx = this.scale.width * 0.5;
    const cy = this.scale.height * 0.51;

    // Gentle holo breathing on city table
    if (this.cityHalo) {
      const pulse = 1 + Math.sin(this.elapsed * 2.2) * 0.04;
      this.cityHalo.setAlpha(0.75 + Math.sin(this.elapsed * 2.2) * 0.2);
      this.citySprite.setY(Math.sin(this.elapsed * 1.8) * 3);
      this.cityHalo.setScale(this.citySprite.scale * 1.45 * pulse);
    }

    // Pulse rings on pending desks (extra bright for tutorial spotlight)
    const tutStep =
      this.store.tutorialStep >= 0 && this.store.tutorialStep < TUTORIAL_STEPS.length
        ? TUTORIAL_STEPS[this.store.tutorialStep]
        : null;

    for (const [id, node] of this.desks.entries()) {
      const done = this.store.isTaskCompleted(this.store.getTaskIdForDesk(id));
      const isSpotlight = tutStep?.highlightDesk === id;
      const wave = (Math.sin(this.elapsed * (isSpotlight ? 5.2 : 2.6) + node.baseX) + 1) * 0.5;
      if (done) {
        node.pulseRing.setAlpha(0.2);
      } else {
        node.pulseRing.setAlpha(isSpotlight ? 0.45 + wave * 0.5 : 0.25 + wave * 0.45);
        const baseScale = node.sprite.scale * 1.24;
        node.pulseRing.setScale(baseScale * (1 + wave * (isSpotlight ? 0.18 : 0.09)));
      }
    }

    // Move data packets along conduits
    for (const pkt of this.packets) {
      const node = this.desks.get(pkt.deskId);
      if (!node) continue;
      pkt.progress = (pkt.progress + dt * pkt.speed) % 1;
      const t = pkt.dir === 1 ? pkt.progress : 1 - pkt.progress;
      pkt.dot.setPosition(
        Phaser.Math.Linear(node.baseX, cx, t),
        Phaser.Math.Linear(node.baseY, cy, t),
      );
    }

    // Float ambient motes
    const w = this.scale.width;
    const h = this.scale.height;
    for (const m of this.motes) {
      m.arc.x += m.vx * dt;
      m.arc.y += m.vy * dt;
      if (m.arc.y < -10) {
        m.arc.y = h + 10;
        m.arc.x = Phaser.Math.Between(20, Math.max(40, w - 20));
      }
      if (m.arc.x < -10) m.arc.x = w + 10;
      if (m.arc.x > w + 10) m.arc.x = -10;
    }
  }
}
