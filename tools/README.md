# Data generators

These scripts produced the files in `src/data/`. You only need them to regenerate the data.

- `emit.py` → `src/data/stars.ts` from d3-celestial `stars.6.json` (Hipparcos-based star catalog).
- `route.py` → `route.json`: shortest walking route on OpenStreetMap paths
  (Overpass export `trails.json`), from Cowell College to Pogonip Meadow.
- `buildmap.py` → `src/data/pogonipMap.ts`: route, paths, roads, buildings, meadows and streams
  (needs `trails.json`, `land.json` and `route.json` in the working directory).

Map data © OpenStreetMap contributors, ODbL.

```sh
python3 tools/route.py trails.json 36.99738,-122.05347 36.99360,-122.04091
python3 tools/buildmap.py src/data/pogonipMap.ts
python3 tools/emit.py <dir with stars.6.json and starnames.json> src/data/stars.ts
```
