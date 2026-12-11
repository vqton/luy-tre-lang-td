import * as THREE from 'three';

export class GpuCrowd {
  constructor(scene, capacity = 512) {
    this.capacity = capacity;
    this.dummy = new THREE.Object3D();
    const geo = new THREE.BoxGeometry(0.4, 0.6, 0.4);
    const mat = new THREE.MeshBasicMaterial({ color: 0xe74c3c });
    this.mesh = new THREE.InstancedMesh(geo, mat, capacity);
    this.mesh.frustumCulled = false;
    this.mesh.count = 0;
    scene.add(this.mesh);
  }

  sync(ecs) {
    let n = 0;
    for (let i = 0; i < ecs.count && n < this.capacity; i++) {
      if (!ecs.active[i]) continue;
      this.dummy.position.set(ecs.x[i], 0.35, ecs.z[i]);
      this.dummy.updateMatrix();
      this.mesh.setMatrixAt(n++, this.dummy.matrix);
    }
    this.mesh.count = n;
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
