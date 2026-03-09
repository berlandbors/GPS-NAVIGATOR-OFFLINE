import { DB_STORES } from '../config.js';
import { db } from '../db.js';
import { haversineDistance } from '../utils/helpers.js';

/**
 * Trajectory tracker - records and visualizes GPS path
 */
export class TrajectoryTracker {
  constructor(mapManager) {
    this.mapManager = mapManager;
    this.sessionId = `session_${Date.now()}`;
    this.points = [];
    this.polyline = null;
    this.isRecording = false;
    this.totalDistance = 0;
    this.startTime = null;
  }

  /**
   * Start recording trajectory
   */
  startRecording() {
    this.sessionId = `session_${Date.now()}`;
    this.points = [];
    this.totalDistance = 0;
    this.startTime = Date.now();
    this.isRecording = true;

    const map = this.mapManager?.getMap();
    if (map) {
      this.polyline = L.polyline([], {
        color: '#00ffff',
        weight: 3,
        opacity: 0.8,
        smoothFactor: 1,
      }).addTo(map);
    }
  }

  /**
   * Stop recording
   */
  stopRecording() {
    this.isRecording = false;
  }

  /**
   * Add GPS position to trajectory
   */
  async addPoint(position, color = null) {
    if (!this.isRecording) return;

    const { latitude, longitude, accuracy, altitude, speed } = position.coords;

    const point = {
      latitude,
      longitude,
      accuracy: accuracy || null,
      altitude: altitude || null,
      speed: speed || null,
      timestamp: position.timestamp || Date.now(),
      sessionId: this.sessionId,
      color: color || this._getSpeedColor(speed),
    };

    // Calculate distance from previous point
    if (this.points.length > 0) {
      const prev = this.points[this.points.length - 1];
      const dist = haversineDistance(prev.latitude, prev.longitude, latitude, longitude);
      this.totalDistance += dist;
      point.distanceFromPrev = dist;
    }

    this.points.push(point);

    // Update polyline on map
    if (this.polyline) {
      this.polyline.addLatLng([latitude, longitude]);
    }

    // Save to DB
    try {
      await db.add(DB_STORES.TRAJECTORY, point);
    } catch (e) {
      console.warn('Failed to save trajectory point:', e);
    }

    return point;
  }

  /**
   * Load previous trajectory from DB
   */
  async loadSession(sessionId) {
    const points = await db.getByIndex(DB_STORES.TRAJECTORY, 'sessionId', sessionId);
    if (!points.length) return null;

    this.points = points.sort((a, b) => a.timestamp - b.timestamp);
    this._renderPolyline(this.points);
    return this.points;
  }

  /**
   * Get trajectory statistics
   */
  getStats() {
    if (!this.points.length) return null;

    const duration = this.startTime ? (Date.now() - this.startTime) / 1000 : 0;
    const avgSpeed = duration > 0 ? this.totalDistance / duration : 0;
    const altitudes = this.points.filter((p) => p.altitude != null).map((p) => p.altitude);
    const elevGain = this._calculateElevationGain(this.points);

    return {
      pointCount: this.points.length,
      totalDistance: this.totalDistance,
      duration,
      avgSpeed,
      elevationGain: elevGain,
      minAltitude: altitudes.length ? Math.min(...altitudes) : null,
      maxAltitude: altitudes.length ? Math.max(...altitudes) : null,
    };
  }

  /**
   * Clear trajectory from map and memory
   */
  clear() {
    if (this.polyline && this.mapManager?.getMap()) {
      this.mapManager.getMap().removeLayer(this.polyline);
    }
    this.polyline = null;
    this.points = [];
    this.totalDistance = 0;
    this.isRecording = false;
  }

  _getSpeedColor(speed) {
    if (!speed) return '#00ff00';
    const kmh = speed * 3.6;
    if (kmh < 5) return '#00ff00';  // Walking - green
    if (kmh < 30) return '#00ffff'; // Cycling - cyan
    if (kmh < 80) return '#ffb000'; // Driving - amber
    return '#ff6600';               // Fast - orange
  }

  _calculateElevationGain(points) {
    let gain = 0;
    for (let i = 1; i < points.length; i++) {
      if (points[i].altitude != null && points[i - 1].altitude != null) {
        const diff = points[i].altitude - points[i - 1].altitude;
        if (diff > 0) gain += diff;
      }
    }
    return gain;
  }

  _renderPolyline(points) {
    const map = this.mapManager?.getMap();
    if (!map || !points.length) return;

    if (this.polyline) map.removeLayer(this.polyline);

    const latlngs = points.map((p) => [p.latitude, p.longitude]);
    this.polyline = L.polyline(latlngs, {
      color: '#00ffff',
      weight: 3,
      opacity: 0.8,
    }).addTo(map);
  }
}
