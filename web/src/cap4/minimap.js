import * as THREE from 'three';

export class Minimap {
  constructor(width = 160, height = 96) {
    this.target = new THREE.WebGLRenderTarget(width, height);
    this.camera = new THREE.OrthographicCamera(-5.5, 5.5, 3.5, -3.5, 0.1, 50);
    this.camera.position.set(0, 15, 0);
    this.camera.lookAt(0, 0, 0);
  }

  render(renderer, scene) {
    const prev = renderer.getRenderTarget();
    renderer.setRenderTarget(this.target);
    renderer.render(scene, this.camera);
    renderer.setRenderTarget(prev);
  }
}
