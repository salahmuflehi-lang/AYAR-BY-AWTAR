# AYAR BY AWTAR · أيار · Al Safa 119: 3D walkthrough

An eye-level walk through the whole building, in the browser: street, entrance lobby, lifts and stairs,
four floors of six flats, two roof villas with terraces, and the roof.

**View it online:** https://salahmuflehi-lang.github.io/AYAR-BY-AWTAR/

**Or offline:** open `dist/al-safa-119.html` in Chrome or Edge. It is one self-contained file and works offline.

| Do | How |
|---|---|
| Look around | drag |
| Walk | W A S D or arrow keys, or click the floor; hold Shift to go faster |
| Phone or tablet | left thumb walks, right thumb looks |
| Jump to a flat, villa or the roof | **Places** |
| Change lens | **10 mm**, **16 mm** or **50 mm** (keys 1, 2, 3); full-frame angles |
| Show sample furniture | **Furnish** |
| Use the lift | stand in front of it and choose a floor |

## Changing it

```
npm install
node build/server.js          # local preview on port 5119
node build/chk.js             # checks the geometry
bash build/final.sh           # recalculates the light and writes dist/
```

`src/plan.json` holds the walls, doors and windows read from the architect's drawings; `src/interior.js`,
`src/exterior.js` and `src/furn.js` build the rooms, facade and furniture; `src/mats.js` holds the finishes;
`src/bake.js` calculates the light; `src/app.js` is the viewer. Any change to shapes needs the light recalculated.
