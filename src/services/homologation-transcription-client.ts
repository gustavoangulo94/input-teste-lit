import type {
  TranscriptionClient,
  TranscriptionRequest,
  TranscriptionResult,
} from "../types/transcription";

export class HomologationTranscriptionClient implements TranscriptionClient {
  constructor(private readonly endpoint?: string) {}

  async transcribe(request: TranscriptionRequest): Promise<TranscriptionResult> {
    if (!this.endpoint) {
      throw new Error(
        "URL de homologacao ausente. Configure VITE_TRANSCRIPTION_API_URL.",
      );
    }

    const formData = new FormData();
    formData.append("audio", request.audio);

    if (request.text) {
      formData.append("text", request.text);
    }

    const response = await fetch(this.endpoint, {
      method: "POST",
      body: formData,
    });

    if (!response.ok) {
      throw new Error(`Falha na transcricao de homologacao: HTTP ${response.status}`);
    }

    const data = (await response.json()) as { text?: string; transcription?: string };

    return {
      provider: "homolog",
      text: data.text || data.transcription || "",
    };
  }
}
