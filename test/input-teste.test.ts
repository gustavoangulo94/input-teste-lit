import { beforeEach, describe, expect, it, vi } from "vitest";
import "../src/index";
import type {
  TranscriptionClient,
  TranscriptionResult,
} from "../src/types/transcription";

function createAudioFile(name = "sample.webm") {
  return new File(["audio"], name, { type: "audio/webm" });
}

async function nextFrame() {
  await new Promise((resolve) => requestAnimationFrame(resolve));
}

async function createElement(client?: TranscriptionClient) {
  const element = document.createElement("input-teste");
  if (client) {
    element.transcriptionClient = client;
  }
  document.body.append(element);
  await element.updateComplete;
  return element;
}

describe("input-teste", () => {
  beforeEach(() => {
    document.body.innerHTML = "";
  });

  it("renderiza os campos principais", async () => {
    const element = await createElement();

    expect(element.shadowRoot?.querySelector('input[name="text"]')).toBeTruthy();
    expect(element.shadowRoot?.querySelector('input[name="audio"]')).toBeTruthy();
    expect(element.shadowRoot?.querySelector("button")?.textContent?.trim()).toBe(
      "Enviar",
    );
  });

  it("permite customizar o label do botao", async () => {
    const element = document.createElement("input-teste");
    element.buttonLabel = "Transcrever";
    document.body.append(element);
    await element.updateComplete;

    expect(element.shadowRoot?.querySelector("button")?.textContent?.trim()).toBe(
      "Transcrever",
    );
  });

  it("emite submit com texto sem exigir audio", async () => {
    const element = await createElement();
    const submitSpy = vi.fn();
    element.addEventListener("input-teste-submit", submitSpy);

    const input = element.shadowRoot?.querySelector<HTMLInputElement>(
      'input[name="text"]',
    );
    input!.value = "ola";
    input!.dispatchEvent(new InputEvent("input", { bubbles: true }));

    element.shadowRoot
      ?.querySelector("form")
      ?.dispatchEvent(new SubmitEvent("submit", { bubbles: true }));

    expect(submitSpy).toHaveBeenCalledTimes(1);
    expect(submitSpy.mock.calls[0][0].detail).toEqual({
      text: "ola",
      audio: undefined,
    });
  });

  it("transcreve audio e emite evento de sucesso", async () => {
    const result: TranscriptionResult = {
      provider: "mock",
      text: "transcricao pronta",
    };
    const client: TranscriptionClient = {
      transcribe: vi.fn().mockResolvedValue(result),
    };
    const element = await createElement(client);
    const successSpy = vi.fn();
    element.addEventListener("input-teste-transcription-success", successSpy);

    const textInput = element.shadowRoot?.querySelector<HTMLInputElement>(
      'input[name="text"]',
    );
    textInput!.value = "contexto";
    textInput!.dispatchEvent(new InputEvent("input", { bubbles: true }));

    const audioInput = element.shadowRoot?.querySelector<HTMLInputElement>(
      'input[name="audio"]',
    );
    const audio = createAudioFile();
    Object.defineProperty(audioInput, "files", {
      value: [audio],
      configurable: true,
    });
    audioInput!.dispatchEvent(new Event("change", { bubbles: true }));

    element.shadowRoot
      ?.querySelector("form")
      ?.dispatchEvent(new SubmitEvent("submit", { bubbles: true }));

    await nextFrame();
    await element.updateComplete;

    expect(client.transcribe).toHaveBeenCalledWith({ audio, text: "contexto" });
    expect(successSpy).toHaveBeenCalledTimes(1);
    expect(successSpy.mock.calls[0][0].detail).toEqual(result);
    expect(element.shadowRoot?.querySelector("textarea")?.value).toBe(
      "transcricao pronta",
    );
  });

  it("exibe erro e emite evento quando a transcricao falha", async () => {
    const client: TranscriptionClient = {
      transcribe: vi.fn().mockRejectedValue(new Error("api fora")),
    };
    const element = await createElement(client);
    const errorSpy = vi.fn();
    element.addEventListener("input-teste-error", errorSpy);

    const audioInput = element.shadowRoot?.querySelector<HTMLInputElement>(
      'input[name="audio"]',
    );
    Object.defineProperty(audioInput, "files", {
      value: [createAudioFile()],
      configurable: true,
    });
    audioInput!.dispatchEvent(new Event("change", { bubbles: true }));

    element.shadowRoot
      ?.querySelector("form")
      ?.dispatchEvent(new SubmitEvent("submit", { bubbles: true }));

    await nextFrame();
    await element.updateComplete;

    expect(errorSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        detail: { message: "api fora" },
      }),
    );
    expect(element.shadowRoot?.querySelector('[role="alert"]')?.textContent).toBe(
      "api fora",
    );
  });
});
