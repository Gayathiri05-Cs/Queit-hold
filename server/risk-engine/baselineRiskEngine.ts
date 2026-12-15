import type {
  BehaviouralSignals,
  RiskAssessment,
  RiskClassification,
  RiskFactorBreakdown,
} from '../../src/types/quiethold';
import type { RiskEngine, RiskEvaluationContext } from './types';
import { computeShadowLogisticProbability } from './mlIntegration';

export class BaselineWeightedRiskEngine implements RiskEngine {
  public readonly version = '1.0.0-weighted-demo';

  public evaluate(
    signals: BehaviouralSignals,
    context: RiskEvaluationContext
  ): RiskAssessment {
    const usualAvg = Math.max(1, context.payer.averageTransactionAmount || 40000);
    const amountRatio = Number((context.amount / usualAvg).toFixed(2));

    const isSegmentedTyping =
      signals.typingMode === 'DICTATED' ||
      signals.typingBurstCount >= 2 ||
      signals.maxPauseMs >= 1000;

    const hasMultipleCorrections =
      signals.typingCorrections >= 2 || signals.pastedDetected;

    let amountPoints = 0;
    let amountDesc = `Amount is ${amountRatio}x the payer's usual ₹${usualAvg.toLocaleString('en-IN')} average.`;
    if (amountRatio >= 5) {
      amountPoints = 20;
      amountDesc = `Transaction amount is ${amountRatio}x the user's usual average (₹${usualAvg.toLocaleString('en-IN')}).`;
    } else if (amountRatio >= 2.5) {
      amountPoints = 14;
      amountDesc = `Transaction amount is ${amountRatio}x above typical baseline.`;
    } else if (amountRatio >= 1.5) {
      amountPoints = 8;
      amountDesc = `Moderately elevated amount (${amountRatio}x usual average).`;
    }

    const factors: RiskFactorBreakdown[] = [
      {
        id: 'call_active',
        label: 'Active Call During Payment',
        weight: 15,
        points: signals.callActive ? 15 : 0,
        active: signals.callActive,
        description: signals.callActive
          ? `Live ${signals.callType === 'VOIP_SIMULATED' ? 'internet / VoIP' : 'cellular'} call activity simulated during payment entry.`
          : 'No active call signal reported.',
        source: 'SIMULATED_DEVICE_SIGNAL',
      },
      {
        id: 'screen_sharing',
        label: 'Screen Sharing / Remote Cast',
        weight: 25,
        points: signals.screenSharing ? 25 : 0,
        active: signals.screenSharing,
        description: signals.screenSharing
          ? 'Screen-sharing signal active during sensitive payment step.'
          : 'No active screen-sharing session detected.',
        source: 'SIMULATED_DEVICE_SIGNAL',
      },
      {
        id: 'new_payee',
        label: 'First-Time / New Recipient',
        weight: 15,
        points: context.isNewRecipient || signals.newPayee ? 15 : 0,
        active: context.isNewRecipient || signals.newPayee,
        description:
          context.isNewRecipient || signals.newPayee
            ? 'Recipient has no prior verified payment history with this payer.'
            : 'Existing verified recipient from payer history.',
        source: 'REAL_APP_INPUT',
      },
      {
        id: 'unusual_amount',
        label: 'Unusual Transaction Amount',
        weight: 20,
        points: amountPoints,
        active: amountPoints > 0,
        description: amountDesc,
        source: 'REAL_APP_INPUT',
      },
      {
        id: 'segmented_typing',
        label: 'Dictated / Segmented Account Typing',
        weight: 20,
        points: isSegmentedTyping ? 20 : 0,
        active: isSegmentedTyping,
        description: isSegmentedTyping
          ? `Account number entered in ${Math.max(2, signals.typingBurstCount)} bursts with pauses up to ${Math.round(signals.maxPauseMs)}ms.`
          : 'Account number entered in a steady, continuous cadence.',
        source: 'REAL_APP_INPUT',
      },
      {
        id: 'typing_corrections',
        label: 'Typing Corrections or Paste Pattern',
        weight: 5,
        points: hasMultipleCorrections ? 5 : 0,
        active: hasMultipleCorrections,
        description: hasMultipleCorrections
          ? `${signals.typingCorrections} backspace corrections${signals.pastedDetected ? ' and pasted digits' : ''} recorded on in-app keypad.`
          : 'Minimal corrections during keypad entry.',
        source: 'REAL_APP_INPUT',
      },
    ];

    let contextBonus = 0;
    const reasons: string[] = [];

    if (signals.callActive) {
      reasons.push(
        `Call activity detected during payment (${signals.callType === 'VOIP_SIMULATED' ? 'internet call simulation' : 'phone call simulation'}).`
      );
    }
    if (signals.screenSharing) {
      reasons.push('Screen-sharing signal detected during payment entry.');
    }
    if (context.isNewRecipient || signals.newPayee) {
      reasons.push('New recipient with no prior payment history.');
    }
    if (isSegmentedTyping) {
      reasons.push(
        `Account number entered in ${Math.max(2, signals.typingBurstCount)} bursts with pauses (max ${Math.round(signals.maxPauseMs)}ms), consistent with dictated entry.`
      );
    }
    if (amountPoints > 0) {
      reasons.push(
        `Transaction amount is ${amountRatio}x the payer's usual ₹${usualAvg.toLocaleString('en-IN')} average.`
      );
    }
    if (hasMultipleCorrections) {
      reasons.push(
        `Multiple keypad corrections (${signals.typingCorrections}) detected while entering account details.`
      );
    }

    if (signals.rapidInitiation) {
      contextBonus += 3;
      reasons.push('Rapid payment initiation immediately after opening session.');
    }
    if (signals.repeatedAttempts) {
      contextBonus += 3;
      reasons.push('Repeated high-value payment attempts in short succession.');
    }
    if (signals.unusualRecipientBehaviour) {
      contextBonus += 4;
      reasons.push('Recipient category flagged for elevated impersonation risk.');
    }

    const baseScore = factors.reduce((sum, f) => sum + f.points, 0);
    const score = Math.min(100, Math.max(0, Math.round(baseScore + contextBonus)));

    let classification: RiskClassification = 'LOW';
    let recommendedAction: RiskAssessment['recommendedAction'] = 'PROCESS_SWITCH';

    if (score >= 60) {
      classification = 'HIGH';
      recommendedAction = 'QUIET_HOLD';
    } else if (score >= 30) {
      classification = 'MEDIUM';
      recommendedAction = 'SECURITY_REVIEW';
    }

    if (reasons.length === 0) {
      reasons.push('No coercion indicators detected. Behavioural cadence and payee profile match normal baseline.');
    }

    const shadowMlProbability = computeShadowLogisticProbability({
      callActive: signals.callActive ? 1 : 0,
      screenSharing: signals.screenSharing ? 1 : 0,
      newPayee: context.isNewRecipient || signals.newPayee ? 1 : 0,
      amountRatio,
      typingBurstCount: signals.typingBurstCount,
      typingPauseDurationSec: signals.maxPauseMs / 1000,
      typingCorrections: signals.typingCorrections,
    });

    return {
      score,
      classification,
      reasons,
      factors,
      recommendedAction,
      engineVersion: this.version,
      modelType: 'WEIGHTED_TRANSPARENT',
      shadowMlProbability,
    };
  }
}

export const baselineRiskEngine = new BaselineWeightedRiskEngine();
