import { AlertConfig, BudgetAlert } from './types';
import * as fs from 'fs';

export class AlertDispatcher {
  private config: AlertConfig;

  constructor(config: AlertConfig) {
    this.config = config;
  }

  async dispatch(alerts: BudgetAlert[]): Promise<void> {
    for (const alert of alerts) {
      if (this.config.console) {
        this.consoleAlert(alert);
      }
      if (this.config.file) {
        this.fileAlert(alert);
      }
      if (this.config.webhook) {
        await this.webhookAlert(alert);
      }
    }
  }

  private consoleAlert(alert: BudgetAlert): void {
    const icon = alert.level === 'exceeded' ? '\u{1F6A8}' : alert.level === 'critical' ? '\u26A0\uFE0F' : '\u{1F4A1}';
    console.log(`${icon} ${alert.message}`);
  }

  private fileAlert(alert: BudgetAlert): void {
    const line = `[${alert.timestamp.toISOString()}] [${alert.level.toUpperCase()}] ${alert.message}\n`;
    fs.appendFileSync(this.config.file!, line);
  }

  private async webhookAlert(alert: BudgetAlert): Promise<void> {
    try {
      await fetch(this.config.webhook!, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: alert.message,
          level: alert.level,
          timestamp: alert.timestamp,
        }),
      });
    } catch (err) {
      console.error('Failed to send webhook alert:', err);
    }
  }
}
