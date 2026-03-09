/**
 * Marker manager for Leaflet map
 */
export class MarkerManager {
  constructor(map) {
    this.map = map;
    this.waypointMarkers = new Map(); // id -> marker
    this.currentPositionMarker = null;
    this.currentAccuracyCircle = null;
  }

  /**
   * Add or update current position marker with pulsing effect
   */
  setCurrentPosition(lat, lng, accuracy) {
    if (this.currentPositionMarker) {
      this.map.removeLayer(this.currentPositionMarker);
    }
    if (this.currentAccuracyCircle) {
      this.map.removeLayer(this.currentAccuracyCircle);
    }

    // Accuracy circle
    if (accuracy) {
      this.currentAccuracyCircle = L.circle([lat, lng], {
        radius: accuracy,
        color: '#00ffff',
        fillColor: '#00ffff',
        fillOpacity: 0.05,
        weight: 1,
        dashArray: '5,5',
      }).addTo(this.map);
    }

    // Current position marker with custom icon
    const icon = L.divIcon({
      html: `<div class="current-position-icon">
        <div class="position-dot"></div>
        <div class="position-pulse"></div>
      </div>`,
      className: '',
      iconSize: [30, 30],
      iconAnchor: [15, 15],
    });

    this.currentPositionMarker = L.marker([lat, lng], { icon })
      .addTo(this.map)
      .bindPopup(`
        <div class="terminal-popup">
          <strong>📡 CURRENT POSITION</strong><br>
          Lat: ${lat.toFixed(6)}<br>
          Lng: ${lng.toFixed(6)}<br>
          Accuracy: ±${Math.round(accuracy || 0)}m
        </div>
      `);
  }

  /**
   * Add a waypoint marker
   */
  addWaypointMarker(point) {
    const icon = L.divIcon({
      html: `<div class="waypoint-icon">📍</div>`,
      className: '',
      iconSize: [24, 24],
      iconAnchor: [12, 24],
    });

    const marker = L.marker([point.latitude, point.longitude], { icon })
      .addTo(this.map)
      .bindPopup(this._buildWaypointPopup(point));

    this.waypointMarkers.set(point.id, marker);
    return marker;
  }

  /**
   * Remove a waypoint marker
   */
  removeWaypointMarker(id) {
    const marker = this.waypointMarkers.get(id);
    if (marker) {
      this.map.removeLayer(marker);
      this.waypointMarkers.delete(id);
    }
  }

  /**
   * Clear all waypoint markers
   */
  clearWaypointMarkers() {
    this.waypointMarkers.forEach((marker) => this.map.removeLayer(marker));
    this.waypointMarkers.clear();
  }

  /**
   * Load markers for all saved points
   */
  loadWaypointMarkers(points) {
    this.clearWaypointMarkers();
    points.forEach((p) => this.addWaypointMarker(p));
  }

  _buildWaypointPopup(point) {
    const time = point.timestamp ? new Date(point.timestamp).toLocaleString() : 'N/A';
    const acc = point.accuracy ? `±${Math.round(point.accuracy)}m` : 'N/A';
    const addr = point.address || '';
    const name = point.name || 'Waypoint';

    return `<div class="terminal-popup">
      <strong>📍 ${name}</strong><br>
      <small>${time}</small><br>
      Lat: ${point.latitude.toFixed(6)}<br>
      Lng: ${point.longitude.toFixed(6)}<br>
      Accuracy: ${acc}<br>
      ${addr ? `📮 ${addr}<br>` : ''}
      <a href="https://maps.google.com/?q=${point.latitude},${point.longitude}" target="_blank" rel="noopener">Google Maps</a> |
      <a href="https://www.openstreetmap.org/?mlat=${point.latitude}&mlon=${point.longitude}&zoom=16" target="_blank" rel="noopener">OSM</a>
    </div>`;
  }
}
