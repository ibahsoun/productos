import { readFileSync } from 'fs';
import { BadGatewayException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiError, GoogleGenAI } from '@google/genai';

/** Fast/cheap default for chat-style features. */
export const GEMINI_FLASH = 'gemini-2.5-flash';
/** Stronger default for structured extraction (requirements → tasks). */
export const GEMINI_PRO = 'gemini-2.5-pro';

/** Shown in warnings/503s so users know every way to configure AI. */
export const GEMINI_CONFIG_HINT =
  'set GEMINI_API_KEY, or point GOOGLE_APPLICATION_CREDENTIALS at a Google ADC json file, in server/.env';

export interface GeminiSetup {
  /** Null when neither an API key nor usable ADC credentials are configured. */
  client: GoogleGenAI | null;
  model: string;
}

/**
 * Build the per-service Gemini client. Two auth modes, checked in order:
 *
 * 1. GEMINI_API_KEY → Gemini Developer API (AI Studio key).
 * 2. GOOGLE_APPLICATION_CREDENTIALS (or GEMINI_ADC_FILE) → an Application Default
 *    Credentials json (authorized_user or service_account) → Vertex AI. The GCP
 *    project comes from GOOGLE_CLOUD_PROJECT, falling back to the file's
 *    quota_project_id; region from GOOGLE_CLOUD_LOCATION (default "global").
 *
 * Credentials live only in server env/files and are never serialized to clients;
 * GEMINI_MODEL overrides the per-service default model in both modes.
 */
export function createGemini(config: ConfigService, defaultModel: string): GeminiSetup {
  const model = config.get<string>('GEMINI_MODEL') ?? defaultModel;

  const apiKey = config.get<string>('GEMINI_API_KEY');
  if (apiKey) return { client: new GoogleGenAI({ apiKey }), model };

  const adcPath =
    config.get<string>('GOOGLE_APPLICATION_CREDENTIALS') ?? config.get<string>('GEMINI_ADC_FILE');
  if (adcPath) {
    const project = config.get<string>('GOOGLE_CLOUD_PROJECT') ?? quotaProjectFrom(adcPath);
    if (project) {
      return {
        client: new GoogleGenAI({
          vertexai: true,
          project,
          location: config.get<string>('GOOGLE_CLOUD_LOCATION') ?? 'global',
          googleAuthOptions: {
            keyFilename: adcPath,
            scopes: ['https://www.googleapis.com/auth/cloud-platform'],
          },
        }),
        model,
      };
    }
  }

  return { client: null, model };
}

/** The ADC file's quota_project_id, used when GOOGLE_CLOUD_PROJECT is not set. */
function quotaProjectFrom(adcPath: string): string | undefined {
  try {
    const parsed = JSON.parse(readFileSync(adcPath, 'utf8')) as {
      quota_project_id?: string;
      project_id?: string;
    };
    // authorized_user files carry quota_project_id; service_account files carry project_id.
    return parsed.quota_project_id ?? parsed.project_id ?? undefined;
  } catch {
    return undefined;
  }
}

/** Map chat history (user/assistant) to Gemini contents (user/model). */
export function toGeminiContents(
  messages: Array<{ role: 'user' | 'assistant'; content: string }>,
): Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }> {
  return messages.map((m) => ({
    role: m.role === 'assistant' ? ('model' as const) : ('user' as const),
    parts: [{ text: m.content }],
  }));
}

/** Friendly, non-leaky message for a Gemini/Vertex SDK error. */
export function geminiErrorMessage(err: unknown): string {
  if (err instanceof ApiError) {
    if (err.status === 400 && /api key/i.test(err.message)) {
      return 'the configured Gemini API key was rejected — check GEMINI_API_KEY.';
    }
    if (err.status === 401) {
      return 'Google rejected the AI credentials — the API key or ADC refresh token is invalid or expired.';
    }
    if (err.status === 403) {
      return 'Google denied access — check the credentials, and that the Vertex AI API is enabled on the GCP project when using ADC.';
    }
    if (err.status === 429) {
      return 'the AI service is rate-limited or out of quota — check the plan/quota in Google AI Studio or the GCP console, or try again shortly.';
    }
    return 'the AI service returned an error — please try again.';
  }
  // ADC problems (bad file, revoked refresh token) surface as google-auth-library
  // errors before any HTTP status exists.
  if (err instanceof Error && /credential|auth|token/i.test(err.message)) {
    return 'the Google ADC credentials could not be used — re-run `gcloud auth application-default login` and check GOOGLE_APPLICATION_CREDENTIALS.';
  }
  return 'the AI request could not be completed.';
}

/** Friendly 502 for a Gemini SDK error, never leaking internals. */
export function toGeminiGatewayError(err: unknown): BadGatewayException {
  const message = geminiErrorMessage(err);
  // Capitalize for standalone HTTP error bodies.
  return new BadGatewayException(message.charAt(0).toUpperCase() + message.slice(1));
}
