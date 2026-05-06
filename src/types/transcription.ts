export type TranscriptionProvider = "mock" | "openai" | "homolog";

export interface TranscriptionRequest {
  audio: File;
  text?: string;
}

export interface TranscriptionResult {
  text: string;
  provider: TranscriptionProvider;
}

export interface TranscriptionClient {
  transcribe(request: TranscriptionRequest): Promise<TranscriptionResult>;
}

export interface SubmitPayload {
  text: string;
  audio?: File;
}
