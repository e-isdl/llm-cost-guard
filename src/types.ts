export interface CostRecord {
  id: string;
  timestamp: Date;
  provider: LLMProvider;
  model: string;
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
  inputCost: number;
  outputCost: number;
  totalCost: number;
  requestId?: string;
  metadata?: Record<string, unknown>;
}

export type LLMProvider = 'openai' | 'anthropic' | 'google' | 'aws-bedrock' | 'custom';

export interface ModelPricing {
  provider: LLMProvider;
  model: string;
  inputPricePer1k: number;
  outputPricePer1k: number;
  currency: string;
  lastUpdated: Date;
}

export interface BudgetConfig {
  dailyLimit: number;
  weeklyLimit: number;
  monthlyLimit: number;
  alertThresholds: number[];
  currency: string;
}

export interface AlertConfig {
  console: boolean;
  file?: string;
  webhook?: string;
  slack?: string;
}

export interface CostGuardConfig {
  budgets: BudgetConfig;
  alerts: AlertConfig;
  customPricing?: ModelPricing[];
  logFile?: string;
  dashboardPort?: number;
}

export interface UsageSummary {
  period: 'hour' | 'day' | 'week' | 'month';
  startDate: Date;
  endDate: Date;
  totalCost: number;
  totalTokens: number;
  byProvider: Record<LLMProvider, { cost: number; tokens: number; requests: number }>;
  byModel: Record<string, { cost: number; tokens: number; requests: number }>;
  requestCount: number;
}

export interface BudgetStatus {
  daily: { spent: number; limit: number; percentage: number };
  weekly: { spent: number; limit: number; percentage: number };
  monthly: { spent: number; limit: number; percentage: number };
  alerts: BudgetAlert[];
}

export interface BudgetAlert {
  level: 'warning' | 'critical' | 'exceeded';
  period: 'daily' | 'weekly' | 'monthly';
  message: string;
  threshold: number;
  timestamp: Date;
}
