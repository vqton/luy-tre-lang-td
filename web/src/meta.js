import BUILDINGS from './data/buildings.json';

const META_KEY = 'luy_tre_lang_meta_v3';

export function loadMeta() {
  let raw = {};
  try {
    raw = JSON.parse(localStorage.getItem(META_KEY) || '{}');
  } catch {
    raw = {};
  }
  const meta = {
    version: 3,
    lang: raw.lang || 'vi',
    wins: raw.wins || 0,
    stars: raw.stars || {},
    resources: {
      rice: raw.resources?.rice ?? 100,
      bamboo: raw.resources?.bamboo ?? 40,
      wood: raw.resources?.wood ?? 40,
    },
    buildings: {
      granary: raw.buildings?.granary ?? 1,
      bamboo_mill: raw.buildings?.bamboo_mill ?? 1,
      forge: raw.buildings?.forge ?? 1,
    },
    upgrades: {
      hp: raw.upgrades?.hp ?? 0,
      dmg: raw.upgrades?.dmg ?? 0,
      cooldown: raw.upgrades?.cooldown ?? 0,
    },
    hero: raw.hero || 'tran_hung_dao',
    analyticsOptIn: raw.analyticsOptIn ?? false,
    stats: raw.stats || { played: 0, wins: 0, losses: 0 },
    lastTick: raw.lastTick || Date.now(),
  };

  // Offline production (capped at 8 hours)
  const hours = Math.min(8, Math.max(0, (Date.now() - meta.lastTick) / 3600000));
  for (const [key, b] of Object.entries(BUILDINGS)) {
    const lvl = meta.buildings[key] || 0;
    meta.resources[b.resource] += Math.floor(hours * b.ratePerHour * lvl);
  }
  meta.lastTick = Date.now();
  saveMeta(meta);
  return meta;
}

export function saveMeta(meta) {
  meta.lastTick = Date.now();
  localStorage.setItem(META_KEY, JSON.stringify(meta));
}
