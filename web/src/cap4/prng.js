export function createPrng(seed = 12345) {
  let s = seed >>> 0;
  return function next() {
    s += 0x6d2b79f5;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class ReplayLog {
  constructor(seed = 12345) {
    this.seed = seed;
    this.events = [];
  }

  record(tick, action, payload) {
    this.events.push({ tick, action, payload });
  }

  exportJson() {
    return JSON.stringify({ seed: this.seed, events: this.events });
  }
}
