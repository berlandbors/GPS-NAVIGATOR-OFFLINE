/**
 * Escape HTML special characters to prevent XSS
 */
export function escapeHtml(text) {
  if (!text) return '';
  const div = document.createElement('div');
  div.appendChild(document.createTextNode(String(text)));
  return div.innerHTML;
}

/**
 * Generate random operator ID
 */
export function generateOperatorId() {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  return 'OPERATOR_' + Array.from({ length: 5 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
}

/**
 * Format date to display string
 */
export function formatDate(timestamp) {
  return new Date(timestamp).toLocaleString();
}

/**
 * Format coordinates to display string
 */
export function formatCoords(lat, lng, precision = 6) {
  return `${lat.toFixed(precision)}, ${lng.toFixed(precision)}`;
}

/**
 * Format distance in meters/kilometers
 */
export function formatDistance(meters) {
  if (meters < 1000) return `${Math.round(meters)}m`;
  return `${(meters / 1000).toFixed(2)}km`;
}

/**
 * Calculate distance between two coordinates (Haversine formula)
 */
export function haversineDistance(lat1, lng1, lat2, lng2) {
  const R = 6371000; // Earth radius in meters
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

/**
 * Debounce function
 */
export function debounce(fn, delay) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
}

/**
 * Validate waypoint name
 */
export function validatePointName(name) {
  if (!name || !name.trim()) return { valid: false, error: 'Name cannot be empty' };
  if (name.trim().length > 100) return { valid: false, error: 'Name too long (max 100 chars)' };
  return { valid: true, name: name.trim() };
}

/**
 * Format accuracy with quality label
 */
export function formatAccuracy(accuracy) {
  if (!accuracy) return 'N/A';
  let quality;
  if (accuracy < 10) quality = 'EXCELLENT';
  else if (accuracy < 30) quality = 'GOOD';
  else if (accuracy < 100) quality = 'FAIR';
  else quality = 'POOR';
  return `${Math.round(accuracy)}m [${quality}]`;
}

/**
 * Format speed in km/h or m/s
 */
export function formatSpeed(speedMs) {
  if (!speedMs && speedMs !== 0) return 'N/A';
  const kmh = (speedMs * 3.6).toFixed(1);
  return `${kmh} km/h`;
}

/**
 * Format altitude
 */
export function formatAltitude(altitude) {
  if (!altitude && altitude !== 0) return 'N/A';
  return `${Math.round(altitude)}m`;
}

/**
 * Deep clone object
 */
export function deepClone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

/**
 * Check if online
 */
export function isOnline() {
  return navigator.onLine;
}

/**
 * Copy text to clipboard with fallback
 */
export async function copyToClipboard(text) {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
    // Fallback
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const success = document.execCommand('copy');
    document.body.removeChild(textarea);
    return success;
  } catch (e) {
    console.error('Clipboard error:', e);
    return false;
  }
}

/**
 * Download blob as file
 */
export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Geocode cache key from coordinates (grid ~10m)
 */
export function geocodeKey(lat, lng) {
  const precision = 4; // ~10m grid at equator
  return `${lat.toFixed(precision)}_${lng.toFixed(precision)}`;
}
