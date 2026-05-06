import type {
  TranscriptionClient,
  TranscriptionRequest,
  TranscriptionResult,
} from "../types/transcription";

export class MockTranscriptionClient implements TranscriptionClient {
  async transcribe(request: TranscriptionRequest): Promise<TranscriptionResult> {
    const fileName = request.audio.name || "audio";
    const textPrefix = request.text ? `${request.text} ` : "";

    return {
      provider: "mock",
      text: `${textPrefix}Transcricao local ficticia para ${fileName}.`,
    };
  }
}
