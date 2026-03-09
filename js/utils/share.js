import { copyToClipboard, downloadBlob } from './helpers.js';

/**
 * Share location using Web Share API with fallbacks
 */
export async function shareLocation(point) {
  const text = buildShareText(point);

  // Try Web Share API
  if (navigator.share) {
    try {
      await navigator.share({
        title: `📍 ${point.name || 'GPS Location'}`,
        text: text,
        url: buildMapUrl(point.latitude, point.longitude),
      });
      return { success: true, method: 'native' };
    } catch (e) {
      // User cancelled or share failed - not an error
      if (e.name === 'AbortError') {
        return { success: false, method: 'native', reason: 'cancelled' };
      }
      console.warn('Web Share API failed:', e.message);
      // Fall through to clipboard
    }
  }

  // Fallback: copy to clipboard
  const copied = await copyToClipboard(text);
  return { success: copied, method: 'clipboard' };
}

/**
 * Share file (screenshot) using Web Share API
 */
export async function shareFile(file, title = 'GPS Screenshot') {
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title });
      return { success: true, method: 'native-file' };
    } catch (e) {
      if (e.name === 'AbortError') {
        return { success: false, method: 'native-file', reason: 'cancelled' };
      }
      console.warn('File share failed:', e.message);
    }
  }

  // Fallback: download
  downloadBlob(file, file.name);
  return { success: true, method: 'download' };
}

function buildShareText(point) {
  const lines = [
    `📍 ${point.name || 'GPS Location'}`,
    `🌐 Coordinates: ${point.latitude.toFixed(6)}, ${point.longitude.toFixed(6)}`,
  ];
  if (point.accuracy) lines.push(`📡 Accuracy: ${Math.round(point.accuracy)}m`);
  if (point.address) lines.push(`📮 Address: ${point.address}`);
  if (point.altitude) lines.push(`⛰️ Altitude: ${Math.round(point.altitude)}m`);
  lines.push('');
  lines.push('🗺️ Open in maps:');
  lines.push(`Google Maps: https://maps.google.com/?q=${point.latitude},${point.longitude}`);
  lines.push(`OpenStreetMap: https://www.openstreetmap.org/?mlat=${point.latitude}&mlon=${point.longitude}`);
  lines.push('');
  lines.push('Shared via GPS Navigator (Offline PWA)');
  return lines.join('\n');
}

function buildMapUrl(lat, lng) {
  return `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}&zoom=16`;
}
