import * as fs from 'fs';
import * as path from 'path';
import { CostRecord, UsageSummary, LLMProvider } from './types';

export class CostStorage {
  private dataDir: string;
  private recordsFile: string;

  constructor(dataDir?: string) {
    this.dataDir = dataDir || path.join(process.env.HOME || process.env.USERPROFILE || '', '.llm-cost-guard');
    this.recordsFile = path.join(this.dataDir, 'records.json');
    this.ensureDataDir();
  }

  private ensureDataDir(): void {
    if (!fs.existsSync(this.dataDir)) {
      fs.mkdirSync(this.dataDir, { recursive: true });
    }
    if (!fs.existsSync(this.recordsFile)) {
      fs.writeFileSync(this.recordsFile, '[]');
    }
  }

  private readRecords(): CostRecord[] {
    const data = fs.readFileSync(this.recordsFile, 'utf-8');
    return JSON.parse(data).map((r: any) => ({
      ...r,
      timestamp: new Date(r.timestamp),
    }));
  }

  private writeRecords(records: CostRecord[]): void {
    fs.writeFileSync(this.recordsFile, JSON.stringify(records, null, 2));
  }

  addRecord(record: CostRecord): void {
    const records = this.readRecords();
    records.push(record);
    this.writeRecords(records);
  }

  getRecords(filter?: { startDate?: Date; endDate?: Date; provider?: LLMProvider; model?: string }): CostRecord[] {
    let records = this.readRecords();

    if (filter?.startDate) {
      records = records.filter(r => r.timestamp >= filter.startDate!);
    }
    if (filter?.endDate) {
      records = records.filter(r => r.timestamp <= filter.endDate!);
    }
    if (filter?.provider) {
      records = records.filter(r => r.provider === filter.provider);
    }
    if (filter?.model) {
      records = records.filter(r => r.model === filter.model);
    }

    return records;
  }

  getSummary(period: 'hour' | 'day' | 'week' | 'month', startDate: Date, endDate: Date): UsageSummary {
    const records = this.getRecords({ startDate, endDate });

    const byProvider: Record<LLMProvider, { cost: number; tokens: number; requests: number }> = {} as any;
    const byModel: Record<string, { cost: number; tokens: number; requests: number }> = {};

    let totalCost = 0;
    let totalTokens = 0;

    for (const record of records) {
      totalCost += record.totalCost;
      totalTokens += record.totalTokens;

      if (!byProvider[record.provider]) {
        byProvider[record.provider] = { cost: 0, tokens: 0, requests: 0 };
      }
      byProvider[record.provider].cost += record.totalCost;
      byProvider[record.provider].tokens += record.totalTokens;
      byProvider[record.provider].requests += 1;

      if (!byModel[record.model]) {
        byModel[record.model] = { cost: 0, tokens: 0, requests: 0 };
      }
      byModel[record.model].cost += record.totalCost;
      byModel[record.model].tokens += record.totalTokens;
      byModel[record.model].requests += 1;
    }

    return {
      period,
      startDate,
      endDate,
      totalCost,
      totalTokens,
      byProvider,
      byModel,
      requestCount: records.length,
    };
  }

  clearOldRecords(olderThanDays: number): number {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - olderThanDays);
    const records = this.readRecords();
    const filtered = records.filter(r => r.timestamp >= cutoff);
    const removed = records.length - filtered.length;
    this.writeRecords(filtered);
    return removed;
  }
}
