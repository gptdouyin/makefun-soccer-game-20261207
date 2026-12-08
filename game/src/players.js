// Players: who they are, where they stand, how they move.
// A player is { team, index, role, x, y, vx, vy, home, stamina, kickTimer,
// hasBall, faceX, faceY, number }. Index 0 is the goalkeeper.
import { PITCH, PLAYER, FORMATION } from './config.js';

export function makeTeam(side, teamDef, attackDir) {
  const players = FORMATION.map(([fx, fy], i) => {
    const x = attackDir > 0
      ? PITCH.x + fx * PITCH.w
      : PITCH.x + (1 - fx) * PITCH.w;
    const y = PITCH.y + fy * PITCH.h;
    return {
      team: side,
      index: i,
      role: i === 0 ? 'GK' : i === 4 ? 'ST' : i === 1 || i === 3 ? 'W' : 'M',
      x,
      y,
      vx: 0,
      vy: 0,
      homeX: x,
      homeY: y,
      stamina: PLAYER.staminaMax,
      kickTimer: 0,
      hasBall: false,
      faceX: attackDir,
      faceY: 0,
      number: i === 0 ? 1 : [7, 4, 8, 11, 9][i],
      name: teamDef.name,
      kit: teamDef.kit,
      kitDark: teamDef.kitDark,
      trim: teamDef.trim,
    };
  });
  return { side, def: teamDef, attackDir, players };
}

// Where a player wants to be when the ball is elsewhere: their anchor, pulled
// toward the ball a little so the shape stays compact but alive.
export function anchorPosition(player, ball, pull = 0.22) {
  const ax = player.homeX + (ball.x - player.homeX) * pull * 0.55;
  const ay = player.homeY + (ball.y - player.homeY) * pull;
  return { x: ax, y: ay };
}

// Move a player toward a target point at up to `speed`, with acceleration.
// Returns the distance left to the target.
export function moveToward(player, tx, ty, speed, dt) {
  const dx = tx - player.x;
  const dy = ty - player.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 1) {
    player.vx *= 0.8;
    player.vy *= 0.8;
    return dist;
  }
  const wantX = (dx / dist) * speed;
  const wantY = (dy / dist) * speed;
  player.vx += (wantX - player.vx) * Math.min(1, (PLAYER.accel / speed) * dt);
  player.vy += (wantY - player.vy) * Math.min(1, (PLAYER.accel / speed) * dt);
  player.x += player.vx * dt;
  player.y += player.vy * dt;
  player.faceX = dx / dist;
  player.faceY = dy / dist;
  return dist;
}

// Direct control: the human player steers with a vector, sprint drains stamina.
export function moveControlled(player, vx, vy, wantSprint, dt) {
  const speed = wantSprint && player.stamina > 1 ? PLAYER.sprint : PLAYER.walk;
  if (wantSprint && player.stamina > 1) {
    player.stamina = Math.max(0, player.stamina - PLAYER.staminaDrain * dt);
  } else {
    player.stamina = Math.min(PLAYER.staminaMax, player.stamina + PLAYER.staminaRefill * dt);
  }
  const wantX = vx * speed;
  const wantY = vy * speed;
  player.vx += (wantX - player.vx) * Math.min(1, 14 * dt);
  player.vy += (wantY - player.vy) * Math.min(1, 14 * dt);
  player.x += player.vx * dt;
  player.y += player.vy * dt;
  if (vx !== 0 || vy !== 0) {
    player.faceX = vx;
    player.faceY = vy;
  }
}

// Keep every player inside the pitch (goalkeepers may step into their goal).
export function clampToPitch(player) {
  const r = PLAYER.radius;
  const inGoalMouth =
    Math.abs(player.y - (PITCH.y + PITCH.h / 2)) < 75 &&
    (player.x < PITCH.x + 4 || player.x > PITCH.x + PITCH.w - 4);
  const minX = inGoalMouth ? PITCH.x - 22 : PITCH.x + r;
  const maxX = inGoalMouth ? PITCH.x + PITCH.w + 22 : PITCH.x + PITCH.w - r;
  player.x = Math.max(minX, Math.min(maxX, player.x));
  player.y = Math.max(PITCH.y + r, Math.min(PITCH.y + PITCH.h - r, player.y));
}

export function tickTimers(player, dt) {
  if (player.kickTimer > 0) player.kickTimer -= dt;
}

// The outfielder closest to the ball becomes the human-controlled one.
export function nearestOutfielder(team, ball) {
  let best = null;
  let bestDist = Infinity;
  for (const p of team.players) {
    if (p.index === 0) continue;
    const d = Math.hypot(p.x - ball.x, p.y - ball.y);
    if (d < bestDist) {
      bestDist = d;
      best = p;
    }
  }
  return best;
}

// Reset both teams to their kickoff shape. `kickoffSide` attacks first.
export function resetTeams(home, away, kickoffSide) {
  for (const team of [home, away]) {
    for (const p of team.players) {
      p.x = p.homeX;
      p.y = p.homeY;
      p.vx = 0;
      p.vy = 0;
      p.stamina = PLAYER.staminaMax;
      p.kickTimer = 0;
      p.hasBall = false;
      p.faceX = team.attackDir;
      p.faceY = 0;
    }
  }
  // The striker of the kicking-off team starts beside the ball.
  const team = kickoffSide === 'home' ? home : away;
  const striker = team.players[4];
  striker.x = 640 + (kickoffSide === 'home' ? -22 : 22);
  striker.y = 360;
  // The other team must stay outside the centre circle at kickoff, or its
  // striker would stand on top of the kicker and steal the ball at once.
  const other = kickoffSide === 'home' ? away : home;
  const cx = PITCH.x + PITCH.w / 2;
  const cy = PITCH.y + PITCH.h / 2;
  for (const p of other.players) {
    const dx = p.x - cx;
    const dy = p.y - cy;
    const d = Math.hypot(dx, dy);
    if (d < 120) {
      const push = 130 - d;
      const nx = d > 0.01 ? dx / d : other.attackDir;
      const ny = d > 0.01 ? dy / d : 0;
      p.x += nx * push;
      p.y += ny * push;
    }
  }
}

// Soft body: players never stand inside each other. A presser who catches the
// carrier slows them down instead of running straight through, so a tackle
// has time to complete.
export function separatePlayers(all) {
  const min = PLAYER.radius * 2;
  for (let i = 0; i < all.length; i++) {
    for (let j = i + 1; j < all.length; j++) {
      const a = all[i];
      const b = all[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      if (d < min && d > 0.01) {
        const push = (min - d) / 2;
        const nx = dx / d;
        const ny = dy / d;
        a.x -= nx * push;
        a.y -= ny * push;
        b.x += nx * push;
        b.y += ny * push;
      }
    }
  }
}
