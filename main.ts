// The Lantern Keeper: the program that hands the game in (Node 22,
// standard library only). It copies this repository's game/ and
// screenshots/ beside this file into /output (or MAKEFUN_OUTPUT_DIR
// when that is set) and writes /output/dossier.json with the vendored
// make.fun library, so the judge reads exactly what the game holds.
// Run it twice and the two outputs are byte for byte identical.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The caps the gate enforces: game/ under 993 entries and 48 MiB,
// screenshots at most 4 files of 256 KiB each, dossier text 160 KiB.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function fail(message: string): never {
  console.error(`main.ts: ${message}`);
  process.exit(1);
}

// Copy the entry in. cpSync with force would keep stale files from an
// earlier run, so the caller starts from a clean output directory.
mkdirSync(out, { recursive: true });
if (!existsSync(join(here, 'game'))) fail('game/ is missing beside main.ts');
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  console.error(refusalHints(out));
  process.exitCode = 1;
}

console.log(`main.ts: wrote ${out}/dossier.json from game/ and screenshots/`);

// A short, human-readable hint list when buildDossier refuses, so a local
// run shows what is over a cap instead of only the first refusal.
function refusalHints(dir: string): string {
  const hints: string[] = [];
  const countEntries = (root: string): { files: number; bytes: number } => {
    let files = 0;
    let bytes = 0;
    const walk = (path: string) => {
      for (const entry of readdirSync(path, { withFileTypes: true })) {
        const p = join(path, entry.name);
        if (entry.isDirectory()) walk(p);
        else if (entry.isFile()) {
          files += 1;
          bytes += statSync(p).size;
        }
      }
    };
    if (existsSync(root)) walk(root);
    return { files, bytes };
  };
  const game = countEntries(join(dir, 'game'));
  if (game.files > caps.game_max_files) hints.push(`game/ holds ${game.files} files (max ${caps.game_max_files})`);
  if (game.bytes > caps.game_max_bytes) hints.push(`game/ is ${game.bytes} bytes (max ${caps.game_max_bytes})`);
  const shotsDir = join(dir, 'screenshots');
  if (existsSync(shotsDir)) {
    const shots = readdirSync(shotsDir).filter((n) => !n.startsWith('.'));
    if (shots.length > 4) hints.push(`screenshots/ holds ${shots.length} files (max 4)`);
    for (const name of shots) {
      const size = statSync(join(shotsDir, name)).size;
      if (size > 262144) hints.push(`screenshots/${name} is ${size} bytes (max 262144)`);
    }
  } else {
    hints.push('screenshots/ is missing');
  }
  return hints.length > 0 ? hints.map((h) => `  ${h}`).join('\n') : '  (see the buildDossier message above)';
}
