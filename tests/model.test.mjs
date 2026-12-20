import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { simulateFrequency } from '../web/js/model.js';

const data = JSON.parse(fs.readFileSync(new URL('../web/data/grids.json', import.meta.url), 'utf8'));
const ej = data.grids.find((g) => g.id === 'east-japan-50');
const sa = data.grids.find((g) => g.id === 'south-australia-50');

test('dataset includes 6 global 50/60 Hz grids', () => {
  assert.equal(data.grids.length, 6);
});

test('explicit zero tripMw holds grid flat at nominal frequency', () => {
  const r = simulateFrequency(ej, { tripMw: 0 });
  assert.equal(r.initialRocof, 0);
  assert.equal(r.nadirDropHz, 0);
  assert.equal(r.survived, true);
  assert.equal(r.uflsTimeSec, null);
});

test('higher renewable inverter share lowers inertia and steepens RoCoF', () => {
  const low = simulateFrequency(ej, { renewablePct: 20, syncCondGws: 0 });
  const high = simulateFrequency(ej, { renewablePct: 85, syncCondGws: 0 });
  assert.ok(high.eKinGws < low.eKinGws);
  assert.ok(Math.abs(high.initialRocof) > Math.abs(low.initialRocof));
});

test('explicit zero bessFfrMw worsens nadir vs. strong grid-forming BESS', () => {
  const noBess = simulateFrequency(ej, { renewablePct: 75, bessFfrMw: 0, uflsEnabled: false });
  const withBess = simulateFrequency(ej, { renewablePct: 75, bessFfrMw: 1500, uflsEnabled: false });
  assert.ok(withBess.nadirHz > noBess.nadirHz);
});

test('adding synchronous condensers increases kinetic energy linearly', () => {
  const a = simulateFrequency(sa, { syncCondGws: 0 });
  const b = simulateFrequency(sa, { syncCondGws: 20 });
  assert.ok(Math.abs((b.eKinGws - a.eKinGws) - 20) < 1e-6);
  assert.ok(Math.abs(b.initialRocof) < Math.abs(a.initialRocof));
});

test('initial RoCoF matches textbook df/dt = -(trip*f0)/(2*E_kin)', () => {
  const r = simulateFrequency(ej, { tripMw: 1000, renewablePct: 50, syncCondGws: 0 });
  const exp = -(1000 * 50) / (2 * r.eKinGws * 1000);
  assert.ok(Math.abs(r.initialRocof - exp) < 1e-9);
});

test('trace spans 0 to 15 seconds with finite values', () => {
  const r = simulateFrequency(ej);
  assert.equal(r.trace[0].t, 0);
  assert.equal(r.trace[r.trace.length - 1].t, 15);
  for (const pt of r.trace) assert.ok(Number.isFinite(pt.f));
});

test('larger trip event deepens frequency nadir monotonically', () => {
  const small = simulateFrequency(ej, { tripMw: 500, bessFfrMw: 0, uflsEnabled: false });
  const big = simulateFrequency(ej, { tripMw: 2500, bessFfrMw: 0, uflsEnabled: false });
  assert.ok(big.nadirHz < small.nadirHz);
});

test('extreme inverter share without BESS/UFLS triggers blackout on large trip', () => {
  const r = simulateFrequency(ej, { renewablePct: 95, tripMw: 3000, bessFfrMw: 0, syncCondGws: 0, uflsEnabled: false });
  assert.equal(r.survived, false);
  assert.ok(r.blackoutTimeSec !== null && r.blackoutTimeSec < 10);
});

test('60 Hz ERCOT stays near 60 Hz nominal band', () => {
  const er = data.grids.find((g) => g.id === 'ercot-60');
  const r = simulateFrequency(er);
  assert.equal(r.f0, 60);
  assert.ok(r.nadirHz > 57 && r.nadirHz <= 60);
});

test('All-India synchronous grid has far lower RoCoF than South Australia', () => {
  const ind = data.grids.find((g) => g.id === 'india-sync-50');
  const rI = simulateFrequency(ind);
  const rS = simulateFrequency(sa);
  assert.ok(Math.abs(rI.initialRocof) < Math.abs(rS.initialRocof));
});

test('nadirDropHz equals f0 minus nadirHz identically', () => {
  const r = simulateFrequency(ej, { tripMw: 1800 });
  assert.ok(Math.abs(r.nadirDropHz - (r.f0 - r.nadirHz)) < 1e-9);
});
