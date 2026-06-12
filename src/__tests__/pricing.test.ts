import { calculateCost, findPricing, DEFAULT_PRICING } from '../pricing';

describe('pricing', () => {
  describe('calculateCost', () => {
    it('should calculate OpenAI GPT-5.4 cost correctly', () => {
      const result = calculateCost('openai', 'gpt-5.4', 1000, 500);
      expect(result.inputCost).toBeCloseTo(0.0025);
      expect(result.outputCost).toBeCloseTo(0.0075);
      expect(result.totalCost).toBeCloseTo(0.01);
    });

    it('should calculate Anthropic Claude Opus 4.6 cost correctly', () => {
      const result = calculateCost('anthropic', 'claude-opus-4-6', 2000, 1000);
      expect(result.inputCost).toBeCloseTo(0.01);
      expect(result.outputCost).toBeCloseTo(0.025);
      expect(result.totalCost).toBeCloseTo(0.035);
    });

    it('should throw for unknown model', () => {
      expect(() => calculateCost('openai', 'unknown-model', 1000, 500)).toThrow('No pricing found');
    });
  });

  describe('findPricing', () => {
    it('should find existing pricing', () => {
      const pricing = findPricing('openai', 'gpt-5.4');
      expect(pricing).toBeDefined();
      expect(pricing?.provider).toBe('openai');
    });

    it('should return undefined for unknown model', () => {
      const pricing = findPricing('openai', 'unknown');
      expect(pricing).toBeUndefined();
    });

    it('should use custom pricing when provided', () => {
      const custom = [{
        provider: 'openai' as const,
        model: 'custom-model',
        inputPricePer1k: 0.01,
        outputPricePer1k: 0.02,
        currency: 'USD',
        lastUpdated: new Date(),
      }];
      const pricing = findPricing('openai', 'custom-model', custom);
      expect(pricing?.inputPricePer1k).toBe(0.01);
    });
  });
});
