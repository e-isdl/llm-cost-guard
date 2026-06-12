import { CostStorage } from './storage';
import { BudgetTracker } from './budget';
import { AlertDispatcher } from './alerts';
import { CostGuardConfig, CostRecord, LLMProvider } from './types';
import { calculateCost } from './pricing';
import { randomUUID } from 'crypto';

export interface LLMRequest {
  provider: LLMProvider;
  model: string;
  inputTokens: number;
  outputTokens: number;
  requestId?: string;
  metadata?: Record<string, unknown>;
}

export class CostGuardMiddleware {
  private storage: CostStorage;
  private budgetTracker: BudgetTracker;
  private alertDispatcher: AlertDispatcher;
  private config: CostGuardConfig;

  constructor(config: CostGuardConfig) {
    this.config = config;
    this.storage = new CostStorage();
    this.budgetTracker = new BudgetTracker(config, this.storage);
    this.alertDispatcher = new AlertDispatcher(config.alerts);
  }

  async trackRequest(request: LLMRequest): Promise<CostRecord> {
    const { inputCost, outputCost, totalCost } = calculateCost(
      request.provider,
      request.model,
      request.inputTokens,
      request.outputTokens,
      this.config.customPricing
    );

    const record: CostRecord = {
      id: randomUUID(),
      timestamp: new Date(),
      provider: request.provider,
      model: request.model,
      inputTokens: request.inputTokens,
      outputTokens: request.outputTokens,
      totalTokens: request.inputTokens + request.outputTokens,
      inputCost,
      outputCost,
      totalCost,
      requestId: request.requestId,
      metadata: request.metadata,
    };

    this.storage.addRecord(record);

    const allRecords = this.storage.getRecords();
    const status = this.budgetTracker.checkBudgets(allRecords);

    if (status.alerts.length > 0) {
      await this.alertDispatcher.dispatch(status.alerts);
    }

    if (this.budgetTracker.shouldBlock()) {
      throw new Error('Budget exceeded. Request blocked by llm-cost-guard.');
    }

    return record;
  }

  getStatus() {
    const allRecords = this.storage.getRecords();
    return this.budgetTracker.checkBudgets(allRecords);
  }

  getSummary(period: 'hour' | 'day' | 'week' | 'month') {
    const now = new Date();
    let startDate: Date;

    switch (period) {
      case 'hour':
        startDate = new Date(now.getTime() - 60 * 60 * 1000);
        break;
      case 'day':
        startDate = new Date(now);
        startDate.setHours(0, 0, 0, 0);
        break;
      case 'week':
        startDate = new Date(now);
        startDate.setDate(now.getDate() - now.getDay());
        startDate.setHours(0, 0, 0, 0);
        break;
      case 'month':
        startDate = new Date(now.getFullYear(), now.getMonth(), 1);
        break;
    }

    return this.storage.getSummary(period, startDate!, now);
  }
}
