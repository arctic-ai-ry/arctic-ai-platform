import { describe, expect, it, vi } from 'vitest';
import {
  DEFAULT_LLM_BASE_URL,
  DEFAULT_LLM_MODEL,
  generateText,
  resolveLlmConfig,
  type ChatCompletionClient,
} from '../lib/llm';

describe('resolveLlmConfig', () => {
  it('defaults to mock mode when no API key is configured', () => {
    const config = resolveLlmConfig({}, {});
    expect(config).toEqual({
      baseUrl: DEFAULT_LLM_BASE_URL,
      model: DEFAULT_LLM_MODEL,
      apiKey: undefined,
      mode: 'mock',
    });
  });

  it('switches to live mode when LLM_API_KEY is present', () => {
    const config = resolveLlmConfig(
      {},
      {
        LLM_BASE_URL: 'https://example.invalid/v1',
        LLM_MODEL: 'test-model',
        LLM_API_KEY: 'sk-synthetic-test',
      },
    );
    expect(config.mode).toBe('live');
    expect(config.baseUrl).toBe('https://example.invalid/v1');
    expect(config.model).toBe('test-model');
  });

  it('falls back to defaults when LLM_BASE_URL or LLM_MODEL are empty strings', () => {
    const config = resolveLlmConfig({}, { LLM_BASE_URL: '', LLM_MODEL: '', LLM_API_KEY: '' });
    expect(config.baseUrl).toBe(DEFAULT_LLM_BASE_URL);
    expect(config.model).toBe(DEFAULT_LLM_MODEL);
    expect(config.mode).toBe('mock');
  });

  it('honors LLM_MODE=mock even when an API key is present', () => {
    const config = resolveLlmConfig(
      {},
      {
        LLM_API_KEY: 'sk-synthetic-test',
        LLM_MODE: 'mock',
      },
    );
    expect(config.mode).toBe('mock');
  });
});

describe('generateText', () => {
  it('returns deterministic mock output without an API key', async () => {
    const result = await generateText('  Hello   Arctic AI  ', {
      mode: 'mock',
      model: 'mock-model',
    });

    expect(result.mode).toBe('mock');
    expect(result.model).toBe('mock-model');
    expect(result.text).toContain('Hello Arctic AI');
  });

  it('rejects empty prompts', async () => {
    await expect(generateText('   ', { mode: 'mock' })).rejects.toThrow(/empty/i);
  });

  it('rejects live mode when API key is missing', async () => {
    await expect(generateText('Ping', { mode: 'live', apiKey: '' })).rejects.toThrow(
      /LLM_API_KEY/i,
    );
  });

  it('blocks live mode in browser environments when no server client is injected', async () => {
    await expect(
      generateText('Ping', { mode: 'live', apiKey: 'sk-synthetic-test' }),
    ).rejects.toThrow(/blocked in browser code/i);
  });

  it('calls the OpenAI-compatible client contract in live mode when injected', async () => {
    const create = vi.fn().mockResolvedValue({
      choices: [{ message: { content: '  Synthetic completion result  ' } }],
    });
    const mockClient: ChatCompletionClient = {
      chat: { completions: { create } },
    };

    const result = await generateText(
      'Check contract',
      { mode: 'live', model: 'contract-model', apiKey: 'sk-synthetic-test' },
      mockClient,
    );

    expect(create).toHaveBeenCalledWith({
      model: 'contract-model',
      messages: [{ role: 'user', content: 'Check contract' }],
    });
    expect(result).toEqual({
      text: 'Synthetic completion result',
      model: 'contract-model',
      mode: 'live',
    });
  });

  it('throws when provider returns empty content', async () => {
    const mockClient: ChatCompletionClient = {
      chat: {
        completions: {
          create: vi.fn().mockResolvedValue({ choices: [{ message: { content: '   ' } }] }),
        },
      },
    };

    await expect(
      generateText('Ping', { mode: 'live', apiKey: 'sk-synthetic-test' }, mockClient),
    ).rejects.toThrow(/empty response/i);
  });
});
