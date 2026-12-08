// The ball: rolling, bouncing, goals, and who last touched it.
// The ball is { x, y, vx, vy, owner, lastTouch }.
import { PITCH, GOAL, BALL } from './config.js';

export function makeBall() {
  return {
    x: PITCH.x + PITCH.w / 2,
    y: PITCH.y + PITCH.h / 2,
    vx: 0,
    vy: 0,
    owner: null,
    lastTouch: null,
  };
}

export function resetBall(ball) {
  ball.x = PITCH.x + PITCH.w / 2;
  ball.y = PITCH.y + PITCH.h / 2;
  ball.vx = 0;
  ball.vy = 0;
  ball.owner = null;
  ball.lastTouch = null;
}

// Roll the ball one step. Returns 'home-goal', 'away-goal', or null.
// The mouth is open: inside the goal mouth the ball flies into the net;
// everywhere else the end walls bounce it back.
export function stepBall(ball, dt) {
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  const decay = Math.pow(BALL.friction, dt);
  ball.vx *= decay;
  ball.vy *= decay;
  if (Math.hypot(ball.vx, ball.vy) < 4) {
    ball.vx = 0;
    ball.vy = 0;
  }

  const cy = PITCH.y + PITCH.h / 2;
  const inMouth = Math.abs(ball.y - cy) < GOAL.h / 2 - 4;
  const r = BALL.radius;

  // Top and bottom walls always bounce.
  if (ball.y < PITCH.y + r) {
    ball.y = PITCH.y + r;
    ball.vy = Math.abs(ball.vy) * BALL.wallBounce;
  }
  if (ball.y > PITCH.y + PITCH.h - r) {
    ball.y = PITCH.y + PITCH.h - r;
    ball.vy = -Math.abs(ball.vy) * BALL.wallBounce;
  }

  // Left end: home's goal. Right end: away's goal.
  if (ball.x < PITCH.x - GOAL.w) return 'away-goal'; // into the left net
  if (ball.x > PITCH.x + PITCH.w + GOAL.w) return 'home-goal'; // into the right net
  if (ball.x < PITCH.x + r) {
    if (inMouth) {
      // Inside the mouth: let it travel into the net, slowed by the netting.
      ball.vx *= 0.94;
    } else {
      ball.x = PITCH.x + r;
      ball.vx = Math.abs(ball.vx) * BALL.wallBounce;
    }
  }
  if (ball.x > PITCH.x + PITCH.w - r) {
    if (inMouth) {
      ball.vx *= 0.94;
    } else {
      ball.x = PITCH.x + PITCH.w - r;
      ball.vx = -Math.abs(ball.vx) * BALL.wallBounce;
    }
  }

  // The goal posts bite: a slow ball near a post edge bounces off it.
  for (const py of [cy - GOAL.h / 2, cy + GOAL.h / 2]) {
    for (const px of [PITCH.x, PITCH.x + PITCH.w]) {
      const dx = ball.x - px;
      const dy = ball.y - py;
      const d = Math.hypot(dx, dy);
      if (d < r + 5 && d > 0.01) {
        const nx = dx / d;
        const ny = dy / d;
        const dot = ball.vx * nx + ball.vy * ny;
        if (dot < 0) {
          ball.vx -= 2 * dot * nx;
          ball.vy -= 2 * dot * ny;
          ball.vx *= 0.7;
          ball.vy *= 0.7;
        }
        ball.x = px + nx * (r + 5);
        ball.y = py + ny * (r + 5);
      }
    }
  }
  return null;
}

// A player traps the ball: it sticks to their feet and follows them.
export function trapBall(ball, player) {
  ball.owner = player;
  player.hasBall = true;
  ball.x = player.x + player.faceX * 20;
  ball.y = player.y + player.faceY * 20;
  ball.vx = 0;
  ball.vy = 0;
  ball.lastTouch = player;
}

// Kick the ball free in a direction with a speed.
export function kickBall(ball, dx, dy, speed, kicker) {
  const len = Math.hypot(dx, dy) || 1;
  const s = Math.min(speed, BALL.maxSpeed);
  ball.vx = (dx / len) * s;
  ball.vy = (dy / len) * s;
  if (ball.owner) ball.owner.hasBall = false;
  ball.owner = null;
  ball.lastTouch = kicker ?? null;
}

// While a player owns the ball it rides at their feet, at dribble speed.
export function carryBall(ball, player, dt) {
  const tx = player.x + player.faceX * 20;
  const ty = player.y + player.faceY * 20;
  ball.x += (tx - ball.x) * Math.min(1, 18 * dt);
  ball.y += (ty - ball.y) * Math.min(1, 18 * dt);
  ball.vx = player.vx;
  ball.vy = player.vy;
}
