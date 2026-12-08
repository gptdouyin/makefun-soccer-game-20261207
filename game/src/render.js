// Drawing: the pitch, the crowd, the players, the ball and every screen.
// All art is drawn with canvas paths, so the game needs no image files.
import { VIEW_W, VIEW_H, PITCH, GOAL, COLORS, HOME, AWAY } from './config.js';
import { makeRandom } from './random.js';

// --- helpers ---------------------------------------------------------------
function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, weight = 700, align = 'center') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

// --- the ground ------------------------------------------------------------
export function drawStands(ctx, time, cheer) {
  ctx.fillStyle = COLORS.stand;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Seat rows around the pitch, with a seeded crowd of dots that bounce.
  const random = makeRandom(99);
  const bounce = cheer > 0 ? Math.sin(time * 14) * 4 * cheer : 0;
  for (let row = 0; row < 4; row++) {
    const yTop = 14 + row * 16;
    const yBot = VIEW_H - 30 + row * 16;
    for (let x = 20; x < VIEW_W - 20; x += 13) {
      const shade = random();
      ctx.fillStyle = shade < 0.5 ? COLORS.standSeat : '#454e60';
      ctx.fillRect(x, yTop, 8, 9);
      ctx.fillRect(x, yBot, 8, 9);
      if (random() < 0.45) {
        ctx.fillStyle = COLORS.crowdDot;
        ctx.beginPath();
        ctx.arc(x + 4, yTop + 4 + (row % 2 === 0 ? bounce : 0), 2.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(x + 4, yBot + 4 + (row % 2 === 1 ? bounce : 0), 2.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  // Floodlight glow in the corners.
  ctx.fillStyle = 'rgba(255, 255, 240, 0.05)';
  ctx.beginPath();
  ctx.arc(40, 40, 90, 0, Math.PI * 2);
  ctx.arc(VIEW_W - 40, 40, 90, 0, Math.PI * 2);
  ctx.fill();
}

export function drawPitch(ctx) {
  const { x, y, w, h } = PITCH;
  // Mow stripes.
  const stripes = 10;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? COLORS.grassA : COLORS.grassB;
    ctx.fillRect(x + (w / stripes) * i, y, w / stripes + 1, h);
  }
  // Touchlines and halfway line.
  ctx.strokeStyle = COLORS.grassLine;
  ctx.lineWidth = 3;
  ctx.strokeRect(x, y, w, h);
  ctx.beginPath();
  ctx.moveTo(x + w / 2, y);
  ctx.lineTo(x + w / 2, y + h);
  ctx.stroke();
  // Centre circle and spot.
  ctx.beginPath();
  ctx.arc(x + w / 2, y + h / 2, 78, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = COLORS.grassLine;
  ctx.beginPath();
  ctx.arc(x + w / 2, y + h / 2, 4, 0, Math.PI * 2);
  ctx.fill();
  // Penalty boxes and six-yard boxes, both ends.
  for (const side of [0, 1]) {
    const bx = side === 0 ? x : x + w - 150;
    ctx.strokeRect(bx, y + 120, 150, h - 240);
    const sx = side === 0 ? x : x + w - 62;
    ctx.strokeRect(sx, y + 200, 62, h - 400);
    // Penalty spots.
    ctx.beginPath();
    ctx.arc(side === 0 ? x + 108 : x + w - 108, y + h / 2, 4, 0, Math.PI * 2);
    ctx.fill();
    // Corner arcs.
    ctx.beginPath();
    ctx.arc(side === 0 ? x : x + w, side === 0 ? y : y, 14, 0, Math.PI / 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(side === 0 ? x : x + w, side === 0 ? y + h : y + h, 14, -Math.PI / 2, 0);
    ctx.stroke();
  }
  drawGoal(ctx, 'left');
  drawGoal(ctx, 'right');
}

function drawGoal(ctx, side) {
  const { x, y, w, h } = PITCH;
  const cy = y + h / 2;
  const gx = side === 'left' ? x - GOAL.w : x + w;
  ctx.fillStyle = '#f4f6f8';
  ctx.fillRect(gx, cy - GOAL.h / 2, GOAL.w, GOAL.h);
  // Net mesh.
  ctx.strokeStyle = 'rgba(40, 48, 60, 0.5)';
  ctx.lineWidth = 1;
  for (let i = 1; i < 5; i++) {
    ctx.beginPath();
    ctx.moveTo(gx + (GOAL.w / 5) * i, cy - GOAL.h / 2);
    ctx.lineTo(gx + (GOAL.w / 5) * i, cy + GOAL.h / 2);
    ctx.stroke();
  }
  for (let i = 1; i < 8; i++) {
    ctx.beginPath();
    ctx.moveTo(gx, cy - GOAL.h / 2 + (GOAL.h / 8) * i);
    ctx.lineTo(gx + GOAL.w, cy - GOAL.h / 2 + (GOAL.h / 8) * i);
    ctx.stroke();
  }
  // Posts.
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(side === 'left' ? x - 4 : x + w, cy - GOAL.h / 2 - 4, 5, 8);
  ctx.fillRect(side === 'left' ? x - 4 : x + w, cy + GOAL.h / 2 - 4, 5, 8);
}

// --- players and ball -------------------------------------------------------
function drawPlayer(ctx, p, controlled, time) {
  const r = 15;
  // Controlled-player ring.
  if (controlled) {
    ctx.strokeStyle = '#ffc93e';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r + 7 + Math.sin(time * 5) * 1.5, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Shadow.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
  ctx.beginPath();
  ctx.ellipse(p.x + 3, p.y + 5, r, r * 0.55, 0, 0, Math.PI * 2);
  ctx.fill();
  // Kit circle with a darker ring and trim.
  ctx.fillStyle = p.kit;
  ctx.beginPath();
  ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = p.kitDark;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = p.trim;
  ctx.beginPath();
  ctx.arc(p.x, p.y - 4, 4, 0, Math.PI * 2);
  ctx.fill();
  // Shirt number, big enough to read at a glance.
  text(ctx, String(p.number), p.x, p.y + 2, 15, '#ffffff', 800);
  // Stamina bar under the controlled player.
  if (controlled) {
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    rr(ctx, p.x - 18, p.y + r + 6, 36, 5, 2.5);
    ctx.fill();
    ctx.fillStyle = p.stamina > 30 ? '#7ee787' : '#ff7b72';
    rr(ctx, p.x - 18, p.y + r + 6, 36 * Math.max(0, p.stamina / 100), 5, 2.5);
    ctx.fill();
  }
}

export function drawPlayers(ctx, home, away, controlled, time) {
  for (const p of [...away.players, ...home.players]) {
    drawPlayer(ctx, p, p === controlled, time);
  }
}

export function drawBall(ctx, ball, time) {
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.beginPath();
  ctx.ellipse(ball.x + 3, ball.y + 4, 9, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#222';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#222';
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, 3, 0, Math.PI * 2);
  ctx.fill();
  // Motion streak when it flies.
  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed > 420) {
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(ball.x - (ball.vx / speed) * 26, ball.y - (ball.vy / speed) * 26);
    ctx.lineTo(ball.x - (ball.vx / speed) * 6, ball.y - (ball.vy / speed) * 6);
    ctx.stroke();
  }
}

// --- confetti ----------------------------------------------------------------
export function drawConfetti(ctx, parts) {
  for (const p of parts) {
    ctx.fillStyle = p.color;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    ctx.fillRect(-4, -2.5, 8, 5);
    ctx.restore();
  }
}

// --- HUD ---------------------------------------------------------------------
export function formatClock(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export function drawScoreboard(ctx, homeScore, awayScore, clockSeconds, halfLabel) {
  const w = 470;
  const x = (VIEW_W - w) / 2;
  const y = 14;
  ctx.fillStyle = COLORS.hudBg;
  rr(ctx, x, y, w, 52, 10);
  ctx.fill();
  // Home block.
  ctx.fillStyle = HOME.kit;
  rr(ctx, x + 8, y + 8, 118, 36, 6);
  ctx.fill();
  text(ctx, HOME.short, x + 67, y + 27, 20, '#ffffff', 800);
  // Score, large.
  text(ctx, `${homeScore}  -  ${awayScore}`, x + w / 2, y + 27, 28, COLORS.hudText, 800);
  // Away block.
  ctx.fillStyle = AWAY.kit;
  rr(ctx, x + w - 126, y + 8, 118, 36, 6);
  ctx.fill();
  text(ctx, AWAY.short, x + w - 67, y + 27, 20, '#ffffff', 800);
  // Clock underneath the score, with the half label.
  text(ctx, `${formatClock(clockSeconds)}  ${halfLabel}`, x + w / 2, y + 66, 16, COLORS.hudAccent, 800);
}

// --- screens ------------------------------------------------------------------
export function drawMenu(ctx, time) {
  ctx.fillStyle = 'rgba(10, 14, 20, 0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  text(ctx, 'STREETLIGHT CUP', VIEW_W / 2, 190, 64, '#ffffff', 900);
  text(ctx, '5-a-side under the lights  ·  2:00 a match', VIEW_W / 2, 248, 22, COLORS.hudAccent, 700);
  text(ctx, 'Azure Tide  vs  Crimson Ember', VIEW_W / 2, 292, 24, COLORS.hudText, 700);
  const lines = [
    'Move: WASD or Arrow keys     Sprint: Shift (drains stamina)',
    'Pass: X        Shoot at goal: Space        Aim a shot: click the pitch',
    'P: pause     R: restart     Enter or click: kick off',
  ];
  lines.forEach((line, i) => text(ctx, line, VIEW_W / 2, 360 + i * 34, 19, '#c8d0da', 600));
  const pulse = 0.65 + Math.sin(time * 4) * 0.35;
  ctx.fillStyle = `rgba(255, 201, 62, ${pulse})`;
  ctx.font = '800 26px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Press Enter or click to kick off', VIEW_W / 2, 500);
}

export function drawGoalBanner(ctx, scorerName, scoreText) {
  ctx.fillStyle = COLORS.bannerBg;
  ctx.fillRect(0, 250, VIEW_W, 130);
  ctx.fillStyle = COLORS.hudAccent;
  ctx.fillRect(0, 250, VIEW_W, 6);
  ctx.fillRect(0, 374, VIEW_W, 6);
  text(ctx, 'GOAL!', VIEW_W / 2, 305, 58, '#ffc93e', 900);
  text(ctx, `${scorerName}  ·  ${scoreText}`, VIEW_W / 2, 352, 24, '#ffffff', 700);
}

export function drawFullTime(ctx, homeScore, awayScore, stats) {
  ctx.fillStyle = 'rgba(10, 14, 20, 0.78)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const w = 640;
  const h = 380;
  const x = (VIEW_W - w) / 2;
  const y = (VIEW_H - h) / 2;
  ctx.fillStyle = '#161b22';
  rr(ctx, x, y, w, h, 16);
  ctx.fill();
  ctx.strokeStyle = COLORS.hudAccent;
  ctx.lineWidth = 3;
  rr(ctx, x, y, w, h, 16);
  ctx.stroke();
  text(ctx, 'FULL TIME', VIEW_W / 2, y + 52, 40, '#ffffff', 900);
  text(ctx, 'Azure Tide', VIEW_W / 2 - 170, y + 118, 24, HOME.kit, 800);
  text(ctx, 'Crimson Ember', VIEW_W / 2 + 170, y + 118, 24, AWAY.kit, 800);
  text(ctx, `${homeScore}  -  ${awayScore}`, VIEW_W / 2, y + 118, 44, '#ffffff', 900);
  const result =
    homeScore > awayScore ? 'Azure Tide take the cup!' :
    awayScore > homeScore ? 'Crimson Ember take the cup!' :
    'A draw under the lights.';
  text(ctx, result, VIEW_W / 2, y + 176, 24, COLORS.hudAccent, 800);
  const rows = [
    `Shots:  Azure ${stats.shotsHome}  ·  Crimson ${stats.shotsAway}`,
    `Possession:  Azure ${stats.possessionHome}%  ·  Crimson ${stats.possessionAway}%`,
    `Tackles won:  Azure ${stats.tacklesHome}  ·  Crimson ${stats.tacklesAway}`,
  ];
  rows.forEach((row, i) => text(ctx, row, VIEW_W / 2, y + 226 + i * 32, 19, '#c8d0da', 600));
  text(ctx, 'Press R or click to play again', VIEW_W / 2, y + 336, 20, '#ffc93e', 800);
}

export function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(10, 14, 20, 0.6)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  text(ctx, 'PAUSED', VIEW_W / 2, VIEW_H / 2 - 20, 52, '#ffffff', 900);
  text(ctx, 'P to resume  ·  R to restart', VIEW_W / 2, VIEW_H / 2 + 40, 20, COLORS.hudAccent, 700);
}
