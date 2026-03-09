import { CONFIG } from '../config.js';

/**
 * Tile layer manager for Leaflet
 */
export class TileLayerManager {
  constructor(map) {
    this.map = map;
    this.currentType = 'osm';
    this.currentLayer = null;
  }

  /**
   * Initialize with default tile layer
   */
  init(type = 'osm') {
    this.setLayer(type);
  }

  /**
   * Switch to a different map type
   */
  setLayer(type) {
    if (!CONFIG.MAP.TYPES[type]) {
      console.warn(`Unknown map type: ${type}, falling back to osm`);
      type = 'osm';
    }

    if (this.currentLayer) {
      this.map.removeLayer(this.currentLayer);
    }

    const config = CONFIG.MAP.TYPES[type];
    this.currentLayer = L.tileLayer(config.url, {
      attribution: config.attribution,
      maxZoom: 19,
      crossOrigin: true,
    }).addTo(this.map);

    this.currentType = type;
    return this.currentLayer;
  }

  getCurrentType() {
    return this.currentType;
  }

  getAvailableTypes() {
    return Object.entries(CONFIG.MAP.TYPES).map(([key, val]) => ({
      key,
      name: val.name,
    }));
  }
}
