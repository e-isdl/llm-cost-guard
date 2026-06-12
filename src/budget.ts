import { CostGuardConfig, BudgetStatus, BudgetAlert, CostRecord } from './types';
import { CostStorage } from './storage';

export class BudgetTracker {
  private config: CostGuardConfig;
  private storage: CostStorage;
  private alerts: BudgetAlert[] = [];

  constructor(config: CostGuardConfig, storage: CostStorage) {
    this.config = config;
    this.storage = storage;
  }

  checkBudgets(records: CostRecord[]): BudgetStatus {
    const now = new Date();

    const dayStart = new Date(now);
    dayStart.setHours(0, 0, 0, 0);
    const dailyRecords = records.filter(r => r.timestamp >= dayStart);
    const dailySpent = dailyRecords.reduce((sum, r) => sum + r.totalCost, 0);

    const weekStart = new Date(now);
    weekStart.setDate(now.getDate() - now.getDay());
    weekStart.setHours(0, 0, 0, 0);
    const weeklyRecords = records.filter(r => r.timestamp >= weekStart);
    const weeklySpent = weeklyRecords.reduce((sum, r) => sum + r.totalCost, 0);

    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const monthlyRecords = records.filter(r => r.timestamp >= monthStart);
    const monthlySpent = monthlyRecords.reduce((sum, r) => sum + r.totalCost, 0);

    const alerts: BudgetAlert[] = [];

    const dailyPct = dailySpent / this.config.budgets.dailyLimit;
    const weeklyPct = weeklySpent / this.config.budgets.weeklyLimit;
    const monthlyPct = monthlySpent / this.config.budgets.monthlyLimit;

    for (const threshold of this.config.budgets.alertThresholds) {
      if (dailyPct >= threshold) {
        alerts.push(this.createAlert(dailyPct >= 1 ? 'exceeded' : threshold >= 0.9 ? 'critical' : 'warning', 'daily', dailyPct, threshold));
      }
      if (weeklyPct >= threshold) {
        alerts.push(this.createAlert(weeklyPct >= 1 ? 'exceeded' : threshold >= 0.9 ? 'critical' : 'warning', 'weekly', weeklyPct, threshold));
      }
      if (monthlyPct >= threshold) {
        alerts.push(this.createAlert(monthlyPct >= 1 ? 'exceeded' : threshold >= 0.9 ? 'critical' : 'warning', 'monthly', monthlyPct, threshold));
      }
    }

    this.alerts = alerts;

    return {
      daily: { spent: dailySpent, limit: this.config.budgets.dailyLimit, percentage: dailyPct },
      weekly: { spent: weeklySpent, limit: this.config.budgets.weeklyLimit, percentage: weeklyPct },
      monthly: { spent: monthlySpent, limit: this.config.budgets.monthlyLimit, percentage: monthlyPct },
      alerts,
    };
  }

  private createAlert(level: 'warning' | 'critical' | 'exceeded', period: 'daily' | 'weekly' | 'monthly', percentage: number, threshold: number): BudgetAlert {
    return {
      level,
      period,
      message: `${period} budget ${level}: ${(percentage * 100).toFixed(1)}% used (threshold: ${(threshold * 100)}%)`,
      threshold,
      timestamp: new Date(),
    };
  }

  shouldBlock(): boolean {
    return this.alerts.some(a => a.level === 'exceeded');
  }

  getAlerts(): BudgetAlert[] {
    return this.alerts;
  }
}
