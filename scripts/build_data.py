#!/usr/bin/env python3
"""Build offline data for grid-inertia-blackout-clock anchored to GridAtlas."""
from __future__ import annotations

import json
import re
from pathlib import Path

ENGINE_TS = Path.home() / "projects" / "GridAtlas" / "main" / "src" / "sim" / "frequencyBlackoutEngine.ts"
OUT_PATH = Path(__file__).resolve().parent.parent / "web" / "data" / "grids.json"


def main() -> None:
    ts_txt = ENGINE_TS.read_text(encoding="utf-8") if ENGINE_TS.is_file() else ""
    preset_count = len(re.findall(r"id:\s*'", ts_txt))

    grids = [
        {
            "id": "east-japan-50",
            "name": "East Japan 50 Hz (High Solar)",
            "region": "Japan (TEPCO / Tohoku)",
            "f0_hz": 50.0,
            "load_mw": 45000,
            "trip_mw": 2200,
            "renewable_pct": 68,
            "h_sync_sec": 4.2,
            "bess_ffr_mw": 600,
            "sync_cond_gws": 12,
            "ufls_hz": 49.2,
            "blackout_hz": 47.5,
            "note": "Islanded 50 Hz zone linked to 60 Hz West Japan only via limited HVDC frequency converters; high midday solar shrinks synchronous inertia.",
        },
        {
            "id": "west-japan-60",
            "name": "West Japan 60 Hz",
            "region": "Japan (KEPCO / Chubu)",
            "f0_hz": 60.0,
            "load_mw": 62000,
            "trip_mw": 2400,
            "renewable_pct": 45,
            "h_sync_sec": 4.8,
            "bess_ffr_mw": 500,
            "sync_cond_gws": 8,
            "ufls_hz": 59.0,
            "blackout_hz": 57.0,
            "note": "Larger synchronous rotating mass cushions midday solar ramps better than East Japan 50 Hz.",
        },
        {
            "id": "ireland-50",
            "name": "Ireland / EirGrid 50 Hz",
            "region": "Ireland (All-Island)",
            "f0_hz": 50.0,
            "load_mw": 6200,
            "trip_mw": 500,
            "renewable_pct": 75,
            "h_sync_sec": 4.5,
            "bess_ffr_mw": 450,
            "sync_cond_gws": 5,
            "ufls_hz": 49.0,
            "blackout_hz": 47.5,
            "note": "Pioneer SNSP (System Non-Synchronous Penetration) wind grid operating near 75% inverter share with fast DS3 battery reserves.",
        },
        {
            "id": "south-australia-50",
            "name": "South Australia 50 Hz (Islanded)",
            "region": "Australia (NEM-SA)",
            "f0_hz": 50.0,
            "load_mw": 2400,
            "trip_mw": 350,
            "renewable_pct": 85,
            "h_sync_sec": 3.8,
            "bess_ffr_mw": 300,
            "sync_cond_gws": 16,
            "ufls_hz": 49.0,
            "blackout_hz": 47.0,
            "note": "Deployed four synchronous condensers plus grid-scale batteries after its 2016 blackout to hold RoCoF under 3 Hz/s.",
        },
        {
            "id": "ercot-60",
            "name": "Texas ERCOT 60 Hz",
            "region": "USA (Texas)",
            "f0_hz": 60.0,
            "load_mw": 74000,
            "trip_mw": 2800,
            "renewable_pct": 58,
            "h_sync_sec": 4.4,
            "bess_ffr_mw": 1400,
            "sync_cond_gws": 6,
            "ufls_hz": 59.3,
            "blackout_hz": 57.5,
            "note": "Isolated interconnection where fast battery responsive reserve (FFR) arrests frequency drops within 0.5 seconds.",
        },
        {
            "id": "india-sync-50",
            "name": "All-India Synchronous 50 Hz",
            "region": "India (One Nation One Grid)",
            "f0_hz": 50.0,
            "load_mw": 215000,
            "trip_mw": 3200,
            "renewable_pct": 48,
            "h_sync_sec": 4.6,
            "bess_ffr_mw": 800,
            "sync_cond_gws": 10,
            "ufls_hz": 49.2,
            "blackout_hz": 47.5,
            "note": "Massive thermal-hydro rotational mass keeps RoCoF gentle today—but rising midday solar pushes future contingency damping toward BESS FFR.",
        },
    ]

    payload = {
        "source": "GridAtlas frequencyBlackoutEngine.ts swing-equation parameters + public island/regional grid benchmarks",
        "gridatlas_presets_detected": preset_count,
        "grids": grids,
    }
    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    OUT_PATH.write_text(json.dumps(payload, indent=2, sort_keys=True) + "\n", encoding="utf-8")
    print(f"Wrote {len(grids)} grid archetypes (GridAtlas engine presets detected: {preset_count}) -> {OUT_PATH}")


if __name__ == "__main__":
    main()
