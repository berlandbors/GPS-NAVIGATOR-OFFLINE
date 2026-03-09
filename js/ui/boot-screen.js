import { CONFIG } from '../config.js';

const BOOT_STEPS = [
  'INITIALIZING BIOS v3.0...',
  'CHECKING MEMORY... 640K OK',
  'LOADING GPS NAVIGATOR KERNEL...',
  'MOUNTING INDEXED_DB FILESYSTEM...',
  'INITIALIZING NEURAL NETWORK...',
  'LOADING AI WEIGHTS FROM STORAGE...',
  'CALIBRATING GPS RECEIVER...',
  'STARTING GEOLOCATION SERVICES...',
  'INITIALIZING LEAFLET MAP ENGINE...',
  'LOADING TILE CACHE...',
  'STARTING COMPASS SUBSYSTEM...',
  'INITIALIZING TRAJECTORY TRACKER...',
  'LOADING SAVED WAYPOINTS...',
  'REGISTERING SERVICE WORKER...',
  'CHECKING FOR UPDATES...',
  'SYSTEM READY. WELCOME, OPERATOR.',
];

/**
 * Boot screen animation controller
 */
export class BootScreen {
  constructor(containerId = 'boot-screen') {
    this.container = document.getElementById(containerId);
    this.logEl = document.getElementById('boot-log');
    this.progressEl = document.getElementById('boot-progress');
    this.progressBarEl = document.getElementById('boot-progress-bar');
  }

  /**
   * Run the boot sequence animation
   */
  async run() {
    if (!this.container) return;

    this.container.style.display = 'flex';
    this.logEl.innerHTML = '';

    const totalSteps = BOOT_STEPS.length;

    for (let i = 0; i < totalSteps; i++) {
      await this._addLogLine(BOOT_STEPS[i]);
      await this._updateProgress(i + 1, totalSteps);
      await this._delay(80 + Math.random() * 120);
    }

    await this._delay(500);
    await this._hide();
  }

  async _addLogLine(text) {
    if (!this.logEl) return;
    const line = document.createElement('div');
    line.className = 'boot-line';
    line.innerHTML = `<span class="boot-ok">[OK]</span> ${text}`;
    this.logEl.appendChild(line);
    this.logEl.scrollTop = this.logEl.scrollHeight;
  }

  async _updateProgress(current, total) {
    if (!this.progressEl) return;
    const pct = Math.round((current / total) * 100);
    this.progressEl.textContent = `${pct}%`;
    if (this.progressBarEl) {
      this.progressBarEl.style.width = `${pct}%`;
    }
  }

  async _hide() {
    if (!this.container) return;
    this.container.classList.add('boot-fade-out');
    await this._delay(500);
    this.container.style.display = 'none';
    this.container.classList.remove('boot-fade-out');
  }

  _delay(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
