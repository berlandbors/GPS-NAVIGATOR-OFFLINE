/**
 * GPS Navigator v3.0 - Main Application Controller
 */
import { CONFIG, DB_STORES } from './config.js';
import { db } from './db.js';
import { GPSModule } from './gps.js';
import { SimpleNeuralNetwork } from './ai/neural-network.js';
import { AITrainer } from './ai/ai-trainer.js';
import { AIPredictor } from './ai/ai-predictor.js';
import { MapManager } from './map/map-manager.js';
import { notifications } from './ui/notifications.js';
import { BootScreen } from './ui/boot-screen.js';
import { modals } from './ui/modals.js';
import { geocoding } from './utils/geocoding.js';
import { exportGPX, exportJSON, exportTrajectoryGPX, exportAIModel, importAIModel, importGPX } from './utils/export.js';
import { shareLocation } from './utils/share.js';
import { downloadScreenshot, shareScreenshot } from './utils/screenshot.js';
import { TrajectoryTracker } from './features/trajectory.js';
import { Compass } from './features/compass.js';
import { AltitudeGraph } from './features/altitude-graph.js';
import { BackgroundTracking } from './features/background-tracking.js';
import { escapeHtml, generateOperatorId, formatDate, validatePointName } from './utils/helpers.js';

class GPSNavigatorApp {
  constructor() {
    this.nn = new SimpleNeuralNetwork(CONFIG.AI.INPUT_SIZE, CONFIG.AI.HIDDEN_SIZE, CONFIG.AI.OUTPUT_SIZE);
    this.trainer = new AITrainer(this.nn);
    this.predictor = new AIPredictor(this.nn);
    this.mapManager = new MapManager();
    this.gps = new GPSModule();
    this.trajectory = new TrajectoryTracker(this.mapManager);
    this.compass = new Compass();
    this.altGraph = new AltitudeGraph('altitude-canvas');
    this.bgTracking = new BackgroundTracking();

    this.savedPoints = [];
    this.currentPoint = null;
    this.operatorId = generateOperatorId();
    this._swRegistration = null;
  }

  async init() {
    // Boot screen
    const boot = new BootScreen();
    notifications.init();

    // Init DB
    try {
      await db.init();
    } catch (e) {
      console.error('DB init failed:', e);
      notifications.error('Database initialization failed');
    }

    // Run boot animation
    await boot.run();

    // Show operator ID
    const opEl = document.getElementById('operator-id');
    if (opEl) opEl.textContent = this.operatorId;

    // Init AI
    await this.trainer.init();

    // Init map
    this.mapManager.init('map');

    // Load saved points
    await this.loadSavedPoints();

    // Register Service Worker
    await this.registerServiceWorker();

    // Set up event listeners
    this._setupEventListeners();

    // Online/offline indicator
    this._setupNetworkIndicator();

    // Show version
    const versionEl = document.getElementById('app-version');
    if (versionEl) versionEl.textContent = `v${CONFIG.APP_VERSION}`;

    notifications.success('GPS Navigator ready. Welcome, ' + this.operatorId);
  }

  async loadSavedPoints() {
    try {
      this.savedPoints = await db.getAll(DB_STORES.GPS_POINTS);
      this.savedPoints.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
      this._renderPointsList();
      this.mapManager.loadWaypointMarkers(this.savedPoints);
    } catch (e) {
      console.error('Load points failed:', e);
      notifications.error('Failed to load saved points');
    }
  }

  async getLocationAndSave(customName = null) {
    notifications.info('Acquiring GPS signal...');
    const btn = document.getElementById('btn-save');
    if (btn) btn.disabled = true;

    try {
      const position = await this.gps.getCurrentPosition();
      const smoothed = this.predictor.smoothPosition(position);

      // Get name
      let name = customName;
      if (!name) {
        name = prompt('Enter waypoint name:') || `WP-${Date.now()}`;
      }
      const validation = validatePointName(name);
      if (!validation.valid) {
        notifications.error(validation.error);
        return;
      }

      // Geocode
      notifications.info('Getting address...');
      const geoResult = await geocoding.reverseGeocode(smoothed.latitude, smoothed.longitude);

      // Train AI
      await this.trainer.trainOnSample(position);

      const point = {
        name: validation.name,
        latitude: smoothed.latitude,
        longitude: smoothed.longitude,
        accuracy: smoothed.accuracy,
        altitude: position.coords.altitude,
        speed: position.coords.speed,
        address: geoResult.city + (geoResult.street ? ', ' + geoResult.street : ''),
        fullAddress: geoResult.fullAddress,
        timestamp: Date.now(),
        aiSmoothed: this.predictor.positionHistory.length > 1,
      };

      const id = await db.add(DB_STORES.GPS_POINTS, point);
      point.id = id;
      this.savedPoints.unshift(point);
      this._renderPointsList();
      this.mapManager.addWaypointMarker(point);
      this.mapManager.centerOn(point.latitude, point.longitude);

      notifications.success(`Waypoint "${point.name}" saved!`);
    } catch (e) {
      notifications.error(e.message || 'Failed to save waypoint');
    } finally {
      if (btn) btn.disabled = false;
    }
  }

  async getLocationAndDisplay() {
    notifications.info('Acquiring GPS signal...');
    const btn = document.getElementById('btn-locate');
    if (btn) btn.disabled = true;

    try {
      const position = await this.gps.getCurrentPosition();
      const smoothed = this.predictor.smoothPosition(position);
      const formatted = GPSModule.formatPosition(position);

      this.currentPoint = {
        latitude: smoothed.latitude,
        longitude: smoothed.longitude,
        accuracy: smoothed.accuracy,
        altitude: position.coords.altitude,
        speed: position.coords.speed,
        timestamp: Date.now(),
      };

      // Update UI
      this._updatePositionDisplay(formatted, smoothed);

      // Show on map
      this.mapManager.setCurrentPosition(smoothed.latitude, smoothed.longitude, smoothed.accuracy);
      this.mapManager.centerOn(smoothed.latitude, smoothed.longitude);

      // Geocode
      const geoResult = await geocoding.reverseGeocode(smoothed.latitude, smoothed.longitude);
      this.currentPoint.address = geoResult.fullAddress;
      const addrEl = document.getElementById('current-address');
      if (addrEl) addrEl.textContent = geoResult.city + (geoResult.street ? ', ' + geoResult.street : '');

      // AI prediction
      await this.trainer.trainOnSample(position);
      const prediction = this.predictor.predictQuality(smoothed.latitude, smoothed.longitude, smoothed.accuracy);
      this._updateAIPrediction(prediction);

      // Add to trajectory if recording
      if (this.trajectory.isRecording) {
        await this.trajectory.addPoint(position);
        this._updateTrajectoryStats();
      }

    } catch (e) {
      notifications.error(e.message || 'Failed to get location');
    } finally {
      if (btn) btn.disabled = false;
    }
  }

  toggleTracking() {
    const btn = document.getElementById('btn-track');

    if (!this.gps.isTracking) {
      try {
        this.gps.startTracking(async (position) => {
          const smoothed = this.predictor.smoothPosition(position);
          const formatted = GPSModule.formatPosition(position);
          this._updatePositionDisplay(formatted, smoothed);
          this.mapManager.setCurrentPosition(smoothed.latitude, smoothed.longitude, smoothed.accuracy);

          await this.trainer.trainOnSample(position);

          if (this.trajectory.isRecording) {
            await this.trajectory.addPoint(position);
            this._updateTrajectoryStats();
          }
        });

        if (btn) { btn.textContent = '⏹ STOP TRACKING'; btn.classList.add('active'); }
        notifications.success('Tracking started');
      } catch (e) {
        notifications.error(e.message);
      }
    } else {
      this.gps.stopTracking();
      if (btn) { btn.textContent = '▶ START TRACKING'; btn.classList.remove('active'); }
      notifications.info('Tracking stopped');
    }
  }

  async deletePoint(id) {
    if (!confirm('Delete this waypoint?')) return;

    try {
      await db.delete(DB_STORES.GPS_POINTS, id);
      this.savedPoints = this.savedPoints.filter((p) => p.id !== id);
      this.mapManager.removeWaypointMarker(id);
      this._renderPointsList();
      notifications.success('Waypoint deleted');
    } catch (e) {
      notifications.error('Failed to delete waypoint');
    }
  }

  exportPoints(format = 'gpx') {
    if (!this.savedPoints.length) {
      notifications.warning('No waypoints to export');
      return;
    }
    const date = new Date().toISOString().slice(0, 10);
    if (format === 'gpx') {
      exportGPX(this.savedPoints, `gps-waypoints-${date}.gpx`);
    } else {
      exportJSON(this.savedPoints, `gps-waypoints-${date}.json`);
    }
    notifications.success(`Exported ${this.savedPoints.length} waypoints as ${format.toUpperCase()}`);
  }

  async shareCurrentLocation() {
    if (!this.currentPoint) {
      notifications.warning('No current location. Get location first.');
      return;
    }
    const result = await shareLocation({ ...this.currentPoint, name: 'My Location' });
    if (result.success) {
      notifications.success(result.method === 'clipboard' ? 'Location copied to clipboard!' : 'Location shared!');
    } else if (result.reason !== 'cancelled') {
      notifications.error('Share failed');
    }
  }

  async takeScreenshot() {
    try {
      const result = await shareScreenshot();
      if (result.success) {
        notifications.success(result.method === 'download' ? 'Screenshot saved!' : 'Screenshot shared!');
      }
    } catch (e) {
      try {
        await downloadScreenshot();
        notifications.success('Screenshot saved!');
      } catch (err) {
        notifications.error('Screenshot failed: ' + err.message);
      }
    }
  }

  // Trajectory
  toggleTrajectory() {
    if (!this.trajectory.isRecording) {
      this.trajectory.startRecording();
      const btn = document.getElementById('btn-trajectory');
      if (btn) { btn.textContent = '⏹ STOP TRACK'; btn.classList.add('active'); }
      notifications.success('Trajectory recording started');
    } else {
      this.trajectory.stopRecording();
      const btn = document.getElementById('btn-trajectory');
      if (btn) { btn.textContent = '🛤 RECORD TRACK'; btn.classList.remove('active'); }
      const stats = this.trajectory.getStats();
      if (stats) {
        notifications.info(`Track recorded: ${stats.pointCount} points, ${(stats.totalDistance / 1000).toFixed(2)}km`);
      }
    }
  }

  exportTrajectory() {
    if (!this.trajectory.points.length) {
      notifications.warning('No trajectory to export');
      return;
    }
    const date = new Date().toISOString().slice(0, 10);
    exportTrajectoryGPX(this.trajectory.points, `gps-track-${date}.gpx`);
    notifications.success('Trajectory exported as GPX');
  }

  // Compass
  async toggleCompass() {
    if (!this.compass.isActive) {
      try {
        await this.compass.start();
        const compassEl = document.getElementById('compass-container');
        if (compassEl) compassEl.style.display = 'block';

        this.compass.onHeading((heading) => {
          Compass.renderRose(heading, 'compass-rose');
          const hdgEl = document.getElementById('compass-heading');
          if (hdgEl) hdgEl.textContent = `${Math.round(heading)}° ${Compass.getDirectionLabel(heading)}`;
        });

        notifications.success('Compass activated');
      } catch (e) {
        notifications.error(e.message);
      }
    } else {
      this.compass.stop();
      const compassEl = document.getElementById('compass-container');
      if (compassEl) compassEl.style.display = 'none';
      notifications.info('Compass deactivated');
    }
  }

  // Altitude graph
  showAltitudeGraph() {
    if (!this.trajectory.points.length && !this.savedPoints.some((p) => p.altitude)) {
      notifications.warning('No altitude data available. Record a trajectory first.');
      return;
    }
    const points = this.trajectory.points.length ? this.trajectory.points : this.savedPoints;
    modals.show('altitude-modal');
    setTimeout(() => {
      const canvas = document.getElementById('altitude-canvas');
      if (canvas) {
        canvas.width = canvas.offsetWidth || 600;
        canvas.height = canvas.offsetHeight || 200;
        this.altGraph.init();
        this.altGraph.render(points);
      }
    }, 100);
  }

  // AI
  showAIStats() {
    const stats = this.trainer.getStats();
    modals.showAIStats(stats);
  }

  async exportAI() {
    try {
      const model = await this.trainer.exportModel();
      const date = new Date().toISOString().slice(0, 10);
      exportAIModel(model, `gps-ai-model-${date}.json`);
      notifications.success('AI model exported');
    } catch (e) {
      notifications.error('Export failed: ' + e.message);
    }
  }

  async importAI(file) {
    try {
      const data = await importAIModel(file);
      await this.trainer.importModel(data);
      notifications.success('AI model imported successfully!');
    } catch (e) {
      notifications.error('Import failed: ' + e.message);
    }
  }

  async resetAI() {
    if (!confirm('Reset AI to factory defaults? This clears all training data.')) return;
    await this.trainer.resetModel();
    notifications.success('AI reset to defaults');
  }

  // Import GPX
  async importGPXFile(file) {
    try {
      notifications.info('Importing GPX...');
      const points = await importGPX(file);
      let imported = 0;
      for (const point of points) {
        const id = await db.add(DB_STORES.GPS_POINTS, point);
        point.id = id;
        this.savedPoints.unshift(point);
        this.mapManager.addWaypointMarker(point);
        imported++;
      }
      this._renderPointsList();
      notifications.success(`Imported ${imported} waypoints`);
    } catch (e) {
      notifications.error('GPX import failed: ' + e.message);
    }
  }

  // Settings
  async showSettings() {
    const settings = {
      trackingDebounce: await db.getSetting('trackingDebounce', CONFIG.GPS.DEBOUNCE_MS),
      defaultMapType: await db.getSetting('defaultMapType', 'osm'),
    };
    modals.showSettings(settings);
  }

  // Background tracking
  async toggleBackgroundTracking() {
    if (!this.bgTracking.isActive) {
      try {
        await this.bgTracking.start();
        notifications.success('Background tracking enabled');
        const unsub = this.bgTracking.onUpdate(async (position) => {
          if (this.trajectory.isRecording) {
            await this.trajectory.addPoint(position);
          }
        });
      } catch (e) {
        notifications.error(e.message);
      }
    } else {
      await this.bgTracking.stop();
      notifications.info('Background tracking disabled');
    }
  }

  async registerServiceWorker() {
    if (!('serviceWorker' in navigator)) return;
    try {
      this._swRegistration = await navigator.serviceWorker.register('/sw.js');
      console.log('SW registered:', this._swRegistration.scope);
    } catch (e) {
      console.warn('SW registration failed:', e);
    }
  }

  _updatePositionDisplay(formatted, smoothed) {
    const set = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.textContent = val;
    };

    set('current-lat', smoothed.latitude.toFixed(6));
    set('current-lng', smoothed.longitude.toFixed(6));
    set('current-accuracy', formatted.accuracyText);
    set('current-speed', formatted.speedText);
    set('current-altitude', formatted.altitudeText);
    set('current-quality', formatted.quality.label);

    const qualityEl = document.getElementById('current-quality');
    if (qualityEl) qualityEl.style.color = formatted.quality.color;
  }

  _updateAIPrediction(prediction) {
    const set = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.textContent = val;
    };
    set('ai-confidence', `${(prediction.confidence * 100).toFixed(1)}%`);
    set('ai-update-rec', prediction.shouldUpdate ? 'UPDATE NOW' : 'WAIT');
    set('ai-power-mode', prediction.lowPowerMode ? 'LOW POWER' : 'NORMAL');
  }

  _updateTrajectoryStats() {
    const stats = this.trajectory.getStats();
    if (!stats) return;
    const set = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
    set('traj-distance', (stats.totalDistance / 1000).toFixed(2) + ' km');
    set('traj-points', stats.pointCount);
    set('traj-elevation', stats.elevationGain ? '+' + Math.round(stats.elevationGain) + 'm' : 'N/A');
  }

  _renderPointsList() {
    const container = document.getElementById('points-list');
    if (!container) return;

    if (!this.savedPoints.length) {
      container.innerHTML = '<div class="no-points">NO WAYPOINTS SAVED</div>';
      return;
    }

    container.innerHTML = this.savedPoints
      .map(
        (p) => `
        <div class="point-item" data-id="${p.id}">
          <div class="point-header">
            <span class="point-name">${escapeHtml(p.name)}</span>
            <span class="point-time">${formatDate(p.timestamp)}</span>
          </div>
          <div class="point-coords">${p.latitude.toFixed(5)}, ${p.longitude.toFixed(5)}</div>
          ${p.address ? `<div class="point-address">${escapeHtml(p.address)}</div>` : ''}
          <div class="point-actions">
            <button onclick="app.mapManager.centerOn(${p.latitude}, ${p.longitude})" class="btn-small">🗺 MAP</button>
            <button onclick="app.sharePoint(${p.id})" class="btn-small">📤 SHARE</button>
            <button onclick="app.deletePoint(${p.id})" class="btn-small btn-danger">🗑 DEL</button>
          </div>
        </div>
      `
      )
      .join('');
  }

  async sharePoint(id) {
    const point = this.savedPoints.find((p) => p.id === id);
    if (!point) return;
    const result = await shareLocation(point);
    if (result.success) {
      notifications.success(result.method === 'clipboard' ? 'Copied to clipboard!' : 'Shared!');
    }
  }

  _setupNetworkIndicator() {
    const indicator = document.getElementById('network-status');
    const update = () => {
      if (indicator) {
        indicator.textContent = navigator.onLine ? '🟢 ONLINE' : '🔴 OFFLINE';
        indicator.className = navigator.onLine ? 'online' : 'offline';
      }
    };
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    update();
  }

  _setupEventListeners() {
    // Close modals on Escape
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        document.querySelectorAll('.modal').forEach((m) => {
          m.style.display = 'none';
        });
      }
    });

    // Close modal buttons
    document.querySelectorAll('[data-close-modal]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const modalId = btn.closest('.modal')?.id;
        if (modalId) modals.hide(modalId);
      });
    });

    // File inputs
    const gpxInput = document.getElementById('import-gpx-input');
    if (gpxInput) {
      gpxInput.addEventListener('change', (e) => {
        if (e.target.files[0]) this.importGPXFile(e.target.files[0]);
      });
    }

    const aiInput = document.getElementById('import-ai-input');
    if (aiInput) {
      aiInput.addEventListener('change', (e) => {
        if (e.target.files[0]) this.importAI(e.target.files[0]);
      });
    }
  }
}

// Initialize app
const app = new GPSNavigatorApp();
window.app = app; // Expose for HTML onclick handlers

document.addEventListener('DOMContentLoaded', () => app.init().catch(console.error));
