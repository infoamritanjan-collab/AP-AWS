import { describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { Type } from '@google/genai';
import { GeminiClient } from '../../server/src/ai/geminiClient.js';
import { AppError } from '../../server/src/utils/errors.js';

describe('GeminiClient Structured Output & Error Handling', () => {
  const testZod = z.object({
    title: z.string().min(1),
    count: z.number().int().positive(),
  });

  const testSchema = {
    type: Type.OBJECT,
    properties: {
      title: { type: Type.STRING },
      count: { type: Type.INTEGER },
    },
    required: ['title', 'count'],
  };

  it('throws 503 AI_NOT_CONFIGURED when GEMINI_API_KEY is missing', async () => {
    const client = new GeminiClient('', 'gemini-3.8-flash');
    expect(client.isConfigured()).toBe(false);
    await expect(
      client.generateStructured({
        systemInstruction: 'test',
        prompt: 'test',
        responseSchema: testSchema,
        zodSchema: testZod,
      })
    ).rejects.toMatchObject({
      statusCode: 503,
      code: 'AI_NOT_CONFIGURED',
    });
  });

  it('retries once and recovers when Gemini returns invalid JSON on first attempt', async () => {
    const client = new GeminiClient('fake-test-key', 'gemini-3.8-flash');
    const generateContent = vi
      .fn()
      .mockResolvedValueOnce({ text: '{ invalid json' })
      .mockResolvedValueOnce({ text: '{"title":"Product Manager","count":3}' });

    // Inject mock SDK
    (client as unknown as { sdk: unknown }).sdk = {
      models: { generateContent },
    };

    const result = await client.generateStructured({
      systemInstruction: 'test',
      prompt: 'test',
      responseSchema: testSchema,
      zodSchema: testZod,
    });

    expect(result).toEqual({ title: 'Product Manager', count: 3 });
    expect(generateContent).toHaveBeenCalledTimes(2);
  });

  it('throws 502 AI_INVALID_OUTPUT when both attempts fail Zod schema validation', async () => {
    const client = new GeminiClient('fake-test-key', 'gemini-3.8-flash');
    const generateContent = vi.fn().mockResolvedValue({
      text: '{"title":"","count":-5}',
    });

    (client as unknown as { sdk: unknown }).sdk = {
      models: { generateContent },
    };

    await expect(
      client.generateStructured({
        systemInstruction: 'test',
        prompt: 'test',
        responseSchema: testSchema,
        zodSchema: testZod,
      })
    ).rejects.toBeInstanceOf(AppError);
    expect(generateContent).toHaveBeenCalledTimes(2);
  });

  it('classifies upstream quota 429 error cleanly without leaking key', async () => {
    const client = new GeminiClient('super-secret-key', 'gemini-3.8-flash');
    const generateContent = vi
      .fn()
      .mockRejectedValue(new Error('429 RESOURCE_EXHAUSTED quota exceeded'));

    (client as unknown as { sdk: unknown }).sdk = {
      models: { generateContent },
    };

    try {
      await client.generateStructured({
        systemInstruction: 'test',
        prompt: 'test',
        responseSchema: testSchema,
        zodSchema: testZod,
      });
      expect.unreachable('Should have thrown');
    } catch (err) {
      expect(err).toBeInstanceOf(AppError);
      const appErr = err as AppError;
      expect(appErr.statusCode).toBe(429);
      expect(appErr.code).toBe('AI_QUOTA_EXCEEDED');
      expect(appErr.message).not.toContain('super-secret-key');
    }
  });
});
