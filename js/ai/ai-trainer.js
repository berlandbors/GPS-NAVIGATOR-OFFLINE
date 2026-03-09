import { CONFIG, DB_STORES } from '../config.js';
import { db } from '../db.js';
import { SimpleNeuralNetwork } from './neural-network.js';

/**
 * AI Trainer - manages training data collection and neural network training
 */
export class AITrainer {
  constructor(network) {
    this.network = network;
    this.trainingBuffer = [];
    this.stats = {
      totalSamples: 0,
      avgAccuracy: 0,
      bestAccuracy: Infinity,
      worstAccuracy: 0,
      lastError: 0,
    };
  }

  async init() {
    await this._loadWeights();
    await this._loadStats();
  }

  /**
   * Collect training sample from GPS position
   */
  collectSample(position) {
    const { latitude, longitude, accuracy, speed, altitude } = position.coords;
    const now = new Date();

    const input = this._normalizeInput({
      hour: now.getHours(),
      dayOfWeek: now.getDay(),
      lat: latitude,
      lng: longitude,
      accuracy: accuracy || 100,
      speed: speed || 0,
    });

    const target = [
      Math.max(0, 1 - (accuracy || 100) / 100),
      accuracy < 30 ? 1 : 0,
      (speed || 0) < 0.5 ? 1 : 0,
    ];

    return { input, target, raw: { latitude, longitude, accuracy, speed, altitude, timestamp: Date.now() } };
  }

  /**
   * Add sample to buffer and train if buffer full
   */
  async trainOnSample(position) {
    const sample = this.collectSample(position);
    this.trainingBuffer.push(sample);

    const error = this.network.train(sample.input, sample.target);
    this.stats.lastError = error;
    this.stats.totalSamples++;

    const acc = position.coords.accuracy || 100;
    this.stats.avgAccuracy = (this.stats.avgAccuracy * (this.stats.totalSamples - 1) + acc) / this.stats.totalSamples;
    if (acc < this.stats.bestAccuracy) this.stats.bestAccuracy = acc;
    if (acc > this.stats.worstAccuracy) this.stats.worstAccuracy = acc;

    // Save periodically
    if (this.network.trainingCount % CONFIG.AI.SAVE_INTERVAL === 0) {
      await this._saveWeights();
      await this._saveTrainingData(sample);
    }

    return error;
  }

  /**
   * Normalize input for neural network
   */
  _normalizeInput({ hour, dayOfWeek, lat, lng, accuracy, speed }) {
    return [
      hour / 23,
      dayOfWeek / 6,
      ((lat % 1) + 1) / 2,
      ((lng % 1) + 1) / 2,
      Math.min(accuracy / 100, 1),
      Math.min((speed || 0) / 30, 1),
    ];
  }

  async _saveWeights() {
    try {
      const weights = this.network.exportWeights();
      await db.put(DB_STORES.AI_WEIGHTS, { id: 'current', ...weights });
    } catch (e) {
      console.error('Failed to save AI weights:', e);
    }
  }

  async _loadWeights() {
    try {
      const saved = await db.get(DB_STORES.AI_WEIGHTS, 'current');
      if (saved) {
        this.network.importWeights(saved);
        console.log(`AI: Loaded weights (${saved.trainingCount} training cycles)`);
      }
    } catch (e) {
      console.warn('Failed to load AI weights, starting fresh:', e);
    }
  }

  async _saveTrainingData(sample) {
    try {
      await db.add(DB_STORES.AI_TRAINING, {
        ...sample.raw,
        mse: this.stats.lastError,
      });
    } catch (e) {
      console.error('Failed to save training data:', e);
    }
  }

  async _loadStats() {
    try {
      const count = await db.count(DB_STORES.AI_TRAINING);
      this.stats.totalSamples = Math.max(this.stats.totalSamples, count);
    } catch (e) {
      console.warn('Failed to load AI stats:', e);
    }
  }

  getStats() {
    return { ...this.stats, trainingCount: this.network.trainingCount };
  }

  async exportModel() {
    const weights = this.network.exportWeights();
    const stats = this.getStats();
    return { weights, stats, version: CONFIG.APP_VERSION, exportedAt: new Date().toISOString() };
  }

  async importModel(modelData) {
    if (!modelData?.weights) throw new Error('Invalid model data');
    this.network.importWeights(modelData.weights);
    await this._saveWeights();
  }

  async resetModel() {
    this.network.reset();
    await db.clear(DB_STORES.AI_WEIGHTS);
    await db.clear(DB_STORES.AI_TRAINING);
    this.stats = { totalSamples: 0, avgAccuracy: 0, bestAccuracy: Infinity, worstAccuracy: 0, lastError: 0 };
  }
}
