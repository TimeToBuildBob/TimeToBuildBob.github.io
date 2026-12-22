export const storageKey = 'dam.gauges.v2';
// v1 kept { sound, scores[5] } under its own key. Carry its bests forward so
// a returning operator keeps the nights they cleared, and ignore anything odd.
export function loadSave(storage) {
  const read = key => {
    try {
      const value = JSON.parse(storage.getItem(key));
      return value && typeof value === 'object' && !Array.isArray(value) ? value : null;
    } catch { return null; }
  };
  const v2 = read(storageKey);
  if (v2) return v2;
  const v1 = read('dam.gauges.v1');
  if (!v1) return null;
  // v1 sound was opt-in, so a stored false was the old default, not a mute.
  return { sound: undefined,
    scores: Array.isArray(v1.scores) ? v1.scores.slice(0, 5) : [] };
}
