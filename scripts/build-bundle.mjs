import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');

const club = JSON.parse(await fs.readFile(path.join(root, 'data', 'club-data.json'), 'utf8'));
const fcf = JSON.parse(await fs.readFile(path.join(root, 'data', 'fcf-cache.json'), 'utf8'));
const standings = JSON.parse(await fs.readFile(path.join(root, 'data', 'fcf-standings.json'), 'utf8'));

const bundle =
  `window.INITIAL_CLUB_DATA = ${JSON.stringify(club)};\n` +
  `window.INITIAL_FCF_RESULTS = ${JSON.stringify(fcf)};\n` +
  `window.INITIAL_FCF_STANDINGS = ${JSON.stringify(standings)};\n`;

const outPath = path.join(root, 'public', 'js', 'data-bundle.js');
await fs.writeFile(outPath, bundle, 'utf8');
console.log(`data-bundle.js generat correctament (${bundle.length} bytes, ${Object.keys(standings.standings || {}).length} classificacions).`);
