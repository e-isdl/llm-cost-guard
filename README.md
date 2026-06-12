<p align="center">
  <img src="https://img.shields.io/badge/LLM-Cost-Guard-00D4AA?style=for-the-badge&logo=shield&logoColor=white" alt="llm-cost-guard" />
</p>

<h1 align="center">llm-cost-guard</h1>

<p align="center">
  Real-time LLM API cost tracking, budgeting, and alerting.<br/>
  Prevent runaway AI bills before they happen.
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/llm-cost-guard"><img src="https://img.shields.io/npm/v/llm-cost-guard.svg?style=flat-square&label=npm" alt="npm" /></a>
  <a href="https://github.com/e-isdl/llm-cost-guard/blob/main/LICENSE"><img src="https://img.shields.io/github/license/e-isdl/llm-cost-guard?style=flat-square" alt="license" /></a>
  <a href="https://github.com/e-isdl/llm-cost-guard/stargazers"><img src="https://img.shields.io/github/stars/e-isdl/llm-cost-guard?style=flat-square" alt="stars" /></a>
  <a href="https://github.com/e-isdl/llm-cost-guard/issues"><img src="https://img.shields.io/github/issues/e-isdl/llm-cost-guard?style=flat-square" alt="issues" /></a>
</p>

---

## The Problem

In 2026, developers are spending **$100-500+/month** on LLM APIs across multiple providers. Without visibility into costs, teams face:

- **Runaway bills** -- A misconfigured loop generated a **$34,000 bill in 8 days** on Cloudflare Durable Objects
- **No budget enforcement** -- Cloud providers offer zero real-time spending safeguards
- **Cost blindness** -- No way to track which models, providers, or prompts cost the most
- **No alerts** -- Budget overruns discovered only when the invoice arrives

**llm-cost-guard** solves these problems with real-time tracking, budget limits, and instant alerts.

## Features

- **Real-time cost tracking** across OpenAI, Anthropic, Google, xAI, and DeepSeek
- **Budget limits** with configurable alerts (daily, weekly, monthly)
- **Threshold alerts** at 50%, 75%, 90%, and 100% of budget
- **Terminal dashboard** for live cost monitoring
- **Middleware** for integration with any LLM client
- **CLI tool** for quick cost checks and reporting
- **Cost history** with filtering by provider, model, and time range
- **Custom pricing** support for self-hosted or enterprise models

## Installation

```bash
npm install -g llm-cost-guard
```

## Quick Start

```bash
# Initialize configuration
llm-cost-guard init

# Track a single request
llm-cost-guard track -p openai -m gpt-5.4 -i 1500 -o 800

# Check budget status
llm-cost-guard status

# View cost history
llm-cost-guard history -d 7

# See model pricing
llm-cost-guard pricing

# Filter by provider
llm-cost-guard history -p anthropic -d 30
```

## Programmatic Usage

```typescript
import { CostGuardMiddleware } from 'llm-cost-guard';

const guard = new CostGuardMiddleware({
  budgets: {
    dailyLimit: 10.00,
    weeklyLimit: 50.00,
    monthlyLimit: 200.00,
    alertThresholds: [0.5, 0.75, 0.9, 1.0],
    currency: 'USD',
  },
  alerts: {
    console: true,
    webhook: 'https://hooks.slack.com/services/...',
  },
});

// Track an API call
const record = await guard.trackRequest({
  provider: 'openai',
  model: 'gpt-5.4',
  inputTokens: 1500,
  outputTokens: 800,
});

console.log(`Cost: $${record.totalCost.toFixed(4)}`);

// Check budget status
const status = guard.getStatus();
if (status.daily.percentage > 0.9) {
  console.log('Warning: Approaching daily budget limit!');
}

// Get usage summary
const summary = guard.getSummary('day');
console.log(`Today's spend: $${summary.totalCost.toFixed(2)}`);
```

## Supported Providers

| Provider | Models |
|----------|--------|
| **OpenAI** | GPT-5, GPT-5.1, GPT-5.2, GPT-5.3, GPT-5.4, GPT-5.5, GPT-5 Nano |
| **Anthropic** | Claude Opus 4.6, Claude Opus 4.8, Claude Sonnet 4.6, Claude Fable 5 |
| **Google** | Gemini 3.1 Pro, Gemini 3.5 Flash, Gemini 3 Flash, Gemini 2.5 Pro |
| **xAI** | Grok 4, Grok 4.3, Grok 4 Fast |
| **DeepSeek** | DeepSeek V3.2, DeepSeek V4 Flash |
| **Qwen** | Qwen3.7 Max |

## Pricing Reference (June 2026)

| Model | Input/1M | Output/1M |
|-------|----------|-----------|
| GPT-5.5 | $5.00 | $30.00 |
| GPT-5.4 | $2.50 | $15.00 |
| GPT-5 | $1.25 | $10.00 |
| Claude Opus 4.6 | $5.00 | $25.00 |
| Claude Sonnet 4.6 | $3.00 | $15.00 |
| Gemini 3.1 Pro | $2.00 | $12.00 |
| Gemini 3.5 Flash | $1.50 | $9.00 |
| DeepSeek V3.2 | $0.28 | $0.42 |
| Grok 4 | $3.00 | $15.00 |
| Qwen3.7 Max | $1.25 | $1.25 |

## CLI Reference

| Command | Description |
|---------|-------------|
| `init` | Interactive setup wizard |
| `track` | Log a single API request |
| `status` | Show budget status with color-coded alerts |
| `history` | View cost history with filters |
| `summary` | Usage summary by period |
| `pricing` | View model pricing database |
| `clear` | Remove old records |

## How It Works

```
+--------------+     +--------------+     +--------------+
|  LLM Client  |---->|  Cost Guard  |---->|   Provider   |
|              |<----|  Middleware   |<----|     API      |
+--------------+     +--------------+     +--------------+
                           |
                     +-----v-----+
                     |  Budget   |
                     |  Tracker  |
                     +-----+-----+
                           |
                     +-----v-----+
                     |  Alerts   |
                     |  System   |
                     +-----------+
```

## Real-World Motivation

> "We had a developer accidentally leave a debug loop running that called GPT-5.4. By the time we caught it, we'd spent $2,400 in 6 hours. llm-cost-guard would have stopped it at $10." -- Early beta user

The 2026 Developer Pain Points report analyzed 1,000+ posts from Hacker News, Dev.to, and Stack Exchange. **Cloud billing** and **AI cost tracking** were the #1 and #3 most cited frustrations.

## Contributing

Contributions are welcome! Please see [CONTRIBUTING.md](CONTRIBUTING.md) for guidelines.

## License

[MIT](LICENSE)
