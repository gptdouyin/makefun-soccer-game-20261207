// Streetlight Cup: the match loop. States: menu, playing, goal, fulltime, paused.
// The human plays the Azure Tide outfielder nearest the ball; the rest of both
// teams is driven by ai.js. A 2:00 match, goals reset to kickoff, R restarts.
import { VIEW_W, VIEW_H, PITCH, GOAL, MATCH_SECONDS, GOAL_BANNER_SECONDS, KICKOFF_FREEZE_SECONDS, PLAYER, BALL } from './config.js';
import { HOME, AWAY } from './config.js';
import { makeRandom } from './random.js';
import { createInput, moveVector, sprinting, takePress, endFrame } from './input.js';
import { createAudio } from './audio.js';
import { makeTeam, resetTeams, nearestOutfielder, moveControlled, clampToPitch, tickTimers, separatePlayers } from './players.js';
import { makeBall, resetBall, stepBall, trapBall, kickBall, carryBall } from './ball.js';
import { stepOutfielder, stepGoalkeeper, contestBall, tryTackle, bestPassTarget, attackGoalX } from './ai.js';
import { drawStands, drawPitch, drawPlayers, drawBall, drawConfetti, drawScoreboard, drawMenu, drawGoalBanner, drawFullTime, drawPaused, formatClock } from './render.js';
import { applyShot, freshStats, makeConfetti } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

const input = createInput(canvas);
const audio = createAudio();
const random = makeRandom(20261207);

// The match state. Everything the screens draw comes from here.
const game = {
  state: 'menu', // menu | playing | goal | fulltime | paused
  home: makeTeam('home', HOME, 1),
  away: makeTeam('away', AWAY, -1),
  ball: makeBall(),
  controlled: null,
  homeScore: 0,
  awayScore: 0,
  clock: MATCH_SECONDS,
  goalTimer: 0,
  freezeTimer: 0,
  scorerName: '',
  stats: freshStats(),
  confetti: [],
  cheer: 0, // 0..1 crowd excitement, decays
  time: 0,
  tackleState: { tackleTimer: 0 },
  pausedFrom: 'playing',
};

game.controlled = game.home.players[4];

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
if (shot) {
  applyShot(game, shot);
  // Screenshot scenes hold still: no clock, no simulation.
  if (shot === 'play') game.clock = 72;
}

// --- match flow ---------------------------------------------------------------
function startMatch() {
  game.homeScore = 0;
  game.awayScore = 0;
  game.clock = MATCH_SECONDS;
  game.stats = freshStats();
  game.confetti = [];
  game.cheer = 0;
  resetTeams(game.home, game.away, 'home');
  resetBall(game.ball);
  const striker = game.home.players[4];
  trapBall(game.ball, striker);
  game.controlled = striker;
  game.freezeTimer = KICKOFF_FREEZE_SECONDS;
  game.state = 'playing';
  audio.startCrowd();
  audio.whistle(false);
}

function kickoff(scoringSide) {
  // After a goal the conceding team kicks off.
  const kickoffSide = scoringSide === 'home' ? 'away' : 'home';
  resetTeams(game.home, game.away, kickoffSide);
  resetBall(game.ball);
  const team = kickoffSide === 'home' ? game.home : game.away;
  const striker = team.players[4];
  trapBall(game.ball, striker);
  game.controlled = kickoffSide === 'home' ? striker : game.home.players[4];
  game.freezeTimer = KICKOFF_FREEZE_SECONDS;
  game.state = 'playing';
}

function onGoal(side) {
  if (side === 'home') {
    game.homeScore++;
    game.scorerName = HOME.name;
  } else {
    game.awayScore++;
    game.scorerName = AWAY.name;
  }
  game.state = 'goal';
  game.goalTimer = GOAL_BANNER_SECONDS;
  game.confetti = makeConfetti(140, makeRandom((Date.now() % 100000) | 0));
  game.cheer = 1;
  audio.cheer();
  audio.whistle(false);
}

function endMatch() {
  game.state = 'fulltime';
  audio.whistle(true);
  game.cheer = 0.4;
}

// --- actions -------------------------------------------------------------------
function doShoot() {
  const p = game.controlled;
  if (!p || !game.ball.owner || game.ball.owner !== p) return;
  if (p.kickTimer > 0) return;
  const goalX = attackGoalX(game.home);
  const goalY = PITCH.y + PITCH.h / 2;
  const aimY = goalY + (p.y - goalY) * 0.15 + (Math.random() - 0.5) * 70;
  kickBall(game.ball, goalX - p.x, aimY - p.y, BALL.shootSpeed, p);
  p.kickTimer = PLAYER.kickCooldown;
  game.stats.shotsHome++;
  audio.kick(1);
}

function doAimShot(tx, ty) {
  const p = game.controlled;
  if (!p || !game.ball.owner || game.ball.owner !== p) return;
  if (p.kickTimer > 0) return;
  kickBall(game.ball, tx - p.x, ty - p.y, BALL.shootSpeed, p);
  p.kickTimer = PLAYER.kickCooldown;
  game.stats.shotsHome++;
  audio.kick(1);
}

function doPass() {
  const p = game.controlled;
  if (!p || !game.ball.owner || game.ball.owner !== p) return;
  if (p.kickTimer > 0) return;
  const target = bestPassTarget(game.home, p);
  if (!target) return;
  kickBall(game.ball, target.x - p.x, target.y - p.y, BALL.passSpeed, p);
  p.kickTimer = PLAYER.kickCooldown;
  audio.pass();
}

// --- update ----------------------------------------------------------------------
function step(dt) {
  game.time += dt;
  if (game.cheer > 0) game.cheer = Math.max(0, game.cheer - dt * 0.35);

  // Confetti falls and fades in every state.
  for (const c of game.confetti) {
    c.x += c.vx * dt;
    c.y += c.vy * dt;
    c.rot += c.rotV * dt;
    c.life -= dt;
  }
  game.confetti = game.confetti.filter((c) => c.life > 0 && c.y < VIEW_H + 10);

  if (game.state === 'goal') {
    game.goalTimer -= dt;
    stepBall(game.ball, dt);
    if (game.goalTimer <= 0) {
      if (game.clock <= 0) endMatch();
      else kickoff(game.scorerName === HOME.name ? 'home' : 'away');
    }
    return;
  }
  if (game.state !== 'playing') return;

  // The clock runs only while the ball is in play.
  game.clock -= dt;
  if (game.clock <= 0) {
    game.clock = 0;
    endMatch();
    return;
  }

  if (game.freezeTimer > 0) {
    game.freezeTimer -= dt;
    return;
  }

  const { ball, home, away } = game;
  const allPlayers = [...home.players, ...away.players];
  for (const p of allPlayers) tickTimers(p, dt);

  // Human control: the nearest Azure outfielder to the ball.
  const want = moveVector(input);
  const carrier = ball.owner;
  if (!carrier || carrier.team === 'home') {
    const next = nearestOutfielder(home, ball);
    if (next) game.controlled = next;
  }
  const controlled = game.controlled;
  if (controlled) {
    moveControlled(controlled, want.x, want.y, sprinting(input) && want.active, dt);
    clampToPitch(controlled);
  }

  // Actions on the ball.
  if (takePress(input, 'Space')) doShoot();
  if (takePress(input, 'KeyX')) doPass();
  if (input.clicked) {
    doAimShot(input.clickX, input.clickY);
    input.clicked = false;
  }

  // Bodies collide: nobody runs through anyone else.
  separatePlayers(allPlayers);

  // The carrier dribbles; everyone else thinks.
  if (ball.owner) carryBall(ball, ball.owner, dt);
  for (const p of away.players) {
    if (p.index === 0) stepGoalkeeper(p, away, ball, dt);
    else if (p !== controlled) stepOutfielder(p, away, ball, home, dt, random);
    clampToPitch(p);
  }
  for (const p of home.players) {
    if (p === controlled) continue;
    if (p.index === 0) stepGoalkeeper(p, home, ball, dt);
    else stepOutfielder(p, home, ball, away, dt, random);
    clampToPitch(p);
  }

  // The ball rolls, is trapped, or is stolen.
  if (!ball.owner) {
    const goal = stepBall(ball, dt);
    if (goal === 'home-goal') {
      onGoal('home');
      return;
    }
    if (goal === 'away-goal') {
      onGoal('away');
      return;
    }
    contestBall(ball, allPlayers);
  } else {
    const tackler = tryTackle(ball.owner, allPlayers, ball, dt, game.tackleState);
    if (tackler) {
      if (tackler.team === 'home') game.stats.tacklesHome++;
      else game.stats.tacklesAway++;
      audio.kick(0.4);
    }
    // Switch control to the carrier when Azure win it back.
    if (ball.owner && ball.owner.team === 'home') game.controlled = ball.owner;
  }

  // Possession drifts toward whoever holds the ball.
  if (ball.owner) {
    const homeShare = ball.owner.team === 'home' ? 1 : 0;
    game.stats.possessionHome += (homeShare * 100 - game.stats.possessionHome) * dt * 0.02;
    game.stats.possessionAway = 100 - game.stats.possessionHome;
  }
  audio.crowd(game.cheer);
}

// --- draw ------------------------------------------------------------------------
function draw() {
  drawStands(ctx, game.time, game.cheer);
  drawPitch(ctx);
  drawPlayers(ctx, game.home, game.away, game.state === 'playing' ? game.controlled : null, game.time);
  drawBall(ctx, game.ball, game.time);
  drawConfetti(ctx, game.confetti);

  if (game.state === 'playing' || game.state === 'goal' || game.state === 'paused') {
    drawScoreboard(ctx, game.homeScore, game.awayScore, game.clock, 'STREETLIGHT CUP');
  }
  if (game.state === 'menu') drawMenu(ctx, game.time);
  if (game.state === 'goal') {
    drawGoalBanner(ctx, game.scorerName, `${game.homeScore} - ${game.awayScore}`);
  }
  if (game.state === 'fulltime') {
    drawFullTime(ctx, game.homeScore, game.awayScore, {
      ...game.stats,
      possessionHome: Math.round(game.stats.possessionHome),
      possessionAway: Math.round(game.stats.possessionAway),
    });
  }
  if (game.state === 'paused') drawPaused(ctx);

  // Live status for screen readers.
  const status = document.getElementById('status');
  if (status) {
    status.textContent =
      game.state === 'playing'
        ? `Azure Tide ${game.homeScore}, Crimson Ember ${game.awayScore}, ${formatClock(game.clock)} left.`
        : game.state === 'fulltime'
          ? `Full time: Azure Tide ${game.homeScore}, Crimson Ember ${game.awayScore}.`
          : game.state === 'menu'
            ? 'Streetlight Cup. Press Enter or click to kick off.'
            : '';
  }
}

// --- the loop -----------------------------------------------------------------------
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;

  // Global keys, in any state.
  if (takePress(input, 'KeyR')) {
    if (game.state !== 'menu') startMatch();
  }
  if (takePress(input, 'KeyP')) {
    if (game.state === 'playing') {
      game.pausedFrom = 'playing';
      game.state = 'paused';
    } else if (game.state === 'paused') {
      game.state = game.pausedFrom;
    }
  }
  if (takePress(input, 'Enter') || input.clicked) {
    audio.unlock();
    if (game.state === 'menu') startMatch();
    else if (game.state === 'fulltime') startMatch();
    else if (game.state === 'paused') game.state = game.pausedFrom;
  }

  // Screenshot scenes hold still; real play steps.
  if (!shot) step(dt);
  draw();
  endFrame(input);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
