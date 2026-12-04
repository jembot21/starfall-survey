// Starfall Survey hand-in entry: this authored wrapper mirrors the static tree to the grader output.
import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const root=fileURLToPath(new URL('.',import.meta.url));
const output=process.env.MAKEFUN_OUTPUT_DIR||'/output';
// Keep the hand-in deterministic: the dossier is built from this exact source tree, never a temp bundle.
const handInDirs=['game','screenshots'];
mkdirSync(output,{recursive:true});
for(const dir of handInDirs) cpSync(join(root,dir),join(output,dir),{recursive:true});
const dossier=buildDossier(root,{text_max_bytes:163840});
writeFileSync(join(output,'dossier.json'),dossier);
console.log(`Starfall Survey packaged in ${output}`);
