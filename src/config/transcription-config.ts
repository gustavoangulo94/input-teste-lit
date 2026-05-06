import type { TranscriptionProvider } from "../types/transcription";

export interface TranscriptionConfig {
  provider: TranscriptionProvider;
  openAiApiKey?: string;
  openAiModel: string;
  homologationUrl?: string;
}

function readEnv(key: string): string | undefined {
  const env = import.meta.env as Record<string, string | undefined>;
  return env[key] || undefined;
}

export function getTranscriptionConfig(): TranscriptionConfig {
  const provider = readEnv("VITE_TRANSCRIPTION_PROVIDER") || "mock";

  return {
    provider: isTranscriptionProvider(provider) ? provider : "mock",
    openAiApiKey: readEnv("VITE_OPENAI_API_KEY"),
    openAiModel: readEnv("VITE_OPENAI_TRANSCRIPTION_MODEL") || "whisper-1",
    homologationUrl: readEnv("VITE_TRANSCRIPTION_API_URL"),
  };
}

export function isTranscriptionProvider(
  value: string,
): value is TranscriptionProvider {
  return value === "mock" || value === "openai" || value === "homolog";
}
