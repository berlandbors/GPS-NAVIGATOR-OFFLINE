/**
 * SimpleNeuralNetwork - Feed-forward neural network with backpropagation
 * Architecture: 6 inputs -> 8 hidden -> 3 outputs
 */
export class SimpleNeuralNetwork {
  constructor(inputSize = 6, hiddenSize = 8, outputSize = 3) {
    this.inputSize = inputSize;
    this.hiddenSize = hiddenSize;
    this.outputSize = outputSize;
    this.learningRate = 0.1;
    this.trainingCount = 0;

    this._initWeights();
  }

  _initWeights() {
    this.weightsIH = this._randomMatrix(this.hiddenSize, this.inputSize);
    this.weightsHO = this._randomMatrix(this.outputSize, this.hiddenSize);
    this.biasH = this._randomArray(this.hiddenSize);
    this.biasO = this._randomArray(this.outputSize);
  }

  _randomMatrix(rows, cols) {
    return Array.from({ length: rows }, () =>
      Array.from({ length: cols }, () => (Math.random() * 2 - 1) * 0.5)
    );
  }

  _randomArray(size) {
    return Array.from({ length: size }, () => (Math.random() * 2 - 1) * 0.1);
  }

  sigmoid(x) {
    // Clamp to [-500, 500]: Math.exp(500) ≈ 5e217 which stays well below Number.MAX_VALUE (1.8e308),
    // while Math.exp(-500) rounds to 0. Values beyond ±500 never occur with LR=0.1 on normalized inputs.
    return 1 / (1 + Math.exp(-Math.max(-500, Math.min(500, x))));
  }

  sigmoidDerivative(x) {
    const s = this.sigmoid(x);
    return s * (1 - s);
  }

  forward(inputs) {
    // Hidden layer
    this.hiddenInputs = this.weightsIH.map((row, i) =>
      row.reduce((sum, w, j) => sum + w * inputs[j], 0) + this.biasH[i]
    );
    this.hiddenOutputs = this.hiddenInputs.map((x) => this.sigmoid(x));

    // Output layer
    this.outputInputs = this.weightsHO.map((row, i) =>
      row.reduce((sum, w, j) => sum + w * this.hiddenOutputs[j], 0) + this.biasO[i]
    );
    this.outputs = this.outputInputs.map((x) => this.sigmoid(x));

    return this.outputs;
  }

  train(inputs, targets) {
    this.forward(inputs);

    // Output error
    const outputErrors = targets.map((t, i) => t - this.outputs[i]);
    const outputDeltas = outputErrors.map((e, i) =>
      e * this.sigmoidDerivative(this.outputInputs[i])
    );

    // Hidden error
    const hiddenErrors = this.weightsHO[0].map((_, j) =>
      this.weightsHO.reduce((sum, row, i) => sum + row[j] * outputDeltas[i], 0)
    );
    const hiddenDeltas = hiddenErrors.map((e, i) =>
      e * this.sigmoidDerivative(this.hiddenInputs[i])
    );

    // Update weights HO
    this.weightsHO = this.weightsHO.map((row, i) =>
      row.map((w, j) => w + this.learningRate * outputDeltas[i] * this.hiddenOutputs[j])
    );
    this.biasO = this.biasO.map((b, i) => b + this.learningRate * outputDeltas[i]);

    // Update weights IH
    this.weightsIH = this.weightsIH.map((row, i) =>
      row.map((w, j) => w + this.learningRate * hiddenDeltas[i] * inputs[j])
    );
    this.biasH = this.biasH.map((b, i) => b + this.learningRate * hiddenDeltas[i]);

    this.trainingCount++;
    const mse = outputErrors.reduce((sum, e) => sum + e * e, 0) / outputErrors.length;
    return mse;
  }

  predict(inputs) {
    return this.forward(inputs);
  }

  exportWeights() {
    return {
      version: 1,
      inputSize: this.inputSize,
      hiddenSize: this.hiddenSize,
      outputSize: this.outputSize,
      learningRate: this.learningRate,
      trainingCount: this.trainingCount,
      weightsIH: this.weightsIH,
      weightsHO: this.weightsHO,
      biasH: this.biasH,
      biasO: this.biasO,
      exportedAt: new Date().toISOString(),
    };
  }

  importWeights(data) {
    if (!data || data.version !== 1) throw new Error('Invalid weights format');
    if (data.inputSize !== this.inputSize ||
        data.hiddenSize !== this.hiddenSize ||
        data.outputSize !== this.outputSize) {
      throw new Error('Network architecture mismatch');
    }
    this.learningRate = data.learningRate || 0.1;
    this.trainingCount = data.trainingCount || 0;
    this.weightsIH = data.weightsIH;
    this.weightsHO = data.weightsHO;
    this.biasH = data.biasH;
    this.biasO = data.biasO;
  }

  reset() {
    this._initWeights();
    this.trainingCount = 0;
  }
}
