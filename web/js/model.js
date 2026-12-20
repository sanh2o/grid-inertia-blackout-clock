// Pure ES module: Discrete swing-equation grid inertia & frequency collapse simulator

export function simulateFrequency(grid, params = {}) {
  const f0 = grid.f0_hz ?? 50;
  const loadMw = Math.max(500, params.loadMw ?? grid.load_mw);
  const tripMw = Math.max(0, params.tripMw ?? grid.trip_mw);
  const renewablePct = Math.max(0, Math.min(98, params.renewablePct ?? grid.renewable_pct));
  const bessFfrMw = Math.max(0, params.bessFfrMw ?? grid.bess_ffr_mw);
  const syncCondGws = Math.max(0, params.syncCondGws ?? grid.sync_cond_gws);
  const uflsEnabled = params.uflsEnabled ?? true;

  // Effective kinetic energy E_kin (GW*s): synchronous fleet + synchronous condensers
  const syncShare = Math.max(0.02, 1 - renewablePct / 100);
  const eKinGws = (loadMw / 1000) * syncShare * (grid.h_sync_sec ?? 4.5) + syncCondGws;
  const eKinMws = Math.max(100, eKinGws * 1000);

  // Initial RoCoF (Hz/s): df/dt = -(trip * f0) / (2 * E_kin)
  const initialRocof = (-(tripMw * f0) / (2 * eKinMws)) || 0;

  const ufls1Hz = grid.ufls_hz ?? (f0 - 0.8);
  const blackoutHz = grid.blackout_hz ?? (f0 - 2.5);
  const dt = 0.05;
  const totalSec = 15.0;
  const steps = Math.round(totalSec / dt);

  let f = f0;
  let nadirHz = f0;
  let nadirSec = 0;
  let uflsTimeSec = null;
  let blackoutTimeSec = null;
  let shedMw = 0;
  let govMw = 0;
  let bessActiveMw = 0;
  const trace = [];

  for (let i = 0; i <= steps; i++) {
    const t = i * dt;
    if (i % 5 === 0) trace.push({ t: +t.toFixed(2), f: +f.toFixed(4) });

    const df = f0 - f; // positive deficit
    // Fast Frequency Response (grid-forming BESS, ~0.25 s ramp)
    const bessTarget = df > 0.08 ? Math.min(bessFfrMw, tripMw * 0.95) : 0;
    bessActiveMw += (bessTarget - bessActiveMw) * Math.min(1, dt / 0.25);

    // Conventional synchronous governor primary reserve (~5% droop, 3.5 s lag)
    const govMaxMw = loadMw * syncShare * 0.075;
    const govTarget = Math.min(govMaxMw, Math.max(0, df * loadMw * syncShare * 0.06));
    govMw += (govTarget - govMw) * Math.min(1, dt / 3.5);

    // Load damping (~1.5% MW per Hz deficit)
    const dampingMw = loadMw * 0.015 * df;

    // UFLS two-stage automatic load shedding
    if (uflsEnabled && f <= ufls1Hz && shedMw < loadMw * 0.08) {
      if (uflsTimeSec === null) uflsTimeSec = t;
      shedMw = loadMw * 0.08;
    }
    if (uflsEnabled && f <= ufls1Hz - 0.5 && shedMw < loadMw * 0.16) {
      shedMw = loadMw * 0.16;
    }

    if (f <= blackoutHz && blackoutTimeSec === null) {
      blackoutTimeSec = t;
    }

    const netImbalanceMw = -tripMw + bessActiveMw + govMw + dampingMw + shedMw;
    const dfDt = (netImbalanceMw * f0) / (2 * eKinMws);
    f = Math.max(blackoutHz - 1.5, Math.min(f0 + 0.5, f + dfDt * dt));

    if (f < nadirHz) {
      nadirHz = f;
      nadirSec = t;
    }
  }

  return {
    id: grid.id,
    name: grid.name,
    f0,
    eKinGws,
    initialRocof,
    nadirHz,
    nadirDropHz: f0 - nadirHz,
    nadirSec,
    uflsHz: ufls1Hz,
    blackoutHz,
    uflsTimeSec,
    blackoutTimeSec,
    shedMw,
    bessFfrMw,
    syncCondGws,
    renewablePct,
    tripMw,
    survived: blackoutTimeSec === null,
    trace,
  };
}
