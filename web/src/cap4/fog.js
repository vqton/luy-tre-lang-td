import * as THREE from 'three';

export class FogOfWar {
  constructor(scene, cols = 9, rows = 5) {
    this.cols = cols;
    this.rows = rows;
    this.data = new Uint8Array(cols * rows * 4).fill(255);
    this.texture = new THREE.DataTexture(this.data, cols, rows, THREE.RGBAFormat);
    this.texture.needsUpdate = true;

    const mat = new THREE.ShaderMaterial({
      uniforms: { uFog: { value: this.texture } },
      vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `uniform sampler2D uFog; varying vec2 vUv; void main() { float v = texture2D(uFog, vUv).r; gl_FragColor = vec4(0.0, 0.0, 0.0, (1.0 - v) * 0.75); }`,
      transparent: true,
      depthWrite: false,
    });
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(cols, rows), mat);
    this.mesh.rotation.x = -Math.PI / 2;
    this.mesh.position.y = 0.8;
    scene.add(this.mesh);
  }

  reveal(col, row, radius = 1) {
    for (let r = Math.max(0, row - radius); r <= Math.min(this.rows - 1, row + radius); r++) {
      for (let c = Math.max(0, col - radius); c <= Math.min(this.cols - 1, col + radius); c++) {
        const idx = (r * this.cols + c) * 4;
        this.data[idx] = 255;
      }
    }
    this.texture.needsUpdate = true;
  }
}
