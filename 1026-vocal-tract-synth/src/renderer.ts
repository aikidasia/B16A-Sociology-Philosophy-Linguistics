import { computeAcoustics } from './phonemes';
import type { Acoustics, PhonemeTarget, TractState } from './types';

interface AirflowParticle {
  t: number; // 0..1 progress from lungs to exit
  speed: number;
  offset: number;
  branch: 'oral' | 'nasal';
  size: number;
}

export interface TractViewport {
  scale: number;
  offsetX: number;
  offsetY: number;
  width: number;
  height: number;
}

// Anatomical coordinate box: 800 x 640 virtual space
const VIRT_W = 800;
const VIRT_H = 640;

// Interactive tongue drag bounds inside the virtual oral cavity
const ORAL_X_MIN = 215; // Front (Bilabial/Lips)
const ORAL_X_MAX = 475; // Back (Velar/Pharynx)
const ORAL_Y_TOP = 262; // Constricted/High (Roof of mouth)
const ORAL_Y_BOT = 432; // Open/Low (Bottom of jaw)

export class LabRenderer {
  private tractCanvas: HTMLCanvasElement;
  private tractCtx: CanvasRenderingContext2D;
  private scopeCanvas: HTMLCanvasElement;
  private scopeCtx: CanvasRenderingContext2D;

  private particles: AirflowParticle[] = [];
  private tractView: TractViewport = { scale: 1, offsetX: 0, offsetY: 0, width: 800, height: 640 };

  // Smooth animated visual state
  private visVelum = 0; // 0 = oral (raised), 1 = nasal (lowered)
  private visRounded = 0; // 0 = spread, 1 = rounded
  private visVoiced = 0; // 0..1
  private lockFlash = 0;

  constructor(tractCanvas: HTMLCanvasElement, scopeCanvas: HTMLCanvasElement) {
    this.tractCanvas = tractCanvas;
    this.scopeCanvas = scopeCanvas;
    const tCtx = tractCanvas.getContext('2d');
    const sCtx = scopeCanvas.getContext('2d');
    if (!tCtx || !sCtx) {
      throw new Error('Could not initialize 2D canvas contexts');
    }
    this.tractCtx = tCtx;
    this.scopeCtx = sCtx;

    // Seed airflow particles
    for (let i = 0; i < 52; i++) {
      this.particles.push({
        t: Math.random(),
        speed: 0.26 + Math.random() * 0.16,
        offset: (Math.random() - 0.5) * 18,
        branch: i % 3 === 0 ? 'nasal' : 'oral',
        size: 2.2 + Math.random() * 2.2,
      });
    }
  }

  public triggerLockFlash(): void {
    this.lockFlash = 1.0;
  }

  public resize(): void {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const tRect = this.tractCanvas.getBoundingClientRect();
    const tw = Math.max(100, Math.floor(tRect.width));
    const th = Math.max(100, Math.floor(tRect.height));
    if (this.tractCanvas.width !== Math.floor(tw * dpr) || this.tractCanvas.height !== Math.floor(th * dpr)) {
      this.tractCanvas.width = Math.floor(tw * dpr);
      this.tractCanvas.height = Math.floor(th * dpr);
    }
    this.tractCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const padX = 16;
    const padY = 16;
    const scale = Math.min((tw - padX * 2) / VIRT_W, (th - padY * 2) / VIRT_H);
    this.tractView = {
      scale,
      offsetX: (tw - VIRT_W * scale) * 0.5,
      offsetY: (th - VIRT_H * scale) * 0.5,
      width: tw,
      height: th,
    };

    const sRect = this.scopeCanvas.getBoundingClientRect();
    const sw = Math.max(100, Math.floor(sRect.width));
    const sh = Math.max(80, Math.floor(sRect.height));
    if (this.scopeCanvas.width !== Math.floor(sw * dpr) || this.scopeCanvas.height !== Math.floor(sh * dpr)) {
      this.scopeCanvas.width = Math.floor(sw * dpr);
      this.scopeCanvas.height = Math.floor(sh * dpr);
    }
    this.scopeCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  public normalizedToVirtual(tx: number, ty: number): { x: number; y: number } {
    return {
      x: ORAL_X_MIN + tx * (ORAL_X_MAX - ORAL_X_MIN),
      y: ORAL_Y_BOT - ty * (ORAL_Y_BOT - ORAL_Y_TOP),
    };
  }

  public canvasPointToNormalized(clientX: number, clientY: number): { tongueX: number; tongueY: number } {
    const rect = this.tractCanvas.getBoundingClientRect();
    const px = clientX - rect.left;
    const py = clientY - rect.top;
    const vx = (px - this.tractView.offsetX) / this.tractView.scale;
    const vy = (py - this.tractView.offsetY) / this.tractView.scale;

    const tongueX = Math.max(0, Math.min(1, (vx - ORAL_X_MIN) / (ORAL_X_MAX - ORAL_X_MIN)));
    const tongueY = Math.max(0, Math.min(1, (ORAL_Y_BOT - vy) / (ORAL_Y_BOT - ORAL_Y_TOP)));
    return { tongueX, tongueY };
  }

  public update(dt: number, tract: TractState): void {
    const rate = Math.min(1, dt * 11);
    this.visVelum += ((tract.nasal ? 1 : 0) - this.visVelum) * rate;
    this.visRounded += ((tract.rounded ? 1 : 0) - this.visRounded) * rate;
    this.visVoiced += ((tract.voiced ? 1 : 0) - this.visVoiced) * rate;
    if (this.lockFlash > 0) {
      this.lockFlash = Math.max(0, this.lockFlash - dt * 2.2);
    }

    const flowBoost = tract.voiced ? 1.25 : 0.95;
    for (const p of this.particles) {
      p.t += p.speed * flowBoost * dt;
      if (p.t >= 1) {
        p.t -= 1;
        p.branch = tract.nasal ? (Math.random() < 0.65 ? 'nasal' : 'oral') : 'oral';
      }
    }
  }

  public renderTract(
    time: number,
    tract: TractState,
    target: PhonemeTarget,
    holdProgress: number,
    showGuide: boolean,
    amberCueAlpha: number,
    isDragging: boolean
  ): void {
    const ctx = this.tractCtx;
    const { width, height, scale, offsetX, offsetY } = this.tractView;

    ctx.clearRect(0, 0, width, height);

    // Subtle scientific blueprint grid
    ctx.save();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.06)';
    ctx.lineWidth = 1;
    const gridStep = 32;
    for (let gx = (offsetX % gridStep); gx < width; gx += gridStep) {
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx, height);
      ctx.stroke();
    }
    for (let gy = (offsetY % gridStep); gy < height; gy += gridStep) {
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.lineTo(width, gy);
      ctx.stroke();
    }
    ctx.restore();

    ctx.save();
    ctx.translate(offsetX, offsetY);
    ctx.scale(scale, scale);

    // 1. Outer Head & Neck Silhouette (facing left)
    ctx.save();
    const headGrad = ctx.createLinearGradient(150, 40, 660, 600);
    headGrad.addColorStop(0, '#172540');
    headGrad.addColorStop(1, '#0d1629');
    ctx.fillStyle = headGrad;
    ctx.strokeStyle = 'rgba(148, 197, 255, 0.45)';
    ctx.lineWidth = 2.5;

    ctx.beginPath();
    // Crown & forehead
    ctx.moveTo(470, 50);
    ctx.bezierCurveTo(640, 50, 710, 175, 695, 345);
    // Back of skull & neck
    ctx.bezierCurveTo(685, 435, 645, 500, 640, 610);
    // Neck base
    ctx.lineTo(420, 610);
    // Throat front & Adam's apple
    ctx.bezierCurveTo(420, 540, 410, 500, 390, 475);
    // Chin & jawline
    ctx.bezierCurveTo(320, 485, 225, 480, 195, 440);
    // Lower lip outer
    const lipProtrude = this.visRounded * 24;
    ctx.bezierCurveTo(185, 415, 198 - lipProtrude, 385, 184 - lipProtrude, 368);
    // Mouth opening notch
    ctx.lineTo(205, 355);
    // Upper lip outer
    ctx.lineTo(182 - lipProtrude, 332);
    ctx.bezierCurveTo(192 - lipProtrude, 310, 198, 290, 190, 276);
    // Nose bridge & tip
    ctx.lineTo(148, 260);
    ctx.bezierCurveTo(132, 248, 138, 222, 165, 198);
    ctx.bezierCurveTo(190, 174, 200, 135, 212, 108);
    // Forehead to crown
    ctx.bezierCurveTo(240, 62, 345, 48, 470, 50);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // 2. Dark Interior Airway Cavities (Nasal, Oral, Pharynx, Trachea)
    ctx.save();
    ctx.fillStyle = '#070c17';
    // Nasal cavity
    ctx.beginPath();
    ctx.moveTo(196, 250);
    ctx.bezierCurveTo(235, 165, 420, 130, 520, 185);
    ctx.bezierCurveTo(568, 215, 580, 290, 578, 360);
    // Pharynx down to trachea
    ctx.lineTo(565, 610);
    ctx.lineTo(476, 610);
    ctx.lineTo(482, 455);
    // Oral cavity floor
    ctx.bezierCurveTo(420, 462, 260, 455, 202, 382);
    ctx.lineTo(202, 322);
    // Hard palate roof
    ctx.bezierCurveTo(265, 258, 385, 240, 465, 252);
    ctx.bezierCurveTo(495, 258, 515, 275, 518, 298);
    // Connect around velum back into nasal floor
    ctx.bezierCurveTo(480, 228, 310, 222, 196, 250);
    ctx.closePath();
    ctx.fill();

    // Nasal resonance glow when velum is open
    if (this.visVelum > 0.05) {
      const nasalGlow = ctx.createRadialGradient(370, 200, 15, 370, 200, 175);
      nasalGlow.addColorStop(0, `rgba(52, 211, 153, ${0.26 * this.visVelum})`);
      nasalGlow.addColorStop(1, 'rgba(52, 211, 153, 0)');
      ctx.fillStyle = nasalGlow;
      ctx.beginPath();
      ctx.ellipse(375, 200, 165, 60, -0.08, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // 3. Hard Palate & Alveolar Ridge Tissue
    ctx.save();
    ctx.fillStyle = '#3b2436';
    ctx.strokeStyle = '#f472b6';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(212, 256);
    ctx.bezierCurveTo(260, 224, 380, 216, 462, 232);
    ctx.lineTo(458, 252);
    ctx.bezierCurveTo(378, 240, 295, 246, 252, 270);
    // Alveolar ridge bump
    ctx.bezierCurveTo(238, 278, 226, 282, 218, 294);
    ctx.lineTo(206, 286);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Upper & Lower Teeth
    ctx.fillStyle = '#e2eef8';
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.5;
    // Upper tooth
    ctx.beginPath();
    ctx.roundRect(202, 284, 15, 26, 4);
    ctx.fill();
    ctx.stroke();
    // Lower tooth
    ctx.beginPath();
    ctx.roundRect(204, 384, 14, 24, 4);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // 4. Animated Velum (Soft Palate Trapdoor)
    // Raised (visVelum=0): seals against back pharyngeal wall (562, 256)
    // Lowered (visVelum=1): hangs down (515, 326) opening nasal passage!
    const velumTipX = 562 - this.visVelum * 44;
    const velumTipY = 254 + this.visVelum * 72;
    ctx.save();
    ctx.fillStyle = this.visVelum > 0.5 ? '#2dd4bf' : '#be4b78';
    ctx.strokeStyle = this.visVelum > 0.5 ? '#99f6e4' : '#fda4af';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(458, 232);
    ctx.quadraticCurveTo(514, 234 + this.visVelum * 26, velumTipX, velumTipY);
    ctx.quadraticCurveTo(velumTipX - 16, velumTipY + 12, 456, 252);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // 5. Animated Lips (Pursing/Rounding)
    ctx.save();
    const lipColor = this.visRounded > 0.5 ? '#fb7185' : '#e15b7b';
    ctx.fillStyle = lipColor;
    ctx.strokeStyle = '#fecdd3';
    ctx.lineWidth = 1.8;
    const upperLipY = 310 + this.visRounded * 14;
    const lowerLipY = 382 - this.visRounded * 12;
    const lipX = 186 - this.visRounded * 22;

    // Upper lip cushion
    ctx.beginPath();
    ctx.ellipse(lipX, upperLipY, 16 + this.visRounded * 6, 11 + this.visRounded * 3, -0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Lower lip cushion
    ctx.beginPath();
    ctx.ellipse(lipX + 2, lowerLipY, 16 + this.visRounded * 6, 11 + this.visRounded * 3, 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // 6. Animated Vocal Cords (Larynx) in Throat
    const larynxY = 530;
    const larynxX = 522;
    ctx.save();
    if (this.visVoiced > 0.05) {
      const pulse = 0.65 + 0.35 * Math.sin(time * 36);
      const glow = ctx.createRadialGradient(larynxX, larynxY, 4, larynxX, larynxY, 54);
      glow.addColorStop(0, `rgba(251, 113, 133, ${0.65 * this.visVoiced * pulse})`);
      glow.addColorStop(1, 'rgba(251, 113, 133, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(larynxX, larynxY, 54, 0, Math.PI * 2);
      ctx.fill();
    }

    // Draw the two vocal folds vibrating when voiced
    const vib = this.visVoiced * Math.sin(time * 52) * 6;
    ctx.strokeStyle = this.visVoiced > 0.5 ? '#fda4af' : '#64748b';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    // Left fold
    ctx.beginPath();
    ctx.moveTo(482, larynxY);
    ctx.quadraticCurveTo(502, larynxY - 5 + vib, 514 + this.visVoiced * 4, larynxY);
    ctx.stroke();
    // Right fold
    ctx.beginPath();
    ctx.moveTo(562, larynxY);
    ctx.quadraticCurveTo(542, larynxY - 5 - vib, 530 - this.visVoiced * 4, larynxY);
    ctx.stroke();

    // Expanding vocal wave rings when voiced
    if (this.visVoiced > 0.2) {
      for (let i = 0; i < 2; i++) {
        const phase = (time * 2.2 + i * 0.5) % 1;
        ctx.strokeStyle = `rgba(251, 113, 133, ${(1 - phase) * 0.55 * this.visVoiced})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(larynxX, larynxY, 12 + phase * 36, Math.PI * 1.15, Math.PI * 1.85);
        ctx.stroke();
      }
    }
    ctx.restore();

    // 7. Interactive Living Tongue Body
    const tPos = this.normalizedToVirtual(tract.tongueX, tract.tongueY);
    ctx.save();
    const tongueGrad = ctx.createLinearGradient(tPos.x, tPos.y, 460, 480);
    tongueGrad.addColorStop(0, '#fb7185');
    tongueGrad.addColorStop(0.55, '#e11d48');
    tongueGrad.addColorStop(1, '#881337');
    ctx.fillStyle = tongueGrad;
    ctx.strokeStyle = '#fecdd3';
    ctx.lineWidth = 2.5;

    ctx.beginPath();
    // Tongue root anchored near lower pharynx
    ctx.moveTo(476, 485);
    // Back of tongue rising toward crest
    ctx.bezierCurveTo(492, 420, Math.max(tPos.x + 48, 390), tPos.y + 8, tPos.x, tPos.y);
    // Front blade / tip of tongue curving down to floor behind lower teeth
    ctx.bezierCurveTo(Math.min(tPos.x - 42, 235), tPos.y + 22, 214, 392, 224, 428);
    // Floor of mouth back to root
    ctx.bezierCurveTo(285, 456, 405, 476, 476, 485);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // 8. Animated Airflow Particles
    this.renderAirflowParticles(ctx, time, tract, tPos);

    // 9. Target Articulation Zone Guide (shown during tutorial, hint mode, or amber cue pulse)
    const targetPos = this.normalizedToVirtual(target.target.tongueX, target.target.tongueY);
    const guideAlpha = showGuide ? 0.9 : amberCueAlpha * 0.72;
    if (guideAlpha > 0.04) {
      const tolRadius = target.tongueTolerance * ((ORAL_X_MAX - ORAL_X_MIN + ORAL_Y_BOT - ORAL_Y_TOP) * 0.5);
      const pulse = 1 + 0.08 * Math.sin(time * 5);
      ctx.save();
      ctx.strokeStyle = `rgba(251, 191, 36, ${guideAlpha})`;
      ctx.fillStyle = `rgba(251, 191, 36, ${guideAlpha * 0.14})`;
      ctx.lineWidth = 2.2;
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.arc(targetPos.x, targetPos.y, tolRadius * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.setLineDash([]);

      // Small crosshair dot
      ctx.fillStyle = `rgba(251, 191, 36, ${guideAlpha})`;
      ctx.beginPath();
      ctx.arc(targetPos.x, targetPos.y, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 10. Draggable Tongue Control Handle & Precision Lock-In Ring
    ctx.save();
    const handleR = isDragging ? 20 : 17;
    // Outer pulse ring
    ctx.strokeStyle = holdProgress > 0.02
      ? 'rgba(52, 211, 153, 0.85)'
      : 'rgba(56, 189, 248, 0.75)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(tPos.x, tPos.y, handleR + 5 + Math.sin(time * 4) * 2, 0, Math.PI * 2);
    ctx.stroke();

    // Precision lock-in progress arc
    if (holdProgress > 0.01) {
      ctx.strokeStyle = '#34d399';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(
        tPos.x,
        tPos.y,
        handleR + 11,
        -Math.PI / 2,
        -Math.PI / 2 + holdProgress * Math.PI * 2
      );
      ctx.stroke();
    }

    // Handle core
    ctx.fillStyle = holdProgress > 0.05 ? '#34d399' : '#38bdf8';
    ctx.beginPath();
    ctx.arc(tPos.x, tPos.y, handleR * 0.58, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();

    // 11. Lock-In Celebration Wave Burst
    if (this.lockFlash > 0.01) {
      ctx.save();
      ctx.strokeStyle = `rgba(52, 211, 153, ${this.lockFlash})`;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(tPos.x, tPos.y, 24 + (1 - this.lockFlash) * 110, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 12. Crisp Anatomical Landmarks (hide secondary labels on very compact canvases)
    const showAllLabels = width > 340 && height > 280;
    this.drawLandmarkLabel(ctx, 180, 315, 92, 310, 'LIPS', 'right');
    this.drawLandmarkLabel(ctx, 224, 274, 140, 210, 'ALVEOLAR', 'right');
    this.drawLandmarkLabel(ctx, 495, 250, 628, 198, 'VELUM', 'left');
    this.drawLandmarkLabel(ctx, 524, 530, 628, 530, 'VOCAL CORDS', 'left');
    if (showAllLabels) {
      this.drawLandmarkLabel(ctx, 372, 182, 435, 108, 'NASAL CAVITY', 'center');
      this.drawLandmarkLabel(ctx, 330, 236, 152, 148, 'HARD PALATE', 'right');
    }

    ctx.restore();
  }

  private renderAirflowParticles(
    ctx: CanvasRenderingContext2D,
    time: number,
    tract: TractState,
    tPos: { x: number; y: number }
  ): void {
    ctx.save();
    const isFricative = tract.tongueY > 0.78 && !tract.nasal;

    for (const p of this.particles) {
      let x = 522;
      let y = 605;

      if (p.t < 0.45) {
        // Rising up trachea & pharynx
        const u = p.t / 0.45;
        x = 522 + p.offset * 0.7;
        y = 605 - u * 270;
      } else if (p.branch === 'nasal' && this.visVelum > 0.25) {
        // Routing up through velum into nasal cavity & out nose
        const u = (p.t - 0.45) / 0.55;
        const p0 = { x: 522, y: 335 };
        const p1 = { x: 485, y: 185 };
        const p2 = { x: 265, y: 185 };
        const p3 = { x: 135, y: 258 };
        const inv = 1 - u;
        x = inv * inv * inv * p0.x + 3 * inv * inv * u * p1.x + 3 * inv * u * u * p2.x + u * u * u * p3.x;
        y = inv * inv * inv * p0.y + 3 * inv * inv * u * p1.y + 3 * inv * u * u * p2.y + u * u * u * p3.y + p.offset * 0.5;
      } else {
        // Routing through oral channel over the tongue & out lips
        const u = (p.t - 0.45) / 0.55;
        const gapY = Math.min(tPos.y - 16, 330);
        const p0 = { x: 522, y: 335 };
        const p1 = { x: Math.max(tPos.x + 40, 390), y: Math.max(258, gapY) };
        const p2 = { x: Math.min(tPos.x - 25, 270), y: Math.max(264, gapY) };
        const p3 = { x: 130 - this.visRounded * 22, y: 346 + p.offset * 0.4 };
        const inv = 1 - u;
        x = inv * inv * inv * p0.x + 3 * inv * inv * u * p1.x + 3 * inv * u * u * p2.x + u * u * u * p3.x;
        y = inv * inv * inv * p0.y + 3 * inv * inv * u * p1.y + 3 * inv * u * u * p2.y + u * u * u * p3.y;

        if (isFricative && u > 0.35) {
          y += Math.sin(time * 40 + p.t * 30) * 6;
        }
      }

      const alpha = Math.sin(p.t * Math.PI) * 0.85;
      if (p.branch === 'nasal' && this.visVelum > 0.25) {
        ctx.fillStyle = `rgba(52, 211, 153, ${alpha})`;
      } else if (tract.voiced) {
        ctx.fillStyle = `rgba(251, 113, 133, ${alpha})`;
      } else if (isFricative) {
        ctx.fillStyle = `rgba(186, 230, 253, ${alpha})`;
      } else {
        ctx.fillStyle = `rgba(56, 189, 248, ${alpha})`;
      }

      ctx.beginPath();
      ctx.arc(x, y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private drawLandmarkLabel(
    ctx: CanvasRenderingContext2D,
    ax: number,
    ay: number,
    lx: number,
    ly: number,
    text: string,
    align: 'left' | 'right' | 'center'
  ): void {
    ctx.save();
    ctx.strokeStyle = 'rgba(148, 197, 255, 0.35)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.lineTo(lx, ly);
    ctx.stroke();

    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(ax, ay, 3.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.font = '700 13px ChakraPetch, sans-serif';
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(226, 240, 255, 0.88)';
    const tx = align === 'left' ? lx + 6 : align === 'right' ? lx - 6 : lx;
    const ty = align === 'center' ? ly - 10 : ly;
    ctx.fillText(text, tx, ty);
    ctx.restore();
  }

  public renderScope(
    time: number,
    playerTract: TractState,
    targetTract: TractState,
    amberCueAlpha: number,
    isMatched: boolean
  ): void {
    const ctx = this.scopeCtx;
    const rect = this.scopeCanvas.getBoundingClientRect();
    const w = Math.max(100, rect.width);
    const h = Math.max(80, rect.height);

    ctx.clearRect(0, 0, w, h);

    const playerAc = computeAcoustics(playerTract);
    const targetAc = computeAcoustics(targetTract);

    // Layout: Top 54% = Waveform Oscilloscope, Bottom 46% = Formant Spectrogram Bars
    const splitY = Math.floor(h * 0.54);

    // Grid lines
    ctx.save();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.1)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, splitY);
    ctx.lineTo(w, splitY);
    ctx.moveTo(0, splitY * 0.5);
    ctx.lineTo(w, splitY * 0.5);
    ctx.stroke();
    ctx.restore();

    // Helper to synthesize visual time-domain waveform from acoustics
    const drawWaveform = (
      ac: Acoustics,
      strokeStyle: string,
      lineWidth: number,
      dashed: boolean,
      glowColor?: string
    ) => {
      ctx.save();
      ctx.strokeStyle = strokeStyle;
      ctx.lineWidth = lineWidth;
      if (dashed) ctx.setLineDash([6, 4]);
      if (glowColor) {
        ctx.shadowColor = glowColor;
        ctx.shadowBlur = 10;
      }

      const midY = splitY * 0.52;
      const amp = splitY * 0.34;
      const samples = 96;

      ctx.beginPath();
      for (let i = 0; i <= samples; i++) {
        const u = i / samples;
        const x = 10 + u * (w - 20);
        const env = Math.sin(u * Math.PI); // Windowed oscilloscope envelope

        let yVal = 0;
        if (ac.voicingGain > 0.01) {
          const w1 = Math.sin(u * Math.PI * (ac.f1 / 95) + time * 8.5) * 0.58;
          const w2 = Math.sin(u * Math.PI * (ac.f2 / 145) + time * 13.0) * 0.32;
          const w3 = Math.sin(u * Math.PI * (ac.f3 / 210) + time * 18.0) * 0.14;
          yVal += ac.voicingGain * (w1 + w2 + w3);
        }
        if (ac.nasalGain > 0.01) {
          yVal = yVal * 0.72 + Math.sin(u * Math.PI * 3.5 + time * 6.5) * 0.42 * ac.nasalGain;
        }
        if (ac.fricativeGain > 0.01) {
          // Deterministic high-frequency turbulence wave
          const turb =
            Math.sin(u * 95 + time * 31) * 0.5 +
            Math.sin(u * 173 - time * 47) * 0.35 +
            Math.cos(u * 241 + time * 23) * 0.25;
          yVal += ac.fricativeGain * turb * 0.65;
        }

        const y = midY + yVal * amp * env;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.restore();
    };

    // Draw Target Wave silhouette (softly flashes amber when amberCueAlpha > 0)
    const amberPulse = amberCueAlpha * (0.55 + 0.45 * Math.sin(time * 5.2));
    const targetStroke =
      amberPulse > 0.08
        ? `rgba(251, 191, 36, ${0.55 + amberPulse * 0.45})`
        : 'rgba(148, 172, 199, 0.55)';
    const targetGlow = amberPulse > 0.08 ? 'rgba(251, 191, 36, 0.65)' : undefined;
    drawWaveform(targetAc, targetStroke, amberPulse > 0.08 ? 2.6 : 2.0, true, targetGlow);

    // Draw Player Live Wave
    const playerColor = isMatched ? '#34d399' : '#38bdf8';
    drawWaveform(playerAc, playerColor, 2.5, false, playerColor);

    // Bottom Half: Formant Spectrogram Bars (Player solid vs Target outline)
    const specTop = splitY + 14;
    const specH = Math.max(24, h - specTop - 16);
    const bins = playerAc.spectrum.length;
    const padX = 12;
    const barSlot = (w - padX * 2) / bins;
    const barW = Math.max(3, barSlot - 3);

    for (let i = 0; i < bins; i++) {
      const bx = padX + i * barSlot;
      const pVal = playerAc.spectrum[i];
      const tVal = targetAc.spectrum[i];

      const pH = Math.max(2, pVal * specH);
      const tH = Math.max(2, tVal * specH);

      // Player bar
      ctx.fillStyle = isMatched ? 'rgba(52, 211, 153, 0.72)' : 'rgba(56, 189, 248, 0.68)';
      ctx.fillRect(bx, specTop + specH - pH, barW, pH);

      // Target cap marker
      ctx.fillStyle = amberPulse > 0.08 ? '#fbbf24' : 'rgba(251, 191, 36, 0.75)';
      ctx.fillRect(bx - 0.5, specTop + specH - tH - 2, barW + 1, 3);
    }

    // Compact Oscilloscope Header Telemetry
    ctx.save();
    ctx.font = '700 11px SpaceMono, monospace';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#94acc7';
    ctx.textAlign = 'left';
    ctx.fillText(`F1:${playerAc.f1}Hz  F2:${playerAc.f2}Hz  F3:${playerAc.f3}Hz`, 10, 6);

    ctx.textAlign = 'right';
    ctx.fillStyle = amberPulse > 0.08 ? '#fbbf24' : '#94acc7';
    ctx.fillText(amberPulse > 0.08 ? '● ADJUST TO AMBER WAVE' : 'TARGET --  YOU —', w - 10, 6);

    ctx.font = '700 10px ChakraPetch, sans-serif';
    ctx.fillStyle = 'rgba(148, 172, 199, 0.72)';
    ctx.textAlign = 'left';
    ctx.fillText('FORMANT SPECTRUM (200Hz → 7kHz)', 10, splitY + 3);
    ctx.restore();
  }
}
