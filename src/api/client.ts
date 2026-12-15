import type {
  AuthSession,
  BehaviouralSignals,
  DashboardSnapshot,
  RecipientCategory,
  RiskAssessment,
  SystemSettings,
  Transaction,
  TrustedContact,
  UserRole,
} from '../types/quiethold';

// Keep Bearer token strictly in memory (never in localStorage/sessionStorage).
let memoryToken: string | null = null;

export function setAuthToken(token: string | null): void {
  memoryToken = token;
}

export function getAuthToken(): string | null {
  return memoryToken;
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers || {});
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (memoryToken) {
    headers.set('Authorization', `Bearer ${memoryToken}`);
  }

  const res = await fetch(`/api${path}`, {
    ...options,
    headers,
  });

  const text = await res.text();
  let data: unknown = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }

  if (!res.ok) {
    let errMsg = `Request failed (${res.status})`;
    if (data && typeof data === 'object' && 'error' in data) {
      const val = (data as { error?: unknown }).error;
      if (typeof val === 'string' && val.length > 0) {
        errMsg = val;
      }
    }
    throw new Error(errMsg);
  }

  return data as T;
}

export const apiClient = {
  async demoLogin(role: UserRole): Promise<AuthSession> {
    const session = await request<AuthSession>('/auth/demo-login', {
      method: 'POST',
      body: JSON.stringify({ role }),
    });
    setAuthToken(session.token);
    return session;
  },

  async getDashboard(): Promise<DashboardSnapshot> {
    return request<DashboardSnapshot>('/dashboard');
  },

  async previewRisk(payload: {
    signals: BehaviouralSignals;
    amount: number;
    isNewRecipient: boolean;
    recipientCategory: RecipientCategory;
  }): Promise<RiskAssessment> {
    const res = await request<{ assessment: RiskAssessment }>('/risk/preview', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return res.assessment;
  },

  async initiatePayment(payload: {
    recipientId?: string;
    recipientName: string;
    recipientAccount: string;
    recipientIfsc: string;
    recipientCategory: RecipientCategory;
    isNewRecipient: boolean;
    amount: number;
    description: string;
    idempotencyKey: string;
    signals: BehaviouralSignals;
  }): Promise<Transaction> {
    const res = await request<{ transaction: Transaction }>('/payments', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return res.transaction;
  },

  async confirmMediumReview(
    txId: string,
    action: 'PROCEED' | 'CANCEL'
  ): Promise<Transaction> {
    const res = await request<{ transaction: Transaction }>(
      `/payments/${encodeURIComponent(txId)}/review-confirm`,
      {
        method: 'POST',
        body: JSON.stringify({ action }),
      }
    );
    return res.transaction;
  },

  async decideHold(
    txId: string,
    decision: 'APPROVE' | 'REJECT',
    note?: string
  ): Promise<Transaction> {
    const res = await request<{ transaction: Transaction }>(
      `/holds/${encodeURIComponent(txId)}/decide`,
      {
        method: 'POST',
        body: JSON.stringify({ decision, note }),
      }
    );
    return res.transaction;
  },

  async updateBankReview(
    txId: string,
    bankReviewStatus: Transaction['bankReviewStatus'],
    note: string
  ): Promise<Transaction> {
    const res = await request<{ transaction: Transaction }>(
      `/transactions/${encodeURIComponent(txId)}/bank-review`,
      {
        method: 'POST',
        body: JSON.stringify({ bankReviewStatus, note }),
      }
    );
    return res.transaction;
  },

  async updateTrustedContact(payload: {
    action: 'ADD' | 'EDIT' | 'REMOVE';
    name: string;
    relationship: string;
    phone: string;
    holdTimeoutMinutes: number;
    cooldownDemoAccelerated: boolean;
  }): Promise<TrustedContact> {
    const res = await request<{ trustedContact: TrustedContact }>('/trusted-contacts', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return res.trustedContact;
  },

  async cancelPendingTrustedContact(): Promise<TrustedContact> {
    const res = await request<{ trustedContact: TrustedContact }>(
      '/trusted-contacts/cancel-pending',
      { method: 'POST' }
    );
    return res.trustedContact;
  },

  async markNotificationsRead(): Promise<void> {
    await request<{ ok: boolean }>('/notifications/read-all', { method: 'POST' });
  },

  async updateSettings(settings: Partial<SystemSettings>): Promise<SystemSettings> {
    const res = await request<{ settings: SystemSettings }>('/settings', {
      method: 'PATCH',
      body: JSON.stringify(settings),
    });
    return res.settings;
  },

  async resetDemoData(): Promise<void> {
    await request<{ ok: boolean }>('/demo/reset', { method: 'POST' });
  },

  async downloadCsvReport(): Promise<void> {
    const headers = new Headers();
    if (memoryToken) {
      headers.set('Authorization', `Bearer ${memoryToken}`);
    }
    const res = await fetch('/api/analytics/export-csv', { headers });
    if (!res.ok) throw new Error('Failed to export CSV report.');
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'quiethold-demo-report.csv';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  },
};
