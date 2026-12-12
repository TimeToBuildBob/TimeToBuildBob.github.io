export function heightCue(carrying, delta) {
  if (carrying && Math.abs(delta) <= 3) return "  level";
  const metres = Math.abs(Math.round(delta));
  if (!carrying && metres <= 9) return "";
  return "  " + (delta > 0 ? "↑" : "↓") + metres + "m";
}
