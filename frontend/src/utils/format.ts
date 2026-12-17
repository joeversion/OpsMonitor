export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return String(bytes);
  if (bytes < 1024) return `${bytes} B`;
  const units = ['KB', 'MB', 'GB', 'TB'];
  let value = bytes;
  let unitIndex = -1;
  do {
    value /= 1024;
    unitIndex++;
  } while (value >= 1024 && unitIndex < units.length - 1);
  return `${value.toFixed(1)} ${units[unitIndex]}`;
}

export function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return String(seconds);
  if (seconds < 60) {
    const sec = Math.round(seconds);
    return `${sec} sec`;
  }
  if (seconds < 3600) {
    const min = seconds / 60;
    return `${min.toFixed(min < 10 ? 1 : 0)} min`;
  }
  if (seconds < 86400) {
    const hour = seconds / 3600;
    return `${hour.toFixed(hour < 10 ? 1 : 0)} hour`;
  }
  const totalHours = Math.round(seconds / 3600);
  const days = Math.floor(totalHours / 24);
  const remainingHours = totalHours % 24;
  return remainingHours > 0 ? `${days}d ${remainingHours}h` : `${days}d`;
}

export function formatUnixTime(timestamp: number): string {
  if (!Number.isFinite(timestamp) || timestamp <= 0) return String(timestamp);
  return new Date(timestamp * 1000).toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false
  });
}
