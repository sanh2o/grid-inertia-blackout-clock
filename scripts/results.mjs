import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { simulateFrequency } from '../web/js/model.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const data = JSON.parse(fs.readFileSync(path.join(root, 'web/data/grids.json'), 'utf8'));

const header = 'id,grid,f0_hz,load_mw,trip_mw,ren_pct,e_kin_gws,rocof_hz_s,nadir_hz,nadir_drop_hz,survived';
const lines = [header];
for (const g of data.grids) {
  const r = simulateFrequency(g);
  lines.push([
    g.id, `"${g.name}"`, g.f0_hz, g.load_mw, g.trip_mw, g.renewable_pct,
    r.eKinGws.toFixed(1), r.initialRocof.toFixed(3), r.nadirHz.toFixed(3),
    r.nadirDropHz.toFixed(3), r.survived,
  ].join(','));
}
fs.writeFileSync(path.join(root, 'results/results.csv'), lines.join('\n') + '\n', 'utf8');

const ej = simulateFrequency(data.grids.find((g) => g.id === 'east-japan-50'));
const md = [
  '# Results — The 50 Hz Blackout Clock: Grid Inertia & Frequency Collapse',
  '',
  `- Grids modeled: **${data.grids.length}** (50 Hz & 60 Hz island/regional interconnections)`,
  `- East Japan 50 Hz (68% inverter share, 2,200 MW trip): RoCoF = **${ej.initialRocof.toFixed(2)} Hz/s**, nadir = **${ej.nadirHz.toFixed(2)} Hz**`,
  '',
].join('\n');
fs.writeFileSync(path.join(root, 'results/RESULTS.md'), md, 'utf8');
console.log(`Wrote ${data.grids.length} grid rows to results/results.csv and results/RESULTS.md`);
