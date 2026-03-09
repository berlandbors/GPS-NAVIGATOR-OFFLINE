// All app configuration constants
export const CONFIG = {
  DB_NAME: 'GPSNavigatorDB',
  DB_VERSION: 4,
  APP_VERSION: '3.0.0',
  APP_NAME: 'GPS Navigator',

  GPS: {
    TIMEOUT: 30000,
    HIGH_ACCURACY: true,
    MAX_AGE: 0,
    TRACKING_TIMEOUT: 15000,
    DEBOUNCE_MS: 1000,
    SMOOTH_COUNT: 5,
  },

  AI: {
    LEARNING_RATE: 0.1,
    INPUT_SIZE: 6,
    HIDDEN_SIZE: 8,
    OUTPUT_SIZE: 3,
    SAVE_INTERVAL: 10,
  },

  GEOCODE: {
    TIMEOUT: 5000,
    CACHE_DURATION: 7 * 24 * 60 * 60 * 1000, // 7 days
    GRID_SIZE: 0.0001, // ~10m grid
    // Geocoding provider URLs (extend with additional providers for fallback)
    PROVIDERS: [
      'https://nominatim.openstreetmap.org/reverse',
    ],
  },

  MAP: {
    DEFAULT_ZOOM: 15,
    DEFAULT_CENTER: [55.7558, 37.6173], // Moscow
    TYPES: {
      osm: {
        url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
        attribution: '© OpenStreetMap contributors',
        name: 'OpenStreetMap',
      },
      topo: {
        url: 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png',
        attribution: '© OpenTopoMap contributors',
        name: 'Topographic',
      },
      satellite: {
        url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        attribution: '© Esri',
        name: 'Satellite',
      },
    },
  },

  UI: {
    TOAST_DURATION: 3000,
    BOOT_STEPS: 16,
  },

  CACHE: {
    NAME: 'gps-navigator-v3',
    TILE_CACHE: 'map-tiles-v3',
    ASSETS: [
      '/',
      '/index.html',
      '/manifest.json',
      '/css/main.css',
      '/css/terminal.css',
      '/css/animations.css',
      '/css/responsive.css',
      '/js/app.js',
      '/js/config.js',
      '/js/db.js',
      '/js/gps.js',
    ],
  },
};

export const DB_STORES = {
  GPS_POINTS: 'gpsPoints',
  GEOCODE_CACHE: 'geocodeCache',
  AI_TRAINING: 'aiTrainingData',
  AI_WEIGHTS: 'aiWeights',
  SETTINGS: 'settings',
  TRAJECTORY: 'trajectoryPoints',
};

export const GPS_QUALITY = {
  EXCELLENT: { max: 10, label: 'EXCELLENT', color: '#00ff00' },
  GOOD: { max: 30, label: 'GOOD', color: '#00ffff' },
  FAIR: { max: 100, label: 'FAIR', color: '#ffb000' },
  POOR: { max: Infinity, label: 'POOR', color: '#ff0000' },
};

export function getGpsQuality(accuracy) {
  if (accuracy < GPS_QUALITY.EXCELLENT.max) return GPS_QUALITY.EXCELLENT;
  if (accuracy < GPS_QUALITY.GOOD.max) return GPS_QUALITY.GOOD;
  if (accuracy < GPS_QUALITY.FAIR.max) return GPS_QUALITY.FAIR;
  return GPS_QUALITY.POOR;
}
