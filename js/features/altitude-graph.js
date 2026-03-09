/**
 * Altitude/Elevation graph renderer
 * Uses Canvas API (no external dependencies)
 */
export class AltitudeGraph {
  constructor(canvasId = 'altitude-canvas') {
    this.canvasId = canvasId;
    this.canvas = null;
    this.ctx = null;
    this.points = [];
    this.colors = {
      background: '#0a0a0a',
      grid: '#1a2a1a',
      line: '#00ff00',
      fill: 'rgba(0,255,0,0.1)',
      text: '#00ff00',
      accent: '#00ffff',
    };
  }

  init() {
    this.canvas = document.getElementById(this.canvasId);
    if (!this.canvas) return false;
    this.ctx = this.canvas.getContext('2d');
    return true;
  }

  /**
   * Render elevation profile
   * @param {Array} points - array of {altitude, timestamp, distance} objects
   */
  render(points) {
    if (!this.canvas || !this.ctx) {
      if (!this.init()) return;
    }

    const altPoints = points.filter((p) => p.altitude != null);
    if (altPoints.length < 2) {
      this._renderEmpty();
      return;
    }

    this.points = altPoints;
    const w = this.canvas.width;
    const h = this.canvas.height;
    const padding = { top: 20, right: 20, bottom: 30, left: 50 };

    this.ctx.clearRect(0, 0, w, h);

    // Background
    this.ctx.fillStyle = this.colors.background;
    this.ctx.fillRect(0, 0, w, h);

    const altitudes = altPoints.map((p) => p.altitude);
    const minAlt = Math.floor(Math.min(...altitudes) / 10) * 10;
    const maxAlt = Math.ceil(Math.max(...altitudes) / 10) * 10 + 10;
    const altRange = maxAlt - minAlt || 10;

    const chartW = w - padding.left - padding.right;
    const chartH = h - padding.top - padding.bottom;

    // Grid
    this._drawGrid(padding, chartW, chartH, minAlt, maxAlt);

    // Fill area
    this.ctx.beginPath();
    this.ctx.fillStyle = this.colors.fill;

    altPoints.forEach((p, i) => {
      const x = padding.left + (i / (altPoints.length - 1)) * chartW;
      const y = padding.top + chartH - ((p.altitude - minAlt) / altRange) * chartH;
      if (i === 0) this.ctx.moveTo(x, y);
      else this.ctx.lineTo(x, y);
    });

    this.ctx.lineTo(padding.left + chartW, padding.top + chartH);
    this.ctx.lineTo(padding.left, padding.top + chartH);
    this.ctx.closePath();
    this.ctx.fill();

    // Line
    this.ctx.beginPath();
    this.ctx.strokeStyle = this.colors.line;
    this.ctx.lineWidth = 2;

    altPoints.forEach((p, i) => {
      const x = padding.left + (i / (altPoints.length - 1)) * chartW;
      const y = padding.top + chartH - ((p.altitude - minAlt) / altRange) * chartH;
      if (i === 0) this.ctx.moveTo(x, y);
      else this.ctx.lineTo(x, y);
    });

    this.ctx.stroke();

    // Y axis labels
    this._drawYAxis(padding, chartH, minAlt, maxAlt);

    // Stats overlay
    this._drawStats(padding, w, h, altitudes);
  }

  _drawGrid(padding, chartW, chartH, minAlt, maxAlt) {
    const gridLines = 5;
    this.ctx.strokeStyle = this.colors.grid;
    this.ctx.lineWidth = 1;

    for (let i = 0; i <= gridLines; i++) {
      const y = padding.top + (i / gridLines) * chartH;
      this.ctx.beginPath();
      this.ctx.moveTo(padding.left, y);
      this.ctx.lineTo(padding.left + chartW, y);
      this.ctx.stroke();
    }
  }

  _drawYAxis(padding, chartH, minAlt, maxAlt) {
    const gridLines = 5;
    const altRange = maxAlt - minAlt;
    this.ctx.fillStyle = this.colors.text;
    this.ctx.font = '11px VT323, monospace';
    this.ctx.textAlign = 'right';

    for (let i = 0; i <= gridLines; i++) {
      const alt = maxAlt - (i / gridLines) * altRange;
      const y = padding.top + (i / gridLines) * chartH;
      this.ctx.fillText(`${Math.round(alt)}m`, padding.left - 5, y + 4);
    }
  }

  _drawStats(padding, w, h, altitudes) {
    const min = Math.min(...altitudes);
    const max = Math.max(...altitudes);
    const gain = altitudes.reduce((acc, alt, i) => {
      if (i === 0) return 0;
      const diff = alt - altitudes[i - 1];
      return acc + (diff > 0 ? diff : 0);
    }, 0);

    this.ctx.fillStyle = this.colors.accent;
    this.ctx.font = '12px VT323, monospace';
    this.ctx.textAlign = 'left';
    this.ctx.fillText(`MIN: ${Math.round(min)}m  MAX: ${Math.round(max)}m  GAIN: +${Math.round(gain)}m`, padding.left, h - 5);
  }

  _renderEmpty() {
    if (!this.canvas || !this.ctx) return;
    const w = this.canvas.width;
    const h = this.canvas.height;
    this.ctx.fillStyle = '#0a0a0a';
    this.ctx.fillRect(0, 0, w, h);
    this.ctx.fillStyle = '#00ff00';
    this.ctx.font = '16px VT323, monospace';
    this.ctx.textAlign = 'center';
    this.ctx.fillText('NO ALTITUDE DATA', w / 2, h / 2);
  }
}
