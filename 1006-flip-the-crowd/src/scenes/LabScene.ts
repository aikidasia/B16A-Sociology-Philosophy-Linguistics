import Phaser from 'phaser';
import { CONCEPTS } from '../data/concepts';
import { SCENARIOS } from '../data/scenarios';
import type { LabAudio } from '../audio';
import type { HudOverlay } from '../ui/HudOverlay';
import type {
  BoardroomSeatConfig,
  ConceptId,
  GameStateSnapshot,
  PlazaBystanderConfig,
  PlazaRoleDef,
  RhythmState,
  ScenarioConfig,
  SeatRole,
} from '../types';

interface SeatRuntime {
  cfg: BoardroomSeatConfig;
  role: SeatRole;
  flipped: boolean;
  panicking: boolean;
  x: number;
  y: number;
  angleRad: number;
  sprite?: Phaser.GameObjects.Image;
  ring?: Phaser.GameObjects.Arc;
  hitZone?: Phaser.GameObjects.Zone;
  nameText?: Phaser.GameObjects.Text;
  voteBubbleBg?: Phaser.GameObjects.Graphics;
  voteText?: Phaser.GameObjects.Text;
  panicBadge?: Phaser.GameObjects.Text;
}

interface BystanderRuntime {
  cfg: PlazaBystanderConfig;
  assignedRole: PlazaRoleDef | null;
  baseX: number;
  baseY: number;
  x: number;
  y: number;
  angleRad: number;
  sprite: Phaser.GameObjects.Image;
  hitZone: Phaser.GameObjects.Zone;
  nameText: Phaser.GameObjects.Text;
  statusText: Phaser.GameObjects.Text;
  pulseOffset: number;
}

export class LabScene extends Phaser.Scene {
  private audio!: LabAudio;
  private hud!: HudOverlay;

  private scenarioIndex = 0;
  private scenario: ScenarioConfig = SCENARIOS[0];

  private screen: GameStateSnapshot['screen'] = 'title';
  private phase: GameStateSnapshot['phase'] = 'title';
  private score = 0;
  private lives = 3;
  private unlockedConcepts = new Set<ConceptId>();
  private seenConcepts = new Set<ConceptId>();
  private pendingConceptAfterModal: (() => void) | null = null;
  private paused = false;

  // World layers
  private bgImage?: Phaser.GameObjects.Image;
  private tableImage?: Phaser.GameObjects.Image;
  private patientImage?: Phaser.GameObjects.Image;
  private arrowGfx!: Phaser.GameObjects.Graphics;
  private fxGfx!: Phaser.GameObjects.Graphics;
  private exhibitContainer?: Phaser.GameObjects.Container;
  private worldObjects: Phaser.GameObjects.GameObject[] = [];

  // Boardroom runtime
  private seats: SeatRuntime[] = [];
  private dissenterTokensLeft = 1;
  private pressurePercent = 0;
  private panicTimer = 0;
  private activePanicClusters = new Set<number>();
  private flipDelayTimer = 0;

  // Plaza runtime
  private bystanders: BystanderRuntime[] = [];
  private assignedRoleIds = new Set<string>();
  private activeRoleId: string | null = null;
  private rhythm: RhythmState = {
    active: false,
    bpm: 96,
    beatIntervalSec: 0.625,
    elapsedSec: 0,
    hits: 0,
    targetHits: 8,
    combo: 0,
    bestCombo: 0,
    crowdSynced: true,
    lastFeedback: '',
    beatOffsets: [],
  };
  private nextBeatIndexToJudge = 1;
  private beatJudgedSet = new Set<number>();
  private syncRippleRadius = 0;
  private syncRippleColor = 0x1c9c8c;
  private syncRippleAlpha = 0;

  // Animation clock
  private simTime = 0;
  private centerX = 640;
  private centerY = 360;
  private boardScale = 1;
  private plazaRadius = 200;

  private resizeHandler?: (gameSize: Phaser.Structs.Size) => void;
  private spaceKey?: Phaser.Input.Keyboard.Key;
  private enterKey?: Phaser.Input.Keyboard.Key;

  constructor() {
    super({ key: 'LabScene' });
  }

  public init(): void {
    this.audio = this.registry.get('labAudio') as LabAudio;
    this.hud = this.registry.get('hudOverlay') as HudOverlay;
  }

  public create(): void {
    this.arrowGfx = this.add.graphics().setDepth(15);
    this.fxGfx = this.add.graphics().setDepth(25);

    this.resizeHandler = () => {
      this.layoutWorld();
    };
    this.scale.on('resize', this.resizeHandler);

    this.events.once('shutdown', () => {
      if (this.resizeHandler) {
        this.scale.off('resize', this.resizeHandler);
      }
      this.clearWorld();
    });

    // Keyboard support (Space / Enter)
    if (this.input.keyboard) {
      this.spaceKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
      this.enterKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ENTER);
      this.spaceKey.on('down', () => this.handlePrimaryKey());
      this.enterKey.on('down', () => this.handlePrimaryKey());
    }

    // Canvas click for rhythm cues during plaza_rhythm
    this.input.on('pointerdown', () => {
      if (this.phase === 'plaza_rhythm') {
        this.triggerRhythmInput();
      }
    });

    // Load Scenario 0 as live animated backdrop under Title screen
    this.scenarioIndex = 0;
    this.scenario = SCENARIOS[0];
    this.screen = 'title';
    this.phase = 'title';
    this.buildScenarioWorld(false);
    this.hud.showTitle();
  }

  private handlePrimaryKey(): void {
    if (this.screen === 'title') {
      this.startGame();
    } else if (this.phase === 'concept_modal') {
      this.dismissConcept();
    } else if (this.phase === 'plaza_rhythm') {
      this.triggerRhythmInput();
    }
  }

  public startGame(): void {
    if (this.screen !== 'title') return;
    this.audio.unlockAndStart();
    this.audio.playSfx('sfx_click');
    this.score = 0;
    this.lives = 3;
    this.screen = 'playing';
    this.hud.hideTitle();
    this.loadLevel(0);
  }

  public loadLevel(index: number): void {
    const clamped = Math.max(0, Math.min(SCENARIOS.length - 1, index));
    this.scenarioIndex = clamped;
    this.scenario = SCENARIOS[clamped];
    this.screen = 'playing';
    this.hud.hideTitle();
    this.hud.hideResultModal();
    this.hud.hideConceptModal();
    this.audio.playBgm('bgm_lab');

    this.buildScenarioWorld(true);

    // Trigger automatic K-12 concept explanation pop-up when a new concept appears
    const conceptId = this.scenario.introConcept;
    this.unlockConcept(conceptId);
    if (!this.seenConcepts.has(conceptId) || this.scenario.isTutorial) {
      this.seenConcepts.add(conceptId);
      this.openConceptModal(conceptId, () => {
        this.beginActivePhase();
      });
    } else {
      this.beginActivePhase();
    }
  }

  public retryLevel(): void {
    this.audio.playSfx('sfx_click');
    this.loadLevel(this.scenarioIndex);
  }

  public nextLevel(): void {
    this.audio.playSfx('sfx_click');
    if (this.scenarioIndex + 1 < SCENARIOS.length) {
      this.loadLevel(this.scenarioIndex + 1);
    } else {
      this.replayAll();
    }
  }

  public replayAll(): void {
    this.audio.playSfx('sfx_click');
    this.score = 0;
    this.lives = 3;
    this.seenConcepts.clear();
    this.loadLevel(0);
  }

  public selectRole(roleId: string): void {
    if (this.phase !== 'plaza_assign') return;
    if (this.assignedRoleIds.has(roleId)) return;
    this.activeRoleId = roleId;
    this.audio.playSfx('sfx_click');
    if (this.scenario.requiredRoles) {
      this.hud.renderRoleBar(
        this.scenario.requiredRoles,
        this.assignedRoleIds,
        this.activeRoleId
      );
    }
  }

  private unlockConcept(id: ConceptId): void {
    this.unlockedConcepts.add(id);
    this.hud.updateGlossary(Array.from(this.unlockedConcepts));
  }

  private openConceptModal(id: ConceptId, onDone: () => void): void {
    this.phase = 'concept_modal';
    this.pendingConceptAfterModal = onDone;
    this.audio.playSfx('sfx_popup');
    this.hud.showConceptModal(CONCEPTS[id]);
    this.syncHud();
  }

  public dismissConcept(): void {
    if (this.phase !== 'concept_modal') return;
    this.audio.playSfx('sfx_click');
    this.hud.hideConceptModal();
    const next = this.pendingConceptAfterModal;
    this.pendingConceptAfterModal = null;
    if (next) next();
  }

  private beginActivePhase(): void {
    if (this.scenario.kind === 'boardroom') {
      this.phase = 'boardroom_place';
      this.syncHud();
    } else {
      this.phase = 'plaza_assign';
      const roles = this.scenario.requiredRoles ?? [];
      this.activeRoleId = roles[0]?.id ?? null;
      this.hud.renderRoleBar(roles, this.assignedRoleIds, this.activeRoleId);
      this.syncHud();
    }
  }

  private clearWorld(): void {
    for (const obj of this.worldObjects) {
      obj.destroy();
    }
    this.worldObjects = [];
    this.seats = [];
    this.bystanders = [];
    this.bgImage = undefined;
    this.tableImage = undefined;
    this.patientImage = undefined;
    this.exhibitContainer = undefined;
    this.arrowGfx?.clear();
    this.fxGfx?.clear();
  }

  private track<T extends Phaser.GameObjects.GameObject>(obj: T): T {
    this.worldObjects.push(obj);
    return obj;
  }

  private buildScenarioWorld(interactive: boolean): void {
    this.clearWorld();
    this.pressurePercent = 0;
    this.panicTimer = 0;
    this.flipDelayTimer = 0;
    this.activePanicClusters.clear();
    this.assignedRoleIds.clear();
    this.activeRoleId = null;
    this.rhythm.active = false;
    this.syncRippleAlpha = 0;

    if (this.scenario.kind === 'boardroom') {
      this.dissenterTokensLeft = this.scenario.dissenterTokens ?? 1;
      this.bgImage = this.track(
        this.add.image(0, 0, 'bg_boardroom').setDepth(0)
      );
      this.tableImage = this.track(
        this.add.image(0, 0, 'table_boardroom').setDepth(5)
      );
      this.buildBoardroomExhibit();
      this.buildBoardroomSeats(interactive);
    } else {
      this.bgImage = this.track(
        this.add.image(0, 0, 'bg_plaza').setDepth(0)
      );
      this.patientImage = this.track(
        this.add.image(0, 0, 'char_patient').setDepth(8)
      );
      this.buildPlazaBystanders(interactive);
    }

    this.layoutWorld();
    this.syncHud();
  }

  private buildBoardroomExhibit(): void {
    const ex = this.scenario.exhibit;
    if (!ex) return;

    const container = this.track(this.add.container(0, 0).setDepth(10));
    const cardW = 264;
    const cardH = 92;

    const bg = this.add.graphics();
    bg.fillStyle(0xfcf8ef, 0.96);
    bg.lineStyle(3, 0x172538, 1);
    bg.fillRoundedRect(-cardW / 2, -cardH / 2, cardW, cardH, 10);
    bg.strokeRoundedRect(-cardW / 2, -cardH / 2, cardW, cardH, 10);
    container.add(bg);

    const title = this.add
      .text(0, -cardH / 2 + 13, ex.title, {
        fontFamily: 'ChakraPetch, sans-serif',
        fontSize: '11px',
        color: '#172538',
        align: 'center',
      })
      .setOrigin(0.5);
    container.add(title);

    if (ex.kind === 'asch_lines') {
      const linesGfx = this.add.graphics();
      // Target Line X (left)
      linesGfx.lineStyle(5, 0x172538, 1);
      linesGfx.lineBetween(-86, 26, -86, -14); // height 40
      // Divider
      linesGfx.lineStyle(1.5, 0x9aa8b8, 0.8);
      linesGfx.lineBetween(-44, -18, -44, 30);
      // Line A (too short: 22px)
      linesGfx.lineStyle(5, 0xe5534b, 1);
      linesGfx.lineBetween(-8, 26, -8, 4);
      // Line B (exact match: 40px)
      linesGfx.lineStyle(5, 0x1c9c8c, 1);
      linesGfx.lineBetween(42, 26, 42, -14);
      // Line C (too long: 50px)
      linesGfx.lineStyle(5, 0x64748b, 1);
      linesGfx.lineBetween(92, 26, 92, -22);
      container.add(linesGfx);

      const labels = [
        { x: -86, t: 'X', c: '#172538' },
        { x: -8, t: 'A', c: '#c23932' },
        { x: 42, t: 'B ✓', c: '#13786b' },
        { x: 92, t: 'C', c: '#475569' },
      ];
      for (const l of labels) {
        container.add(
          this.add
            .text(l.x, 35, l.t, {
              fontFamily: 'ChakraPetch, sans-serif',
              fontSize: '12px',
              color: l.c,
            })
            .setOrigin(0.5)
        );
      }
    } else {
      const factTxt = this.add
        .text(
          0,
          4,
          `EVIDENCE: ${ex.honestTruth}\nGROUPTHINK: "${ex.wrongConsensus}"`,
          {
            fontFamily: 'VarelaRound, sans-serif',
            fontSize: '13px',
            color: '#172538',
            align: 'center',
            lineSpacing: 5,
          }
        )
        .setOrigin(0.5);
      container.add(factTxt);
    }

    this.exhibitContainer = container;
  }

  private buildBoardroomSeats(interactive: boolean): void {
    const configs = this.scenario.seats ?? [];
    for (const cfg of configs) {
      const seat: SeatRuntime = {
        cfg,
        role: cfg.initialRole,
        flipped: false,
        panicking: false,
        x: 0,
        y: 0,
        angleRad: cfg.ny < 0 ? Math.PI : 0,
      };

      if (cfg.initialRole === 'empty') {
        seat.ring = this.track(
          this.add.circle(0, 0, 36, 0xe9a825, 0.24).setDepth(12)
        );
        seat.ring.setStrokeStyle(4, 0xe9a825, 1);

        seat.nameText = this.track(
          this.add
            .text(0, 0, '+ PLACE\nDISSENTER', {
              fontFamily: 'ChakraPetch, sans-serif',
              fontSize: '12px',
              color: '#172538',
              backgroundColor: '#ffd166',
              padding: { x: 6, y: 4 },
              align: 'center',
            })
            .setOrigin(0.5)
            .setDepth(20)
        );

        if (interactive) {
          seat.hitZone = this.track(
            this.add
              .zone(0, 0, 96, 96)
              .setInteractive({ useHandCursor: true })
              .setDepth(22)
          );
          seat.hitZone.on('pointerdown', () => {
            this.handleSeatClick(seat);
          });
        }
      } else {
        seat.sprite = this.track(
          this.add.image(0, 0, 'char_conformist').setDepth(12)
        );
        if (cfg.initialRole === 'hesitant') {
          seat.sprite.setTint(0xfff1c9);
        }
        seat.nameText = this.track(
          this.add
            .text(0, 0, cfg.label, {
              fontFamily: 'ChakraPetch, sans-serif',
              fontSize: '12px',
              color: '#fcf8ef',
              backgroundColor: '#172538',
              padding: { x: 6, y: 2 },
            })
            .setOrigin(0.5)
            .setDepth(20)
        );
        seat.voteText = this.track(
          this.add
            .text(0, 0, cfg.wrongVoteLabel, {
              fontFamily: 'ChakraPetch, sans-serif',
              fontSize: '12px',
              color: '#ffffff',
              backgroundColor:
                cfg.initialRole === 'hesitant' ? '#c5840e' : '#c23932',
              padding: { x: 7, y: 3 },
            })
            .setOrigin(0.5)
            .setDepth(21)
        );
        seat.panicBadge = this.track(
          this.add
            .text(0, 0, '! CHECKING NOTES', {
              fontFamily: 'ChakraPetch, sans-serif',
              fontSize: '11px',
              color: '#172538',
              backgroundColor: '#ffd166',
              padding: { x: 6, y: 3 },
            })
            .setOrigin(0.5)
            .setDepth(24)
            .setVisible(false)
        );
      }

      this.seats.push(seat);
    }
  }

  private handleSeatClick(seat: SeatRuntime): void {
    if (this.phase !== 'boardroom_place') return;
    if (seat.role !== 'empty') return;
    if (this.dissenterTokensLeft <= 0) return;

    this.dissenterTokensLeft -= 1;
    seat.role = 'dissenter';
    seat.flipped = true;

    // Replace open seat ring with Dissenter sprite
    seat.ring?.setVisible(false);
    seat.hitZone?.disableInteractive();
    seat.sprite = this.track(
      this.add
        .image(seat.x, seat.y, 'char_dissenter')
        .setDepth(14)
        .setRotation(seat.angleRad)
        .setScale(0.05)
    );
    this.tweens.add({
      targets: seat.sprite,
      scale: 0.36 * this.boardScale,
      duration: 240,
      ease: 'Back.easeOut',
    });

    seat.nameText?.setText('Independent Ally');
    seat.nameText?.setStyle({
      color: '#172538',
      backgroundColor: '#ffd166',
    });

    seat.voteText = this.track(
      this.add
        .text(seat.x, seat.y, seat.cfg.honestVoteLabel, {
          fontFamily: 'ChakraPetch, sans-serif',
          fontSize: '12px',
          color: '#ffffff',
          backgroundColor: '#13786b',
          padding: { x: 7, y: 3 },
        })
        .setOrigin(0.5)
        .setDepth(21)
    );

    this.layoutBoardroomSeats();

    this.audio.playSfx('sfx_place');
    this.unlockConcept('dissenter');
    this.score += 150;

    // Trigger dramatic Panic Recheck on majority members in this cluster!
    this.activePanicClusters.add(seat.cfg.cluster);
    for (const other of this.seats) {
      if (
        other.cfg.cluster === seat.cfg.cluster &&
        (other.role === 'conformist' || other.role === 'hesitant') &&
        !other.flipped
      ) {
        other.panicking = true;
        other.panicBadge?.setVisible(true);
      }
    }

    this.phase = 'boardroom_panic';
    this.panicTimer = 1.25;
    this.audio.playSfx('sfx_panic');
    this.syncHud(
      '<strong>Groupthink Rattled!</strong> The majority froze and is frantically rechecking their notes...'
    );
  }

  private buildPlazaBystanders(interactive: boolean): void {
    const configs = this.scenario.bystanders ?? [];
    for (let i = 0; i < configs.length; i++) {
      const cfg = configs[i];
      const sprite = this.track(
        this.add.image(0, 0, 'char_bystander').setDepth(12)
      );
      const nameText = this.track(
        this.add
          .text(0, 0, cfg.name, {
            fontFamily: 'ChakraPetch, sans-serif',
            fontSize: '12px',
            color: '#fcf8ef',
            backgroundColor: '#172538',
            padding: { x: 6, y: 2 },
          })
          .setOrigin(0.5)
          .setDepth(20)
      );
      const statusText = this.track(
        this.add
          .text(0, 0, '? Waiting...', {
            fontFamily: 'VarelaRound, sans-serif',
            fontSize: '11px',
            color: '#fcf8ef',
            backgroundColor: '#475569',
            padding: { x: 6, y: 2 },
          })
          .setOrigin(0.5)
          .setDepth(21)
      );
      const hitZone = this.track(
        this.add.zone(0, 0, 92, 92).setDepth(22)
      );

      const rt: BystanderRuntime = {
        cfg,
        assignedRole: null,
        baseX: 0,
        baseY: 0,
        x: 0,
        y: 0,
        angleRad: 0,
        sprite,
        hitZone,
        nameText,
        statusText,
        pulseOffset: i * 0.85,
      };

      if (interactive) {
        hitZone.setInteractive({ useHandCursor: true });
        hitZone.on('pointerdown', () => {
          this.handleBystanderClick(rt);
        });
      }

      this.bystanders.push(rt);
    }
  }

  private handleBystanderClick(b: BystanderRuntime): void {
    if (this.phase !== 'plaza_assign') return;
    if (b.assignedRole) return;
    const roles = this.scenario.requiredRoles ?? [];
    const role = roles.find((r) => r.id === this.activeRoleId && !this.assignedRoleIds.has(r.id))
      ?? roles.find((r) => !this.assignedRoleIds.has(r.id));
    if (!role) return;

    b.assignedRole = role;
    this.assignedRoleIds.add(role.id);

    // Transform bystander into active coral-vest helper
    b.sprite.setTexture('char_helper');
    b.sprite.clearTint();
    this.tweens.add({
      targets: b.sprite,
      scaleX: b.sprite.scaleX * 1.18,
      scaleY: b.sprite.scaleY * 1.18,
      duration: 140,
      yoyo: true,
      ease: 'Quad.easeOut',
    });

    b.statusText.setText(role.label.toUpperCase());
    b.statusText.setStyle({
      fontFamily: 'ChakraPetch, sans-serif',
      backgroundColor: role.colorHex,
      color: '#ffffff',
    });

    this.audio.playSfx('sfx_assign');
    this.score += 100;

    // Auto-select next unassigned role
    const nextRole = roles.find((r) => !this.assignedRoleIds.has(r.id));
    this.activeRoleId = nextRole?.id ?? null;
    this.hud.renderRoleBar(roles, this.assignedRoleIds, this.activeRoleId);

    // Check if all required roles are now assigned!
    if (this.assignedRoleIds.size >= roles.length) {
      const startRhythm = () => {
        this.beginRhythmChallenge();
      };
      if (this.scenario.secondaryConcept && !this.seenConcepts.has(this.scenario.secondaryConcept)) {
        this.seenConcepts.add(this.scenario.secondaryConcept);
        this.unlockConcept(this.scenario.secondaryConcept);
        this.openConceptModal(this.scenario.secondaryConcept, startRhythm);
      } else {
        this.unlockConcept('rhythm_sync');
        startRhythm();
      }
    } else {
      const remaining = roles.length - this.assignedRoleIds.size;
      this.syncHud(
        `<strong>${b.cfg.name}</strong> took <strong>${role.label}</strong>! Assign ${remaining} more ${remaining === 1 ? 'role' : 'roles'} to break the crowd freeze.`
      );
    }
  }

  private beginRhythmChallenge(): void {
    const bpm = this.scenario.rhythmBpm ?? 96;
    const targetHits = this.scenario.rhythmTargetHits ?? 8;
    this.phase = 'plaza_rhythm';
    this.rhythm = {
      active: true,
      bpm,
      beatIntervalSec: 60 / bpm,
      elapsedSec: 0,
      hits: 0,
      targetHits,
      combo: 0,
      bestCombo: 0,
      crowdSynced: true,
      lastFeedback: 'Hit the beat!',
      beatOffsets: [],
    };
    this.nextBeatIndexToJudge = 1;
    this.beatJudgedSet.clear();

    this.audio.playBgm('bgm_rhythm');
    this.syncHud(
      '<strong>Rhythm Rescue Active!</strong> Press <strong>SPACE</strong> or tap <strong>SYNC BEAT</strong> as each gold pulse hits the teal zone!'
    );
    this.hud.updateRhythmPanel(this.rhythm);
  }

  public triggerRhythmInput(): void {
    if (this.phase !== 'plaza_rhythm' || !this.rhythm.active) return;

    const interval = this.rhythm.beatIntervalSec;
    const nearestBeat = Math.max(1, Math.round(this.rhythm.elapsedSec / interval));
    const beatTime = nearestBeat * interval;
    const delta = Math.abs(this.rhythm.elapsedSec - beatTime);

    // Forgiving K-12 hit window: +/- 0.19s
    if (delta <= 0.19 && !this.beatJudgedSet.has(nearestBeat)) {
      this.beatJudgedSet.add(nearestBeat);
      this.nextBeatIndexToJudge = Math.max(this.nextBeatIndexToJudge, nearestBeat + 1);
      this.rhythm.hits += 1;
      this.rhythm.combo += 1;
      this.rhythm.bestCombo = Math.max(this.rhythm.bestCombo, this.rhythm.combo);
      this.rhythm.crowdSynced = true;
      this.rhythm.lastFeedback = 'IN SYNC!';
      this.score += 50 + this.rhythm.combo * 10;

      // Visual & audio celebration
      this.audio.playSfx('sfx_beat_hit', 1 + Math.min(0.2, this.rhythm.combo * 0.025));
      this.syncRippleRadius = 18;
      this.syncRippleColor = 0x1c9c8c;
      this.syncRippleAlpha = 0.9;

      for (const b of this.bystanders) {
        if (b.assignedRole) {
          b.sprite.setTexture('char_helper');
          b.sprite.clearTint();
          b.statusText.setText(b.assignedRole.shortAction);
          b.statusText.setStyle({ backgroundColor: b.assignedRole.colorHex, color: '#ffffff' });
        }
      }

      if (this.rhythm.hits >= this.rhythm.targetHits) {
        this.completeScenario();
        return;
      }

      this.syncHud(
        `<strong>Synced! (${this.rhythm.combo}×)</strong> Everyone is moving together—keep hitting the beat!`
      );
    } else {
      this.triggerRhythmMiss('Missed cue! Crowd froze back into passive waiting—hit the next beat to rally!');
    }

    this.hud.updateRhythmPanel(this.rhythm);
  }

  private triggerRhythmMiss(reason: string): void {
    this.rhythm.combo = 0;
    this.rhythm.crowdSynced = false;
    this.rhythm.lastFeedback = 'STALLED!';
    this.audio.playSfx('sfx_beat_miss');
    this.syncRippleRadius = 14;
    this.syncRippleColor = 0xe5534b;
    this.syncRippleAlpha = 0.75;

    // Revert assigned helpers visually into passive waiting until next cue is hit
    for (const b of this.bystanders) {
      if (b.assignedRole) {
        b.sprite.setTexture('char_bystander');
        b.sprite.setTint(0xcbd5e1);
        b.statusText.setText('? Waiting...');
        b.statusText.setStyle({ backgroundColor: '#64748b', color: '#ffffff' });
      }
    }

    this.syncHud(`<strong>Crowd Reverted!</strong> ${reason}`);
    this.hud.updateRhythmPanel(this.rhythm);
  }

  private completeScenario(): void {
    this.rhythm.active = false;
    this.audio.playBgm('bgm_lab');
    this.audio.playSfx('sfx_win');
    this.score += 250;

    const isFinal = this.scenarioIndex >= SCENARIOS.length - 1;
    this.phase = isFinal ? 'victory' : 'scenario_complete';
    if (isFinal) {
      this.screen = 'victory';
    }

    this.hud.showScenarioResult({
      won: true,
      isFinalLevel: isFinal,
      title: this.scenario.successTitle,
      takeaway: this.scenario.successTakeaway,
      score: this.score,
    });
    this.syncHud();
  }

  private failScenario(): void {
    this.phase = 'scenario_failed';
    this.screen = 'gameover';
    this.audio.playSfx('sfx_beat_miss');
    this.hud.showScenarioResult({
      won: false,
      isFinalLevel: false,
      title: 'Groupthink Locked In!',
      takeaway:
        'Peer pressure reached 100% before dissenters broke both clusters. Try placing Independent Dissenters right next to the hesitant voters quickly!',
      score: this.score,
    });
    this.syncHud();
  }

  private layoutWorld(): void {
    const w = this.scale.width;
    const h = this.scale.height;
    this.centerX = w / 2;
    this.centerY = h / 2 + (h > 500 ? 28 : 12);

    if (this.bgImage) {
      this.bgImage.setPosition(w / 2, h / 2);
      const scaleX = w / this.bgImage.width;
      const scaleY = h / this.bgImage.height;
      this.bgImage.setScale(Math.max(scaleX, scaleY));
    }

    if (this.scenario.kind === 'boardroom') {
      // Fit oval table comfortably inside viewport with room for seats and top/bottom HUD
      const availW = w * 0.84;
      const availH = h * 0.50;
      this.boardScale = Math.min(availW / 560, availH / 340, 1.18);

      if (this.tableImage) {
        this.tableImage
          .setPosition(this.centerX, this.centerY)
          .setScale(this.boardScale * 1.02);
      }

      if (this.exhibitContainer) {
        this.exhibitContainer
          .setPosition(this.centerX, this.centerY)
          .setScale(Math.max(0.72, Math.min(1.05, this.boardScale)));
      }

      this.layoutBoardroomSeats();
    } else {
      this.plazaRadius = Math.min(w * 0.42, h * 0.34, 255);
      const spriteScale = Math.max(0.24, Math.min(0.36, this.plazaRadius / 660));

      if (this.patientImage) {
        this.patientImage
          .setPosition(this.centerX, this.centerY)
          .setScale(spriteScale * 1.15);
      }

      for (const b of this.bystanders) {
        const rad = Phaser.Math.DegToRad(b.cfg.angleDeg);
        const dist = this.plazaRadius * b.cfg.radiusRatio;
        b.baseX = this.centerX + Math.cos(rad) * dist;
        b.baseY = this.centerY + Math.sin(rad) * dist;
        b.x = b.baseX;
        b.y = b.baseY;
        // Face inward toward the fallen cyclist (top-down sprites face UP at rotation 0)
        b.angleRad = Math.atan2(this.centerY - b.y, this.centerX - b.x) + Math.PI / 2;

        b.sprite.setPosition(b.x, b.y).setRotation(b.angleRad).setScale(spriteScale);
        b.hitZone.setPosition(b.x, b.y);
        b.nameText.setPosition(b.x, b.y + 34 * (spriteScale / 0.3));
        b.statusText.setPosition(b.x, b.y - 34 * (spriteScale / 0.3));
      }
    }
  }

  private layoutBoardroomSeats(): void {
    const rx = 250 * this.boardScale;
    const ry = 148 * this.boardScale;
    const spriteScale = 0.36 * this.boardScale;

    for (const seat of this.seats) {
      seat.x = this.centerX + seat.cfg.nx * rx;
      seat.y = this.centerY + seat.cfg.ny * ry;
      // Top row faces DOWN toward table (PI), bottom row faces UP toward table (0)
      seat.angleRad = seat.cfg.ny < 0 ? Math.PI : 0;

      seat.sprite?.setPosition(seat.x, seat.y).setRotation(seat.angleRad).setScale(spriteScale);
      seat.ring?.setPosition(seat.x, seat.y).setScale(Math.max(0.75, this.boardScale));
      seat.hitZone?.setPosition(seat.x, seat.y);

      const labelDir = seat.cfg.ny < 0 ? -1 : 1;
      seat.nameText?.setPosition(seat.x, seat.y + labelDir * 44 * this.boardScale);
      seat.voteText?.setPosition(seat.x, seat.y - labelDir * 36 * this.boardScale);
      seat.panicBadge?.setPosition(seat.x, seat.y - labelDir * 58 * this.boardScale);
    }
  }

  public update(_time: number, deltaMs: number): void {
    if (this.paused) return;
    const dt = Math.min(0.05, deltaMs / 1000);
    this.stepSimulation(dt);
  }

  public stepSimulation(dt: number): void {
    this.simTime += dt;

    if (this.scenario.kind === 'boardroom') {
      this.updateBoardroom(dt);
    } else {
      this.updatePlaza(dt);
    }

    this.drawDynamicVectors();
  }

  private updateBoardroom(dt: number): void {
    // Pulse open seat rings so they are unmistakably clickable
    for (const seat of this.seats) {
      if (seat.role === 'empty' && seat.ring) {
        const pulse = 1 + Math.sin(this.simTime * 5.2) * 0.1;
        seat.ring.setScale(Math.max(0.75, this.boardScale) * pulse);
      }
      if (seat.panicking && seat.sprite) {
        seat.sprite.x = seat.x + Math.sin(this.simTime * 55) * 4.5;
        seat.sprite.y = seat.y + Math.cos(this.simTime * 48) * 2.5;
      } else if (seat.sprite) {
        seat.sprite.x = seat.x;
        seat.sprite.y = seat.y;
      }
    }

    // Peer pressure timer during active boardroom_place
    if (this.phase === 'boardroom_place' && (this.scenario.pressureRatePerSec ?? 0) > 0) {
      this.pressurePercent = Math.min(
        100,
        this.pressurePercent + (this.scenario.pressureRatePerSec ?? 0) * dt
      );
      this.syncHud();
      if (this.pressurePercent >= 100) {
        this.failScenario();
        return;
      }
    }

    // Panic Recheck timer -> flip arrows & votes!
    if (this.phase === 'boardroom_panic') {
      this.panicTimer -= dt;
      if (this.panicTimer <= 0) {
        this.audio.playSfx('sfx_flip');
        for (const seat of this.seats) {
          if (this.activePanicClusters.has(seat.cfg.cluster)) {
            seat.panicking = false;
            seat.flipped = true;
            seat.panicBadge?.setVisible(false);
            seat.sprite?.clearTint();
            seat.voteText?.setText(seat.cfg.honestVoteLabel);
            seat.voteText?.setStyle({ backgroundColor: '#13786b', color: '#ffffff' });
          }
        }
        this.activePanicClusters.clear();

        // Check if ALL non-empty seats are now flipped!
        const allFlipped = this.seats
          .filter((s) => s.role !== 'empty')
          .every((s) => s.flipped);

        if (allFlipped) {
          this.phase = 'boardroom_flipped';
          this.flipDelayTimer = 1.1;
          this.syncHud(
            '<strong>Influence Flipped!</strong> Honest evidence broke conformity across the whole table!'
          );
        } else {
          this.phase = 'boardroom_place';
          this.syncHud(
            '<strong>Cluster Flipped!</strong> Now place your next Dissenter to break the remaining groupthink cluster!'
          );
        }
      }
    } else if (this.phase === 'boardroom_flipped') {
      this.flipDelayTimer -= dt;
      if (this.flipDelayTimer <= 0) {
        this.completeScenario();
      }
    }
  }

  private updatePlaza(dt: number): void {
    // Animate bystanders/helpers
    for (const b of this.bystanders) {
      if (this.phase === 'plaza_rhythm' && b.assignedRole && this.rhythm.crowdSynced) {
        // Move in crisp choreographed sync to the BPM!
        const beatPhase = (this.rhythm.elapsedSec / this.rhythm.beatIntervalSec) * Math.PI * 2;
        const stepIn = Math.max(0, Math.sin(beatPhase)) * 18;
        const dirX = Math.cos(Phaser.Math.DegToRad(b.cfg.angleDeg));
        const dirY = Math.sin(Phaser.Math.DegToRad(b.cfg.angleDeg));
        b.x = b.baseX - dirX * stepIn;
        b.y = b.baseY - dirY * stepIn;
      } else {
        // Gentle idle sway (or passive recoil)
        const sway = Math.sin(this.simTime * 2.2 + b.pulseOffset) * 2.5;
        b.x = b.baseX + sway;
        b.y = b.baseY;
      }
      b.sprite.setPosition(b.x, b.y);
      b.hitZone.setPosition(b.x, b.y);
      b.nameText.setPosition(b.x, b.y + 34);
      b.statusText.setPosition(b.x, b.y - 34);
    }

    if (this.syncRippleAlpha > 0) {
      this.syncRippleRadius += 260 * dt;
      this.syncRippleAlpha = Math.max(0, this.syncRippleAlpha - 1.5 * dt);
    }

    if (this.phase === 'plaza_rhythm' && this.rhythm.active) {
      this.rhythm.elapsedSec += dt;
      const interval = this.rhythm.beatIntervalSec;

      // Detect missed beat that scrolled past the target zone
      const missedTime = this.nextBeatIndexToJudge * interval + 0.21;
      if (this.rhythm.elapsedSec > missedTime) {
        if (!this.beatJudgedSet.has(this.nextBeatIndexToJudge)) {
          this.beatJudgedSet.add(this.nextBeatIndexToJudge);
          this.triggerRhythmMiss('A beat passed unhit—helpers paused! Hit the next beat to get back in sync.');
        }
        this.nextBeatIndexToJudge += 1;
      }

      // Compute visible beat offsets for the Rhythm Sync Bar
      const currentBeatFloat = this.rhythm.elapsedSec / interval;
      const startBeat = Math.max(1, Math.floor(currentBeatFloat) - 1);
      const offsets: number[] = [];
      for (let i = startBeat; i <= startBeat + 4; i++) {
        if (this.beatJudgedSet.has(i)) continue;
        const diffBeats = i - currentBeatFloat; // 0 = right on target zone
        const normalized = diffBeats / 1.8;
        if (normalized >= -0.6 && normalized <= 1.1) {
          offsets.push(normalized);
        }
      }
      this.rhythm.beatOffsets = offsets;
      this.hud.updateRhythmPanel(this.rhythm);
    }
  }

  private drawDynamicVectors(): void {
    this.arrowGfx.clear();
    this.fxGfx.clear();

    if (this.scenario.kind === 'boardroom') {
      // Draw shifting influence arrows between seats!
      const hesitants = this.seats.filter((s) => s.cfg.initialRole === 'hesitant');
      const dissenters = this.seats.filter((s) => s.role === 'dissenter');

      for (const h of hesitants) {
        // Conformist pressure arrows -> hesitant
        const peers = this.seats.filter(
          (s) => s.cfg.cluster === h.cfg.cluster && s.cfg.initialRole === 'conformist'
        );
        for (const p of peers) {
          if (p.flipped) {
            this.drawInfluenceArrow(p.x, p.y, h.x, h.y, 0x1c9c8c, 0.85, true);
          } else if (p.panicking) {
            // Dashed jittery amber arrows during panic recheck
            this.drawInfluenceArrow(p.x, p.y, h.x, h.y, 0xe9a825, 0.9, false);
          } else {
            // Pulsing coral-red conformity pressure arrows
            this.drawInfluenceArrow(p.x, p.y, h.x, h.y, 0xe5534b, 0.85, false);
          }
        }
      }

      // Dissenter honest influence waves -> all seats in same cluster
      for (const d of dissenters) {
        const ringR = 32 + ((this.simTime * 55) % 42);
        const alpha = Math.max(0, 1 - (ringR - 32) / 42) * 0.65;
        this.fxGfx.lineStyle(3, 0x1c9c8c, alpha);
        this.fxGfx.strokeCircle(d.x, d.y, ringR);

        for (const target of this.seats) {
          if (target !== d && target.cfg.cluster === d.cfg.cluster && target.role !== 'empty') {
            this.drawInfluenceArrow(d.x, d.y, target.x, target.y, 0x1c9c8c, 0.95, true);
          }
        }
      }
    } else {
      // Civic Plaza dynamic vectors: emergency ring + bystander diffusion vs helper sync beams
      const alertR = 36 + Math.sin(this.simTime * 5) * 6;
      this.arrowGfx.lineStyle(
        3,
        this.phase === 'plaza_rhythm' && this.rhythm.crowdSynced ? 0x1c9c8c : 0xe5534b,
        0.75
      );
      this.arrowGfx.strokeCircle(this.centerX, this.centerY, alertR);

      if (this.syncRippleAlpha > 0) {
        this.fxGfx.lineStyle(5, this.syncRippleColor, this.syncRippleAlpha);
        this.fxGfx.strokeCircle(this.centerX, this.centerY, this.syncRippleRadius);
      }

      for (const b of this.bystanders) {
        if (b.assignedRole) {
          const activeSync =
            this.phase !== 'plaza_rhythm' || this.rhythm.crowdSynced;
          const color = activeSync ? b.assignedRole.colorInt : 0x64748b;
          this.drawInfluenceArrow(b.x, b.y, this.centerX, this.centerY, color, activeSync ? 0.92 : 0.45, activeSync);
        } else {
          // Diffusion of responsibility hazy ring around passive bystanders
          const dr = 34 + Math.sin(this.simTime * 2.5 + b.pulseOffset) * 4;
          this.arrowGfx.lineStyle(2, 0x94a3b8, 0.55);
          this.arrowGfx.strokeCircle(b.x, b.y, dr);
        }
      }
    }
  }

  private drawInfluenceArrow(
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    color: number,
    alpha: number,
    positive: boolean
  ): void {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const dist = Math.hypot(dx, dy);
    if (dist < 40) return;

    const ux = dx / dist;
    const uy = dy / dist;
    const startX = x1 + ux * 36;
    const startY = y1 + uy * 36;
    const endX = x2 - ux * 38;
    const endY = y2 - uy * 38;

    this.arrowGfx.lineStyle(4, color, alpha);
    this.arrowGfx.lineBetween(startX, startY, endX, endY);

    // Animated traveling chevron along the arrow to emphasize directional social influence
    const t = (this.simTime * (positive ? 1.4 : 0.9)) % 1;
    const midX = Phaser.Math.Linear(startX, endX, t);
    const midY = Phaser.Math.Linear(startY, endY, t);
    this.drawChevron(midX, midY, Math.atan2(dy, dx), 8, color, alpha);

    // Arrowhead at end
    this.drawChevron(endX, endY, Math.atan2(dy, dx), 10, color, alpha);
  }

  private drawChevron(
    x: number,
    y: number,
    angle: number,
    size: number,
    color: number,
    alpha: number
  ): void {
    const a1 = angle + Math.PI * 0.78;
    const a2 = angle - Math.PI * 0.78;
    this.arrowGfx.lineStyle(3.5, color, alpha);
    this.arrowGfx.lineBetween(x, y, x + Math.cos(a1) * size, y + Math.sin(a1) * size);
    this.arrowGfx.lineBetween(x, y, x + Math.cos(a2) * size, y + Math.sin(a2) * size);
  }

  private syncHud(objectiveOverride?: string): void {
    this.hud.updateHud(this.scenario, this.getSnapshot(), objectiveOverride);
  }

  public getSnapshot(): GameStateSnapshot {
    return {
      screen: this.screen,
      score: this.score,
      lives: this.lives,
      level: this.scenarioIndex + 1,
      totalLevels: SCENARIOS.length,
      scenarioId: this.scenario.id,
      scenarioKind: this.scenario.kind,
      phase: this.phase,
      conceptModalOpen: this.phase === 'concept_modal',
      dissenterTokensLeft: this.dissenterTokensLeft,
      pressurePercent: Math.round(this.pressurePercent),
      assignedRoles: this.assignedRoleIds.size,
      requiredRoles: this.scenario.requiredRoles?.length ?? 0,
      rhythmProgress: this.rhythm.active
        ? Math.round((this.rhythm.hits / Math.max(1, this.rhythm.targetHits)) * 100)
        : 0,
      rhythmCombo: this.rhythm.combo,
      crowdSynced: this.rhythm.crowdSynced,
      unlockedConcepts: Array.from(this.unlockedConcepts),
      player: { x: Math.round(this.centerX), y: Math.round(this.centerY) },
    };
  }

  public setPaused(p: boolean): void {
    this.paused = p;
  }
}
