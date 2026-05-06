import { beforeEach, describe, expect, it, vi } from "vitest";
import "../src/index";
import type {
  TranscriptionClient,
  TranscriptionResult,
} from "../src/types/transcription";

class FakeMediaRecorder extends EventTarget {
  static instances: FakeMediaRecorder[] = [];

  state: RecordingState = "inactive";

  constructor(public readonly stream: MediaStream) {
    super();
    FakeMediaRecorder.instances.push(this);
  }

  start() {
    this.state = "recording";
  }

  stop() {
    this.state = "inactive";
    const data = new Blob(["audio"], { type: "audio/webm" });
    this.dispatchEvent(new BlobEvent("dataavailable", { data }));
    this.dispatchEvent(new Event("stop"));
  }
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
  let originalMediaRecorder: typeof MediaRecorder | undefined;

  beforeEach(() => {
    document.body.innerHTML = "";
    FakeMediaRecorder.instances = [];
    originalMediaRecorder = globalThis.MediaRecorder;
    vi.stubGlobal("MediaRecorder", FakeMediaRecorder);
    vi.stubGlobal("BlobEvent", class extends Event {
      data: Blob;

      constructor(type: string, init: { data: Blob }) {
        super(type);
        this.data = init.data;
      }
    });
    Object.defineProperty(navigator, "mediaDevices", {
      value: {
        getUserMedia: vi.fn().mockResolvedValue({
          getTracks: () => [{ stop: vi.fn() }],
        }),
      },
      configurable: true,
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    if (originalMediaRecorder) {
      vi.stubGlobal("MediaRecorder", originalMediaRecorder);
    }
  });

  it("renderiza os campos principais", async () => {
    const element = await createElement();

    expect(element.shadowRoot?.querySelector('input[name="text"]')).toBeTruthy();
    expect(element.shadowRoot?.querySelector('input[type="file"]')).toBeNull();
    expect(
      element.shadowRoot?.querySelector('[aria-label="Gravar audio"]'),
    ).toBeTruthy();
    expect(element.shadowRoot?.querySelector('[aria-label="Adicionar"]')).toBeTruthy();
    expect(element.shadowRoot?.querySelector('[aria-label="Enviar"]')).toBeTruthy();
  });

  it("permite customizar o label do botao", async () => {
    const element = document.createElement("input-teste");
    element.buttonLabel = "Transcrever";
    document.body.append(element);
    await element.updateComplete;

    expect(element.shadowRoot?.querySelector('[aria-label="Transcrever"]')).toBeTruthy();
  });

  it("emite submit com texto sem exigir audio gravado", async () => {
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

  it("grava audio, transcreve e emite evento de sucesso", async () => {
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

    element.shadowRoot
      ?.querySelector<HTMLButtonElement>('[aria-label="Gravar audio"]')
      ?.click();
    await nextFrame();
    await element.updateComplete;

    expect(navigator.mediaDevices.getUserMedia).toHaveBeenCalledWith({
      audio: true,
    });
    expect(element.shadowRoot?.textContent).toContain("Gravando 00s");

    element.shadowRoot
      ?.querySelector<HTMLButtonElement>('[aria-label="Parar gravacao"]')
      ?.click();
    await nextFrame();
    await nextFrame();
    await element.updateComplete;

    expect(client.transcribe).toHaveBeenCalledWith({
      audio: expect.any(File),
      text: "contexto",
    });
    expect(successSpy).toHaveBeenCalledTimes(1);
    expect(successSpy.mock.calls[0][0].detail).toEqual(result);
    expect(element.shadowRoot?.querySelector("textarea")?.value).toBe(
      "transcricao pronta",
    );
  });

  it("inclui o audio gravado no submit posterior", async () => {
    const element = await createElement();
    const submitSpy = vi.fn();
    element.addEventListener("input-teste-submit", submitSpy);

    element.shadowRoot
      ?.querySelector<HTMLButtonElement>('[aria-label="Gravar audio"]')
      ?.click();
    await nextFrame();
    element.shadowRoot
      ?.querySelector<HTMLButtonElement>('[aria-label="Parar gravacao"]')
      ?.click();
    await nextFrame();
    await nextFrame();
    await element.updateComplete;

    element.shadowRoot
      ?.querySelector("form")
      ?.dispatchEvent(new SubmitEvent("submit", { bubbles: true }));

    expect(submitSpy.mock.calls.at(-1)?.[0].detail.audio).toBeInstanceOf(File);
  });

  it("exibe erro e emite evento quando a transcricao falha", async () => {
    const client: TranscriptionClient = {
      transcribe: vi.fn().mockRejectedValue(new Error("api fora")),
    };
    const element = await createElement(client);
    const errorSpy = vi.fn();
    element.addEventListener("input-teste-error", errorSpy);

    element.shadowRoot
      ?.querySelector<HTMLButtonElement>('[aria-label="Gravar audio"]')
      ?.click();
    await nextFrame();
    element.shadowRoot
      ?.querySelector<HTMLButtonElement>('[aria-label="Parar gravacao"]')
      ?.click();
    await nextFrame();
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

  it("exibe erro quando navegador nao suporta gravacao", async () => {
    vi.stubGlobal("MediaRecorder", undefined);
    Object.defineProperty(navigator, "mediaDevices", {
      value: undefined,
      configurable: true,
    });
    const element = await createElement();
    const errorSpy = vi.fn();
    element.addEventListener("input-teste-error", errorSpy);

    element.shadowRoot
      ?.querySelector<HTMLButtonElement>('[aria-label="Gravar audio"]')
      ?.click();
    await nextFrame();
    await element.updateComplete;

    expect(errorSpy.mock.calls[0][0].detail.message).toContain(
      "Gravação de áudio não suportada",
    );
  });

  it("exibe erro quando permissao do microfone falha", async () => {
    Object.defineProperty(navigator, "mediaDevices", {
      value: {
        getUserMedia: vi.fn().mockRejectedValue(new Error("Permission denied")),
      },
      configurable: true,
    });
    const element = await createElement();
    const errorSpy = vi.fn();
    element.addEventListener("input-teste-error", errorSpy);

    element.shadowRoot
      ?.querySelector<HTMLButtonElement>('[aria-label="Gravar audio"]')
      ?.click();
    await nextFrame();
    await element.updateComplete;

    expect(errorSpy.mock.calls[0][0].detail).toEqual({
      message:
        "O microfone foi bloqueado pelo navegador, pelo app ou pelo sistema. Verifique as permissões do ambiente e tente novamente.",
      cause: {
        name: "Error",
        message: "Permission denied",
      },
    });
  });

  it("trata SecurityError como bloqueio do ambiente", async () => {
    Object.defineProperty(navigator, "mediaDevices", {
      value: {
        getUserMedia: vi.fn().mockRejectedValue(
          new DOMException("Blocked by browser policy", "SecurityError"),
        ),
      },
      configurable: true,
    });
    const element = await createElement();
    const errorSpy = vi.fn();
    element.addEventListener("input-teste-error", errorSpy);

    element.shadowRoot
      ?.querySelector<HTMLButtonElement>('[aria-label="Gravar audio"]')
      ?.click();
    await nextFrame();
    await element.updateComplete;

    expect(errorSpy.mock.calls[0][0].detail.message).toBe(
      "O microfone foi bloqueado pelo navegador, pelo app ou pelo sistema. Verifique as permissões do ambiente e tente novamente.",
    );
    expect(errorSpy.mock.calls[0][0].detail.cause.name).toBe("SecurityError");
  });

  it("mantem mensagem generica quando erro nao e Error", async () => {
    Object.defineProperty(navigator, "mediaDevices", {
      value: {
        getUserMedia: vi.fn().mockRejectedValue("falha"),
      },
      configurable: true,
    });
    const element = await createElement();
    const errorSpy = vi.fn();
    element.addEventListener("input-teste-error", errorSpy);

    element.shadowRoot
      ?.querySelector<HTMLButtonElement>('[aria-label="Gravar audio"]')
      ?.click();
    await nextFrame();
    await element.updateComplete;

    expect(errorSpy.mock.calls[0][0].detail).toEqual({
      message: "Erro ao gravar áudio.",
      cause: undefined,
    });
  });
});
