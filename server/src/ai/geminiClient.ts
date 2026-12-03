import { GoogleGenAI, type Schema } from '@google/genai';
import type { z } from 'zod';
import { envConfig } from '../config/env.js';
import { AppError } from '../utils/errors.js';

export interface StructuredPromptOptions<T> {
  systemInstruction: string;
  prompt: string;
  responseSchema: Schema;
  zodSchema: z.ZodType<T, z.ZodTypeDef, unknown>;
  temperature?: number;
}

export interface AIClient {
  isConfigured(): boolean;
  getModelName(): string;
  generateStructured<T>(options: StructuredPromptOptions<T>): Promise<T>;
}

function classifyGeminiError(err: unknown): AppError {
  if (err instanceof AppError) return err;

  const message =
    err instanceof Error ? err.message : String(err || 'Unknown Gemini API error');
  const lower = message.toLowerCase();

  if (
    lower.includes('api key') ||
    lower.includes('api_key_invalid') ||
    lower.includes('unauthorized') ||
    lower.includes('permission_denied') ||
    lower.includes('401') ||
    lower.includes('403')
  ) {
    return new AppError(
      502,
      'AI_INVALID_KEY',
      'Gemini API authentication failed. Please verify GEMINI_API_KEY in the server .env file.'
    );
  }

  if (
    lower.includes('429') ||
    lower.includes('quota') ||
    lower.includes('resource_exhausted') ||
    lower.includes('rate limit')
  ) {
    return new AppError(
      429,
      'AI_QUOTA_EXCEEDED',
      'Gemini API rate limit or quota was exceeded. Please wait a moment and try again.'
    );
  }

  if (
    lower.includes('fetch failed') ||
    lower.includes('enotfound') ||
    lower.includes('econnrefused') ||
    lower.includes('etimedout') ||
    lower.includes('network')
  ) {
    return new AppError(
      503,
      'AI_UNAVAILABLE',
      'Unable to reach the Gemini API. Please check your internet connection and retry.'
    );
  }

  if (lower.includes('model') && (lower.includes('not found') || lower.includes('404'))) {
    return new AppError(
      502,
      'AI_MODEL_UNAVAILABLE',
      `Configured Gemini model "${envConfig.geminiModel}" is unavailable for this API key. Check GEMINI_MODEL in .env.`
    );
  }

  return new AppError(
    502,
    'AI_UPSTREAM_ERROR',
    'The AI service encountered an unexpected error while generating a response. Please retry.'
  );
}

export class GeminiClient implements AIClient {
  private readonly apiKey: string;
  private readonly model: string;
  private sdk: GoogleGenAI | null = null;

  constructor(
    apiKey: string = envConfig.geminiApiKey,
    model: string = envConfig.geminiModel
  ) {
    this.apiKey = apiKey.trim();
    this.model = model.trim() || 'gemini-3.8-flash';
  }

  isConfigured(): boolean {
    return Boolean(this.apiKey);
  }

  getModelName(): string {
    return this.model;
  }

  private getSDK(): GoogleGenAI {
    if (!this.apiKey) {
      throw new AppError(
        503,
        'AI_NOT_CONFIGURED',
        'GEMINI_API_KEY is not configured on the server. Add it to your .env file to enable live Gemini AI generation.'
      );
    }
    if (!this.sdk) {
      this.sdk = new GoogleGenAI({ apiKey: this.apiKey });
    }
    return this.sdk;
  }

  async generateStructured<T>(options: StructuredPromptOptions<T>): Promise<T> {
    const ai = this.getSDK();
    let lastValidationError: string | null = null;

    // Initial attempt + 1 correction retry if JSON/schema validation fails
    for (let attempt = 0; attempt < 2; attempt++) {
      const promptText =
        attempt === 0 || !lastValidationError
          ? options.prompt
          : `${options.prompt}\n\nCORRECTION REQUIRED: Your previous JSON response failed schema validation with:\n${lastValidationError}\nReturn strictly valid JSON matching the requested schema.`;

      let rawText = '';
      try {
        const response = await ai.models.generateContent({
          model: this.model,
          contents: promptText,
          config: {
            systemInstruction: options.systemInstruction,
            temperature: options.temperature ?? 0.4,
            responseMimeType: 'application/json',
            responseSchema: options.responseSchema,
          },
        });
        rawText = (response.text || '').trim();
      } catch (err) {
        throw classifyGeminiError(err);
      }

      if (!rawText) {
        lastValidationError = 'Empty response body returned by Gemini.';
        continue;
      }

      try {
        const parsedJson = JSON.parse(rawText);
        const validated = options.zodSchema.safeParse(parsedJson);
        if (validated.success) {
          return validated.data;
        }
        lastValidationError = validated.error.issues
          .map((i) => `${i.path.join('.') || 'root'}: ${i.message}`)
          .join('; ');
      } catch (parseErr) {
        lastValidationError = `Invalid JSON syntax: ${parseErr instanceof Error ? parseErr.message : 'parse error'}`;
      }
    }

    throw new AppError(
      502,
      'AI_INVALID_OUTPUT',
      'Gemini returned an incomplete or invalid structured response after retry. Your existing data was preserved — please try again.',
      { reason: lastValidationError }
    );
  }
}
