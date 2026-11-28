// TagCheck's entry program: copies the site (app/) and its screenshots
// (screenshots/) from this repository into the output directory, then
// writes the dossier the judges read, using the kit's own library so the
// bytes match what the scorer builds from the same files.
//
// The copy is written out by hand here rather than delegated to a
// recursive-copy helper, for two reasons: the modes of the source files
// must not travel into the output (a read-only source tree still has to
// copy cleanly), and re-running over a previous output must succeed and
// produce the same bytes. Nothing is ever deleted or renamed, and the
// output directory itself is never touched — only the files and folders
// inside it are written.

import { chmodSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-frontend.ts';

const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  app_max_files: 993,
  app_max_bytes: 16777216,
  app_path_max_bytes: 1000,
};

const root = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Write bytes to a file inside the output, creating or overwriting it. A
// previous run may have left the file read-only; in that case restore its
// write bit and try once more. Modes are normalised afterwards so the
// output tree looks the same whoever the source tree belonged to.
function writeOut(path: string, data: Uint8Array): void {
  try {
    writeFileSync(path, data);
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code !== 'EACCES') throw err;
    chmodSync(path, 0o644);
    writeFileSync(path, data);
  }
  chmodSync(path, 0o644);
}

function copyTree(from: string, to: string): void {
  mkdirSync(to, { recursive: true });
  chmodSync(to, 0o755);
  const entries = readdirSync(from, { withFileTypes: true }).sort((a, b) =>
    a.name < b.name ? -1 : a.name > b.name ? 1 : 0,
  );
  for (const entry of entries) {
    const src = join(from, entry.name);
    const dst = join(to, entry.name);
    if (entry.isDirectory()) {
      copyTree(src, dst);
    } else if (entry.isFile()) {
      writeOut(dst, readFileSync(src));
    } else {
      throw new Error(`refusing to copy a special file: ${src}`);
    }
  }
}

function main(): void {
  const appSrc = join(root, 'app');
  const shotsSrc = join(root, 'screenshots');
  if (!statSync(appSrc).isDirectory() || !statSync(shotsSrc).isDirectory()) {
    throw new Error('app/ and screenshots/ must sit beside main.ts');
  }
  mkdirSync(outDir, { recursive: true });
  copyTree(appSrc, join(outDir, 'app'));
  copyTree(shotsSrc, join(outDir, 'screenshots'));
  const dossier = buildDossier(outDir, CAPS);
  writeOut(join(outDir, 'dossier.json'), dossier);
}

main();
