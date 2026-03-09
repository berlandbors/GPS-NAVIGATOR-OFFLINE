import { CONFIG, DB_STORES } from '../config.js';
import { db } from '../db.js';
import { geocodeKey } from './helpers.js';

/**
 * Reverse geocoding manager with caching and CORS fallback
 */
class GeocodingManager {
  constructor() {
    this._inFlight = new Map();
  }

  /**
   * Get address for coordinates with multi-level caching
   */
  async reverseGeocode(lat, lng) {
    const key = geocodeKey(lat, lng);

    // Prevent duplicate requests
    if (this._inFlight.has(key)) {
      return this._inFlight.get(key);
    }

    const promise = this._fetchWithCache(lat, lng, key);
    this._inFlight.set(key, promise);

    try {
      const result = await promise;
      return result;
    } finally {
      this._inFlight.delete(key);
    }
  }

  async _fetchWithCache(lat, lng, key) {
    // Check IndexedDB cache
    try {
      const cached = await db.get(DB_STORES.GEOCODE_CACHE, key);
      if (cached && cached.expires > Date.now()) {
        return cached.data;
      }
    } catch (e) {
      console.warn('Cache read error:', e);
    }

    // Fetch from network (offline fallback returns coordinates)
    if (!navigator.onLine) {
      return this._offlineFallback(lat, lng);
    }

    const result = await this._fetchFromNetwork(lat, lng);

    // Cache successful result
    if (result && !result.offline) {
      try {
        await db.put(DB_STORES.GEOCODE_CACHE, {
          key,
          data: result,
          expires: Date.now() + CONFIG.GEOCODE.CACHE_DURATION,
        });
      } catch (e) {
        console.warn('Cache write error:', e);
      }
    }

    return result;
  }

  async _fetchFromNetwork(lat, lng) {
    const controllers = [];
    const urls = [
      `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1`,
    ];

    // Try each URL with timeout
    for (const url of urls) {
      const controller = new AbortController();
      controllers.push(controller);
      const timeout = setTimeout(() => controller.abort(), CONFIG.GEOCODE.TIMEOUT);

      try {
        const response = await fetch(url, {
          signal: controller.signal,
          headers: {
            'Accept-Language': navigator.language || 'en',
            'User-Agent': `GPS-Navigator-Offline/${CONFIG.APP_VERSION} (offline PWA)`,
          },
        });
        clearTimeout(timeout);

        if (!response.ok) throw new Error(`HTTP ${response.status}`);

        const data = await response.json();
        return this._parseNominatim(data, lat, lng);
      } catch (e) {
        clearTimeout(timeout);
        if (e.name !== 'AbortError') {
          console.warn(`Geocoding failed for ${url}:`, e.message);
        }
      }
    }

    return this._offlineFallback(lat, lng);
  }

  _parseNominatim(data, lat, lng) {
    if (!data || !data.address) {
      return this._offlineFallback(lat, lng);
    }

    const addr = data.address;
    const city =
      addr.city || addr.town || addr.village || addr.hamlet ||
      addr.county || addr.state || 'Unknown location';
    const displayName = data.display_name || `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
    const road = addr.road || addr.pedestrian || addr.path || '';
    const houseNumber = addr.house_number || '';
    const street = [road, houseNumber].filter(Boolean).join(', ');

    return {
      city,
      street,
      fullAddress: displayName,
      country: addr.country || '',
      postcode: addr.postcode || '',
      offline: false,
    };
  }

  _offlineFallback(lat, lng) {
    return {
      city: 'Offline mode',
      street: '',
      fullAddress: `${lat.toFixed(6)}, ${lng.toFixed(6)}`,
      country: '',
      postcode: '',
      offline: true,
    };
  }

  /**
   * Clean expired entries from cache
   */
  async cleanCache() {
    try {
      const all = await db.getAll(DB_STORES.GEOCODE_CACHE);
      const now = Date.now();
      for (const entry of all) {
        if (entry.expires < now) {
          await db.delete(DB_STORES.GEOCODE_CACHE, entry.key);
        }
      }
    } catch (e) {
      console.warn('Cache cleanup error:', e);
    }
  }
}

export const geocoding = new GeocodingManager();
