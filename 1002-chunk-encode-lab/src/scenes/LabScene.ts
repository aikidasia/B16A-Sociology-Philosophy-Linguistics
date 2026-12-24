import Phaser from 'phaser';
import { LabAudio } from '../audio/sfx';
import { BRAIN_BOOSTS, CONCEPTS, getStageForNumber } from '../data/curriculum';
import {
  BrainBoost,
  ChunkBlueprint,
  ConceptId,
  GameHandleState,
  GameScreen,
  PlayerModifiers,
  SaveData,
  StageDefinition,
} from '../types';
import { LabOverlays } from '../ui/overlays';

interface BeltToken {
  id: number;
  value: string;
  chunkId: string;
  color: number;
  hexColor: string;
  isDistractor: boolean;
  x: number;
  y: number;
  inBuffer: boolean;
  bufferIndex: number;
  scrambledTimer: number;
  dragging: boolean;
  container: Phaser.GameObjects.Container;
  pod: Phaser.GameObjects.Image;
  label: Phaser.GameObjects.Text;
  ring: Phaser.GameObjects.Arc;
}

interface ChunkBracket {
  index: number;
  blueprint: ChunkBlueprint;
  filledCount: number;
  x: number;
  y: number;
  width: number;
  height: number;
  pulse: number;
}

interface LtmCard {
  id: number;
  label: string;
  story: string;
  color: number;
  hexColor: string;
  retention: number; // 0..100
  decayRate: number; // per second
  reviewCount: number;
  age: number;
  x: number;
  y: number;
  width: number;
  height: number;
  flash: number;
}

interface FlyingOrb {
  x: number;
  y: number;
  startX: number;
  startY: number;
  targetX: number;
  targetY: number;
  t: number;
  color: number;
  onArrive?: () => void;
}

interface LayoutMetrics {
  w: number;
  h: number;
  isPortrait: boolean;
  hudH: number;
  ltmTop: number;
  ltmH: number;
  beltY: number;
  beltH: number;
  beltLeft: number;
  beltRight: number;
  bufferX: number;
  bufferW: number;
  bracketTop: number;
  bracketH: number;
  tokenRadius: number;
}

export interface LabSceneInitData {
  audio: LabAudio;
  overlays: LabOverlays;
  save: SaveData;
  onSaveDirty: () => void;
}

export class LabScene extends Phaser.Scene {
  private audio!: LabAudio;
  private overlays!: LabOverlays;
  private save!: SaveData;
  private onSaveDirty!: () => void;

  // Game state
  private screen: GameScreen = 'title';
  private pausedByModal = false;
  private score = 0;
  private lives = 3;
  private stageNumber = 1;
  private stageDef: StageDefinition = getStageForNumber(1);
  private chunksEncodedInStage = 0;
  private totalChunksThisRun = 0;
  private reviewsCompleted = 0;
  private combo = 0;
  private mods: PlayerModifiers = this.createDefaultMods();

  // Tutorial state: 0 = inactive, 1 = grab first token, 2 = complete first chunk, 3 = review/vault intro
  private tutorialStep = 0;
  private tutorialTimer = 0;
  private isCoarsePointer = false;

  // Entities
  private nextEntityId = 1;
  private tokens: BeltToken[] = [];
  private brackets: ChunkBracket[] = [];
  private ltmCards: LtmCard[] = [];
  private flyingOrbs: FlyingOrb[] = [];
  private pendingBlueprints: ChunkBlueprint[] = [];
  private spawnQueue: { value: string; chunkId: string; color: number; hexColor: string; isDistractor: boolean }[] = [];
  private spawnTimer = 0;

  // Static burst state
  private staticCooldown = 12;
  private staticThreat: 'none' | 'top' | 'bottom' = 'none';
  private staticWarnTimer = 0;
  private staticWarnDuration = 3.6;
  private staticFlashAlpha = 0;

  // Ambient / visual timers
  private animTime = 0;
  private shakeTimer = 0;
  private dragToken: BeltToken | null = null;

  // Layout & Display Objects
  private layout!: LayoutMetrics;
  private floorTile!: Phaser.GameObjects.TileSprite;
  private beltTile!: Phaser.GameObjects.TileSprite;
  private bgGraphics!: Phaser.GameObjects.Graphics;
  private fgGraphics!: Phaser.GameObjects.Graphics;
  private bufferGateImg!: Phaser.GameObjects.Image;
  private shieldImg!: Phaser.GameObjects.Image;
  private shieldLabel!: Phaser.GameObjects.Text;
  private shieldZone!: Phaser.GameObjects.Zone;

  // HUD text objects (canvas)
  private hudStageText!: Phaser.GameObjects.Text;
  private hudScoreText!: Phaser.GameObjects.Text;
  private hudLivesText!: Phaser.GameObjects.Text;
  private hudContextText!: Phaser.GameObjects.Text;
  private bufferCountText!: Phaser.GameObjects.Text;
  private ltmEmptyText!: Phaser.GameObjects.Text;

  // Dynamic text pools for brackets & LTM cards
  private bracketTexts: Phaser.GameObjects.Text[] = [];
  private ltmTexts: Phaser.GameObjects.Text[] = [];
  private ltmZones: Phaser.GameObjects.Zone[] = [];

  // Keyboard & resize cleanup
  private onResizeBound?: (gameSize: Phaser.Structs.Size) => void;
  private keySpace?: Phaser.Input.Keyboard.Key;
  private keyQuickSnap?: Phaser.Input.Keyboard.Key;
  private keyNums: Phaser.Input.Keyboard.Key[] = [];
  private gamepadPrevPressed = false;

  constructor(data?: LabSceneInitData) {
    super({ key: 'LabScene' });
    if (data) {
      this.audio = data.audio;
      this.overlays = data.overlays;
      this.save = data.save;
      this.onSaveDirty = data.onSaveDirty;
    }
  }

  private createDefaultMods(): PlayerModifiers {
    return {
      bufferCapacity: 7,
      decayMultiplier: 1.0,
      staticWarningBonus: 0,
      autoFilterDistractors: false,
      scoreMultiplier: 1.0,
      conveyorSlowFactor: 1.0,
    };
  }

  init(data?: LabSceneInitData): void {
    if (data && data.audio) {
      this.audio = data.audio;
      this.overlays = data.overlays;
      this.save = data.save;
      this.onSaveDirty = data.onSaveDirty;
    }
    this.isCoarsePointer =
      typeof window !== 'undefined' &&
      Boolean(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
  }

  preload(): void {
    if (!this.textures.exists('lab_floor')) {
      this.load.image('lab_floor', 'assets/backgrounds/lab_floor.png');
    }
    if (!this.textures.exists('conveyor_tile')) {
      this.load.image('conveyor_tile', 'assets/sprites/conveyor_tile.png');
    }
    if (!this.textures.exists('token_pod')) {
      this.load.image('token_pod', 'assets/sprites/token_pod.png');
    }
    if (!this.textures.exists('buffer_gate')) {
      this.load.image('buffer_gate', 'assets/sprites/buffer_gate.png');
    }
    if (!this.textures.exists('shield_emitter')) {
      this.load.image('shield_emitter', 'assets/sprites/shield_emitter.png');
    }
  }

  create(): void {
    this.resetRunState();
    this.layout = this.computeLayout(this.scale.width, this.scale.height);

    // 1. Background lab floor (TileSprite)
    this.floorTile = this.add
      .tileSprite(0, 0, this.layout.w, this.layout.h, 'lab_floor')
      .setOrigin(0, 0)
      .setDepth(0)
      .setAlpha(0.75);

    // 2. Underlay graphics for HUD plates, LTM vault, brackets, buffer tray
    this.bgGraphics = this.add.graphics().setDepth(2);

    // 3. Conveyor belt TileSprite
    this.beltTile = this.add
      .tileSprite(
        this.layout.beltLeft,
        this.layout.beltY,
        Math.max(120, this.layout.beltRight - this.layout.beltLeft),
        this.layout.beltH,
        'conveyor_tile',
      )
      .setOrigin(0, 0.5)
      .setDepth(4);

    // 4. Buffer intake gate prop on right side of belt
    this.bufferGateImg = this.add
      .image(this.layout.bufferX, this.layout.beltY, 'buffer_gate')
      .setOrigin(0.5, 0.5)
      .setDepth(8);

    // 5. Static Shield Emitter prop + interactive tap zone
    this.shieldImg = this.add
      .image(this.layout.w * 0.5, this.layout.beltY - this.layout.beltH * 0.78, 'shield_emitter')
      .setOrigin(0.5, 0.5)
      .setDepth(16)
      .setVisible(false);

    this.shieldLabel = this.add
      .text(0, 0, 'TAP SHIELD!', {
        fontFamily: 'SpaceMono, monospace',
        fontSize: '13px',
        color: '#ffffff',
        backgroundColor: '#b01038',
        padding: { left: 8, right: 8, top: 3, bottom: 3 },
      })
      .setOrigin(0.5, 0.5)
      .setDepth(17)
      .setVisible(false);

    this.shieldZone = this.add
      .zone(0, 0, 120, 96)
      .setOrigin(0.5, 0.5)
      .setInteractive({ useHandCursor: true })
      .setDepth(18);
    this.shieldZone.on('pointerdown', () => {
      if (this.screen === 'playing' && !this.pausedByModal && this.staticThreat !== 'none') {
        this.activateStaticShield();
      }
    });

    // 6. Foreground graphics (brackets glow, Ebbinghaus decay curves, static warnings, flying orbs)
    this.fgGraphics = this.add.graphics().setDepth(14);

    // 7. Canvas HUD texts
    this.hudStageText = this.add
      .text(0, 0, 'STAGE 1', {
        fontFamily: 'SpaceMono, monospace',
        fontSize: '15px',
        color: '#00e5ff',
      })
      .setOrigin(0, 0.5)
      .setDepth(20);

    this.hudScoreText = this.add
      .text(0, 0, 'SCORE 0', {
        fontFamily: 'SpaceMono, monospace',
        fontSize: '15px',
        color: '#ffffff',
      })
      .setOrigin(0.5, 0.5)
      .setDepth(20);

    this.hudLivesText = this.add
      .text(0, 0, 'STABILITY 3/3', {
        fontFamily: 'SpaceMono, monospace',
        fontSize: '14px',
        color: '#22e58a',
      })
      .setOrigin(1, 0.5)
      .setDepth(20);

    this.hudContextText = this.add
      .text(0, 0, '', {
        fontFamily: 'ChakraPetch, sans-serif',
        fontSize: '13px',
        color: '#98b4d4',
      })
      .setOrigin(0.5, 0.5)
      .setDepth(20);

    this.bufferCountText = this.add
      .text(0, 0, 'BUFFER 0/7', {
        fontFamily: 'SpaceMono, monospace',
        fontSize: '12px',
        color: '#ffb800',
      })
      .setOrigin(0.5, 0.5)
      .setDepth(20);

    this.ltmEmptyText = this.add
      .text(0, 0, 'LONG-TERM MEMORY VAULT — Encode chunks below to store & review them here', {
        fontFamily: 'ChakraPetch, sans-serif',
        fontSize: '13px',
        color: '#7fa1c7',
        align: 'center',
      })
      .setOrigin(0.5, 0.5)
      .setDepth(15);

    // 8. Input bindings (drag/drop + keyboard)
    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (this.dragToken && this.dragToken.dragging) {
        this.dragToken.x = pointer.x;
        this.dragToken.y = pointer.y;
        this.dragToken.container.setPosition(pointer.x, pointer.y);
      }
    });

    this.input.on('pointerup', (pointer: Phaser.Input.Pointer) => {
      if (this.dragToken) {
        this.handleTokenRelease(this.dragToken, pointer.x, pointer.y);
        this.dragToken = null;
      }
    });

    if (this.input.keyboard) {
      this.keySpace = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
      this.keyQuickSnap = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.E);
      this.keyNums = [
        this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ONE),
        this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.TWO),
        this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.THREE),
        this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.FOUR),
      ];
    }

    // 9. Resize handler (with clean unsubscribe on shutdown)
    this.onResizeBound = (gameSize: Phaser.Structs.Size) => {
      this.applyLayout(gameSize.width, gameSize.height);
    };
    this.scale.on('resize', this.onResizeBound);
    this.events.once('shutdown', () => {
      if (this.onResizeBound) {
        this.scale.off('resize', this.onResizeBound);
      }
    });

    // Spawn decorative ambient tokens on the live title background
    this.applyLayout(this.scale.width, this.scale.height);
    this.setupTitleDemo();
    this.overlays.setReady(true);
    this.overlays.showTitle(this.save);
  }

  private resetRunState(): void {
    this.clearAllTokens();
    this.brackets = [];
    this.ltmCards = [];
    this.flyingOrbs = [];
    this.pendingBlueprints = [];
    this.spawnQueue = [];
    this.clearDynamicLabels();
    this.dragToken = null;

    this.score = 0;
    this.lives = 3;
    this.stageNumber = 1;
    this.chunksEncodedInStage = 0;
    this.totalChunksThisRun = 0;
    this.reviewsCompleted = 0;
    this.combo = 0;
    this.mods = this.createDefaultMods();
    this.staticThreat = 'none';
    this.staticWarnTimer = 0;
    this.staticFlashAlpha = 0;
    this.pausedByModal = false;
    this.tutorialStep = 0;
    this.tutorialTimer = 0;
  }

  private clearAllTokens(): void {
    for (const tok of this.tokens) {
      tok.container.destroy();
    }
    this.tokens = [];
  }

  private clearDynamicLabels(): void {
    for (const t of this.bracketTexts) t.destroy();
    this.bracketTexts = [];
    for (const t of this.ltmTexts) t.destroy();
    this.ltmTexts = [];
    for (const z of this.ltmZones) z.destroy();
    this.ltmZones = [];
  }

  private setupTitleDemo(): void {
    this.screen = 'title';
    this.stageDef = getStageForNumber(1);
    this.setupStageBrackets(this.stageDef);
    // Spawn 3 preview tokens drifting across the conveyor behind the title overlay
    const previewVals = ['1', '9', '6', '9'];
    for (let i = 0; i < previewVals.length; i++) {
      this.spawnTokenEntity({
        value: previewVals[i],
        chunkId: 'demo',
        color: i % 2 === 0 ? 0x00e5ff : 0xffb800,
        hexColor: i % 2 === 0 ? '#00e5ff' : '#ffb800',
        isDistractor: false,
      });
      const last = this.tokens[this.tokens.length - 1];
      last.x = this.layout.beltLeft + 90 + i * 110;
      last.container.setPosition(last.x, last.y);
    }
  }

  public startNewGame(forceTutorial = false): void {
    void this.audio.initAndUnlock();
    this.resetRunState();
    this.screen = 'playing';
    this.overlays.hideAllModals();

    const runTutorial = forceTutorial || !this.save.tutorialCompleted;
    this.startStage(1, runTutorial);
  }

  public returnToTitle(): void {
    this.resetRunState();
    this.setupTitleDemo();
    this.overlays.showTitle(this.save);
  }

  public dismissModal(): void {
    this.pausedByModal = false;
  }

  public skipTutorial(): void {
    this.tutorialStep = 0;
    this.save.tutorialCompleted = true;
    this.onSaveDirty();
    this.overlays.hideTutorialBanner();
  }

  public applyBrainBoost(boost: BrainBoost): void {
    boost.apply(this.mods);
    this.audio.play('boost');
    this.pausedByModal = false;
    this.stageNumber += 1;
    this.startStage(this.stageNumber, false);
  }

  public triggerStaticForTest(): void {
    if (this.screen === 'playing' && this.staticThreat === 'none') {
      this.startStaticWarning();
    }
  }

  public pauseGame(): void {
    this.pausedByModal = true;
  }

  public resumeGame(): void {
    this.pausedByModal = false;
  }

  private startStage(stageNum: number, runTutorial: boolean): void {
    this.stageNumber = stageNum;
    this.stageDef = getStageForNumber(stageNum);
    this.chunksEncodedInStage = 0;
    this.clearAllTokens();
    this.staticThreat = 'none';
    this.staticWarnTimer = 0;
    this.staticCooldown = this.stageDef.staticInterval * 0.65;

    this.setupStageBrackets(this.stageDef);
    this.buildSpawnQueueForActiveBrackets();
    this.spawnTimer = 0.25;

    if (runTutorial && stageNum === 1) {
      this.tutorialStep = 1;
      this.tutorialTimer = 0;
      const actionVerb = this.isCoarsePointer ? 'Tap or drag' : 'Click or drag';
      this.overlays.showTutorialBanner(
        1,
        3,
        `${actionVerb} the glowing '${this.brackets[0].blueprint.tokens[0]}' token into the matching Chunking Bracket!`,
      );
    } else {
      this.tutorialStep = 0;
      this.overlays.hideTutorialBanner();
      if (stageNum === 2) {
        this.maybeShowConcept('static_bursts');
      } else if (stageNum === 4) {
        this.maybeShowConcept('attention_filter');
      }
    }

    this.syncHudTexts();
  }

  private setupStageBrackets(stage: StageDefinition): void {
    this.pendingBlueprints = stage.chunks.map((c) => ({ ...c, tokens: [...c.tokens] }));
    this.brackets = [];

    const activeCount = Math.min(2, this.pendingBlueprints.length);
    for (let i = 0; i < activeCount; i++) {
      const bp = this.pendingBlueprints.shift()!;
      this.brackets.push({
        index: i,
        blueprint: bp,
        filledCount: 0,
        x: 0,
        y: 0,
        width: 240,
        height: 92,
        pulse: 0,
      });
    }
    this.layoutBrackets();
    this.rebuildBracketLabels();
  }

  private buildSpawnQueueForActiveBrackets(): void {
    this.spawnQueue = [];
    // Interleave tokens needed by active brackets so players always have useful tokens arriving
    const maxLen = Math.max(...this.brackets.map((b) => b.blueprint.tokens.length), 0);
    for (let pos = 0; pos < maxLen; pos++) {
      for (const br of this.brackets) {
        if (pos >= br.filledCount && pos < br.blueprint.tokens.length) {
          this.spawnQueue.push({
            value: br.blueprint.tokens[pos],
            chunkId: br.blueprint.id,
            color: br.blueprint.color,
            hexColor: br.blueprint.hexColor,
            isDistractor: false,
          });
        }
      }
    }
  }

  private maybeShowConcept(id: ConceptId): void {
    if (this.save.seenConcepts.includes(id)) return;
    this.save.seenConcepts.push(id);
    this.onSaveDirty();
    this.pausedByModal = true;
    this.overlays.showConcept(CONCEPTS[id]);
  }

  private computeLayout(w: number, h: number): LayoutMetrics {
    const isPortrait = h > w * 1.05;
    const hudH = isPortrait ? 58 : 50;
    const ltmTop = hudH + 8;
    const ltmH = Math.max(88, Math.min(132, h * (isPortrait ? 0.19 : 0.21)));
    const beltH = Math.max(66, Math.min(104, h * (isPortrait ? 0.13 : 0.17)));
    const beltY = ltmTop + ltmH + (isPortrait ? 52 : 44) + beltH * 0.5;
    const bufferW = isPortrait ? Math.max(76, w * 0.21) : Math.max(106, w * 0.14);
    const beltLeft = 14;
    const beltRight = w - bufferW - 14;
    const bufferX = w - bufferW * 0.5 - 8;
    const bracketTop = beltY + beltH * 0.5 + (isPortrait ? 30 : 26);
    const bracketH = Math.max(82, Math.min(138, h - bracketTop - 16));
    const tokenRadius = Math.max(21, Math.min(31, beltH * 0.32));

    return {
      w,
      h,
      isPortrait,
      hudH,
      ltmTop,
      ltmH,
      beltY,
      beltH,
      beltLeft,
      beltRight,
      bufferX,
      bufferW,
      bracketTop,
      bracketH,
      tokenRadius,
    };
  }

  private applyLayout(w: number, h: number): void {
    if (!this.floorTile) return;
    this.layout = this.computeLayout(w, h);
    const L = this.layout;

    this.floorTile.setSize(L.w, L.h);
    const beltW = Math.max(120, L.beltRight - L.beltLeft);
    this.beltTile.setPosition(L.beltLeft, L.beltY);
    this.beltTile.setSize(beltW, L.beltH);
    this.beltTile.setTileScale(L.beltH / 512, L.beltH / 512);

    const gateScale = Math.min((L.bufferW * 0.86) / 256, (L.beltH * 1.15) / 256);
    this.bufferGateImg.setPosition(L.bufferX, L.beltY).setScale(gateScale);

    const shieldScale = Math.max(0.24, Math.min(0.36, L.beltH / 260));
    this.shieldImg.setScale(shieldScale);

    // HUD positions (keep top-right clear for audio button, top-left clear on narrow phones)
    const leftPad = L.w < 540 ? 16 : 20;
    const rightPad = 104; // clearance for SFX button
    this.hudStageText.setPosition(leftPad, L.hudH * 0.36);
    this.hudScoreText.setPosition(L.w * 0.5 - 16, L.hudH * 0.36);
    this.hudLivesText.setPosition(L.w - rightPad, L.hudH * 0.36);
    this.hudContextText.setPosition(L.w * 0.5, L.hudH * 0.78);
    this.hudContextText.setWordWrapWidth(L.w - 32);

    this.bufferCountText.setPosition(L.bufferX, L.beltY - L.beltH * 0.5 - 14);
    this.ltmEmptyText.setPosition(L.w * 0.5, L.ltmTop + L.ltmH * 0.5);
    this.ltmEmptyText.setWordWrapWidth(L.w - 40);

    // Reposition existing tokens on belt/buffer
    for (const tok of this.tokens) {
      if (!tok.dragging && !tok.inBuffer) {
        tok.y = L.beltY;
        tok.container.setPosition(tok.x, tok.y);
      }
      const podScale = (L.tokenRadius * 2.15) / 256;
      tok.pod.setScale(podScale);
    }
    this.repositionBufferedTokens();
    this.layoutBrackets();
    this.rebuildBracketLabels();
    this.layoutLtmCards();
    this.rebuildLtmInteractives();
  }

  private layoutBrackets(): void {
    const L = this.layout;
    const count = this.brackets.length;
    if (count === 0) return;

    const gap = L.isPortrait ? 10 : 18;
    const sidePad = L.isPortrait ? 12 : Math.max(24, L.w * 0.06);
    const totalW = L.w - sidePad * 2 - gap * (count - 1);
    const bw = Math.min(380, totalW / count);
    const startX = (L.w - (bw * count + gap * (count - 1))) * 0.5;
    const bh = Math.min(116, L.bracketH - 8);
    const by = L.bracketTop + bh * 0.5;

    for (let i = 0; i < count; i++) {
      this.brackets[i].x = startX + i * (bw + gap) + bw * 0.5;
      this.brackets[i].y = by;
      this.brackets[i].width = bw;
      this.brackets[i].height = bh;
    }
  }

  private rebuildBracketLabels(): void {
    for (const t of this.bracketTexts) t.destroy();
    this.bracketTexts = [];

    for (const br of this.brackets) {
      const title = this.add
        .text(br.x, br.y - br.height * 0.34, br.blueprint.story, {
          fontFamily: 'ChakraPetch, sans-serif',
          fontSize: this.layout.isPortrait ? '12px' : '14px',
          fontStyle: 'bold',
          color: br.blueprint.hexColor,
        })
        .setOrigin(0.5, 0.5)
        .setDepth(16);
      this.bracketTexts.push(title);

      const n = br.blueprint.tokens.length;
      const slotGap = 8;
      const slotW = Math.min(44, (br.width - 28 - slotGap * (n - 1)) / n);
      const totalSlotsW = n * slotW + (n - 1) * slotGap;
      const startX = br.x - totalSlotsW * 0.5 + slotW * 0.5;
      const slotY = br.y + br.height * 0.14;

      for (let s = 0; s < n; s++) {
        const filled = s < br.filledCount;
        const isNext = s === br.filledCount;
        const txt = this.add
          .text(startX + s * (slotW + slotGap), slotY, br.blueprint.tokens[s], {
            fontFamily: 'SpaceMono, monospace',
            fontSize: this.layout.isPortrait ? '16px' : '20px',
            color: filled ? '#ffffff' : isNext ? br.blueprint.hexColor : '#4a6285',
          })
          .setOrigin(0.5, 0.5)
          .setDepth(16);
        this.bracketTexts.push(txt);
      }
    }
  }

  private layoutLtmCards(): void {
    const L = this.layout;
    const maxSlots = Math.max(4, this.ltmCards.length);
    const gap = L.isPortrait ? 8 : 14;
    const padX = L.isPortrait ? 12 : 24;
    const cw = Math.min(240, (L.w - padX * 2 - gap * (maxSlots - 1)) / maxSlots);
    const totalW = this.ltmCards.length * cw + Math.max(0, this.ltmCards.length - 1) * gap;
    const startX = (L.w - totalW) * 0.5;
    const ch = L.ltmH - 12;
    const cy = L.ltmTop + L.ltmH * 0.5;

    for (let i = 0; i < this.ltmCards.length; i++) {
      const c = this.ltmCards[i];
      c.width = cw;
      c.height = ch;
      c.x = startX + i * (cw + gap) + cw * 0.5;
      c.y = cy;
    }
  }

  private rebuildLtmInteractives(): void {
    for (const t of this.ltmTexts) t.destroy();
    this.ltmTexts = [];
    for (const z of this.ltmZones) z.destroy();
    this.ltmZones = [];

    this.ltmEmptyText.setVisible(this.ltmCards.length === 0);

    for (let i = 0; i < this.ltmCards.length; i++) {
      const card = this.ltmCards[i];
      const header = this.add
        .text(card.x - card.width * 0.42, card.y - card.height * 0.34, card.label, {
          fontFamily: 'SpaceMono, monospace',
          fontSize: this.layout.isPortrait ? '14px' : '16px',
          color: '#ffffff',
        })
        .setOrigin(0, 0.5)
        .setDepth(16);

      const pct = this.add
        .text(card.x + card.width * 0.42, card.y - card.height * 0.34, `${Math.round(card.retention)}%`, {
          fontFamily: 'SpaceMono, monospace',
          fontSize: this.layout.isPortrait ? '12px' : '13px',
          color: card.retention < 65 ? '#ffb800' : '#22e58a',
        })
        .setOrigin(1, 0.5)
        .setDepth(16);

      const status = this.add
        .text(
          card.x,
          card.y + card.height * 0.34,
          card.retention < 65 ? 'TAP TO REVIEW!' : `REVIEWS: ${card.reviewCount}`,
          {
            fontFamily: 'ChakraPetch, sans-serif',
            fontSize: '11px',
            fontStyle: 'bold',
            color: card.retention < 65 ? '#ff5fd2' : '#8cb3d9',
          },
        )
        .setOrigin(0.5, 0.5)
        .setDepth(16);

      this.ltmTexts.push(header, pct, status);

      const zone = this.add
        .zone(card.x, card.y, Math.max(48, card.width), Math.max(48, card.height))
        .setOrigin(0.5, 0.5)
        .setInteractive({ useHandCursor: true })
        .setDepth(19);
      const cardId = card.id;
      zone.on('pointerdown', () => {
        if (this.screen === 'playing' && !this.pausedByModal) {
          this.reviewLtmCard(cardId);
        }
      });
      this.ltmZones.push(zone);
    }
  }

  private spawnTokenEntity(spec: {
    value: string;
    chunkId: string;
    color: number;
    hexColor: string;
    isDistractor: boolean;
  }): void {
    const L = this.layout;
    const x = L.beltLeft + L.tokenRadius + 4;
    const y = L.beltY;

    const container = this.add.container(x, y).setDepth(10);
    const pod = this.add.image(0, 0, 'token_pod').setOrigin(0.5, 0.5);
    const podScale = (L.tokenRadius * 2.15) / 256;
    pod.setScale(podScale);
    pod.setTint(spec.isDistractor ? 0xff3355 : spec.color);

    const ring = this.add
      .circle(0, 0, L.tokenRadius + 4)
      .setStrokeStyle(2, spec.isDistractor ? 0xff3355 : spec.color, 0.65)
      .setFillStyle(0x000000, 0);

    const label = this.add
      .text(0, 0, spec.value, {
        fontFamily: 'SpaceMono, monospace',
        fontSize: spec.value.length > 1 ? '15px' : '22px',
        color: spec.isDistractor ? '#ff8fa3' : '#ffffff',
      })
      .setOrigin(0.5, 0.5);

    container.add([ring, pod, label]);
    const hitSize = Math.max(54, L.tokenRadius * 2.3);
    container.setSize(hitSize, hitSize);
    container.setInteractive({ useHandCursor: true });

    const token: BeltToken = {
      id: this.nextEntityId++,
      value: spec.value,
      chunkId: spec.chunkId,
      color: spec.color,
      hexColor: spec.hexColor,
      isDistractor: spec.isDistractor,
      x,
      y,
      inBuffer: false,
      bufferIndex: -1,
      scrambledTimer: 0,
      dragging: false,
      container,
      pod,
      label,
      ring,
    };

    container.on('pointerdown', () => {
      if (this.screen !== 'playing' || this.pausedByModal) return;
      if (token.isDistractor) {
        this.zapDistractorToken(token);
        return;
      }
      if (token.scrambledTimer > 0) {
        // Clicking a scrambled token helps un-scramble it quickly
        token.scrambledTimer = 0;
        token.label.setText(token.value);
        this.audio.play('ui_click');
        return;
      }
      this.audio.play('grab', { jitter: 0.06 });
      token.dragging = true;
      token.container.setDepth(25);
      token.container.setScale(1.14);
      this.dragToken = token;
    });

    this.tokens.push(token);
  }

  private handleTokenRelease(token: BeltToken, dropX: number, dropY: number): void {
    token.dragging = false;
    token.container.setDepth(10);
    token.container.setScale(1.0);

    // 1. Check if dropped directly onto a matching Chunking Bracket
    for (const br of this.brackets) {
      const hitX = Math.abs(dropX - br.x) <= br.width * 0.55;
      const hitY = Math.abs(dropY - br.y) <= br.height * 0.72;
      if (hitX && hitY && this.canSnapIntoBracket(token, br)) {
        this.snapTokenIntoBracket(token, br);
        return;
      }
    }

    // 2. One-tap smart snap: if the player tapped (minimal drag) or dropped near any matching bracket, auto-snap!
    const distMoved = Phaser.Math.Distance.Between(token.x, token.y, dropX, dropY);
    if (distMoved < 28 || dropY > this.layout.beltY + this.layout.beltH * 0.2) {
      const best = this.findMatchingBracket(token);
      if (best) {
        this.snapTokenIntoBracket(token, best);
        return;
      }
    }

    // Otherwise return token to belt or buffer position
    if (token.inBuffer) {
      this.repositionBufferedTokens();
    } else {
      token.y = this.layout.beltY;
      token.container.setPosition(token.x, token.y);
    }
  }

  private canSnapIntoBracket(token: BeltToken, br: ChunkBracket): boolean {
    if (br.filledCount >= br.blueprint.tokens.length) return false;
    const expected = br.blueprint.tokens[br.filledCount];
    // Allow matching either the exact expected value or same chunkId's next value
    return token.value === expected;
  }

  private findMatchingBracket(token: BeltToken): ChunkBracket | null {
    // Prefer exact chunkId match first
    for (const br of this.brackets) {
      if (br.blueprint.id === token.chunkId && this.canSnapIntoBracket(token, br)) {
        return br;
      }
    }
    // Fallback: any bracket expecting this same token value
    for (const br of this.brackets) {
      if (this.canSnapIntoBracket(token, br)) {
        return br;
      }
    }
    return null;
  }

  private snapTokenIntoBracket(token: BeltToken, br: ChunkBracket): void {
    const startX = token.x;
    const startY = token.y;
    this.removeToken(token);

    br.filledCount += 1;
    br.pulse = 1.0;
    this.combo += 1;
    this.addScore(Math.round(45 * this.mods.scoreMultiplier));
    this.audio.play('snap', { rate: 1 + Math.min(0.3, br.filledCount * 0.08) });

    this.flyingOrbs.push({
      x: startX,
      y: startY,
      startX,
      startY,
      targetX: br.x,
      targetY: br.y,
      t: 0,
      color: br.blueprint.color,
    });

    // Advance interactive tutorial
    if (this.tutorialStep === 1) {
      this.tutorialStep = 2;
      const rem = br.blueprint.tokens.length - br.filledCount;
      this.overlays.showTutorialBanner(
        2,
        3,
        `Awesome! Bundle ${rem} more token${rem === 1 ? '' : 's'} to finish chunk "${br.blueprint.label}" and encode it!`,
      );
    }

    if (br.filledCount >= br.blueprint.tokens.length) {
      this.completeChunkBracket(br);
    } else {
      this.rebuildBracketLabels();
    }
  }

  private completeChunkBracket(br: ChunkBracket): void {
    const bp = br.blueprint;
    this.chunksEncodedInStage += 1;
    this.totalChunksThisRun += 1;
    this.save.totalChunksEncoded += 1;
    this.onSaveDirty();

    const bonus = Math.round((160 + this.combo * 15) * this.mods.scoreMultiplier);
    this.addScore(bonus);
    this.audio.play('encode');
    this.showFloatingBanner(br.x, br.y - 34, `ENCODED: ${bp.story}`, bp.hexColor);

    // Launch orb from bracket to Long-Term Memory Vault
    const targetX = this.layout.w * 0.5;
    const targetY = this.layout.ltmTop + this.layout.ltmH * 0.5;
    this.flyingOrbs.push({
      x: br.x,
      y: br.y,
      startX: br.x,
      startY: br.y,
      targetX,
      targetY,
      t: 0,
      color: bp.color,
      onArrive: () => {
        this.addLtmCard(bp);
      },
    });

    // Tutorial step 2 -> 3
    if (this.tutorialStep === 2) {
      this.tutorialStep = 3;
      this.tutorialTimer = 5.5;
      this.overlays.showTutorialBanner(
        3,
        3,
        `Encoded "${bp.label}" into Long-Term Memory! Tap stored cards when their curve dips to beat forgetting!`,
      );
    } else if (this.totalChunksThisRun === 1) {
      this.maybeShowConcept('chunking');
    }

    // Replace bracket blueprint with next pending blueprint, or check stage completion
    if (this.pendingBlueprints.length > 0) {
      br.blueprint = this.pendingBlueprints.shift()!;
      br.filledCount = 0;
      br.pulse = 1.0;
      this.buildSpawnQueueForActiveBrackets();
      this.rebuildBracketLabels();
    } else {
      // Remove completed bracket
      this.brackets = this.brackets.filter((b) => b !== br);
      this.layoutBrackets();
      this.rebuildBracketLabels();

      if (this.brackets.length === 0) {
        this.handleStageComplete();
      }
    }
    this.syncHudTexts();
  }

  private addLtmCard(bp: ChunkBlueprint): void {
    // Keep up to 4 active LTM slots (if 4 exist, retire the healthiest oldest mastered card for bonus)
    if (this.ltmCards.length >= 4) {
      let bestIdx = 0;
      for (let i = 1; i < this.ltmCards.length; i++) {
        if (this.ltmCards[i].reviewCount > this.ltmCards[bestIdx].reviewCount) {
          bestIdx = i;
        }
      }
      this.ltmCards.splice(bestIdx, 1);
    }

    const baseDecay = 3.2 * this.stageDef.decayRateMultiplier * this.mods.decayMultiplier;
    this.ltmCards.push({
      id: this.nextEntityId++,
      label: bp.label,
      story: bp.story,
      color: bp.color,
      hexColor: bp.hexColor,
      retention: 100,
      decayRate: baseDecay,
      reviewCount: 0,
      age: 0,
      x: 0,
      y: 0,
      width: 180,
      height: 96,
      flash: 1.0,
    });

    this.layoutLtmCards();
    this.rebuildLtmInteractives();
  }

  private reviewLtmCard(cardId: number): void {
    const card = this.ltmCards.find((c) => c.id === cardId);
    if (!card) return;

    const optimalWindow = card.retention <= 70;
    card.retention = 100;
    card.reviewCount += 1;
    // Spaced repetition flattens the Ebbinghaus forgetting curve!
    card.decayRate = Math.max(0.85, card.decayRate * 0.72);
    card.flash = 1.0;
    this.reviewsCompleted += 1;

    const pts = Math.round((optimalWindow ? 120 : 45) * this.mods.scoreMultiplier);
    this.addScore(pts);
    this.audio.play('review');
    this.showFloatingBanner(
      card.x,
      card.y + 18,
      optimalWindow ? `SPACED RECALL! +${pts}` : `REFRESHED +${pts}`,
      '#22e58a',
    );

    if (this.tutorialStep === 3) {
      this.skipTutorial();
    }
    this.rebuildLtmInteractives();
  }

  private zapDistractorToken(token: BeltToken): void {
    const x = token.x;
    const y = token.y;
    this.removeToken(token);
    const pts = Math.round(35 * this.mods.scoreMultiplier);
    this.addScore(pts);
    this.audio.play('shield_clear', { rate: 1.35 });
    this.showFloatingBanner(x, y - 24, `FILTERED +${pts}`, '#ffb800');
  }

  private removeToken(token: BeltToken): void {
    const idx = this.tokens.indexOf(token);
    if (idx !== -1) {
      this.tokens.splice(idx, 1);
    }
    token.container.destroy();
    if (token.inBuffer) {
      this.repositionBufferedTokens();
    }
  }

  private repositionBufferedTokens(): void {
    const L = this.layout;
    const buffered = this.tokens.filter((t) => t.inBuffer);
    const cols = 2;
    const spacing = Math.min(34, L.bufferW * 0.42);
    const startY = L.beltY - L.beltH * 0.42;

    for (let i = 0; i < buffered.length; i++) {
      const tok = buffered[i];
      tok.bufferIndex = i;
      const col = i % cols;
      const row = Math.floor(i / cols);
      tok.x = L.bufferX + (col === 0 ? -spacing * 0.5 : spacing * 0.5);
      tok.y = startY + row * 28;
      if (!tok.dragging) {
        tok.container.setPosition(tok.x, tok.y);
        tok.container.setScale(0.72);
      }
    }
  }

  private handleStageComplete(): void {
    this.pausedByModal = true;
    this.save.highestStage = Math.max(this.save.highestStage, this.stageNumber + 1);
    this.save.highScore = Math.max(this.save.highScore, this.score);
    this.onSaveDirty();

    // Pick 3 random Brain Boosts
    const pool = [...BRAIN_BOOSTS].filter(
      (b) => !(b.id === 'auto_filter' && this.mods.autoFilterDistractors),
    );
    Phaser.Utils.Array.Shuffle(pool);
    const choices = pool.slice(0, 3);
    this.audio.play('boost');
    this.overlays.showBrainBoosts(this.stageNumber, this.stageDef.title, choices);
  }

  private startStaticWarning(): void {
    this.staticThreat = Math.random() < 0.5 ? 'top' : 'bottom';
    this.staticWarnDuration = 3.5 + this.mods.staticWarningBonus;
    this.staticWarnTimer = this.staticWarnDuration;
    this.audio.play('static_warn');

    const L = this.layout;
    const sy =
      this.staticThreat === 'top'
        ? L.beltY - L.beltH * 0.66
        : L.beltY + L.beltH * 0.66;
    const sx = (L.beltLeft + L.beltRight) * 0.5;
    this.shieldImg.setPosition(sx - 44, sy).setVisible(true);
    this.shieldLabel
      .setPosition(sx + 48, sy)
      .setText(this.isCoarsePointer ? 'TAP SHIELD!' : 'SHIELD [SPACE]')
      .setVisible(true);
    this.shieldZone.setPosition(sx, sy).setSize(210, 64);
  }

  private activateStaticShield(): void {
    if (this.staticThreat === 'none') return;
    const sx = this.shieldImg.x;
    const sy = this.shieldImg.y;
    this.staticThreat = 'none';
    this.staticWarnTimer = 0;
    this.shieldImg.setVisible(false);
    this.shieldLabel.setVisible(false);
    this.staticCooldown = this.stageDef.staticInterval;

    const pts = Math.round(120 * this.mods.scoreMultiplier);
    this.addScore(pts);
    this.audio.play('shield_clear');
    this.showFloatingBanner(sx, sy, `STATIC BLOCKED! +${pts}`, '#00e5ff');
  }

  private triggerStaticImpact(): void {
    this.staticThreat = 'none';
    this.staticWarnTimer = 0;
    this.shieldImg.setVisible(false);
    this.shieldLabel.setVisible(false);
    this.staticFlashAlpha = 0.85;
    this.shakeTimer = 0.28;
    this.staticCooldown = this.stageDef.staticInterval;
    this.audio.play('static_hit');

    // Scramble nearby unbundled conveyor tokens!
    let scrambled = 0;
    for (const tok of this.tokens) {
      if (!tok.inBuffer && !tok.dragging && !tok.isDistractor) {
        tok.scrambledTimer = 3.0;
        tok.label.setText('?');
        tok.x = Math.min(this.layout.beltRight - 24, tok.x + 36);
        scrambled += 1;
      }
    }
    this.showFloatingBanner(
      (this.layout.beltLeft + this.layout.beltRight) * 0.5,
      this.layout.beltY - 26,
      scrambled > 0 ? `STATIC SCRAMBLED ${scrambled} TOKENS!` : 'STATIC SURGE!',
      '#ff2e93',
    );
  }

  private triggerBufferOverflow(): void {
    this.lives = Math.max(0, this.lives - 1);
    this.combo = 0;
    this.shakeTimer = 0.35;
    this.audio.play('overflow');
    this.showFloatingBanner(
      this.layout.bufferX - 30,
      this.layout.beltY - 36,
      'BUFFER OVERFLOW! (7±2 LIMIT)',
      '#ff2e93',
    );

    // Clear 2 oldest buffered tokens to relieve pressure
    const buffered = this.tokens.filter((t) => t.inBuffer);
    for (let i = 0; i < Math.min(2, buffered.length); i++) {
      this.removeToken(buffered[i]);
    }
    this.repositionBufferedTokens();
    this.syncHudTexts();

    if (this.lives <= 0) {
      this.triggerGameOver();
    } else {
      this.maybeShowConcept('working_memory');
    }
  }

  private triggerGameOver(): void {
    this.screen = 'gameover';
    this.pausedByModal = false;
    const isNewBest = this.score > this.save.highScore;
    if (isNewBest) {
      this.save.highScore = this.score;
      this.onSaveDirty();
    }
    this.overlays.showGameOver({
      victory: false,
      score: this.score,
      chunks: this.totalChunksThisRun,
      reviews: this.reviewsCompleted,
      stage: this.stageNumber,
      isNewBest,
    });
  }

  private addScore(points: number): void {
    this.score += points;
    if (this.score > this.save.highScore) {
      this.save.highScore = this.score;
    }
    this.syncHudTexts();
  }

  private showFloatingBanner(x: number, y: number, message: string, colorHex: string): void {
    const txt = this.add
      .text(Phaser.Math.Clamp(x, 110, this.layout.w - 110), y, message, {
        fontFamily: 'ChakraPetch, sans-serif',
        fontSize: '15px',
        fontStyle: 'bold',
        color: colorHex,
        stroke: '#060a16',
        strokeThickness: 4,
      })
      .setOrigin(0.5, 0.5)
      .setDepth(30);

    this.tweens.add({
      targets: txt,
      y: y - 34,
      alpha: 0,
      duration: 1150,
      ease: 'Cubic.easeOut',
      onComplete: () => txt.destroy(),
    });
  }

  private syncHudTexts(): void {
    if (!this.hudStageText) return;
    const isNarrow = this.layout && this.layout.w < 560;
    const totalInStage = this.stageDef.chunks.length;
    this.hudStageText.setText(
      isNarrow
        ? `STG ${this.stageNumber} (${this.chunksEncodedInStage}/${totalInStage})`
        : `STAGE ${this.stageNumber} • ${this.chunksEncodedInStage}/${totalInStage}`,
    );
    this.hudScoreText.setText(isNarrow ? `PTS ${this.score}` : `SCORE ${this.score}`);
    this.hudLivesText.setText(isNarrow ? `HP ${this.lives}/3` : `STABILITY ${this.lives}/3`);
    this.hudLivesText.setColor(this.lives <= 1 ? '#ff2e93' : '#22e58a');
    this.hudContextText.setText(isNarrow ? this.stageDef.title : this.stageDef.realWorldContext);

    const bufCount = this.tokens.filter((t) => t.inBuffer).length;
    this.bufferCountText.setText(`BUFFER ${bufCount}/${this.mods.bufferCapacity}`);
    this.bufferCountText.setColor(bufCount >= this.mods.bufferCapacity - 1 ? '#ff2e93' : '#ffb800');
  }

  update(_time: number, deltaMs: number): void {
    const dt = Math.min(0.05, deltaMs / 1000);
    this.pollInputs();
    this.stepSimulation(dt);
  }

  private pollInputs(): void {
    if (this.screen !== 'playing' || this.pausedByModal) return;

    if (this.keySpace && Phaser.Input.Keyboard.JustDown(this.keySpace)) {
      if (this.staticThreat !== 'none') {
        this.activateStaticShield();
      }
    }

    if (this.keyQuickSnap && Phaser.Input.Keyboard.JustDown(this.keyQuickSnap)) {
      this.quickSnapBestToken();
    }

    for (let i = 0; i < this.keyNums.length; i++) {
      if (Phaser.Input.Keyboard.JustDown(this.keyNums[i]) && this.ltmCards[i]) {
        this.reviewLtmCard(this.ltmCards[i].id);
      }
    }

    // Hardware gamepad support (A/X activates shield or quick-snaps)
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const pad = pads?.[0];
    if (pad) {
      const pressed = Boolean(pad.buttons?.[0]?.pressed || pad.buttons?.[2]?.pressed);
      if (pressed && !this.gamepadPrevPressed) {
        if (this.staticThreat !== 'none') {
          this.activateStaticShield();
        } else {
          this.quickSnapBestToken();
        }
      }
      this.gamepadPrevPressed = pressed;
    }
  }

  private quickSnapBestToken(): void {
    for (const tok of this.tokens) {
      if (tok.isDistractor) {
        this.zapDistractorToken(tok);
        return;
      }
      if (tok.scrambledTimer > 0) continue;
      const br = this.findMatchingBracket(tok);
      if (br) {
        this.snapTokenIntoBracket(tok, br);
        return;
      }
    }
  }

  public stepSimulation(dt: number): void {
    this.animTime += dt;

    // Subtle animated belt scrolling even on Title screen
    const beltSpeed =
      this.screen === 'playing' && !this.pausedByModal
        ? this.stageDef.conveyorSpeed * this.mods.conveyorSlowFactor * (this.tutorialStep === 1 ? 0.45 : 1)
        : 38;

    if (this.beltTile) {
      this.beltTile.tilePositionX -= beltSpeed * dt;
    }

    if (this.screen === 'title') {
      for (const tok of this.tokens) {
        tok.x += beltSpeed * dt;
        if (tok.x > this.layout.beltRight - 10) {
          tok.x = this.layout.beltLeft + 24;
        }
        tok.container.setPosition(tok.x, this.layout.beltY);
      }
      this.redrawSceneGraphics();
      return;
    }

    if (this.screen !== 'playing' || this.pausedByModal) {
      this.redrawSceneGraphics();
      return;
    }

    // Camera shake decay
    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
      const mag = this.shakeTimer * 18;
      this.cameras.main.setScroll(
        (Math.random() - 0.5) * mag,
        (Math.random() - 0.5) * mag,
      );
    } else {
      this.cameras.main.setScroll(0, 0);
    }

    if (this.staticFlashAlpha > 0) {
      this.staticFlashAlpha = Math.max(0, this.staticFlashAlpha - dt * 2.4);
    }

    // Tutorial step 3 auto-finish timer
    if (this.tutorialStep === 3) {
      this.tutorialTimer -= dt;
      if (this.tutorialTimer <= 0) {
        this.skipTutorial();
      }
    }

    // 1. Token spawning
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0 && this.brackets.length > 0) {
      if (this.spawnQueue.length === 0) {
        this.buildSpawnQueueForActiveBrackets();
      }
      const nextSpec =
        this.stageDef.enableDistractors && Math.random() < this.stageDef.distractorChance
          ? {
              value: '#@!',
              chunkId: 'noise',
              color: 0xff3355,
              hexColor: '#ff3355',
              isDistractor: true,
            }
          : this.spawnQueue.shift();

      if (nextSpec) {
        this.spawnTokenEntity(nextSpec);
      }
      this.spawnTimer = this.stageDef.spawnInterval * (this.tutorialStep === 1 ? 1.4 : 1);
    }

    // 2. Move conveyor tokens & handle buffer intake
    const toBuffer: BeltToken[] = [];
    const autoZap: BeltToken[] = [];
    const midBeltX = (this.layout.beltLeft + this.layout.beltRight) * 0.52;

    for (const tok of this.tokens) {
      if (tok.scrambledTimer > 0) {
        tok.scrambledTimer = Math.max(0, tok.scrambledTimer - dt);
        if (tok.scrambledTimer === 0) {
          tok.label.setText(tok.value);
        }
      }
      if (!tok.inBuffer && !tok.dragging) {
        tok.x += beltSpeed * dt;
        tok.container.setPosition(tok.x, this.layout.beltY);

        if (tok.isDistractor && this.mods.autoFilterDistractors && tok.x >= midBeltX) {
          autoZap.push(tok);
          continue;
        }

        if (tok.x >= this.layout.beltRight - this.layout.tokenRadius * 0.4) {
          toBuffer.push(tok);
        }
      }
    }

    for (const z of autoZap) {
      this.zapDistractorToken(z);
    }

    for (const tok of toBuffer) {
      tok.inBuffer = true;
      this.repositionBufferedTokens();
      const bufCount = this.tokens.filter((t) => t.inBuffer).length;
      if (bufCount === 3) {
        this.maybeShowConcept('working_memory');
      }
      if (bufCount > this.mods.bufferCapacity) {
        this.triggerBufferOverflow();
      } else {
        this.syncHudTexts();
      }
    }

    // 3. Ebbinghaus Forgetting Curve decay on Long-Term Memory Vault cards
    let ltmDirty = false;
    const forgottenIds: number[] = [];
    for (const card of this.ltmCards) {
      card.age += dt;
      card.flash = Math.max(0, card.flash - dt * 2.5);
      // Exponential-style forgetting curve (faster early, slower after reviews)
      const prevBand = card.retention < 65;
      card.retention = Math.max(0, card.retention - card.decayRate * dt);
      const nowBand = card.retention < 65;

      if (!prevBand && nowBand) {
        ltmDirty = true;
        this.maybeShowConcept('forgetting_curve');
      }
      if (card.retention <= 0) {
        forgottenIds.push(card.id);
      }
    }

    if (forgottenIds.length > 0) {
      for (const fid of forgottenIds) {
        const idx = this.ltmCards.findIndex((c) => c.id === fid);
        if (idx !== -1) {
          const c = this.ltmCards[idx];
          this.showFloatingBanner(c.x, c.y + 20, `FORGOTTEN: ${c.label}`, '#ff2e93');
          this.ltmCards.splice(idx, 1);
          this.lives = Math.max(0, this.lives - 1);
          this.audio.play('overflow');
        }
      }
      this.layoutLtmCards();
      this.rebuildLtmInteractives();
      this.syncHudTexts();
      if (this.lives <= 0) {
        this.triggerGameOver();
        return;
      }
    } else if (ltmDirty || Math.floor(this.animTime * 4) !== Math.floor((this.animTime - dt) * 4)) {
      this.updateLtmCardTextValues();
    }

    // 4. Static Burst scheduling & countdown
    if (this.stageDef.enableStaticBursts && this.tutorialStep === 0) {
      if (this.staticThreat === 'none') {
        this.staticCooldown -= dt;
        if (this.staticCooldown <= 0) {
          this.startStaticWarning();
        }
      } else {
        this.staticWarnTimer -= dt;
        this.shieldImg.setRotation(this.animTime * 2.6);
        if (this.staticWarnTimer <= 0) {
          this.triggerStaticImpact();
        }
      }
    }

    // 5. Flying orbs & bracket pulse
    for (const br of this.brackets) {
      br.pulse = Math.max(0, br.pulse - dt * 2.5);
    }

    for (let i = this.flyingOrbs.length - 1; i >= 0; i--) {
      const orb = this.flyingOrbs[i];
      orb.t += dt * 3.2;
      const ease = 1 - Math.pow(1 - Math.min(1, orb.t), 3);
      orb.x = Phaser.Math.Linear(orb.startX, orb.targetX, ease);
      orb.y = Phaser.Math.Linear(orb.startY, orb.targetY, ease) - Math.sin(ease * Math.PI) * 38;
      if (orb.t >= 1) {
        const cb = orb.onArrive;
        this.flyingOrbs.splice(i, 1);
        cb?.();
      }
    }

    this.redrawSceneGraphics();
  }

  private updateLtmCardTextValues(): void {
    // ltmTexts stores [header, pct, status] triplets per card
    for (let i = 0; i < this.ltmCards.length; i++) {
      const card = this.ltmCards[i];
      const pctText = this.ltmTexts[i * 3 + 1];
      const statusText = this.ltmTexts[i * 3 + 2];
      if (pctText) {
        pctText.setText(`${Math.round(card.retention)}%`);
        pctText.setColor(card.retention < 35 ? '#ff2e93' : card.retention < 65 ? '#ffb800' : '#22e58a');
      }
      if (statusText) {
        statusText.setText(card.retention < 65 ? 'TAP TO REVIEW!' : `REVIEWS: ${card.reviewCount}`);
        statusText.setColor(card.retention < 65 ? '#ff5fd2' : '#8cb3d9');
      }
    }
  }

  private redrawSceneGraphics(): void {
    const L = this.layout;
    const bg = this.bgGraphics;
    const fg = this.fgGraphics;
    bg.clear();
    fg.clear();

    // 1. Top HUD backing bar
    bg.fillStyle(0x070d1e, 0.88);
    bg.fillRect(0, 0, L.w, L.hudH);
    bg.lineStyle(1.5, 0x00e5ff, 0.35);
    bg.lineBetween(0, L.hudH, L.w, L.hudH);

    // 2. Long-Term Memory Vault zone plate
    bg.fillStyle(0x0a132b, 0.78);
    bg.fillRoundedRect(10, L.ltmTop, L.w - 20, L.ltmH, 12);
    bg.lineStyle(1.5, 0x00e5ff, 0.28);
    bg.strokeRoundedRect(10, L.ltmTop, L.w - 20, L.ltmH, 12);

    // 3. Short-Term Memory Buffer zone plate (7±2 capacity meter)
    const bufX = L.bufferX - L.bufferW * 0.5;
    const bufY = L.beltY - L.beltH * 0.65;
    const bufH = L.beltH * 1.3;
    const bufCount = this.tokens.filter((t) => t.inBuffer).length;
    const nearOverflow = bufCount >= this.mods.bufferCapacity - 1;
    bg.fillStyle(nearOverflow ? 0x2b0b1d : 0x0b1530, 0.88);
    bg.fillRoundedRect(bufX, bufY, L.bufferW, bufH, 10);
    bg.lineStyle(2, nearOverflow ? 0xff2e93 : 0xffb800, nearOverflow ? 0.9 : 0.55);
    bg.strokeRoundedRect(bufX, bufY, L.bufferW, bufH, 10);

    // 4. Conveyor edge neon rails
    fg.lineStyle(2, 0x00e5ff, 0.55);
    fg.lineBetween(L.beltLeft, L.beltY - L.beltH * 0.5, L.beltRight, L.beltY - L.beltH * 0.5);
    fg.lineBetween(L.beltLeft, L.beltY + L.beltH * 0.5, L.beltRight, L.beltY + L.beltH * 0.5);

    // 5. Pulsing Red Edge Warning Glow for Static Bursts!
    if (this.staticThreat !== 'none') {
      const pulse = 0.55 + 0.45 * Math.sin(this.animTime * 14);
      const edgeY =
        this.staticThreat === 'top' ? L.beltY - L.beltH * 0.5 : L.beltY + L.beltH * 0.5;
      const dir = this.staticThreat === 'top' ? -1 : 1;

      for (let layer = 0; layer < 3; layer++) {
        const thickness = 10 + layer * 10;
        fg.fillStyle(0xff1e56, (0.34 - layer * 0.09) * pulse);
        fg.fillRect(
          L.beltLeft,
          dir < 0 ? edgeY - thickness : edgeY,
          L.beltRight - L.beltLeft,
          thickness,
        );
      }
      fg.lineStyle(3, 0xff2e63, 0.95 * pulse);
      fg.lineBetween(L.beltLeft, edgeY, L.beltRight, edgeY);

      // Countdown bar above/below threatened edge
      const ratio = Phaser.Math.Clamp(this.staticWarnTimer / Math.max(0.1, this.staticWarnDuration), 0, 1);
      fg.fillStyle(0xff2e63, 0.9);
      fg.fillRect(L.beltLeft, edgeY + dir * 4, (L.beltRight - L.beltLeft) * ratio, 4);
    }

    if (this.staticFlashAlpha > 0) {
      fg.fillStyle(0xff2e63, this.staticFlashAlpha * 0.45);
      fg.fillRect(L.beltLeft, L.beltY - L.beltH * 0.5, L.beltRight - L.beltLeft, L.beltH);
    }

    // 6. Chunking Brackets with glowing corner brackets & slot frames
    for (const br of this.brackets) {
      const x0 = br.x - br.width * 0.5;
      const y0 = br.y - br.height * 0.5;
      const glow = 0.55 + br.pulse * 0.45;

      bg.fillStyle(0x0c1633, 0.9);
      bg.fillRoundedRect(x0, y0, br.width, br.height, 12);

      // Glowing neon [ ] chunking brackets on left and right edges
      fg.lineStyle(3.5, br.blueprint.color, glow);
      const cap = 16;
      // Left bracket '['
      fg.beginPath();
      fg.moveTo(x0 + cap, y0);
      fg.lineTo(x0, y0);
      fg.lineTo(x0, y0 + br.height);
      fg.lineTo(x0 + cap, y0 + br.height);
      fg.strokePath();
      // Right bracket ']'
      fg.beginPath();
      fg.moveTo(x0 + br.width - cap, y0);
      fg.lineTo(x0 + br.width, y0);
      fg.lineTo(x0 + br.width, y0 + br.height);
      fg.lineTo(x0 + br.width - cap, y0 + br.height);
      fg.strokePath();

      // Token slots inside the bracket
      const n = br.blueprint.tokens.length;
      const slotGap = 8;
      const slotW = Math.min(44, (br.width - 28 - slotGap * (n - 1)) / n);
      const slotH = Math.min(40, br.height * 0.46);
      const totalSlotsW = n * slotW + (n - 1) * slotGap;
      const startX = br.x - totalSlotsW * 0.5;
      const slotY = br.y + br.height * 0.14 - slotH * 0.5;

      for (let s = 0; s < n; s++) {
        const sx = startX + s * (slotW + slotGap);
        const filled = s < br.filledCount;
        const isNext = s === br.filledCount;
        if (filled) {
          fg.fillStyle(br.blueprint.color, 0.26);
          fg.fillRoundedRect(sx, slotY, slotW, slotH, 7);
          fg.lineStyle(2, br.blueprint.color, 0.95);
          fg.strokeRoundedRect(sx, slotY, slotW, slotH, 7);
        } else if (isNext) {
          const p = 0.55 + 0.45 * Math.sin(this.animTime * 6);
          fg.fillStyle(br.blueprint.color, 0.08 * p);
          fg.fillRoundedRect(sx, slotY, slotW, slotH, 7);
          fg.lineStyle(2, br.blueprint.color, 0.85 * p);
          fg.strokeRoundedRect(sx, slotY, slotW, slotH, 7);
        } else {
          fg.lineStyle(1.5, 0x3b5275, 0.6);
          fg.strokeRoundedRect(sx, slotY, slotW, slotH, 7);
        }
      }
    }

    // 7. Long-Term Memory Vault Cards with live Ebbinghaus Forgetting Curve!
    for (const card of this.ltmCards) {
      const x0 = card.x - card.width * 0.5;
      const y0 = card.y - card.height * 0.5;
      const needsReview = card.retention < 65;
      const pulse = needsReview ? 0.55 + 0.45 * Math.sin(this.animTime * 8) : 1;

      bg.fillStyle(needsReview ? 0x24102b : 0x0f1c3d, 0.92);
      bg.fillRoundedRect(x0, y0, card.width, card.height, 10);
      fg.lineStyle(
        needsReview ? 2.5 : 1.5,
        card.flash > 0 ? 0xffffff : needsReview ? 0xff5fd2 : card.color,
        needsReview ? 0.9 * pulse : 0.65,
      );
      fg.strokeRoundedRect(x0, y0, card.width, card.height, 10);

      // Draw Ebbinghaus exponential decay curve inside the card
      const gx = x0 + 10;
      const gw = card.width - 20;
      const gy = card.y + card.height * 0.14;
      const gh = card.height * 0.36;

      // Baseline
      fg.lineStyle(1, 0x344e73, 0.65);
      fg.lineBetween(gx, gy, gx + gw, gy);

      // Curve stroke: y = e^(-k * u) where k flattens with reviewCount
      const k = 2.4 / (1 + card.reviewCount * 0.55);
      fg.lineStyle(2, needsReview ? 0xffb800 : card.color, 0.9);
      fg.beginPath();
      const steps = 16;
      for (let s = 0; s <= steps; s++) {
        const u = s / steps;
        const curveVal = Math.exp(-k * u);
        const px = gx + u * gw;
        const py = gy - curveVal * gh;
        if (s === 0) fg.moveTo(px, py);
        else fg.lineTo(px, py);
      }
      fg.strokePath();

      // Current retention dot along the curve
      const prog = Phaser.Math.Clamp(1 - card.retention / 100, 0, 1);
      const dotX = gx + prog * gw;
      const dotY = gy - (card.retention / 100) * gh;
      fg.fillStyle(needsReview ? 0xff2e93 : 0x22e58a, 1);
      fg.fillCircle(dotX, dotY, 4.2);
    }

    // 8. Tutorial highlight ring on the first matching token
    if (this.tutorialStep === 1 && this.brackets.length > 0) {
      const targetVal = this.brackets[0].blueprint.tokens[0];
      const tok = this.tokens.find((t) => !t.inBuffer && t.value === targetVal);
      if (tok) {
        const p = 1 + 0.18 * Math.sin(this.animTime * 8);
        fg.lineStyle(3, 0x00e5ff, 0.95);
        fg.strokeCircle(tok.x, tok.y, (L.tokenRadius + 10) * p);
      }
    }

    // 9. Flying encoding orbs
    for (const orb of this.flyingOrbs) {
      fg.fillStyle(orb.color, 0.35);
      fg.fillCircle(orb.x, orb.y, 13);
      fg.fillStyle(0xffffff, 0.95);
      fg.fillCircle(orb.x, orb.y, 5.5);
    }
  }

  public getStateSnapshot(): GameHandleState {
    return {
      screen: this.screen,
      score: this.score,
      lives: this.lives,
      stage: this.stageNumber,
      chunksEncoded: this.totalChunksThisRun,
      reviewsCompleted: this.reviewsCompleted,
      bufferCount: this.tokens.filter((t) => t.inBuffer).length,
      bufferCapacity: this.mods.bufferCapacity,
      activeTokens: this.tokens.length,
      ltmCount: this.ltmCards.length,
      staticThreat: this.staticThreat,
      tutorialStep: this.tutorialStep,
      player: {
        x: Math.round(this.layout?.w * 0.5 || 0),
        y: Math.round(this.layout?.beltY || 0),
      },
    };
  }
}
