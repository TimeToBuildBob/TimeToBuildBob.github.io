export function controlLayout(w, h) {
  const size = Math.min(132, w * 0.32, h * 0.36);
  return {
    stick: { x: 18, y: h - size - 18, size },
    pause: { x: w - 68, y: h - 126, size: 48 },
    restart: { x: w - 68, y: h - 66, size: 48 },
  };
}
