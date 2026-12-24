// Saffron Vale hand-in: copies game/ and screenshots/ into the output
// directory and writes dossier.json with the kit's buildDossier, byte for
// byte as the gate rebuilds it. The output directory itself is never
// removed (the grader mounts it); only its contents are cleared.
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoDir = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Caps for best-open-world-game-20261224-0000 (kit dossier limits).
const CAPS = {
  text_max_bytes: 163_840,
  screenshots: { max: 4, max_bytes: 262_144 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
};

function clearContents(dir: string): void {
  mkdirSync(dir, { recursive: true });
  for (const entry of readdirSync(dir)) {
    rmSync(join(dir, entry), { recursive: true, force: true });
  }
}

function copyTree(name: string): void {
  const from = join(repoDir, name);
  if (!existsSync(from)) throw new Error(`missing ${name}/ in repository`);
  cpSync(from, join(outDir, name), { recursive: true });
}

clearContents(outDir);
copyTree('game');
copyTree('screenshots');
const dossier = buildDossier(repoDir, CAPS);
writeFileSync(join(outDir, 'dossier.json'), dossier);
console.log(`saffron-vale: wrote game/, screenshots/ and dossier.json (${dossier.length} bytes) to ${outDir}`);
