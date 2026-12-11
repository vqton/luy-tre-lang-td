import { readFileSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

const dir = dirname(fileURLToPath(import.meta.url));
const units = JSON.parse(readFileSync(join(dir, '../src/data/units.json'), 'utf8'));
const enemiesData = JSON.parse(readFileSync(join(dir, '../src/data/enemies.json'), 'utf8'));
const levels = JSON.parse(readFileSync(join(dir, '../src/data/levels.json'), 'utf8'));

function simulateGame(level) {
  let rice = 100;
  let riceTimer = 0;
  const defenders = [];
  const enemies = [];
  const allSpawns = level.waves.flatMap((w) => w.spawns);
  let spawnIdx = 0;
  let spawnTimer = 0;
  const dt = 0.25;

  for (let t = 0; t < 180; t += dt) {
    riceTimer += dt;
    if (riceTimer >= 5.0) {
      riceTimer -= 5.0;
      rice += 25;
    }
    if (rice >= units.archer.cost && defenders.length < 15) {
      rice -= units.archer.cost;
      defenders.push({ row: defenders.length % 5, col: Math.floor(defenders.length / 5), hp: 3, timer: 0 });
    }
    if (spawnIdx < allSpawns.length) {
      spawnTimer += dt;
      if (spawnTimer >= 2.2) {
        spawnTimer = 0;
        const spec = enemiesData[allSpawns[spawnIdx++]];
        enemies.push({ row: Math.floor(Math.random() * 5), x: 9, hp: spec.hp, speed: spec.speed, dmg: spec.dmg });
      }
    } else if (enemies.length === 0) {
      return true;
    }

    for (const d of defenders) {
      d.timer += dt;
      if (d.timer >= 1.4) {
        const target = enemies.find((e) => e.row === d.row && e.x > d.col);
        if (target) {
          d.timer = 0;
          target.hp -= 1;
        }
      }
    }
    for (let i = enemies.length - 1; i >= 0; i--) {
      const e = enemies[i];
      if (e.hp <= 0) { enemies.splice(i, 1); continue; }
      e.x -= e.speed * dt;
      if (e.x <= 0) return false;
    }
  }
  return enemies.length === 0;
}

for (const level of levels) {
  let wins = 0;
  const runs = 1000;
  for (let i = 0; i < runs; i++) if (simulateGame(level)) wins++;
  console.log(`${level.name}: ${((wins / runs) * 100).toFixed(1)}% win rate (${wins}/${runs})`);
}
