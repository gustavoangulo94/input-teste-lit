import type {
  TranscriptionClient,
  TranscriptionRequest,
  TranscriptionResult,
} from "../types/transcription";

export interface OpenAiTranscriptionClientOptions {
  apiKey?: string;
  model?: string;
  endpoint?: string;
}

export class OpenAiTranscriptionClient implements TranscriptionClient {
  private readonly apiKey?: string;
  private readonly model: string;
  private readonly endpoint: string;

  constructor(options: OpenAiTranscriptionClientOptions = {}) {
    this.apiKey = options.apiKey;
    this.model = options.model || "whisper-1";
    this.endpoint =
      options.endpoint || "https://api.openai.com/v1/audio/transcriptions";
  }

  async transcribe(request: TranscriptionRequest): Promise<TranscriptionResult> {
    if (!this.apiKey) {
      throw new Error(
        "OPENAI_API_KEY ausente. Configure VITE_OPENAI_API_KEY apenas quando quiser chamar a OpenAI real.",
      );
    }

    const formData = new FormData();
    formData.append("file", request.audio);
    formData.append("model", this.model);

    const response = await fetch(this.endpoint, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
      },
      body: formData,
    });

    if (!response.ok) {
      throw new Error(`Falha na transcricao OpenAI: HTTP ${response.status}`);
    }

    const data = (await response.json()) as { text?: string };

    return {
      provider: "openai",
      text: data.text || "",
    };
  }
}
