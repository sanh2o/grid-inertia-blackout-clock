# The 50 Hz Blackout Clock: Grid Inertia & Frequency Collapse

Discrete 15-second swing-equation simulator comparing **six 50/60 Hz island and regional grids** across renewable inverter share, RoCoF, frequency nadir, UFLS relays, synchronous condensers, and grid-forming BESS FFR.

**Live app:** https://sanh2o.github.io/grid-inertia-blackout-clock/

## Run Locally
```bash
python3 scripts/build_data.py
node --test tests/model.test.mjs
node scripts/results.mjs
python3 scripts/qa_domain.py
```

## License
MIT (see `LICENSE`).
