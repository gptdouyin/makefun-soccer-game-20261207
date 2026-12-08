// Deterministic screenshot scenes. `?shot=start|play|goal|end` puts the game in
// a fixed state so a screenshot is a real render of the game's own code, the
// same frame every time. Without the query the game starts on the menu.
import { PITCH, MATCH_SECONDS } from './config.js';
import { makeRandom, crowdSeed } from './random.js';

// Scatter a few players around a point with a seeded generator.
function scatter(players, cx, cy, spread, random) {
  for (const p of players) {
    p.x = cx + (random() - 0.5) * spread;
    p.y = cy + (random() - 0.5) * spread * 0.6;
    p.vx = 0;
    p.vy = 0;
  }
}

export function applyShot(game, shot) {
  const random = makeRandom(crowdSeed(shot));
  const { home, away, ball } = game;

  if (shot === 'start') {
    // Kickoff shape, ball on the spot, menu overlay on top.
    game.state = 'menu';
    game.homeScore = 0;
    game.awayScore = 0;
    game.clock = MATCH_SECONDS;
    game.stats = freshStats();
    resetKickoff(game, 'home');
    return;
  }

  if (shot === 'play') {
    // Mid-match: 1-0, 1:12 left, the ball with the home striker on the run,
    // a defender closing in and the away keeper set.
    game.state = 'playing';
    game.homeScore = 1;
    game.awayScore = 0;
    game.clock = 72;
    game.stats = freshStats();
    game.stats.shotsHome = 4;
    game.stats.shotsAway = 2;
    game.stats.possessionHome = 58;
    game.stats.possessionAway = 42;
    resetKickoff(game, 'home');
    ball.x = 830;
    ball.y = 330;
    ball.vx = 260;
    ball.vy = 40;
    const striker = home.players[4];
    striker.x = 800;
    striker.y = 322;
    striker.faceX = 1;
    striker.faceY = 0;
    const chaser = away.players[2];
    chaser.x = 880;
    chaser.y = 360;
    scatter([home.players[1], home.players[3], away.players[1], away.players[3]], 620, 360, 420, random);
    game.controlled = striker;
    return;
  }

  if (shot === 'goal') {
    // The ball is in the right-hand net, the banner is up, confetti is flying.
    game.state = 'goal';
    game.homeScore = 2;
    game.awayScore = 1;
    game.clock = 44;
    game.stats = freshStats();
    game.stats.shotsHome = 6;
    game.stats.shotsAway = 3;
    game.goalTimer = 2.0;
    game.scorerName = 'Azure Tide';
    resetKickoff(game, 'away');
    ball.x = PITCH.x + PITCH.w + 14;
    ball.y = PITCH.y + PITCH.h / 2 - 12;
    ball.vx = 0;
    ball.vy = 0;
    const striker = home.players[4];
    striker.x = PITCH.x + PITCH.w - 130;
    striker.y = PITCH.y + PITCH.h / 2 - 40;
    striker.faceX = 1;
    striker.faceY = 0;
    game.confetti = makeConfetti(120, random);
    return;
  }

  if (shot === 'end') {
    // Full time: 2-1, the panel shows the result and the match stats.
    game.state = 'fulltime';
    game.homeScore = 2;
    game.awayScore = 1;
    game.clock = 0;
    game.stats = { shotsHome: 8, shotsAway: 5, possessionHome: 57, possessionAway: 43, tacklesHome: 6, tacklesAway: 4 };
    resetKickoff(game, 'home');
    return;
  }
}

export function freshStats() {
  return { shotsHome: 0, shotsAway: 0, possessionHome: 50, possessionAway: 50, tacklesHome: 0, tacklesAway: 0 };
}

export function makeConfetti(n, random) {
  const colors = ['#ffc93e', '#2f7fe0', '#e0453a', '#7ee787', '#ffffff'];
  const parts = [];
  for (let i = 0; i < n; i++) {
    parts.push({
      x: 300 + random() * 680,
      y: 120 + random() * 200,
      vx: (random() - 0.5) * 60,
      vy: 40 + random() * 90,
      rot: random() * Math.PI * 2,
      rotV: (random() - 0.5) * 6,
      color: colors[Math.floor(random() * colors.length)],
      life: 1.6 + random(),
    });
  }
  return parts;
}

// Put both teams on their kickoff marks and the ball on the centre spot.
function resetKickoff(game, kickoffSide) {
  const { home, away, ball } = game;
  for (const team of [home, away]) {
    for (const p of team.players) {
      p.x = p.homeX;
      p.y = p.homeY;
      p.vx = 0;
      p.vy = 0;
      p.hasBall = false;
      p.faceX = team.attackDir;
      p.faceY = 0;
    }
  }
  ball.x = PITCH.x + PITCH.w / 2;
  ball.y = PITCH.y + PITCH.h / 2;
  ball.vx = 0;
  ball.vy = 0;
  ball.owner = null;
  ball.lastTouch = null;
  const team = kickoffSide === 'home' ? home : away;
  const striker = team.players[4];
  striker.x = 640 + (kickoffSide === 'home' ? -22 : 22);
  striker.y = 360;
  // The other team stays outside the centre circle at kickoff.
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
  ball.owner = striker;
  striker.hasBall = true;
  game.controlled = team === home ? striker : home.players[4];
}
