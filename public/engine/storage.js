// localStorage that never throws (private windows and blocked storage just forget).
export function createStorage(prefix) {
  const k = (key) => `${prefix}:${key}`;
  function get(key, fallback) {
    try {
      const raw = localStorage.getItem(k(key));
      return raw === null ? fallback : JSON.parse(raw);
    } catch {
      return fallback;
    }
  }
  function set(key, value) {
    try { localStorage.setItem(k(key), JSON.stringify(value)); } catch { /* ignore */ }
  }
  return {
    get,
    set,
    highScore: () => get('highScore', 0),
    // Saves the score if it beats the best; returns true on a new best.
    submitScore(score) {
      if (score <= get('highScore', 0)) return false;
      set('highScore', score);
      return true;
    },
  };
}
