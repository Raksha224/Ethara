export function clampNonNegativeMs(ms) {
  if (!Number.isFinite(ms)) return 0;
  return Math.max(0, Math.floor(ms));
}

export function formatHHMMSS(totalMs) {
  const totalSeconds = Math.floor(clampNonNegativeMs(totalMs) / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  const hh = String(hours).padStart(2, '0');
  const mm = String(minutes).padStart(2, '0');
  const ss = String(seconds).padStart(2, '0');
  return `${hh}:${mm}:${ss}`;
}

