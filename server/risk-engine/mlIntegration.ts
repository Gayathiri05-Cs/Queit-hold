import type { BehaviouralSignals, RiskAssessment } from '../../src/types/quiethold';
import type { RiskEngine, RiskEvaluationContext } from './types';

export interface MlFeatureVector {
  callActive: number;
  screenSharing: number;
  newPayee: number;
  amountRatio: number;
  typingBurstCount: number;
  typingPauseDurationSec: number;
  typingCorrections: number;
}

/**
 * Shadow logistic formula for architectural demonstration of how an exported
 * scikit-learn Logistic Regression / Gradient Boosting model will plug into
 * QuietHold's modular RiskEngine interface.
 *
 * NOTE: Coefficients below are illustrative placeholders, NOT a clinically
 * or empirically validated production model.
 */
export function computeShadowLogisticProbability(f: MlFeatureVector): number {
  const z =
    -3.1 +
    1.15 * f.callActive +
    1.75 * f.screenSharing +
    0.95 * f.newPayee +
    0.18 * Math.min(f.amountRatio, 15) +
    0.45 * Math.min(f.typingBurstCount, 6) +
    0.35 * Math.min(f.typingPauseDurationSec, 6) +
    0.22 * Math.min(f.typingCorrections, 5);

  const prob = 1 / (1 + Math.exp(-z));
  return Number((prob * 100).toFixed(1));
}

/**
 * Future ONNX Runtime integration adapter.
 * When a model (`models/coercion_gbdt.onnx`) is trained via scikit-learn and
 * exported to ONNX, this class implements the exact `RiskEngine` interface
 * without requiring changes to transaction routes or UI components.
 */
export class OnnxRuntimeRiskEngine implements RiskEngine {
  public readonly version = '0.0.0-onnx-adapter-ready';
  private readonly fallback: RiskEngine;

  constructor(fallbackEngine: RiskEngine) {
    this.fallback = fallbackEngine;
  }

  public evaluate(
    signals: BehaviouralSignals,
    context: RiskEvaluationContext
  ): RiskAssessment {
    // Architectural hook: in production with onnxruntime-node installed and a
    // validated `.onnx` artifact loaded, execute InferenceSession.run(tensor).
    // Currently delegates deterministically to the transparent baseline engine.
    return this.fallback.evaluate(signals, context);
  }
}
