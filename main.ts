// Episode One: The Lantern Keeper of Embermere — make.fun entry program.
// Node 22, standard library only. Copies the static game and its screenshots
// beside this file into the output directory and writes dossier.json with the
// vendored make.fun library, so the judge reads the same summary we verified.
// Outside the grader:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps: four screenshots at most, each under 256 KiB; the game
// tree under 993 entries and 48 MiB; dossier text capped so the outline the
// judge reads stays the size the kit promises.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyEntryTree(): void {
  mkdirSync(out, { recursive: true });
  cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
  mkdirSync(join(out, 'screenshots'), { recursive: true });
  if (existsSync(join(here, 'screenshots'))) {
    cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
  }
}

function writeDossier(): number {
  const dossier = buildDossier(out, caps);
  const dossierPath = join(out, 'dossier.json');
  writeFileSync(dossierPath, dossier);
  // Read-back guard: the dossier on disk must be the dossier we just built,
  // byte for byte, or the judge would read a summary we never verified.
  const onDisk = readFileSync(dossierPath);
  if (!onDisk.equals(Buffer.from(dossier))) {
    throw new Error('dossier.json read-back mismatch after write');
  }
  if (statSync(dossierPath).size > 1572864) {
    throw new Error('dossier.json exceeds the 1.5 MiB cap');
  }
  return Buffer.from(dossier).byteLength;
}

function countFiles(dir: string): number {
  let total = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    total += entry.isDirectory() ? countFiles(join(dir, entry.name)) : 1;
  }
  return total;
}

copyEntryTree();
const dossierBytes = writeDossier();
const screenshotCount = readdirSync(join(out, 'screenshots')).length;
const gameFiles = countFiles(join(out, 'game'));
if (screenshotCount < 3 || screenshotCount > 4) {
  throw new Error(`expected 3 or 4 screenshots, found ${screenshotCount}`);
}
if (!existsSync(join(out, 'game', 'index.html'))) {
  throw new Error('game/index.html missing from output');
}
console.log(
  `lantern-keeper: ${gameFiles} game files, ${screenshotCount} screenshots, `
  + `dossier ${dossierBytes} bytes -> ${out}`,
);
