import { CONFIG, DB_STORES } from './config.js';

/**
 * IndexedDB Manager with version migration support
 */
class DBManager {
  constructor() {
    this.db = null;
    this._initPromise = null;
  }

  async init() {
    if (this._initPromise) return this._initPromise;
    this._initPromise = this._openDB();
    return this._initPromise;
  }

  _openDB() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(CONFIG.DB_NAME, CONFIG.DB_VERSION);

      request.onupgradeneeded = (event) => {
        const db = event.target.result;
        const oldVersion = event.oldVersion;
        this._migrate(db, oldVersion, CONFIG.DB_VERSION);
      };

      request.onsuccess = (event) => {
        this.db = event.target.result;
        this.db.onerror = (e) => console.error('DB error:', e);
        resolve(this.db);
      };

      request.onerror = (event) => {
        reject(new Error(`DB open failed: ${event.target.error}`));
      };

      request.onblocked = () => {
        console.warn('DB upgrade blocked - close other tabs');
      };
    });
  }

  _migrate(db, oldVersion, newVersion) {
    console.log(`DB migrate: v${oldVersion} -> v${newVersion}`);

    // v1: initial
    if (oldVersion < 1) {
      if (!db.objectStoreNames.contains(DB_STORES.GPS_POINTS)) {
        const store = db.createObjectStore(DB_STORES.GPS_POINTS, {
          keyPath: 'id',
          autoIncrement: true,
        });
        store.createIndex('timestamp', 'timestamp', { unique: false });
        store.createIndex('name', 'name', { unique: false });
      }
    }

    // v2: geocode cache
    if (oldVersion < 2) {
      if (!db.objectStoreNames.contains(DB_STORES.GEOCODE_CACHE)) {
        const store = db.createObjectStore(DB_STORES.GEOCODE_CACHE, {
          keyPath: 'key',
        });
        store.createIndex('expires', 'expires', { unique: false });
      }
    }

    // v3: AI training data
    if (oldVersion < 3) {
      if (!db.objectStoreNames.contains(DB_STORES.AI_TRAINING)) {
        const store = db.createObjectStore(DB_STORES.AI_TRAINING, {
          keyPath: 'id',
          autoIncrement: true,
        });
        store.createIndex('timestamp', 'timestamp', { unique: false });
      }
    }

    // v4: AI weights, settings, trajectory
    if (oldVersion < 4) {
      if (!db.objectStoreNames.contains(DB_STORES.AI_WEIGHTS)) {
        db.createObjectStore(DB_STORES.AI_WEIGHTS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(DB_STORES.SETTINGS)) {
        db.createObjectStore(DB_STORES.SETTINGS, { keyPath: 'key' });
      }
      if (!db.objectStoreNames.contains(DB_STORES.TRAJECTORY)) {
        const store = db.createObjectStore(DB_STORES.TRAJECTORY, {
          keyPath: 'id',
          autoIncrement: true,
        });
        store.createIndex('sessionId', 'sessionId', { unique: false });
        store.createIndex('timestamp', 'timestamp', { unique: false });
      }
    }
  }

  async _getStore(storeName, mode = 'readonly') {
    if (!this.db) await this.init();
    const tx = this.db.transaction(storeName, mode);
    return tx.objectStore(storeName);
  }

  async add(storeName, data) {
    return new Promise(async (resolve, reject) => {
      try {
        const store = await this._getStore(storeName, 'readwrite');
        const request = store.add(data);
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      } catch (e) {
        reject(e);
      }
    });
  }

  async put(storeName, data) {
    return new Promise(async (resolve, reject) => {
      try {
        const store = await this._getStore(storeName, 'readwrite');
        const request = store.put(data);
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      } catch (e) {
        reject(e);
      }
    });
  }

  async get(storeName, key) {
    return new Promise(async (resolve, reject) => {
      try {
        const store = await this._getStore(storeName);
        const request = store.get(key);
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      } catch (e) {
        reject(e);
      }
    });
  }

  async getAll(storeName) {
    return new Promise(async (resolve, reject) => {
      try {
        const store = await this._getStore(storeName);
        const request = store.getAll();
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      } catch (e) {
        reject(e);
      }
    });
  }

  async delete(storeName, key) {
    return new Promise(async (resolve, reject) => {
      try {
        const store = await this._getStore(storeName, 'readwrite');
        const request = store.delete(key);
        request.onsuccess = () => resolve();
        request.onerror = () => reject(request.error);
      } catch (e) {
        reject(e);
      }
    });
  }

  async clear(storeName) {
    return new Promise(async (resolve, reject) => {
      try {
        const store = await this._getStore(storeName, 'readwrite');
        const request = store.clear();
        request.onsuccess = () => resolve();
        request.onerror = () => reject(request.error);
      } catch (e) {
        reject(e);
      }
    });
  }

  async getByIndex(storeName, indexName, value) {
    return new Promise(async (resolve, reject) => {
      try {
        const store = await this._getStore(storeName);
        const index = store.index(indexName);
        const request = index.getAll(value);
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      } catch (e) {
        reject(e);
      }
    });
  }

  async count(storeName) {
    return new Promise(async (resolve, reject) => {
      try {
        const store = await this._getStore(storeName);
        const request = store.count();
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      } catch (e) {
        reject(e);
      }
    });
  }

  async getSetting(key, defaultValue = null) {
    const result = await this.get(DB_STORES.SETTINGS, key);
    return result ? result.value : defaultValue;
  }

  async setSetting(key, value) {
    return this.put(DB_STORES.SETTINGS, { key, value, updated: Date.now() });
  }
}

export const db = new DBManager();
