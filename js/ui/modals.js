import { escapeHtml } from '../utils/helpers.js';

/**
 * Modal manager for GPS Navigator
 */
class ModalManager {
  constructor() {
    this.activeModals = new Set();
  }

  /**
   * Show a modal by ID
   */
  show(modalId) {
    const modal = document.getElementById(modalId);
    if (!modal) {
      console.warn(`Modal #${modalId} not found`);
      return;
    }
    modal.style.display = 'flex';
    modal.setAttribute('aria-hidden', 'false');
    this.activeModals.add(modalId);
    document.body.style.overflow = 'hidden';

    // Close on backdrop click
    const closeOnBackdrop = (e) => {
      if (e.target === modal) {
        this.hide(modalId);
        modal.removeEventListener('click', closeOnBackdrop);
      }
    };
    modal.addEventListener('click', closeOnBackdrop);
  }

  /**
   * Hide a modal by ID
   */
  hide(modalId) {
    const modal = document.getElementById(modalId);
    if (!modal) return;
    modal.style.display = 'none';
    modal.setAttribute('aria-hidden', 'true');
    this.activeModals.delete(modalId);
    if (!this.activeModals.size) {
      document.body.style.overflow = '';
    }
  }

  /**
   * Show AI stats in the stats modal
   */
  showAIStats(stats) {
    const el = document.getElementById('ai-stats-content');
    if (!el) return;

    const bestAcc = stats.bestAccuracy === Infinity ? 'N/A' : `${Math.round(stats.bestAccuracy)}m`;
    el.innerHTML = `
      <div class="stats-grid">
        <div class="stat-item">
          <span class="stat-label">TRAINING CYCLES:</span>
          <span class="stat-value">${stats.trainingCount || 0}</span>
        </div>
        <div class="stat-item">
          <span class="stat-label">TOTAL SAMPLES:</span>
          <span class="stat-value">${stats.totalSamples || 0}</span>
        </div>
        <div class="stat-item">
          <span class="stat-label">AVG ACCURACY:</span>
          <span class="stat-value">${stats.avgAccuracy ? Math.round(stats.avgAccuracy) + 'm' : 'N/A'}</span>
        </div>
        <div class="stat-item">
          <span class="stat-label">BEST ACCURACY:</span>
          <span class="stat-value">${bestAcc}</span>
        </div>
        <div class="stat-item">
          <span class="stat-label">WORST ACCURACY:</span>
          <span class="stat-value">${stats.worstAccuracy ? Math.round(stats.worstAccuracy) + 'm' : 'N/A'}</span>
        </div>
        <div class="stat-item">
          <span class="stat-label">LAST MSE ERROR:</span>
          <span class="stat-value">${stats.lastError ? stats.lastError.toFixed(6) : 'N/A'}</span>
        </div>
      </div>
    `;

    this.show('ai-stats-modal');
  }

  /**
   * Show point details modal
   */
  showPointDetails(point) {
    const el = document.getElementById('point-details-content');
    if (!el) return;

    const time = point.timestamp ? new Date(point.timestamp).toLocaleString() : 'N/A';
    const acc = point.accuracy ? `${Math.round(point.accuracy)}m` : 'N/A';
    const name = escapeHtml(point.name || 'Waypoint');
    const address = escapeHtml(point.address || 'N/A');

    el.innerHTML = `
      <h3 class="point-name">📍 ${name}</h3>
      <div class="point-details-grid">
        <div><span class="label">TIME:</span> ${escapeHtml(time)}</div>
        <div><span class="label">LAT:</span> ${point.latitude.toFixed(6)}</div>
        <div><span class="label">LNG:</span> ${point.longitude.toFixed(6)}</div>
        <div><span class="label">ACCURACY:</span> ${escapeHtml(acc)}</div>
        <div><span class="label">ADDRESS:</span> ${address}</div>
        ${point.altitude ? `<div><span class="label">ALTITUDE:</span> ${Math.round(point.altitude)}m</div>` : ''}
        ${point.speed ? `<div><span class="label">SPEED:</span> ${(point.speed * 3.6).toFixed(1)} km/h</div>` : ''}
      </div>
      <div class="map-links">
        <a href="https://maps.google.com/?q=${point.latitude},${point.longitude}" target="_blank" rel="noopener">Google Maps</a>
        <a href="https://yandex.ru/maps/?pt=${point.longitude},${point.latitude}&z=16" target="_blank" rel="noopener">Yandex</a>
        <a href="https://www.openstreetmap.org/?mlat=${point.latitude}&mlon=${point.longitude}&zoom=16" target="_blank" rel="noopener">OSM</a>
      </div>
    `;

    this.show('point-details-modal');
  }

  /**
   * Show settings modal
   */
  showSettings(settings) {
    const el = document.getElementById('settings-content');
    if (!el) return;
    this.show('settings-modal');
  }
}

export const modals = new ModalManager();
