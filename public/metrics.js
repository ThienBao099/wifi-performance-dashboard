// Mbps uses decimal megabits; MiB uses binary mebibytes.
export function calculateMbps(bytes, milliseconds) {
  return milliseconds > 0 ? (bytes * 8) / (milliseconds * 1000) : 0;
}

export function toMebibytes(bytes) {
  return bytes / (1024 * 1024);
}
