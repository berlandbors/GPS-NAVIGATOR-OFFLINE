import { CONFIG } from '../config.js';

/**
 * AIPredictor - provides GPS smoothing and predictions using trained network
 */
export class AIPredictor {
  constructor(network) {
    this.network = network;
    this.positionHistory = [];
    this.maxHistory = CONFIG.GPS.SMOOTH_COUNT;
  }

  /**
   * Smooth GPS position using weighted average of history
   */
  smoothPosition(position) {
    const { latitude, longitude, accuracy } = position.coords;

    this.positionHistory.push({ latitude, longitude, accuracy: accuracy || 100, timestamp: Date.now() });
    if (this.positionHistory.length > this.maxHistory) {
      this.positionHistory.shift();
    }

    if (this.positionHistory.length < 2) {
      return { latitude, longitude, accuracy };
    }

    // Weighted average - more recent positions get higher weight
    let totalWeight = 0;
    let smoothLat = 0;
    let smoothLng = 0;

    this.positionHistory.forEach((pos, idx) => {
      const weight = (idx + 1) * (1 / (pos.accuracy + 1));
      smoothLat += pos.latitude * weight;
      smoothLng += pos.longitude * weight;
      totalWeight += weight;
    });

    return {
      latitude: smoothLat / totalWeight,
      longitude: smoothLng / totalWeight,
      accuracy: accuracy,
    };
  }

  /**
   * Predict GPS quality for current context
   */
  predictQuality(lat, lng, accuracy, speed = 0) {
    const now = new Date();
    const inputs = [
      now.getHours() / 23,
      now.getDay() / 6,
      ((lat % 1) + 1) / 2,
      ((lng % 1) + 1) / 2,
      Math.min((accuracy || 100) / 100, 1),
      Math.min((speed || 0) / 30, 1),
    ];

    const outputs = this.network.predict(inputs);
    return {
      predictedAccuracy: outputs[0],
      shouldUpdate: outputs[1] > 0.5,
      lowPowerMode: outputs[2] > 0.5,
      confidence: outputs[0],
    };
  }

  clearHistory() {
    this.positionHistory = [];
  }
}
