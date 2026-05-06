import { LitElement, css, html } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import { createTranscriptionClient } from "../services/transcription-client";
import type {
  SubmitPayload,
  TranscriptionClient,
  TranscriptionResult,
} from "../types/transcription";

@customElement("input-teste")
export class InputTeste extends LitElement {
  @property({ type: String, attribute: "button-label" })
  buttonLabel = "Enviar";

  @property({ attribute: false })
  transcriptionClient: TranscriptionClient = createTranscriptionClient();

  @state()
  private textValue = "";

  @state()
  private audioFile?: File;

  @state()
  private loading = false;

  @state()
  private transcription = "";

  @state()
  private errorMessage = "";

  static styles = css`
    :host {
      display: block;
      color: #17202a;
      font-family:
        Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont,
        "Segoe UI", sans-serif;
    }

    form {
      display: grid;
      gap: 16px;
      padding: 20px;
      border: 1px solid #d9dee7;
      border-radius: 8px;
      background: #ffffff;
      box-shadow: 0 10px 24px rgb(23 32 42 / 8%);
    }

    label {
      display: grid;
      gap: 8px;
      font-size: 0.95rem;
      font-weight: 600;
    }

    input,
    textarea,
    button {
      font: inherit;
    }

    input[type="text"],
    input[type="file"],
    textarea {
      min-width: 0;
      border: 1px solid #c8d0dc;
      border-radius: 6px;
      padding: 10px 12px;
      background: #ffffff;
      color: #17202a;
    }

    textarea {
      min-height: 104px;
      resize: vertical;
    }

    button {
      width: fit-content;
      min-height: 40px;
      border: 0;
      border-radius: 6px;
      padding: 0 18px;
      background: #0f766e;
      color: #ffffff;
      font-weight: 700;
      cursor: pointer;
    }

    button:disabled {
      background: #80919f;
      cursor: not-allowed;
    }

    .message {
      margin: 0;
      font-size: 0.95rem;
    }

    .error {
      color: #b42318;
    }
  `;

  render() {
    return html`
      <form @submit=${this.handleSubmit}>
        <label>
          Texto
          <input
            name="text"
            type="text"
            .value=${this.textValue}
            placeholder="Digite um texto"
            ?disabled=${this.loading}
            @input=${this.handleTextInput}
          />
        </label>

        <label>
          Audio para transcricao
          <input
            name="audio"
            type="file"
            accept="audio/*"
            ?disabled=${this.loading}
            @change=${this.handleAudioChange}
          />
        </label>

        <button type="submit" ?disabled=${this.loading}>
          ${this.loading ? "Enviando..." : this.buttonLabel}
        </button>

        ${this.errorMessage
          ? html`<p class="message error" role="alert">${this.errorMessage}</p>`
          : null}
        ${this.transcription
          ? html`
              <label>
                Transcricao
                <textarea readonly .value=${this.transcription}></textarea>
              </label>
            `
          : null}
      </form>
    `;
  }

  private handleTextInput(event: Event) {
    const input = event.target as HTMLInputElement;
    this.textValue = input.value;
  }

  private handleAudioChange(event: Event) {
    const input = event.target as HTMLInputElement;
    this.audioFile = input.files?.[0];
  }

  private async handleSubmit(event: SubmitEvent) {
    event.preventDefault();
    this.errorMessage = "";
    this.transcription = "";

    const payload: SubmitPayload = {
      text: this.textValue,
      audio: this.audioFile,
    };

    this.emitEvent("input-teste-submit", payload);

    if (!this.audioFile) {
      return;
    }

    this.loading = true;

    try {
      const result = await this.transcriptionClient.transcribe({
        audio: this.audioFile,
        text: this.textValue,
      });
      this.transcription = result.text;
      this.emitEvent("input-teste-transcription-success", result);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Erro ao transcrever audio.";
      this.errorMessage = message;
      this.emitEvent("input-teste-error", { message });
    } finally {
      this.loading = false;
    }
  }

  private emitEvent<TDetail>(name: string, detail: TDetail) {
    this.dispatchEvent(
      new CustomEvent<TDetail>(name, {
        detail,
        bubbles: true,
        composed: true,
      }),
    );
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "input-teste": InputTeste;
  }
}
