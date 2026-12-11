export class EcsWorld {
  constructor(capacity = 1024) {
    this.capacity = capacity;
    this.count = 0;
    this.x = new Float32Array(capacity);
    this.z = new Float32Array(capacity);
    this.vx = new Float32Array(capacity);
    this.vz = new Float32Array(capacity);
    this.hp = new Float32Array(capacity);
    this.active = new Uint8Array(capacity);
  }

  spawn(x, z, hp = 3) {
    if (this.count >= this.capacity) return -1;
    const id = this.count++;
    this.x[id] = x;
    this.z[id] = z;
    this.vx[id] = 0;
    this.vz[id] = 0;
    this.hp[id] = hp;
    this.active[id] = 1;
    return id;
  }

  update(dt) {
    for (let i = 0; i < this.count; i++) {
      if (!this.active[i]) continue;
      this.x[i] += this.vx[i] * dt;
      this.z[i] += this.vz[i] * dt;
    }
  }
}
