#!/usr/bin/env python3
"""Domain QA invariants for grid-inertia-blackout-clock."""
import json
from pathlib import Path

DATA = Path(__file__).resolve().parent.parent / "web" / "data" / "grids.json"


def main() -> None:
    d = json.loads(DATA.read_text(encoding="utf-8"))
    gs = d["grids"]
    assert len(gs) == 6
    for g in gs:
        assert g["f0_hz"] in (50.0, 60.0)
        assert g["load_mw"] > g["trip_mw"] > 0
        assert 0 < g["renewable_pct"] < 100
    print(f"OK: {len(gs)} global 50/60 Hz grid archetypes verified")


if __name__ == "__main__":
    main()
