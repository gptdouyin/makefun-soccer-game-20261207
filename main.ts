// Streetlight Cup: the hand-in program (Node 22, standard library only).
// It copies game/ and screenshots/ from beside this file to /output and writes
// /output/dossier.json with the vendored make.fun library, the summary the
// judge reads. Run it locally with MAKEFUN_OUTPUT_DIR=out node main.ts; the
// grader runs it with /output. It must write the same bytes on both runs.
import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { lstatSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildDossier,
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
  INDEX_HTML_MAX_BYTES,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The caps the gate enforces, so a local run refuses what the gate would.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log(`Streetlight Cup handed in: ${out}/dossier.json written.`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  for (const line of listRefusals(out)) console.error(`  ${line}`);
  process.exitCode = 1;
}

// A short, local-only diagnosis: walk game/ and screenshots/ and name every
// file that breaks a cap, so a failed run says what to fix. This never ships
// into the dossier; it only prints to stderr when buildDossier refuses.
function listRefusals(dir: string): string[] {
  const found: string[] = [];
  const walk = (root: string, rel: string, acc: string[]): string[] => {
    for (const entry of readdirSync(join(root, rel), { withFileTypes: true })) {
      const p = rel ? `${rel}/${entry.name}` : entry.name;
      if (entry.isDirectory()) walk(root, p, acc);
      else if (entry.isFile()) acc.push(p);
      else acc.push(`!${p} (not a plain file)`);
    }
    return acc;
  };
  const gameDir = join(dir, 'game');
  if (!existsSync(gameDir)) {
    found.push('game/ is missing');
  } else {
    const files = walk(gameDir, '', []);
    if (files.length > 993) found.push(`game/ has ${files.length} entries (max 993)`);
    const total = files.reduce((sum, f) => {
      if (f.startsWith('!')) return sum;
      return sum + lstatSync(join(gameDir, f)).size;
    }, 0);
    if (total > 50331648) found.push(`game/ is ${total} bytes (max 50331648)`);
    const index = join(gameDir, 'index.html');
    if (existsSync(index) && lstatSync(index).size > INDEX_HTML_MAX_BYTES) {
      found.push(`game/index.html is over ${INDEX_HTML_MAX_BYTES} bytes`);
    }
    for (const f of files) {
      if (Buffer.byteLength(f) > 1000) found.push(`game/${f}: path over 1000 bytes`);
    }
  }
  const shotsDir = join(dir, 'screenshots');
  if (!existsSync(shotsDir)) {
    found.push('screenshots/ is missing');
  } else {
    const shots = readdirSync(shotsDir, { withFileTypes: true })
      .filter((e) => e.isFile() && !e.name.startsWith('.'))
      .map((e) => e.name)
      .sort();
    if (shots.length === 0) found.push('screenshots/ holds no image');
    if (shots.length > Math.min(4, DOSSIER_MAX_IMAGES)) {
      found.push(`screenshots/ has ${shots.length} images (max 4)`);
    }
    for (const name of shots) {
      const size = lstatSync(join(shotsDir, name)).size;
      if (size > Math.min(262144, DOSSIER_MAX_BYTES)) {
        found.push(`screenshots/${name} is ${size} bytes (max 262144)`);
      }
    }
  }
  return found;
}
