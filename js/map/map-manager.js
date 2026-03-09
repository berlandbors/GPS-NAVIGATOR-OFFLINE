import { CONFIG } from '../config.js';
import { TileLayerManager } from './tile-layers.js';
import { MarkerManager } from './markers.js';

/**
 * Leaflet map controller
 */
export class MapManager {
  constructor() {
    this.map = null;
    this.tileLayerManager = null;
    this.markerManager = null;
    this._initialized = false;
  }

  /**
   * Initialize the map
   */
  init(containerId = 'map', options = {}) {
    if (this._initialized) return;

    const container = document.getElementById(containerId);
    if (!container) {
      console.error(`Map container #${containerId} not found`);
      return;
    }

    this.map = L.map(containerId, {
      center: CONFIG.MAP.DEFAULT_CENTER,
      zoom: CONFIG.MAP.DEFAULT_ZOOM,
      zoomControl: true,
      ...options,
    });

    this.tileLayerManager = new TileLayerManager(this.map);
    this.tileLayerManager.init('osm');

    this.markerManager = new MarkerManager(this.map);
    this._initialized = true;

    return this.map;
  }

  /**
   * Center map on coordinates
   */
  centerOn(lat, lng, zoom = null) {
    if (!this.map) return;
    this.map.setView([lat, lng], zoom || this.map.getZoom());
  }

  /**
   * Switch map type
   */
  setMapType(type) {
    this.tileLayerManager?.setLayer(type);
  }

  getCurrentMapType() {
    return this.tileLayerManager?.getCurrentType();
  }

  setCurrentPosition(lat, lng, accuracy) {
    this.markerManager?.setCurrentPosition(lat, lng, accuracy);
  }

  addWaypointMarker(point) {
    return this.markerManager?.addWaypointMarker(point);
  }

  removeWaypointMarker(id) {
    this.markerManager?.removeWaypointMarker(id);
  }

  loadWaypointMarkers(points) {
    this.markerManager?.loadWaypointMarkers(points);
  }

  getMap() {
    return this.map;
  }

  /**
   * Invalidate map size (call after container resize)
   */
  invalidateSize() {
    this.map?.invalidateSize();
  }

  isInitialized() {
    return this._initialized;
  }
}
