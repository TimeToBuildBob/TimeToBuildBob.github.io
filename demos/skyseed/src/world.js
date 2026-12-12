export function random(seed) {
  return () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}

// z increases toward the launch horizon. Each gate leads into its grove.
export function world(seed = 42) {
  const rand = random(seed);
  const sites = [
    [-43, 48, 53],
    [0, 210, 61],
    [421, 615, 55],
    [-209, 980, 49],
    [-655, 500, 44],
    [-506, -171, 39],
  ];
  sites.forEach((site, i) => {
    if (i > 1) {
      site[0] += rand() * 50 - 25;
      site[1] += rand() * 50 - 25;
    }
  });
  return sites.map(([x, z, y], i) => {
    const [px, pz] = sites[i - 1] || [x, z - 1];
    const angle = i === 1 ? 0 : Math.atan2(x - px, z - pz);
    const tree = {
      x: x + 32 * Math.sin(angle),
      z: z + 32 * Math.cos(angle),
      y,
    };
    return {
      x,
      z,
      y,
      angle,
      tree,
      alive: i === 0,
      growth: i ? 0 : 1,
      thermal: i
        ? { x: tree.x + 49 * Math.cos(angle), z: tree.z - 49 * Math.sin(angle) }
        : { x: 0, z: 53 },
    };
  });
}
