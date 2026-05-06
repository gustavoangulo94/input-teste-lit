export { InputTeste } from "./components/input-teste";
export { createTranscriptionClient } from "./services/transcription-client";
export { HomologationTranscriptionClient } from "./services/homologation-transcription-client";
export { MockTranscriptionClient } from "./services/mock-transcription-client";
export { OpenAiTranscriptionClient } from "./services/openai-transcription-client";
export { getTranscriptionConfig } from "./config/transcription-config";
export type {
  SubmitPayload,
  TranscriptionClient,
  TranscriptionProvider,
  TranscriptionRequest,
  TranscriptionResult,
} from "./types/transcription";
