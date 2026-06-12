import { ModelPricing, LLMProvider } from './types';

export const DEFAULT_PRICING: ModelPricing[] = [
  // OpenAI (June 2026)
  { provider: 'openai', model: 'gpt-5', inputPricePer1k: 0.00125, outputPricePer1k: 0.01, currency: 'USD', lastUpdated: new Date('2026-06-01') },
  { provider: 'openai', model: 'gpt-5.1', inputPricePer1k: 0.00222, outputPricePer1k: 0.00889, currency: 'USD', lastUpdated: new Date('2026-06-01') },
  { provider: 'openai', model: 'gpt-5.2', inputPricePer1k: 0.00175, outputPricePer1k: 0.014, currency: 'USD', lastUpdated: new Date('2026-06-01') },
  { provider: 'openai', model: 'gpt-5.3', inputPricePer1k: 0.00175, outputPricePer1k: 0.014, currency: 'USD', lastUpdated: new Date('2026-06-01') },
  { provider: 'openai', model: 'gpt-5.4', inputPricePer1k: 0.0025, outputPricePer1k: 0.015, currency: 'USD', lastUpdated: new Date('2026-06-01') },
  { provider: 'openai', model: 'gpt-5.5', inputPricePer1k: 0.005, outputPricePer1k: 0.03, currency: 'USD', lastUpdated: new Date('2026-06-01') },
  { provider: 'openai', model: 'gpt-5-nano', inputPricePer1k: 0.00005, outputPricePer1k: 0.0004, currency: 'USD', lastUpdated: new Date('2026-06-01') },
  { provider: 'openai', model: 'gpt-5-mini', inputPricePer1k: 0.0004, outputPricePer1k: 0.0016, currency: 'USD', lastUpdated: new Date('2026-06-01') },

  // Anthropic (June 2026)
  { provider: 'anthropic', model: 'claude-opus-4-6', inputPricePer1k: 0.005, outputPricePer1k: 0.025, currency: 'USD', lastUpdated: new Date('2026-06-01') },
  { provider: 'anthropic', model: 'claude-opus-4-8', inputPricePer1k: 0.00722, outputPricePer1k: 0.00722, currency: 'USD', lastUpdated: new Date('2026-06-01') },
  { provider: 'anthropic', model: 'claude-sonnet-4-6', inputPricePer1k: 0.003, outputPricePer1k: 0.015, currency: 'USD', lastUpdated: new Date('2026-06-01') },
  { provider: 'anthropic', model: 'claude-haiku', inputPricePer1k: 0.00025, outputPricePer1k: 0.00125, currency: 'USD', lastUpdated: new Date('2026-06-01') },

  // Google (June 2026)
  { provider: 'google', model: 'gemini-3.1-pro', inputPricePer1k: 0.002, outputPricePer1k: 0.012, currency: 'USD', lastUpdated: new Date('2026-06-01') },
  { provider: 'google', model: 'gemini-3-pro', inputPricePer1k: 0.002, outputPricePer1k: 0.012, currency: 'USD', lastUpdated: new Date('2026-06-01') },
  { provider: 'google', model: 'gemini-3.5-flash', inputPricePer1k: 0.0015, outputPricePer1k: 0.009, currency: 'USD', lastUpdated: new Date('2026-06-01') },
  { provider: 'google', model: 'gemini-3-flash', inputPricePer1k: 0.0005, outputPricePer1k: 0.003, currency: 'USD', lastUpdated: new Date('2026-06-01') },
  { provider: 'google', model: 'gemini-2.5-pro', inputPricePer1k: 0.00125, outputPricePer1k: 0.01, currency: 'USD', lastUpdated: new Date('2026-06-01') },

  // DeepSeek (June 2026)
  { provider: 'custom', model: 'deepseek-v3.2', inputPricePer1k: 0.00028, outputPricePer1k: 0.00042, currency: 'USD', lastUpdated: new Date('2026-06-01') },
  { provider: 'custom', model: 'deepseek-v4-flash', inputPricePer1k: 0.00014, outputPricePer1k: 0.00028, currency: 'USD', lastUpdated: new Date('2026-06-01') },

  // xAI (June 2026)
  { provider: 'custom', model: 'grok-4', inputPricePer1k: 0.003, outputPricePer1k: 0.015, currency: 'USD', lastUpdated: new Date('2026-06-01') },
  { provider: 'custom', model: 'grok-4-fast', inputPricePer1k: 0.0002, outputPricePer1k: 0.0005, currency: 'USD', lastUpdated: new Date('2026-06-01') },

  // Qwen (June 2026)
  { provider: 'custom', model: 'qwen3.7-max', inputPricePer1k: 0.00125, outputPricePer1k: 0.00125, currency: 'USD', lastUpdated: new Date('2026-06-01') },
];

export function findPricing(provider: LLMProvider, model: string, customPricing?: ModelPricing[]): ModelPricing | undefined {
  if (customPricing) {
    const custom = customPricing.find(p => p.provider === provider && p.model === model);
    if (custom) return custom;
  }
  return DEFAULT_PRICING.find(p => p.provider === provider && p.model === model);
}

export function calculateCost(
  provider: LLMProvider,
  model: string,
  inputTokens: number,
  outputTokens: number,
  customPricing?: ModelPricing[]
): { inputCost: number; outputCost: number; totalCost: number } {
  const pricing = findPricing(provider, model, customPricing);
  if (!pricing) {
    throw new Error(`No pricing found for ${provider}/${model}. Add custom pricing.`);
  }

  const inputCost = (inputTokens / 1000) * pricing.inputPricePer1k;
  const outputCost = (outputTokens / 1000) * pricing.outputPricePer1k;

  return {
    inputCost,
    outputCost,
    totalCost: inputCost + outputCost,
  };
}
