/**
 * Compass module using DeviceOrientation API
 */
export class Compass {
  constructor() {
    this.heading = null;
    this.isSupported = false;
    this.isActive = false;
    this._listeners = [];
    this._handleOrientation = this._handleOrientation.bind(this);
  }

  /**
   * Check if compass is supported
   */
  async checkSupport() {
    // iOS 13+ requires permission
    if (typeof DeviceOrientationEvent !== 'undefined') {
      if (typeof DeviceOrientationEvent.requestPermission === 'function') {
        try {
          const perm = await DeviceOrientationEvent.requestPermission();
          this.isSupported = perm === 'granted';
        } catch (e) {
          this.isSupported = false;
        }
      } else {
        this.isSupported = true;
      }
    }
    return this.isSupported;
  }

  /**
   * Start compass
   */
  async start() {
    const supported = await this.checkSupport();
    if (!supported) {
      throw new Error('Compass not supported or permission denied');
    }

    window.addEventListener('deviceorientationabsolute', this._handleOrientation, true);
    window.addEventListener('deviceorientation', this._handleOrientation, true);
    this.isActive = true;
  }

  /**
   * Stop compass
   */
  stop() {
    window.removeEventListener('deviceorientationabsolute', this._handleOrientation, true);
    window.removeEventListener('deviceorientation', this._handleOrientation, true);
    this.isActive = false;
    this.heading = null;
  }

  /**
   * Register heading change listener
   */
  onHeading(callback) {
    this._listeners.push(callback);
    return () => {
      this._listeners = this._listeners.filter((l) => l !== callback);
    };
  }

  _handleOrientation(event) {
    let heading = null;

    // iOS: webkitCompassHeading
    if (event.webkitCompassHeading !== undefined) {
      heading = event.webkitCompassHeading;
    }
    // Android: alpha in absolute mode
    else if (event.absolute && event.alpha !== null) {
      heading = 360 - event.alpha;
    }
    // Non-absolute fallback
    else if (event.alpha !== null) {
      heading = 360 - event.alpha;
    }

    if (heading !== null) {
      this.heading = (heading + 360) % 360;
      this._listeners.forEach((cb) => {
        try {
          cb(this.heading);
        } catch (e) {
          console.error('Compass listener error:', e);
        }
      });
    }
  }

  /**
   * Get compass direction label
   */
  static getDirectionLabel(heading) {
    const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
    const idx = Math.round(heading / 45) % 8;
    return dirs[idx];
  }

  /**
   * Render compass SVG rose
   */
  static renderRose(heading, containerId) {
    const container = document.getElementById(containerId);
    if (!container) return;

    container.innerHTML = `
      <svg viewBox="0 0 100 100" width="120" height="120" class="compass-rose" aria-label="Compass heading ${Math.round(heading)} degrees">
        <circle cx="50" cy="50" r="48" fill="none" stroke="#00ff00" stroke-width="1"/>
        <circle cx="50" cy="50" r="3" fill="#00ffff"/>
        <!-- Tick marks -->
        ${[0,45,90,135,180,225,270,315].map(a => {
          const r1 = 42, r2 = 48;
          const rad = (a - 90) * Math.PI / 180;
          const x1 = 50 + r1 * Math.cos(rad);
          const y1 = 50 + r1 * Math.sin(rad);
          const x2 = 50 + r2 * Math.cos(rad);
          const y2 = 50 + r2 * Math.sin(rad);
          return `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="#00ff00" stroke-width="1.5"/>`;
        }).join('')}
        <!-- Needle pointing North -->
        <g transform="rotate(${heading.toFixed(1)}, 50, 50)">
          <polygon points="50,10 46,50 50,45 54,50" fill="#ff0000"/>
          <polygon points="50,90 46,50 50,55 54,50" fill="#00ff00"/>
        </g>
        <!-- Cardinal labels -->
        <text x="50" y="8" text-anchor="middle" fill="#ff0000" font-size="8" font-family="VT323,monospace">N</text>
        <text x="94" y="53" text-anchor="middle" fill="#00ff00" font-size="7" font-family="VT323,monospace">E</text>
        <text x="50" y="98" text-anchor="middle" fill="#00ff00" font-size="7" font-family="VT323,monospace">S</text>
        <text x="6" y="53" text-anchor="middle" fill="#00ff00" font-size="7" font-family="VT323,monospace">W</text>
      </svg>
      <div class="compass-reading">${Math.round(heading)}° ${Compass.getDirectionLabel(heading)}</div>
    `;
  }
}
