# QuietHold — *"Is the payer free?"*

> **Detect the coaching. Hold the payment quietly. Protect the person.**
> Built for **OMRHACK '26** by **Team Void Breakers** (St. Joseph's College of Engineering).

---

## Core Principle

Conventional bank authentication (PIN, OTP, device binding) verifies **who** is paying. In digital-arrest, impersonation, and fake-investment scams, fraudsters coach victims over live calls and screen-sharing sessions to execute transfers themselves.

**QuietHold** adds a coercion-aware security layer before settlement:
1. Collects in-app typing cadence (bursts, pauses, corrections) alongside explicit simulated device signals (active call, screen sharing) and contextual ratios.
2. Computes a transparent weighted risk score (`0–100`) on the server.
3. For High-Risk (`60–100`) payments, engages a **Quiet Hold**: reserves funds without debiting permanently, displays a calm neutral `"Submitted"` status to the payer so a watching scammer is not alerted, and sends an urgent verification request to the payer's **Trusted Person**.
4. Automatically unblocks reserved funds if the hold timer expires (`60s` accelerated demo mode or `60m` real-time policy).

> **Important Prototype Disclosure:** QuietHold uses a **simulated bank payment switch** and a **local persistent JSON store** (`data/quiethold-db.json`). It does **not** connect to live UPI, NPCI, or real banking rails.

---

## Architecture

- **Frontend (`src/`)**: React 19, TypeScript, Vite, Tailwind CSS v4 (dark & light themes), Lucide icons, Motion, Recharts.
- **Backend (`server.ts`, `server/`)**: Express REST API, HMAC-SHA256 Bearer session tokens, RBAC middleware, atomic mutex-locked persistence, background expiry sweeper, and modular `RiskEngine`.
- **ML Readiness (`server/risk-engine/`, `docs/ml-architecture.md`, `data/synthetic_coercion_dataset.csv`)**: Modular `RiskEngine` interface ready for scikit-learn → ONNX Runtime integration.

---

## Running Locally

```bash
npm install
npm run dev
```

Visit `http://localhost:3000`. Use **Start Guided Demo** or the top-bar role switcher (**Payer: Lakshmi**, **Trusted: Priya**, **Bank Admin**) to walk through the complete transaction lifecycle.
