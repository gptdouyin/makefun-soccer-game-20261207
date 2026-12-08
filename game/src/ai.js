// The brains: teammates hold shape, opponents press and attack, goalkeepers
// guard their line. Every decision is a small rule, so the game stays readable
// and the same input always plays the same way.
import { PITCH, GOAL, PLAYER, BALL } from './config.js';
import { anchorPosition, moveToward } from './players.js';
import { kickBall, trapBall } from './ball.js';

// Which end a team attacks: home shoots right, away shoots left.
export function attackGoalX(team) {
  return team.attackDir > 0 ? PITCH.x + PITCH.w : PITCH.x;
}

// Distance from a player to the ball.
function distToBall(p, ball) {
  return Math.hypot(p.x - ball.x, p.y - ball.y);
}

// Pick a pass target: the teammate furthest upfield who is roughly ahead.
export function bestPassTarget(team, from) {
  let best = null;
  let bestScore = -Infinity;
  for (const p of team.players) {
    if (p === from || p.index === 0) continue;
    const forward = (p.x - from.x) * team.attackDir;
    const d = Math.hypot(p.x - from.x, p.y - from.y);
    const score = forward * 1.6 - d * 0.4;
    if (score > bestScore) {
      bestScore = score;
      best = p;
    }
  }
  return best;
}

// One AI outfielder's step. `controlled` is the human player (never AI-driven).
export function stepOutfielder(player, team, ball, opponents, dt, random) {
  const myGoalX = attackGoalX(team);
  const myGoalY = PITCH.y + PITCH.h / 2;
  const hasBall = ball.owner === player;
  const teamHasBall = ball.owner && ball.owner.team === player.team;

  if (hasBall) {
    // Dribble at the goal; shoot when close, pass when crowded.
    const dx = myGoalX - player.x;
    const dy = myGoalY - player.y;
    const dGoal = Math.hypot(dx, dy);
    const nearestFoe = nearestOf(opponents.players, player);
    const foeDist = nearestFoe ? Math.hypot(nearestFoe.x - player.x, nearestFoe.y - player.y) : 999;
    if (dGoal < 260 && player.kickTimer <= 0) {
      const aimY = myGoalY + (random() - 0.5) * 90;
      kickBall(ball, myGoalX - player.x, aimY - player.y, BALL.shootSpeed, player);
      player.kickTimer = PLAYER.kickCooldown;
      return 'shoot';
    }
    if (foeDist < 34 && player.kickTimer <= 0) {
      const target = bestPassTarget(team, player);
      if (target) {
        kickBall(ball, target.x - player.x, target.y - player.y, BALL.passSpeed, player);
        player.kickTimer = PLAYER.kickCooldown;
        return 'pass';
      }
    }
    moveToward(player, myGoalX, myGoalY + (player.y - myGoalY) * 0.4, BALL.dribbleSpeed, dt);
    return null;
  }

  if (teamHasBall) {
    // Support: push upfield into space, stay goal-side of the ball.
    const anchor = anchorPosition(player, ball, 0.3);
    const upX = anchor.x + team.attackDir * 90;
    moveToward(player, upX, anchor.y, PLAYER.walk * 0.9, dt);
    return null;
  }

  // Defending: the two closest outfielders press the ball; the rest hold shape.
  const mates = team.players.filter((p) => p.index !== 0);
  const sorted = [...mates].sort((a, b) => distToBall(a, ball) - distToBall(b, ball));
  const pressing = sorted.slice(0, 2).includes(player);
  if (pressing) {
    moveToward(player, ball.x, ball.y, PLAYER.sprint, dt);
  } else {
    const anchor = anchorPosition(player, ball, 0.22);
    moveToward(player, anchor.x, anchor.y, PLAYER.walk * 0.85, dt);
  }
  return null;
}

// The goalkeeper: shuffle along the line tracking the ball, rush out when the
// ball is close and loose, and smother shots in reach.
export function stepGoalkeeper(player, team, ball, dt) {
  const goalX = team.attackDir > 0 ? PITCH.x + 14 : PITCH.x + PITCH.w - 14;
  const cy = PITCH.y + PITCH.h / 2;
  const ballDist = Math.hypot(ball.x - player.x, ball.y - player.y);
  const loose = !ball.owner;

  // A fast loose ball flying at this goal: cut to where it will cross the
  // line instead of chasing where it is now.
  if (loose) {
    const towardGoal = team.attackDir > 0 ? ball.vx < -80 : ball.vx > 80;
    if (towardGoal) {
      const lineX = team.attackDir > 0 ? PITCH.x : PITCH.x + PITCH.w;
      const t = (lineX - ball.x) / ball.vx;
      if (t > 0 && t < 0.7) {
        const crossY = ball.y + ball.vy * t;
        if (Math.abs(crossY - cy) < GOAL.h / 2 + 30) {
          moveToward(player, goalX, crossY, PLAYER.sprint, dt);
          return;
        }
      }
    }
  }

  if (loose && ballDist < 130 && Math.abs(ball.x - goalX) < 190) {
    moveToward(player, ball.x, ball.y, PLAYER.sprint, dt);
    return;
  }
  // Track the ball's height, clamped inside the mouth, a step off the line.
  const targetY = Math.max(cy - GOAL.h / 2 + 18, Math.min(cy + GOAL.h / 2 - 18, ball.y));
  const targetX = goalX + (team.attackDir > 0 ? 6 : -6);
  const dx = targetX - player.x;
  const dy = targetY - player.y;
  const d = Math.hypot(dx, dy);
  if (d > 4) {
    const speed = Math.min(PLAYER.walk * 1.15, 120 + d * 2);
    moveToward(player, targetX, targetY, speed, dt);
  } else {
    player.vx *= 0.8;
    player.vy *= 0.8;
  }
}

// A loose ball is trapped by the first player who reaches it. Returns the
// player who took it, or null. Tackles need the defender to be close and the
// carrier's kick timer to be spent.
export function contestBall(ball, allPlayers) {
  if (ball.owner) return null;
  let best = null;
  let bestDist = Infinity;
  for (const p of allPlayers) {
    const d = Math.hypot(p.x - ball.x, p.y - ball.y);
    if (d < bestDist) {
      bestDist = d;
      best = p;
    }
  }
  if (best && bestDist < PLAYER.radius + 12) {
    trapBall(ball, best);
    return best;
  }
  return null;
}

// A defender standing on a carrier steals the ball after a short tussle.
export function tryTackle(carrier, defenders, ball, dt, state) {
  if (!carrier) return null;
  for (const d of defenders) {
    if (d.team === carrier.team) continue;
    const dist = Math.hypot(d.x - carrier.x, d.y - carrier.y);
    if (dist < PLAYER.radius + 10 && carrier.kickTimer <= 0) {
      state.tackleTimer = (state.tackleTimer ?? 0) + dt;
      if (state.tackleTimer > 0.35) {
        state.tackleTimer = 0;
        carrier.hasBall = false;
        ball.owner = null;
        trapBall(ball, d);
        return d;
      }
      return null;
    }
  }
  state.tackleTimer = 0;
  return null;
}

function nearestOf(players, from) {
  let best = null;
  let bestDist = Infinity;
  for (const p of players) {
    const d = Math.hypot(p.x - from.x, p.y - from.y);
    if (d < bestDist) {
      bestDist = d;
      best = p;
    }
  }
  return best;
}
