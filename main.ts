// Lantern League: Dusk Derby — hand-in program (Node 22, standard library only).
// The game is the static site under game/: a complete canvas soccer match that plays
// offline in a desktop browser with keyboard and mouse. This program copies game/ and
// screenshots/ beside this file into /output and writes /output/dossier.json using the
// vendored make.fun library, unchanged, so the dossier matches the gate's rebuild.
//
// Play it locally:  node serve.ts   then open http://localhost:8080
// Hand it in locally:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const repoDir = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(outputDir, { recursive: true });
cpSync(join(repoDir, 'game'), join(outputDir, 'game'), { recursive: true });
mkdirSync(join(outputDir, 'screenshots'), { recursive: true });
if (existsSync(join(repoDir, 'screenshots'))) {
  cpSync(join(repoDir, 'screenshots'), join(outputDir, 'screenshots'), { recursive: true });
}

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  const dossier = buildDossier(outputDir, caps);
  writeFileSync(join(outputDir, 'dossier.json'), dossier);
  const shots = readdirSync(join(outputDir, 'screenshots')).filter((n) => !n.startsWith('.'));
  console.log(
    `Lantern League handed in: ${shots.length} screenshots (${shots.join(', ')}), ` +
      `dossier.json ${Buffer.byteLength(dossier).toLocaleString('en-US')} bytes.`,
  );
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  process.exitCode = 1;
}
