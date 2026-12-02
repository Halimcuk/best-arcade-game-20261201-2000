// NOVA SALVAGE — main.ts
// The entry program (Node 22, standard library only). It hands the game in:
// copies this repository's game/ and screenshots/ into the output directory
// and writes /output/dossier.json with the kit's buildDossier library, so the
// judge can read the game. It is deterministic — two runs write the same
// bytes — and exits 0 on success, 1 when the dossier is refused.
//
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// The output directory itself is never removed (the grader mounts it, so
// removing it fails with EBUSY); it is created when missing and its entries
// are removed one by one before the fresh copy goes in. main.ts therefore
// never calls rm on `out` itself, only on the entries inside it.

import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The gate's own caps: game/ and screenshots/ must fit inside them, and the
// dossier text is capped at 160 KiB.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function clearOutputDir(dir: string): void {
  mkdirSync(dir, { recursive: true });
  for (const entry of readdirSync(dir)) {
    rmSync(join(dir, entry), { recursive: true, force: true });
  }
}

function main(): number {
  clearOutputDir(out);
  cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
  if (existsSync(join(here, 'screenshots'))) {
    cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
  } else {
    mkdirSync(join(out, 'screenshots'), { recursive: true });
  }
  try {
    writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  } catch (err) {
    if (err instanceof DossierError) {
      console.error(`main.ts: no dossier.json written: ${err.message}`);
      return 1;
    }
    throw err;
  }
  const shots = readdirSync(join(out, 'screenshots')).filter((n) => !n.startsWith('.'));
  console.log(`NOVA SALVAGE handed in: game/ + ${shots.length} screenshot(s) + dossier.json -> ${out}`);
  return 0;
}

process.exitCode = main();
