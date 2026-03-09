import { escapeHtml, downloadBlob } from './helpers.js';

/**
 * Export waypoints and trajectory as GPX format
 */
export function exportGPX(points, filename = 'waypoints.gpx') {
  const gpxContent = buildGPX(points);
  const blob = new Blob([gpxContent], { type: 'application/gpx+xml' });
  downloadFile(blob, filename);
  return gpxContent;
}

/**
 * Export waypoints as JSON
 */
export function exportJSON(points, filename = 'waypoints.json') {
  const json = JSON.stringify(points, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  downloadFile(blob, filename);
  return json;
}

/**
 * Export trajectory track as GPX
 */
export function exportTrajectoryGPX(trajectoryPoints, filename = 'trajectory.gpx') {
  const gpxContent = buildTrajectoryGPX(trajectoryPoints);
  const blob = new Blob([gpxContent], { type: 'application/gpx+xml' });
  downloadFile(blob, filename);
  return gpxContent;
}

/**
 * Export AI model as JSON
 */
export function exportAIModel(modelData, filename = 'gps-ai-model.json') {
  const json = JSON.stringify(modelData, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  downloadFile(blob, filename);
  return json;
}

/**
 * Import GPX file
 */
export async function importGPX(file) {
  return new Promise((resolve, reject) => {
    if (!file || !file.name.toLowerCase().endsWith('.gpx')) {
      reject(new Error('Invalid file format. Expected .gpx'));
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const points = parseGPX(e.target.result);
        resolve(points);
      } catch (err) {
        reject(new Error(`GPX parse error: ${err.message}`));
      }
    };
    reader.onerror = () => reject(new Error('File read error'));
    reader.readAsText(file);
  });
}

/**
 * Import AI model JSON
 */
export async function importAIModel(file) {
  return new Promise((resolve, reject) => {
    if (!file || !file.name.toLowerCase().endsWith('.json')) {
      reject(new Error('Invalid file format. Expected .json'));
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = JSON.parse(e.target.result);
        resolve(data);
      } catch (err) {
        reject(new Error(`JSON parse error: ${err.message}`));
      }
    };
    reader.onerror = () => reject(new Error('File read error'));
    reader.readAsText(file);
  });
}

function buildGPX(points) {
  const wpts = points
    .map((p) => {
      const time = p.timestamp ? new Date(p.timestamp).toISOString() : new Date().toISOString();
      const ele = p.altitude ? `<ele>${p.altitude}</ele>` : '';
      const desc = escapeHtml(p.address || '');
      const name = escapeHtml(p.name || 'Waypoint');
      return `  <wpt lat="${p.latitude}" lon="${p.longitude}">
    ${ele}
    <time>${time}</time>
    <name>${name}</name>
    <desc>Accuracy: ${p.accuracy || 'N/A'}m | ${desc}</desc>
  </wpt>`;
    })
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1" creator="GPS Navigator v3.0"
  xmlns="http://www.topografix.com/GPX/1/1"
  xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
  xsi:schemaLocation="http://www.topografix.com/GPX/1/1 http://www.topografix.com/GPX/1/1/gpx.xsd">
  <metadata>
    <name>GPS Navigator Export</name>
    <time>${new Date().toISOString()}</time>
  </metadata>
${wpts}
</gpx>`;
}

function buildTrajectoryGPX(points) {
  if (!points || !points.length) return buildGPX([]);

  const trkpts = points
    .map((p) => {
      const time = p.timestamp ? new Date(p.timestamp).toISOString() : new Date().toISOString();
      const ele = p.altitude ? `<ele>${p.altitude}</ele>` : '';
      return `      <trkpt lat="${p.latitude}" lon="${p.longitude}">
        ${ele}
        <time>${time}</time>
        <extensions><speed>${p.speed || 0}</speed><accuracy>${p.accuracy || 0}</accuracy></extensions>
      </trkpt>`;
    })
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1" creator="GPS Navigator v3.0"
  xmlns="http://www.topografix.com/GPX/1/1">
  <trk>
    <name>GPS Track ${new Date().toLocaleDateString()}</name>
    <trkseg>
${trkpts}
    </trkseg>
  </trk>
</gpx>`;
}

function parseGPX(content) {
  const parser = new DOMParser();
  const doc = parser.parseFromString(content, 'application/xml');

  if (doc.querySelector('parsererror')) {
    throw new Error('Invalid XML format');
  }

  const points = [];

  // Parse waypoints
  doc.querySelectorAll('wpt').forEach((wpt) => {
    const lat = parseFloat(wpt.getAttribute('lat'));
    const lng = parseFloat(wpt.getAttribute('lon'));
    if (isNaN(lat) || isNaN(lng)) return;

    const name = wpt.querySelector('name')?.textContent || 'Imported';
    const time = wpt.querySelector('time')?.textContent;
    const ele = wpt.querySelector('ele')?.textContent;
    const desc = wpt.querySelector('desc')?.textContent || '';

    points.push({
      name,
      latitude: lat,
      longitude: lng,
      altitude: ele ? parseFloat(ele) : null,
      timestamp: time ? new Date(time).getTime() : Date.now(),
      address: desc,
      imported: true,
    });
  });

  return points;
}

function downloadFile(blob, filename) {
  downloadBlob(blob, filename);
}
