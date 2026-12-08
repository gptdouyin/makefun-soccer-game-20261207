# Streetlight Cup — 5-a-side soccer under the lights

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/gptdouyin/makefun-soccer-game-20261207/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/gptdouyin/makefun-soccer-game-20261207/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

Entry for [make.fun best soccer game bounty](https://make.fun/bounty/best-soccer-game-20261207-1600).

A complete, original 5-a-side soccer game that plays offline in a desktop browser from its own static files. Azure Tide (you, blue) take on Crimson Ember (red) in a 2:00 match on a marked pitch with two goals, a scoreboard and a clock. Pass, sprint, shoot, tackle — the match ends with a full-time whistle, a result and match stats, then you can play again.

## Play

Serve `game/` with any static server and open `game/index.html` in desktop Chrome:

```
node serve.ts   # then open http://localhost:8080
```

Controls: WASD / Arrows move (you control the Azure outfielder nearest the ball), Shift sprint (drains stamina), X pass, Space shoot at goal, click the pitch to aim a shot, P pause, R restart, Enter or click to kick off.

## Layout

- `main.ts` — hand-in program (Node 22 stdlib): copies `game/` and `screenshots/` to the output and writes `dossier.json`.
- `game/` — the playable game, static files, no network requests.
- `game/src/config.js` — pitch, teams, speeds and match settings.
- `game/src/random.js` — seeded random numbers for deterministic scenes.
- `game/src/input.js` — keyboard and mouse input.
- `game/src/audio.js` — synthesized WebAudio sounds (kick, pass, whistle, crowd).
- `game/src/players.js` — team creation, formations, movement and stamina.
- `game/src/ball.js` — ball physics, posts, and goals.
- `game/src/ai.js` — teammate support, opponent pressing and shooting, goalkeepers, tackles.
- `game/src/render.js` — canvas drawing: pitch, stands, players, ball, HUD and screens.
- `game/src/shots.js` — deterministic screenshot scenes (`?shot=start|play|goal|end`).
- `game/src/main.js` — the match loop, states, clock, scoring and restart.
- `screenshots/` — 4 real renders of the game's own code: kickoff, mid-match, goal, full time.
