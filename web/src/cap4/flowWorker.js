self.onmessage = (e) => {
  const { cols, rows, walls, goalCol, goalRow } = e.data;
  const dist = new Int16Array(cols * rows).fill(-1);
  const queue = new Int32Array(cols * rows);
  let head = 0;
  let tail = 0;

  const goalIdx = goalRow * cols + goalCol;
  dist[goalIdx] = 0;
  queue[tail++] = goalIdx;

  const dirs = [1, -1, cols, -cols];
  while (head < tail) {
    const curr = queue[head++];
    const cx = curr % cols;
    const cy = Math.floor(curr / cols);
    for (const d of dirs) {
      const next = curr + d;
      if (next < 0 || next >= cols * rows) continue;
      const nx = next % cols;
      const ny = Math.floor(next / cols);
      if (Math.abs(nx - cx) + Math.abs(ny - cy) !== 1) continue;
      if (walls[next] || dist[next] !== -1) continue;
      dist[next] = dist[curr] + 1;
      queue[tail++] = next;
    }
  }

  const flow = new Float32Array(cols * rows * 2);
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const idx = y * cols + x;
      if (dist[idx] <= 0) continue;
      let bestD = dist[idx];
      let fx = 0;
      let fz = 0;
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx;
        const ny = y + dz;
        if (nx < 0 || nx >= cols || ny < 0 || ny >= rows) continue;
        const nIdx = ny * cols + nx;
        if (dist[nIdx] !== -1 && dist[nIdx] < bestD) {
          bestD = dist[nIdx];
          fx = dx;
          fz = dz;
        }
      }
      flow[idx * 2] = fx;
      flow[idx * 2 + 1] = fz;
    }
  }

  self.postMessage({ flow }, [flow.buffer]);
};
