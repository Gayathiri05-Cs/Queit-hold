import type {
  BehaviouralSignals,
  RiskAssessment,
  UserProfile,
} from '../../src/types/quiethold';

export interface RiskEvaluationContext {
  payer: UserProfile;
  recipientCategory: string;
  isNewRecipient: boolean;
  amount: number;
}

export interface RiskEngine {
  readonly version: string;
  evaluate(signals: BehaviouralSignals, context: RiskEvaluationContext): RiskAssessment;
}
