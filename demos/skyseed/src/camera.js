// Clip the camera-to-glider segment to a mesh's world bounds. Leave a
// little room around the sightline for the fuselage and camera near plane.
export function occludes(camera, glider, box) {
  let enter = 0, exit = 1;
  for (const axis of ["x", "y", "z"]) {
    const delta = glider[axis] - camera[axis];
    const lo = box.min[axis] - 1 - camera[axis];
    const hi = box.max[axis] + 1 - camera[axis];
    if (delta === 0) {
      if (lo > 0 || hi < 0) return false;
      continue;
    }
    const a = lo / delta, b = hi / delta;
    enter = Math.max(enter, Math.min(a, b));
    exit = Math.min(exit, Math.max(a, b));
    if (enter > exit) return false;
  }
  return true;
}
