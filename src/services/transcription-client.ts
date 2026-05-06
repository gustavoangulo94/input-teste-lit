import type {
  TranscriptionClient,
  TranscriptionProvider,
} from "../types/transcription";
import type { TranscriptionConfig } from "../config/transcription-config";
import { getTranscriptionConfig } from "../config/transcription-config";
import { HomologationTranscriptionClient } from "./homologation-transcription-client";
import { MockTranscriptionClient } from "./mock-transcription-client";
import { OpenAiTranscriptionClient } from "./openai-transcription-client";

export function createTranscriptionClient(
  config: TranscriptionConfig = getTranscriptionConfig(),
): TranscriptionClient {
  const clients: Record<TranscriptionProvider, TranscriptionClient> = {
    mock: new MockTranscriptionClient(),
    openai: new OpenAiTranscriptionClient({
      apiKey: config.openAiApiKey,
      model: config.openAiModel,
    }),
    homolog: new HomologationTranscriptionClient(config.homologationUrl),
  };

  return clients[config.provider];
}
