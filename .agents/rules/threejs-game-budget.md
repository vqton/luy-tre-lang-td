---
trigger: always_on
---
# Three.js Game Rules (`web/`)

- **Performance Budget**: Keep `antialias: false`, `pixelRatio <= 1`, no shadows, and `<= 50` draw calls at `60 FPS`. Use `InstancedMesh` pools for repeated objects (tiles, bullets, pickups) and `Points` + `ShaderMaterial` for particles.
- **Startup Safety**: Never reference `const` variables before initialization (TDZ) in `src/main.js`, and verify `npm run build` passes after every edit.
- **Data & Balance**: Keep unit, enemy, level, and building stats in `src/data/*.json` and run `node scripts/sim.mjs` when changing balance.
