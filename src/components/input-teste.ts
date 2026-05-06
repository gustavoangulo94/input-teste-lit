import { LitElement, css, html } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import { createTranscriptionClient } from "../services/transcription-client";
import type {
  SubmitPayload,
  TranscriptionClient,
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
  private recordedAudio?: File;

  @state()
  private loading = false;

  @state()
  private recording = false;

  @state()
  private recordingSeconds = 0;

  @state()
  private transcription = "";

  @state()
  private errorMessage = "";

  private mediaRecorder?: MediaRecorder;
  private mediaStream?: MediaStream;
  private audioChunks: BlobPart[] = [];
  private recordingTimer?: number;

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
      gap: 12px;
      border-radius: 18px;
      padding: 10px 14px 12px;
      background: #ffffff;
      box-shadow: 0 10px 24px rgb(23 32 42 / 10%);
    }

    input,
    textarea,
    button {
      font: inherit;
    }

    input[type="text"],
    textarea {
      min-width: 0;
      border: 0;
      border-radius: 0;
      padding: 0;
      background: #ffffff;
      color: #17202a;
      outline: none;
    }

    .composer-row {
      display: grid;
      grid-template-columns: 40px 1fr 40px 40px;
      align-items: center;
      gap: 8px;
      min-height: 44px;
    }

    .text-input {
      width: 100%;
      min-height: 40px;
      font-size: 1rem;
    }

    .icon-button {
      display: inline-grid;
      width: 40px;
      height: 40px;
      place-items: center;
      border: 0;
      border-radius: 50%;
      background: transparent;
      color: #6b7280;
      cursor: pointer;
    }

    .icon-button svg {
      width: 22px;
      height: 22px;
      stroke: currentColor;
    }

    .icon-button:disabled {
      color: #a3acb8;
      cursor: not-allowed;
    }

    .mic {
      color: #667085;
    }

    .mic.recording {
      background: #fff1ed;
      color: #e54818;
    }

    .status {
      display: flex;
      min-height: 24px;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      color: #6b7280;
      font-size: 0.9rem;
    }

    .message {
      margin: 0;
      font-size: 0.95rem;
    }

    .error {
      color: #b42318;
    }

    .transcription {
      display: grid;
      gap: 8px;
      border-top: 1px solid #edf0f4;
      padding-top: 12px;
      color: #475467;
      font-size: 0.92rem;
      font-weight: 700;
    }

    textarea {
      min-height: 84px;
      resize: vertical;
      color: #17202a;
      font-weight: 500;
    }
  `;

  render() {
    return html`
      <form aria-label="Input de mensagem com voz" @submit=${this.handleSubmit}>
        <div class="composer-row">
          <button
            class="icon-button"
            type="button"
            aria-label="Adicionar"
            ?disabled=${this.loading || this.recording}
          >
            ${this.renderPlusIcon()}
          </button>

          <input
            class="text-input"
            name="text"
            type="text"
            .value=${this.textValue}
            placeholder="Digite aqui"
            ?disabled=${this.loading || this.recording}
            @input=${this.handleTextInput}
          />

          <button
            class="icon-button"
            type="submit"
            aria-label=${this.buttonLabel}
            ?disabled=${this.loading || this.recording}
          >
            ${this.renderCameraIcon()}
          </button>

          <button
            class=${`icon-button mic ${this.recording ? "recording" : ""}`}
            type="button"
            aria-label=${this.recording ? "Parar gravacao" : "Gravar audio"}
            ?disabled=${this.loading}
            @click=${this.toggleRecording}
          >
            ${this.recording ? this.renderStopIcon() : this.renderMicIcon()}
          </button>
        </div>

        <div class="status" aria-live="polite">
          <span>${this.statusText}</span>
          ${this.recordedAudio ? html`<span>${this.recordedAudio.name}</span>` : null}
        </div>

        ${this.errorMessage
          ? html`<p class="message error" role="alert">${this.errorMessage}</p>`
          : null}
        ${this.transcription
          ? html`
              <label class="transcription">
                Transcrição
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

  private renderPlusIcon() {
    return html`<svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M12 5v14M5 12h14" stroke-width="2" stroke-linecap="round" />
    </svg>`;
  }

  private renderMicIcon() {
    return html`<svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M12 4a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V7a3 3 0 0 0-3-3Z"
        stroke-width="2"
      />
      <path
        d="M5 11a7 7 0 0 0 14 0M12 18v3M9 21h6"
        stroke-width="2"
        stroke-linecap="round"
      />
    </svg>`;
  }

  private renderCameraIcon() {
    return html`<svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M8 7h1.5l1-2h3l1 2H16a4 4 0 0 1 4 4v5a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4v-5a4 4 0 0 1 4-4Z"
        stroke-width="2"
        stroke-linejoin="round"
      />
      <path
        d="M12 16a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z"
        stroke-width="2"
        stroke-linejoin="round"
      />
    </svg>`;
  }

  private renderStopIcon() {
    return html`<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <rect x="7" y="7" width="10" height="10" rx="2" />
    </svg>`;
  }

  private get statusText() {
    if (this.loading) {
      return "Transcrevendo audio...";
    }

    if (this.recording) {
      return `Gravando ${this.formatSeconds(this.recordingSeconds)}`;
    }

    if (this.recordedAudio) {
      return "Áudio gravado e enviado para transcrição.";
    }

    return "Toque no microfone para gravar um áudio.";
  }

  private async handleSubmit(event: SubmitEvent) {
    event.preventDefault();
    this.errorMessage = "";
    this.transcription = "";

    const payload: SubmitPayload = {
      text: this.textValue,
      audio: this.recordedAudio,
    };

    this.emitEvent("input-teste-submit", payload);
  }

  private async toggleRecording() {
    if (this.recording) {
      this.stopRecording();
      return;
    }

    await this.startRecording();
  }

  private async startRecording() {
    this.errorMessage = "";
    this.transcription = "";

    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      this.handleRecordingError(
        new Error("Gravação de áudio não suportada neste navegador."),
      );
      return;
    }

    try {
      this.audioChunks = [];
      this.recordedAudio = undefined;
      this.mediaStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      this.mediaRecorder = new MediaRecorder(this.mediaStream);
      this.mediaRecorder.addEventListener("dataavailable", (event) => {
        if (event.data.size > 0) {
          this.audioChunks.push(event.data);
        }
      });
      this.mediaRecorder.addEventListener("stop", () => {
        void this.handleRecordingStop();
      });
      this.mediaRecorder.start();
      this.recording = true;
      this.recordingSeconds = 0;
      this.recordingTimer = window.setInterval(() => {
        this.recordingSeconds += 1;
      }, 1000);
    } catch (error) {
      this.handleRecordingError(error);
    }
  }

  private stopRecording() {
    if (!this.mediaRecorder || this.mediaRecorder.state === "inactive") {
      return;
    }

    this.mediaRecorder.stop();
  }

  private async handleRecordingStop() {
    this.recording = false;
    this.clearRecordingTimer();
    this.stopMediaTracks();

    const blob = new Blob(this.audioChunks, { type: "audio/webm" });
    this.recordedAudio = new File([blob], "gravacao.webm", {
      type: blob.type || "audio/webm",
    });
    this.audioChunks = [];

    await this.transcribeRecordedAudio();
  }

  private async transcribeRecordedAudio() {
    if (!this.recordedAudio) {
      return;
    }

    this.loading = true;

    try {
      const result = await this.transcriptionClient.transcribe({
        audio: this.recordedAudio,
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

  private handleRecordingError(error: unknown) {
    this.recording = false;
    this.clearRecordingTimer();
    this.stopMediaTracks();
    const message = this.getRecordingErrorMessage(error);
    this.errorMessage = message;
    this.emitEvent("input-teste-error", {
      message,
      cause: this.getErrorCause(error),
    });
  }

  private getRecordingErrorMessage(error: unknown) {
    if (this.isMicrophoneBlockedError(error)) {
      return "O microfone foi bloqueado pelo navegador, pelo app ou pelo sistema. Verifique as permissões do ambiente e tente novamente.";
    }

    return error instanceof Error ? error.message : "Erro ao gravar áudio.";
  }

  private isMicrophoneBlockedError(error: unknown) {
    if (error instanceof DOMException) {
      return error.name === "NotAllowedError" || error.name === "SecurityError";
    }

    return error instanceof Error && /permission denied|notallowed|security/i.test(error.message);
  }

  private getErrorCause(error: unknown) {
    if (error instanceof DOMException) {
      return {
        name: error.name,
        message: error.message,
      };
    }

    if (error instanceof Error) {
      return {
        name: error.name,
        message: error.message,
      };
    }

    return undefined;
  }

  private clearRecordingTimer() {
    if (this.recordingTimer) {
      window.clearInterval(this.recordingTimer);
      this.recordingTimer = undefined;
    }
  }

  private stopMediaTracks() {
    this.mediaStream?.getTracks().forEach((track) => track.stop());
    this.mediaStream = undefined;
  }

  private formatSeconds(value: number) {
    return value.toString().padStart(2, "0") + "s";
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
