// Charming minimalist vector icon renderer for Fuzzy Category Radar.
// Draws crisp, friendly, high-contrast vector illustrations onto any Canvas2D context,
// plus caches data-URL thumbnails for HTML tray/guide/log cards.

const INK = '#243046';

function circle(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, fill: string, stroke = true): void {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = INK;
    ctx.stroke();
  }
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  fill: string,
  stroke = true
): void {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = INK;
    ctx.stroke();
  }
}

export function drawItemIcon(
  ctx: CanvasRenderingContext2D,
  iconId: string,
  cx: number,
  cy: number,
  size: number
): void {
  ctx.save();
  ctx.translate(cx, cy);
  const s = size / 64;
  ctx.scale(s, s);
  ctx.lineWidth = 2.6;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = INK;

  switch (iconId) {
    case 'robin': {
      // Tail
      ctx.fillStyle = '#5C4338';
      ctx.beginPath();
      ctx.moveTo(-14, 4);
      ctx.lineTo(-27, 13);
      ctx.lineTo(-22, 18);
      ctx.lineTo(-10, 10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Legs
      ctx.beginPath();
      ctx.moveTo(-2, 16);
      ctx.lineTo(-4, 24);
      ctx.moveTo(6, 16);
      ctx.lineTo(8, 24);
      ctx.stroke();
      // Body
      ctx.fillStyle = '#6E5042';
      ctx.beginPath();
      ctx.ellipse(0, 4, 17, 13, -0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Red breast
      ctx.fillStyle = '#F05B3E';
      ctx.beginPath();
      ctx.ellipse(6, 7, 10, 8.5, -0.2, 0, Math.PI * 2);
      ctx.fill();
      // Head
      circle(ctx, 11, -8, 9, '#5C4338');
      // Beak
      ctx.fillStyle = '#F7B733';
      ctx.beginPath();
      ctx.moveTo(19, -9);
      ctx.lineTo(27, -6);
      ctx.lineTo(19, -3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Eye
      circle(ctx, 14, -10, 2, '#FFFFFF', false);
      circle(ctx, 14.5, -10, 1.1, INK, false);
      break;
    }

    case 'sparrow': {
      // Tail
      ctx.fillStyle = '#8F6A4A';
      ctx.beginPath();
      ctx.moveTo(-13, 3);
      ctx.lineTo(-25, 10);
      ctx.lineTo(-21, 16);
      ctx.lineTo(-9, 9);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Body
      ctx.fillStyle = '#C49A6C';
      ctx.beginPath();
      ctx.ellipse(0, 4, 16, 12, -0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Wing stripe
      ctx.fillStyle = '#7D5A3B';
      ctx.beginPath();
      ctx.ellipse(-2, 5, 9, 5.5, -0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Head
      circle(ctx, 11, -7, 8.5, '#A67C52');
      // Beak
      ctx.fillStyle = '#EAB34B';
      ctx.beginPath();
      ctx.moveTo(19, -8);
      ctx.lineTo(25, -5);
      ctx.lineTo(18, -3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      circle(ctx, 13.5, -8.5, 1.8, INK, false);
      break;
    }

    case 'eagle': {
      // Wide wings
      ctx.fillStyle = '#6B472E';
      ctx.beginPath();
      ctx.moveTo(-27, -4);
      ctx.quadraticCurveTo(-14, -18, 0, -4);
      ctx.quadraticCurveTo(14, -18, 27, -4);
      ctx.quadraticCurveTo(16, 12, 0, 8);
      ctx.quadraticCurveTo(-16, 12, -27, -4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // White head
      circle(ctx, 0, -8, 8.5, '#FFFDF7');
      // Hooked beak
      ctx.fillStyle = '#F7B733';
      ctx.beginPath();
      ctx.moveTo(5, -9);
      ctx.quadraticCurveTo(14, -9, 13, -2);
      ctx.lineTo(6, -4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      circle(ctx, 3, -10, 1.8, INK, false);
      break;
    }

    case 'duck': {
      // Body
      ctx.fillStyle = '#F7D24B';
      ctx.beginPath();
      ctx.ellipse(-2, 7, 17, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Wing
      ctx.fillStyle = '#E8B82E';
      ctx.beginPath();
      ctx.ellipse(-4, 7, 9, 5.5, 0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Head
      circle(ctx, 11, -8, 9, '#2A9D6F');
      // Bill
      roundRect(ctx, 17, -9, 10, 5.5, 2.5, '#F28A2E');
      circle(ctx, 13, -10, 1.8, INK, false);
      // Water wave
      ctx.strokeStyle = '#3DA9D9';
      ctx.beginPath();
      ctx.moveTo(-20, 19);
      ctx.quadraticCurveTo(-10, 15, 0, 19);
      ctx.quadraticCurveTo(10, 23, 20, 19);
      ctx.stroke();
      break;
    }

    case 'ostrich': {
      // Long legs
      ctx.beginPath();
      ctx.moveTo(-5, 9);
      ctx.lineTo(-8, 25);
      ctx.moveTo(3, 9);
      ctx.lineTo(6, 25);
      ctx.stroke();
      // Fluffy dark body
      ctx.fillStyle = '#3B4252';
      ctx.beginPath();
      ctx.ellipse(-4, 4, 14, 10, -0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // White tail plumes
      circle(ctx, -17, 3, 5, '#FFFDF7');
      // Tall neck
      ctx.strokeStyle = '#E8B4A0';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(7, 0);
      ctx.quadraticCurveTo(12, -10, 11, -18);
      ctx.stroke();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      // Head
      circle(ctx, 12, -20, 5.5, '#E8B4A0');
      ctx.fillStyle = '#F5A623';
      ctx.beginPath();
      ctx.moveTo(17, -21);
      ctx.lineTo(24, -19);
      ctx.lineTo(17, -17);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      circle(ctx, 13.5, -21, 1.3, INK, false);
      break;
    }

    case 'penguin': {
      // Feet
      roundRect(ctx, -11, 18, 9, 5, 2.5, '#F28A2E');
      roundRect(ctx, 2, 18, 9, 5, 2.5, '#F28A2E');
      // Body
      ctx.fillStyle = '#2B3A4E';
      ctx.beginPath();
      ctx.ellipse(0, 2, 14, 19, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // White belly
      ctx.fillStyle = '#FFFDF7';
      ctx.beginPath();
      ctx.ellipse(0, 5, 9, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      // Flippers
      ctx.fillStyle = '#2B3A4E';
      ctx.beginPath();
      ctx.ellipse(-15, 2, 4, 10, 0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(15, 2, 4, 10, -0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Beak & eyes
      ctx.fillStyle = '#F5A623';
      ctx.beginPath();
      ctx.moveTo(-4, -7);
      ctx.lineTo(4, -7);
      ctx.lineTo(0, -1);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      circle(ctx, -5, -10, 1.8, '#FFFDF7', false);
      circle(ctx, 5, -10, 1.8, '#FFFDF7', false);
      break;
    }

    case 'bat': {
      // Scalloped bat wings
      ctx.fillStyle = '#5F4B8B';
      ctx.beginPath();
      ctx.moveTo(0, -4);
      ctx.quadraticCurveTo(-14, -18, -27, -6);
      ctx.quadraticCurveTo(-20, 2, -16, 8);
      ctx.quadraticCurveTo(-11, 2, -6, 8);
      ctx.lineTo(6, 8);
      ctx.quadraticCurveTo(11, 2, 16, 8);
      ctx.quadraticCurveTo(20, 2, 27, -6);
      ctx.quadraticCurveTo(14, -18, 0, -4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Ears
      ctx.fillStyle = '#47366B';
      ctx.beginPath();
      ctx.moveTo(-6, -9);
      ctx.lineTo(-9, -19);
      ctx.lineTo(-1, -12);
      ctx.moveTo(6, -9);
      ctx.lineTo(9, -19);
      ctx.lineTo(1, -12);
      ctx.fill();
      ctx.stroke();
      // Head
      circle(ctx, 0, -3, 8.5, '#47366B');
      circle(ctx, -3, -4, 1.8, '#FFE169', false);
      circle(ctx, 3, -4, 1.8, '#FFE169', false);
      break;
    }

    case 'chair': {
      // Legs
      ctx.beginPath();
      ctx.moveTo(-12, 4);
      ctx.lineTo(-12, 23);
      ctx.moveTo(12, 4);
      ctx.lineTo(12, 23);
      ctx.moveTo(-12, -21);
      ctx.lineTo(-12, 4);
      ctx.stroke();
      // Backrest slats
      roundRect(ctx, -14, -21, 28, 12, 3, '#D18A4B');
      // Seat
      roundRect(ctx, -16, 1, 32, 7, 3, '#B56E34');
      break;
    }

    case 'sofa': {
      // Backrest
      roundRect(ctx, -22, -12, 44, 18, 6, '#3B9E8C');
      // Seat cushions
      roundRect(ctx, -20, 2, 20, 12, 4, '#4FB8A5');
      roundRect(ctx, 0, 2, 20, 12, 4, '#4FB8A5');
      // Armrests
      roundRect(ctx, -26, -3, 8, 18, 4, '#2F8273');
      roundRect(ctx, 18, -3, 8, 18, 4, '#2F8273');
      // Feet
      roundRect(ctx, -21, 15, 5, 6, 1, '#7A4E2D');
      roundRect(ctx, 16, 15, 5, 6, 1, '#7A4E2D');
      break;
    }

    case 'table': {
      // Legs
      roundRect(ctx, -20, -2, 5, 22, 1.5, '#9E6234');
      roundRect(ctx, 15, -2, 5, 22, 1.5, '#9E6234');
      // Tabletop
      roundRect(ctx, -26, -9, 52, 9, 3, '#D6955B');
      break;
    }

    case 'stool': {
      // Splayed legs + footrest
      ctx.beginPath();
      ctx.moveTo(-10, -8);
      ctx.lineTo(-14, 22);
      ctx.moveTo(10, -8);
      ctx.lineTo(14, 22);
      ctx.moveTo(-12, 10);
      ctx.lineTo(12, 10);
      ctx.stroke();
      // Round top
      roundRect(ctx, -16, -15, 32, 9, 4.5, '#E07A5F');
      break;
    }

    case 'beanbag': {
      ctx.fillStyle = '#F28F3B';
      ctx.beginPath();
      ctx.moveTo(-22, 16);
      ctx.quadraticCurveTo(-24, -4, -12, -14);
      ctx.quadraticCurveTo(0, -20, 12, -12);
      ctx.quadraticCurveTo(24, -2, 22, 16);
      ctx.quadraticCurveTo(0, 22, -22, 16);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Squish crease
      ctx.beginPath();
      ctx.moveTo(-10, -2);
      ctx.quadraticCurveTo(0, 5, 11, -1);
      ctx.stroke();
      break;
    }

    case 'cushion': {
      ctx.fillStyle = '#8B7AE8';
      ctx.beginPath();
      ctx.moveTo(-22, -4);
      ctx.quadraticCurveTo(0, -14, 22, -4);
      ctx.quadraticCurveTo(26, 5, 22, 14);
      ctx.quadraticCurveTo(0, 22, -22, 14);
      ctx.quadraticCurveTo(-26, 5, -22, -4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Center button tuft
      circle(ctx, 0, 5, 3.2, '#FFE066');
      break;
    }

    case 'lamp': {
      // Base
      roundRect(ctx, -12, 15, 24, 6, 3, '#4E5D78');
      // Arm
      ctx.beginPath();
      ctx.moveTo(0, 15);
      ctx.lineTo(-8, 0);
      ctx.lineTo(4, -12);
      ctx.stroke();
      // Shade
      ctx.fillStyle = '#F7C948';
      ctx.beginPath();
      ctx.moveTo(0, -18);
      ctx.lineTo(16, -10);
      ctx.lineTo(12, 1);
      ctx.lineTo(-4, -7);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Glow rays
      ctx.strokeStyle = '#F5A623';
      ctx.beginPath();
      ctx.moveTo(15, 0);
      ctx.lineTo(20, 4);
      ctx.moveTo(9, 4);
      ctx.lineTo(12, 10);
      ctx.stroke();
      break;
    }

    case 'car': {
      // Top cabin
      ctx.fillStyle = '#E85D4A';
      ctx.beginPath();
      ctx.moveTo(-16, 0);
      ctx.lineTo(-10, -13);
      ctx.lineTo(10, -13);
      ctx.lineTo(16, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Window
      ctx.fillStyle = '#BEE9F7';
      ctx.beginPath();
      ctx.moveTo(-11, -1);
      ctx.lineTo(-7, -9);
      ctx.lineTo(7, -9);
      ctx.lineTo(11, -1);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Body
      roundRect(ctx, -25, -1, 50, 15, 5, '#E85D4A');
      // Wheels
      circle(ctx, -14, 14, 6.5, '#323E52');
      circle(ctx, 14, 14, 6.5, '#323E52');
      circle(ctx, -14, 14, 2.5, '#D8E2EC', false);
      circle(ctx, 14, 14, 2.5, '#D8E2EC', false);
      break;
    }

    case 'bus': {
      roundRect(ctx, -25, -14, 50, 28, 5, '#F5B82E');
      // Windows
      roundRect(ctx, -20, -9, 10, 9, 2, '#BEE9F7');
      roundRect(ctx, -7, -9, 10, 9, 2, '#BEE9F7');
      roundRect(ctx, 6, -9, 13, 9, 2, '#BEE9F7');
      // Wheels
      circle(ctx, -14, 15, 6, '#323E52');
      circle(ctx, 14, 15, 6, '#323E52');
      break;
    }

    case 'bicycle': {
      // Wheels
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(-15, 11, 9.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(15, 11, 9.5, 0, Math.PI * 2);
      ctx.stroke();
      // Frame
      ctx.strokeStyle = '#2BB3A3';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(-15, 11);
      ctx.lineTo(-3, -4);
      ctx.lineTo(11, -4);
      ctx.lineTo(15, 11);
      ctx.moveTo(-3, -4);
      ctx.lineTo(0, 11);
      ctx.lineTo(11, -4);
      ctx.moveTo(-15, 11);
      ctx.lineTo(0, 11);
      ctx.stroke();
      // Seat & handlebars
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-8, -7);
      ctx.lineTo(0, -7);
      ctx.moveTo(9, -10);
      ctx.lineTo(15, -10);
      ctx.stroke();
      break;
    }

    case 'airplane': {
      ctx.fillStyle = '#5CA9E6';
      // Wings
      ctx.beginPath();
      ctx.moveTo(-4, -3);
      ctx.lineTo(-14, -22);
      ctx.lineTo(-4, -22);
      ctx.lineTo(8, -3);
      ctx.lineTo(-4, 22);
      ctx.lineTo(-14, 22);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Fuselage
      ctx.fillStyle = '#FFFDF7';
      ctx.beginPath();
      ctx.ellipse(2, 0, 24, 6.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Tail fin
      ctx.fillStyle = '#E85D4A';
      ctx.beginPath();
      ctx.moveTo(-19, -3);
      ctx.lineTo(-25, -14);
      ctx.lineTo(-16, -14);
      ctx.lineTo(-12, -4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'skateboard': {
      // Deck
      roundRect(ctx, -24, -4, 48, 9, 4.5, '#F26B5B');
      // Wheels
      circle(ctx, -14, 10, 5, '#FFE066');
      circle(ctx, 14, 10, 5, '#FFE066');
      break;
    }

    case 'submarine': {
      // Periscope
      ctx.beginPath();
      ctx.moveTo(0, -14);
      ctx.lineTo(0, -22);
      ctx.lineTo(7, -22);
      ctx.stroke();
      // Tower
      roundRect(ctx, -7, -15, 14, 10, 3, '#F2B705');
      // Hull
      ctx.fillStyle = '#F7C948';
      ctx.beginPath();
      ctx.ellipse(0, 4, 24, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Portholes
      circle(ctx, -9, 4, 4, '#BEE9F7');
      circle(ctx, 3, 4, 4, '#BEE9F7');
      circle(ctx, 14, 4, 3, '#BEE9F7');
      break;
    }

    case 'elevator': {
      // Shaft box
      roundRect(ctx, -18, -18, 36, 38, 4, '#B8C4D4');
      // Doors
      roundRect(ctx, -13, -10, 12, 26, 2, '#E4ECF5');
      roundRect(ctx, 1, -10, 12, 26, 2, '#E4ECF5');
      // Up/Down indicator
      ctx.fillStyle = '#2BB3A3';
      ctx.beginPath();
      ctx.moveTo(-6, -13);
      ctx.lineTo(-3, -16);
      ctx.lineTo(0, -13);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#E85D4A';
      ctx.beginPath();
      ctx.moveTo(2, -16);
      ctx.lineTo(5, -13);
      ctx.lineTo(8, -16);
      ctx.closePath();
      ctx.fill();
      break;
    }

    case 'apple': {
      // Stem & leaf
      ctx.beginPath();
      ctx.moveTo(0, -12);
      ctx.quadraticCurveTo(2, -21, 6, -22);
      ctx.stroke();
      ctx.fillStyle = '#43AA6A';
      ctx.beginPath();
      ctx.ellipse(8, -17, 7, 3.8, -0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Body
      ctx.fillStyle = '#E84A3C';
      ctx.beginPath();
      ctx.moveTo(0, -11);
      ctx.bezierCurveTo(14, -18, 22, -2, 16, 13);
      ctx.bezierCurveTo(10, 23, 2, 19, 0, 17);
      ctx.bezierCurveTo(-2, 19, -10, 23, -16, 13);
      ctx.bezierCurveTo(-22, -2, -14, -18, 0, -11);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Shine
      ctx.strokeStyle = 'rgba(255,255,255,0.65)';
      ctx.beginPath();
      ctx.arc(-7, -1, 5, Math.PI * 1.1, Math.PI * 1.45);
      ctx.stroke();
      break;
    }

    case 'banana': {
      ctx.fillStyle = '#FAD13E';
      ctx.beginPath();
      ctx.moveTo(-18, -12);
      ctx.quadraticCurveTo(-8, 16, 22, 10);
      ctx.quadraticCurveTo(10, 24, -14, 14);
      ctx.quadraticCurveTo(-24, 4, -18, -12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Tip
      circle(ctx, -18, -12, 2.5, '#7A5631');
      break;
    }

    case 'strawberry': {
      // Body
      ctx.fillStyle = '#F04E5E';
      ctx.beginPath();
      ctx.moveTo(-15, -7);
      ctx.quadraticCurveTo(0, -14, 15, -7);
      ctx.quadraticCurveTo(17, 10, 0, 22);
      ctx.quadraticCurveTo(-17, 10, -15, -7);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Leaf crown
      ctx.fillStyle = '#3DA35D';
      ctx.beginPath();
      ctx.moveTo(-13, -9);
      ctx.lineTo(-5, -16);
      ctx.lineTo(0, -11);
      ctx.lineTo(5, -16);
      ctx.lineTo(13, -9);
      ctx.lineTo(0, -4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Seeds
      const seeds = [
        [-6, 1],
        [0, 3],
        [6, 1],
        [-4, 10],
        [4, 10],
        [0, 15],
      ];
      for (const [sx, sy] of seeds) {
        circle(ctx, sx, sy, 1.4, '#FFE58F', false);
      }
      break;
    }

    case 'tomato': {
      // Plump tomato
      ctx.fillStyle = '#E94735';
      ctx.beginPath();
      ctx.ellipse(0, 3, 19, 16, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Star calyx
      ctx.fillStyle = '#3BA55C';
      ctx.beginPath();
      ctx.moveTo(0, -18);
      ctx.lineTo(3, -11);
      ctx.lineTo(11, -12);
      ctx.lineTo(4, -7);
      ctx.lineTo(6, -2);
      ctx.lineTo(0, -6);
      ctx.lineTo(-6, -2);
      ctx.lineTo(-4, -7);
      ctx.lineTo(-11, -12);
      ctx.lineTo(-3, -11);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'avocado': {
      // Outer pear shape
      ctx.fillStyle = '#3E7B48';
      ctx.beginPath();
      ctx.moveTo(0, -21);
      ctx.bezierCurveTo(13, -18, 19, 2, 15, 14);
      ctx.bezierCurveTo(11, 22, -11, 22, -15, 14);
      ctx.bezierCurveTo(-19, 2, -13, -18, 0, -21);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Creamy inner
      ctx.fillStyle = '#C9E265';
      ctx.beginPath();
      ctx.ellipse(0, 4, 11.5, 13.5, 0, 0, Math.PI * 2);
      ctx.fill();
      // Pit
      circle(ctx, 0, 7, 6.2, '#8F5A32');
      break;
    }

    case 'cucumber': {
      ctx.save();
      ctx.rotate(-0.45);
      roundRect(ctx, -23, -8, 46, 16, 8, '#3B9E5A');
      // Bumps/stripes
      ctx.strokeStyle = '#246B3B';
      ctx.beginPath();
      ctx.moveTo(-12, -3);
      ctx.lineTo(12, -3);
      ctx.moveTo(-10, 3);
      ctx.lineTo(10, 3);
      ctx.stroke();
      ctx.restore();
      break;
    }

    case 'peanut': {
      ctx.save();
      ctx.rotate(-0.4);
      ctx.fillStyle = '#D9A76A';
      ctx.beginPath();
      ctx.ellipse(-9, 0, 11, 9.5, 0, 0, Math.PI * 2);
      ctx.ellipse(9, 0, 11, 9.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      break;
    }

    case 'club_sandwich': {
      // Bottom triangle bread
      ctx.fillStyle = '#E8B874';
      ctx.beginPath();
      ctx.moveTo(-22, 12);
      ctx.lineTo(22, 12);
      ctx.lineTo(0, -14);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Lettuce & tomato stripes
      roundRect(ctx, -18, 4, 36, 4.5, 2, '#4CC26C');
      roundRect(ctx, -14, -1, 28, 4.5, 2, '#E94735');
      // Top bread triangle
      ctx.fillStyle = '#F4CE92';
      ctx.beginPath();
      ctx.moveTo(-20, 2);
      ctx.lineTo(20, 2);
      ctx.lineTo(0, -18);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Toothpick olive
      ctx.beginPath();
      ctx.moveTo(0, -14);
      ctx.lineTo(0, -24);
      ctx.stroke();
      circle(ctx, 0, -21, 3.2, '#6BA84F');
      break;
    }

    case 'burger': {
      // Bottom bun
      roundRect(ctx, -20, 9, 40, 8, 4, '#E8A854');
      // Patty
      roundRect(ctx, -22, 2, 44, 7.5, 3.5, '#7A422B');
      // Lettuce
      ctx.strokeStyle = '#47B862';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-20, 1);
      ctx.quadraticCurveTo(-10, -4, 0, 1);
      ctx.quadraticCurveTo(10, 5, 20, 1);
      ctx.stroke();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.6;
      // Top bun
      ctx.fillStyle = '#F2B863';
      ctx.beginPath();
      ctx.arc(0, 0, 20, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Sesame seeds
      circle(ctx, -7, -9, 1.5, '#FFFDF7', false);
      circle(ctx, 0, -12, 1.5, '#FFFDF7', false);
      circle(ctx, 8, -8, 1.5, '#FFFDF7', false);
      break;
    }

    case 'hotdog': {
      ctx.save();
      ctx.rotate(-0.22);
      // Bun
      roundRect(ctx, -22, -7, 44, 18, 9, '#F2C078');
      // Sausage
      roundRect(ctx, -26, -11, 52, 12, 6, '#D9543B');
      // Mustard squiggle
      ctx.strokeStyle = '#FFD13B';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-18, -5);
      for (let x = -14; x <= 18; x += 6) {
        ctx.lineTo(x, x % 12 === 0 ? -8 : -2);
      }
      ctx.stroke();
      ctx.restore();
      break;
    }

    case 'taco': {
      // Fillings peeking out
      circle(ctx, -10, -4, 6, '#4CC26C');
      circle(ctx, 0, -7, 6, '#E94735');
      circle(ctx, 10, -4, 6, '#F7C948');
      // Taco shell
      ctx.fillStyle = '#F2BE54';
      ctx.beginPath();
      ctx.arc(0, 12, 22, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'burrito': {
      ctx.save();
      ctx.rotate(-0.35);
      roundRect(ctx, -24, -10, 48, 20, 10, '#F5DCB0');
      // Foil wrap bottom half
      roundRect(ctx, -24, -10, 24, 20, 8, '#C8D3E0');
      ctx.restore();
      break;
    }

    case 'pizza': {
      // Crust
      ctx.fillStyle = '#E8A854';
      ctx.beginPath();
      ctx.moveTo(-19, -14);
      ctx.quadraticCurveTo(0, -22, 19, -14);
      ctx.lineTo(0, 23);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Cheese
      ctx.fillStyle = '#FAD34B';
      ctx.beginPath();
      ctx.moveTo(-15, -9);
      ctx.quadraticCurveTo(0, -14, 15, -9);
      ctx.lineTo(0, 21);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Pepperoni
      circle(ctx, -5, -2, 3.6, '#E0463A');
      circle(ctx, 6, -3, 3.6, '#E0463A');
      circle(ctx, 0, 8, 3.6, '#E0463A');
      break;
    }

    default: {
      circle(ctx, 0, 0, 16, '#8B7AE8');
      break;
    }
  }

  ctx.restore();
}

const iconUrlCache = new Map<string, string>();

export function getIconDataUrl(iconId: string, size = 72): string {
  const key = `${iconId}_${size}`;
  const cached = iconUrlCache.get(key);
  if (cached) return cached;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    drawItemIcon(ctx, iconId, size / 2, size / 2, size * 0.88);
  }
  const url = canvas.toDataURL('image/png');
  iconUrlCache.set(key, url);
  return url;
}
