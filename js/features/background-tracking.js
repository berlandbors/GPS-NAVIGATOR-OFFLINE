/**
 * Background tracking module
 * Communicates with Service Worker for background geolocation
 */
export class BackgroundTracking {
  constructor() {
    this.isActive = false;
    this.registration = null;
    this._messageChannel = null;
  }

  /**
   * Check if background tracking is available
   */
  isAvailable() {
    return 'serviceWorker' in navigator && 'geolocation' in navigator;
  }

  /**
   * Start background tracking via Service Worker
   */
  async start() {
    if (!this.isAvailable()) {
      throw new Error('Background tracking not supported');
    }

    try {
      this.registration = await navigator.serviceWorker.ready;

      // Check notification permission for background updates
      if ('Notification' in window) {
        const perm = await Notification.requestPermission();
        if (perm !== 'granted') {
          console.warn('Notification permission denied, background tracking limited');
        }
      }

      // Send message to SW to start background tracking
      if (this.registration.active) {
        this.registration.active.postMessage({
          type: 'START_BACKGROUND_TRACKING',
          interval: 30000, // 30 seconds
        });
      }

      this.isActive = true;
      return true;
    } catch (e) {
      throw new Error(`Background tracking start failed: ${e.message}`);
    }
  }

  /**
   * Stop background tracking
   */
  async stop() {
    if (this.registration?.active) {
      this.registration.active.postMessage({ type: 'STOP_BACKGROUND_TRACKING' });
    }
    this.isActive = false;
  }

  /**
   * Listen for background tracking updates
   */
  onUpdate(callback) {
    const handler = (event) => {
      if (event.data?.type === 'BACKGROUND_POSITION') {
        callback(event.data.position);
      }
    };

    navigator.serviceWorker.addEventListener('message', handler);
    return () => navigator.serviceWorker.removeEventListener('message', handler);
  }
}
