import { describe, expect, it, vi } from "vitest";
import { getTranscriptionConfig } from "../src/config/transcription-config";
import { createTranscriptionClient } from "../src/services/transcription-client";
import { HomologationTranscriptionClient } from "../src/services/homologation-transcription-client";
import { MockTranscriptionClient } from "../src/services/mock-transcription-client";
import { OpenAiTranscriptionClient } from "../src/services/openai-transcription-client";

function createAudioFile() {
  return new File(["audio"], "audio.mp3", { type: "audio/mpeg" });
}

describe("transcription clients", () => {
  it("cria mock client por padrao", () => {
    const client = createTranscriptionClient({
      provider: "mock",
      openAiModel: "whisper-1",
    });

    expect(client).toBeInstanceOf(MockTranscriptionClient);
  });

  it("cria openai client quando provider for openai", () => {
    const client = createTranscriptionClient({
      provider: "openai",
      openAiApiKey: "test-key",
      openAiModel: "whisper-1",
    });

    expect(client).toBeInstanceOf(OpenAiTranscriptionClient);
  });

  it("cria homologation client quando provider for homolog", () => {
    const client = createTranscriptionClient({
      provider: "homolog",
      openAiModel: "whisper-1",
      homologationUrl: "https://example.com/transcriptions",
    });

    expect(client).toBeInstanceOf(HomologationTranscriptionClient);
  });

  it("mock client retorna transcricao local", async () => {
    const client = new MockTranscriptionClient();

    await expect(
      client.transcribe({ audio: createAudioFile(), text: "texto" }),
    ).resolves.toEqual({
      provider: "mock",
      text: "texto Transcricao local ficticia para audio.mp3.",
    });
  });

  it("openai client exige api key", async () => {
    const client = new OpenAiTranscriptionClient();

    await expect(client.transcribe({ audio: createAudioFile() })).rejects.toThrow(
      "OPENAI_API_KEY ausente",
    );
  });

  it("openai client envia multipart para endpoint configurado", async () => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(new Response(JSON.stringify({ text: "ok" })));
    const client = new OpenAiTranscriptionClient({
      apiKey: "test-key",
      model: "whisper-test",
      endpoint: "https://api.example.com/audio",
    });

    await expect(client.transcribe({ audio: createAudioFile() })).resolves.toEqual({
      provider: "openai",
      text: "ok",
    });

    expect(fetchMock).toHaveBeenCalledWith(
      "https://api.example.com/audio",
      expect.objectContaining({
        method: "POST",
        headers: { Authorization: "Bearer test-key" },
        body: expect.any(FormData),
      }),
    );

    fetchMock.mockRestore();
  });

  it("openai client trata erro http", async () => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(new Response("erro", { status: 500 }));
    const client = new OpenAiTranscriptionClient({ apiKey: "test-key" });

    await expect(client.transcribe({ audio: createAudioFile() })).rejects.toThrow(
      "HTTP 500",
    );

    fetchMock.mockRestore();
  });

  it("homologation client exige endpoint", async () => {
    const client = new HomologationTranscriptionClient();

    await expect(client.transcribe({ audio: createAudioFile() })).rejects.toThrow(
      "URL de homologacao ausente",
    );
  });

  it("homologation client aceita text ou transcription no retorno", async () => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(new Response(JSON.stringify({ transcription: "ok" })))
      .mockResolvedValueOnce(new Response(JSON.stringify({ text: "ok 2" })));
    const client = new HomologationTranscriptionClient(
      "https://homolog.example.com/transcriptions",
    );

    await expect(
      client.transcribe({ audio: createAudioFile(), text: "contexto" }),
    ).resolves.toEqual({ provider: "homolog", text: "ok" });
    await expect(client.transcribe({ audio: createAudioFile() })).resolves.toEqual({
      provider: "homolog",
      text: "ok 2",
    });

    expect(fetchMock).toHaveBeenCalledTimes(2);
    fetchMock.mockRestore();
  });

  it("homologation client trata erro http", async () => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(new Response("erro", { status: 400 }));
    const client = new HomologationTranscriptionClient("https://example.com");

    await expect(client.transcribe({ audio: createAudioFile() })).rejects.toThrow(
      "HTTP 400",
    );

    fetchMock.mockRestore();
  });

  it("config usa mock quando provider for invalido", () => {
    vi.stubEnv("VITE_TRANSCRIPTION_PROVIDER", "invalido");
    vi.stubEnv("VITE_OPENAI_TRANSCRIPTION_MODEL", "modelo");
    vi.stubEnv("VITE_TRANSCRIPTION_API_URL", "https://homolog.example.com");

    expect(getTranscriptionConfig()).toEqual({
      provider: "mock",
      openAiApiKey: undefined,
      openAiModel: "modelo",
      homologationUrl: "https://homolog.example.com",
    });

    vi.unstubAllEnvs();
  });
});
