import { CONFIG, getGpsQuality } from './config.js';
import { debounce, formatAccuracy, formatSpeed, formatAltitude } from './utils/helpers.js';

/**
 * GPS/Geolocation module
 */
export class GPSModule {
  constructor() {
    this.watchId = null;
    this.lastPosition = null;
    this.isTracking = false;
    this._callbacks = {
      onPosition: [],
      onError: [],
      onTrackingChange: [],
    };
    this._debouncedTrackUpdate = null;
  }

  /**
   * Get current position once
   */
  async getCurrentPosition() {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error('Geolocation not supported'));
        return;
      }

      navigator.geolocation.getCurrentPosition(
        (position) => {
          this.lastPosition = position;
          resolve(position);
        },
        (error) => reject(this._formatError(error)),
        {
          enableHighAccuracy: CONFIG.GPS.HIGH_ACCURACY,
          timeout: CONFIG.GPS.TIMEOUT,
          maximumAge: CONFIG.GPS.MAX_AGE,
        }
      );
    });
  }

  /**
   * Start continuous tracking
   */
  startTracking(onUpdate) {
    if (!navigator.geolocation) {
      throw new Error('Geolocation not supported');
    }

    if (this.isTracking) return;

    const debouncedUpdate = debounce((position) => {
      this.lastPosition = position;
      onUpdate?.(position);
      this._emit('onPosition', position);
    }, CONFIG.GPS.DEBOUNCE_MS);

    this.watchId = navigator.geolocation.watchPosition(
      (position) => {
        this.lastPosition = position;
        debouncedUpdate(position);
      },
      (error) => this._emit('onError', this._formatError(error)),
      {
        enableHighAccuracy: CONFIG.GPS.HIGH_ACCURACY,
        timeout: CONFIG.GPS.TRACKING_TIMEOUT,
        maximumAge: CONFIG.GPS.MAX_AGE,
      }
    );

    this.isTracking = true;
    this._emit('onTrackingChange', true);
  }

  /**
   * Stop continuous tracking
   */
  stopTracking() {
    if (this.watchId !== null) {
      navigator.geolocation.clearWatch(this.watchId);
      this.watchId = null;
    }
    this.isTracking = false;
    this._emit('onTrackingChange', false);
  }

  /**
   * Register event listener
   */
  on(event, callback) {
    if (this._callbacks[event]) {
      this._callbacks[event].push(callback);
    }
    return () => this.off(event, callback);
  }

  off(event, callback) {
    if (this._callbacks[event]) {
      this._callbacks[event] = this._callbacks[event].filter((cb) => cb !== callback);
    }
  }

  _emit(event, data) {
    this._callbacks[event]?.forEach((cb) => {
      try {
        cb(data);
      } catch (e) {
        console.error(`GPS event ${event} error:`, e);
      }
    });
  }

  _formatError(error) {
    const messages = {
      1: 'GPS access denied. Please enable location permissions.',
      2: 'Position unavailable. Check GPS signal.',
      3: 'GPS timeout. Weak signal or indoor location.',
    };
    return new Error(messages[error.code] || `GPS error: ${error.message}`);
  }

  /**
   * Format position for display
   */
  static formatPosition(position) {
    const { latitude, longitude, accuracy, altitude, speed, heading } = position.coords;
    const quality = getGpsQuality(accuracy || 100);

    return {
      latitude,
      longitude,
      accuracy,
      altitude,
      speed,
      heading,
      accuracyText: formatAccuracy(accuracy),
      speedText: formatSpeed(speed),
      altitudeText: formatAltitude(altitude),
      quality,
      timestamp: position.timestamp,
    };
  }
}
