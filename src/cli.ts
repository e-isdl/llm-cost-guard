#!/usr/bin/env node

import { Command } from 'commander';
import chalk from 'chalk';
import ora from 'ora';
import inquirer from 'inquirer';
import Table from 'cli-table3';
import { CostGuardMiddleware } from './middleware';
import { CostStorage } from './storage';
import { CostGuardConfig } from './types';
import { DEFAULT_PRICING } from './pricing';

const defaultConfig: CostGuardConfig = {
  budgets: {
    dailyLimit: 10.00,
    weeklyLimit: 50.00,
    monthlyLimit: 200.00,
    alertThresholds: [0.5, 0.75, 0.9, 1.0],
    currency: 'USD',
  },
  alerts: {
    console: true,
    file: undefined,
    webhook: undefined,
  },
};

const program = new Command();

program
  .name('llm-cost-guard')
  .description('Real-time LLM API cost tracking, budgeting, and alerting')
  .version('1.0.0');

program
  .command('track')
  .description('Track a single LLM API request')
  .requiredOption('-p, --provider <provider>', 'LLM provider (openai|anthropic|google)')
  .requiredOption('-m, --model <model>', 'Model name')
  .requiredOption('-i, --input-tokens <tokens>', 'Input tokens used', parseInt)
  .requiredOption('-o, --output-tokens <tokens>', 'Output tokens used', parseInt)
  .action(async (options) => {
    const middleware = new CostGuardMiddleware(defaultConfig);
    const spinner = ora('Tracking request...').start();

    try {
      const record = await middleware.trackRequest({
        provider: options.provider,
        model: options.model,
        inputTokens: options.inputTokens,
        outputTokens: options.outputTokens,
      });

      spinner.succeed('Request tracked successfully');

      const table = new Table({
        head: ['Metric', 'Value'],
        colWidths: [20, 30],
      });

      table.push(
        ['Provider', record.provider],
        ['Model', record.model],
        ['Input Tokens', record.inputTokens.toLocaleString()],
        ['Output Tokens', record.outputTokens.toLocaleString()],
        ['Input Cost', `$${record.inputCost.toFixed(6)}`],
        ['Output Cost', `$${record.outputCost.toFixed(6)}`],
        ['Total Cost', chalk.green(`$${record.totalCost.toFixed(6)}`)],
      );

      console.log(table.toString());
    } catch (err: any) {
      spinner.fail(err.message);
      process.exit(1);
    }
  });

program
  .command('status')
  .description('Show current budget status')
  .action(() => {
    const middleware = new CostGuardMiddleware(defaultConfig);
    const status = middleware.getStatus();

    const table = new Table({
      head: ['Period', 'Spent', 'Limit', 'Usage'],
      colWidths: [12, 12, 12, 20],
    });

    const colorize = (pct: number) => {
      if (pct >= 1) return chalk.red(`${(pct * 100).toFixed(1)}%`);
      if (pct >= 0.9) return chalk.yellow(`${(pct * 100).toFixed(1)}%`);
      return chalk.green(`${(pct * 100).toFixed(1)}%`);
    };

    table.push(
      ['Daily', `$${status.daily.spent.toFixed(2)}`, `$${status.daily.limit.toFixed(2)}`, colorize(status.daily.percentage)],
      ['Weekly', `$${status.weekly.spent.toFixed(2)}`, `$${status.weekly.limit.toFixed(2)}`, colorize(status.weekly.percentage)],
      ['Monthly', `$${status.monthly.spent.toFixed(2)}`, `$${status.monthly.limit.toFixed(2)}`, colorize(status.monthly.percentage)],
    );

    console.log(chalk.bold('\nBudget Status\n'));
    console.log(table.toString());

    if (status.alerts.length > 0) {
      console.log(chalk.yellow('\nActive Alerts:'));
      for (const alert of status.alerts) {
        console.log(`  ${alert.level === 'exceeded' ? '\u{1F6A8}' : '\u26A0\uFE0F'} ${alert.message}`);
      }
    }
  });

program
  .command('history')
  .description('View cost history')
  .option('-d, --days <days>', 'Show last N days', '7')
  .option('-p, --provider <provider>', 'Filter by provider')
  .option('-m, --model <model>', 'Filter by model')
  .action((options) => {
    const storage = new CostStorage();
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - parseInt(options.days));

    const records = storage.getRecords({
      startDate,
      provider: options.provider,
      model: options.model,
    });

    const table = new Table({
      head: ['Time', 'Provider', 'Model', 'Tokens', 'Cost'],
      colWidths: [20, 12, 25, 12, 10],
    });

    let totalCost = 0;
    for (const record of records) {
      table.push([
        record.timestamp.toISOString().slice(0, 19),
        record.provider,
        record.model,
        record.totalTokens.toLocaleString(),
        `$${record.totalCost.toFixed(4)}`,
      ]);
      totalCost += record.totalCost;
    }

    console.log(chalk.bold(`\nCost History (Last ${options.days} Days)\n`));
    console.log(table.toString());
    console.log(chalk.green(`\nTotal: $${totalCost.toFixed(4)}`));
    console.log(`Requests: ${records.length}`);
  });

program
  .command('summary')
  .description('View usage summary')
  .option('-p, --period <period>', 'Period (hour|day|week|month)', 'day')
  .action((options) => {
    const middleware = new CostGuardMiddleware(defaultConfig);
    const summary = middleware.getSummary(options.period);

    const table = new Table({
      head: ['Metric', 'Value'],
      colWidths: [20, 30],
    });

    table.push(
      ['Period', summary.period],
      ['Start', summary.startDate.toISOString()],
      ['End', summary.endDate.toISOString()],
      ['Total Cost', `$${summary.totalCost.toFixed(4)}`],
      ['Total Tokens', summary.totalTokens.toLocaleString()],
      ['Requests', summary.requestCount.toString()],
    );

    console.log(chalk.bold(`\nUsage Summary (${options.period})\n`));
    console.log(table.toString());

    if (Object.keys(summary.byProvider).length > 0) {
      console.log(chalk.bold('\nBy Provider:'));
      const providerTable = new Table({
        head: ['Provider', 'Cost', 'Tokens', 'Requests'],
        colWidths: [15, 12, 15, 10],
      });
      for (const [provider, data] of Object.entries(summary.byProvider)) {
        providerTable.push([provider, `$${data.cost.toFixed(4)}`, data.tokens.toLocaleString(), data.requests.toString()]);
      }
      console.log(providerTable.toString());
    }
  });

program
  .command('pricing')
  .description('View model pricing')
  .option('-p, --provider <provider>', 'Filter by provider')
  .action((options) => {
    let pricing = DEFAULT_PRICING;
    if (options.provider) {
      pricing = pricing.filter(p => p.provider === options.provider);
    }

    const table = new Table({
      head: ['Provider', 'Model', 'Input/1K', 'Output/1K'],
      colWidths: [15, 30, 12, 12],
    });

    for (const p of pricing) {
      table.push([p.provider, p.model, `$${p.inputPricePer1k}`, `$${p.outputPricePer1k}`]);
    }

    console.log(chalk.bold('\nModel Pricing\n'));
    console.log(table.toString());
  });

program
  .command('init')
  .description('Initialize configuration')
  .action(async () => {
    const answers = await inquirer.prompt([
      {
        type: 'number',
        name: 'dailyLimit',
        message: 'Daily budget limit ($):',
        default: 10,
      },
      {
        type: 'number',
        name: 'weeklyLimit',
        message: 'Weekly budget limit ($):',
        default: 50,
      },
      {
        type: 'number',
        name: 'monthlyLimit',
        message: 'Monthly budget limit ($):',
        default: 200,
      },
      {
        type: 'confirm',
        name: 'consoleAlerts',
        message: 'Enable console alerts?',
        default: true,
      },
      {
        type: 'input',
        name: 'logFile',
        message: 'Log file path (optional):',
        default: '',
      },
    ]);

    const config: CostGuardConfig = {
      budgets: {
        dailyLimit: answers.dailyLimit,
        weeklyLimit: answers.weeklyLimit,
        monthlyLimit: answers.monthlyLimit,
        alertThresholds: [0.5, 0.75, 0.9, 1.0],
        currency: 'USD',
      },
      alerts: {
        console: answers.consoleAlerts,
        file: answers.logFile || undefined,
      },
    };

    const fs = require('fs');
    const path = require('path');
    const configDir = path.join(process.env.HOME || process.env.USERPROFILE || '', '.llm-cost-guard');
    if (!fs.existsSync(configDir)) {
      fs.mkdirSync(configDir, { recursive: true });
    }
    fs.writeFileSync(path.join(configDir, 'config.json'), JSON.stringify(config, null, 2));

    console.log(chalk.green('Configuration saved to ~/.llm-cost-guard/config.json'));
  });

program
  .command('clear')
  .description('Clear old cost records')
  .option('-d, --days <days>', 'Delete records older than N days', '90')
  .action((options) => {
    const storage = new CostStorage();
    const removed = storage.clearOldRecords(parseInt(options.days));
    console.log(chalk.green(`Removed ${removed} old records`));
  });

program.parse();
