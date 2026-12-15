# QuietHold Machine Learning Architecture

> **Status Notice:** QuietHold v1.0 runs a **transparent, deterministic weighted scoring engine** (`BaselineWeightedRiskEngine`) in production-prototype mode. The ML layer documented here provides a modular `RiskEngine` interface and shadow comparison hook so trained models can be deployed without rewriting application routes. No unvalidated ML model is claimed as active.

## 1. Modular Interface (`server/risk-engine/types.ts`)

Every risk engine implements:
```ts
export interface RiskEngine {
  readonly version: string;
  evaluate(signals: BehaviouralSignals, context: RiskEvaluationContext): RiskAssessment;
}
```

## 2. Privacy-Preserving Feature Extraction

All features are derived strictly from **in-app payment interaction events** and **OS-level boolean availability flags**—never call audio, contact lists, OTPs, or PINs:

| Feature | Type | Source |
| :--- | :--- | :--- |
| `call_active` | binary `{0, 1}` | Android `AudioManager.getMode()` (simulated in web demo) |
| `screen_sharing` | binary `{0, 1}` | Android 15 `WindowManager.addScreenRecordingCallback` (simulated in web demo) |
| `new_payee` | binary `{0, 1}` | Historical ledger lookup |
| `amount_ratio` | float | `current_amount / rolling_90d_median_amount` |
| `typing_burst_count` | int | In-app keypad cluster count (pause > 900ms) |
| `typing_pause_duration` | float (sec) | Max inter-keystroke pause on in-app account keypad |
| `typing_corrections` | int | Backspace count on in-app account keypad |

## 3. Training Pipeline (Scikit-Learn -> ONNX)

1. **Models Evaluated**:
   - `LogisticRegression(class_weight="balanced")` for calibrated probability interpretability.
   - `HistGradientBoostingClassifier` for non-linear interactions (e.g., `call_active && segmented_typing` with moderate amounts).
2. **Validation Protocol**:
   - Stratified K-fold cross-validation + temporal split.
   - Track **False Positive Rate (FPR)** on benign elder-assisted payments (e.g. calling a family member while paying a merchant) and **False Negative Rate (FNR)** on coached digital-arrest scenarios.
3. **ONNX Export & Runtime**:
   - Export fitted scikit-learn pipeline via `skl2onnx` to `models/coercion_model.onnx`.
   - Load in Node.js via `onnxruntime-node` inside `OnnxRuntimeRiskEngine` (`server/risk-engine/mlIntegration.ts`).
   - Run shadow-mode evaluation (`shadowMlProbability`) alongside the weighted rule engine before promoting to primary decisioning.
