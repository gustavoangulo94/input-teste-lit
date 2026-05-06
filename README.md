# input-teste-lit

Web Component em Lit que exporta a tag `<input-teste>` para envio de texto comum e gravacao de audio no navegador.

O projeto usa mock local por padrao para evitar chamadas reais e custos. A integracao com OpenAI fica isolada em um adapter opcional, facil de trocar depois pela API de homologacao.

O layout do componente e apenas a barra de input inspirada no exemplo iOS: botao de adicionar, campo "Digite aqui", botao visual de camera e botao de microfone. Nao existe upload de arquivo; o audio e capturado via `MediaRecorder`.

## Requisitos

- Node.js 20 ou superior
- npm 10 ou superior

## Instalar

```bash
npm install
```

## Rodar localmente

```bash
npm run dev
```

Abra a URL exibida pelo Vite. O demo carrega o componente:

```html
<input-teste></input-teste>
```

## Testes e cobertura

```bash
npm run test
npm run test:coverage
```

A cobertura minima configurada e de 90% para branches, functions, lines e statements.

## Build

```bash
npm run build
```

O pacote gerado em `dist` pode ser consumido por outro modulo:

```ts
import "input-teste-lit";
```

```html
<input-teste></input-teste>
```

## API publica do componente

### Atributos/propriedades

- `button-label`: altera o texto do botao de envio.
- `transcriptionClient`: permite injetar um client customizado em JavaScript. Isso e util para testes, homologacao ou troca de provedor.

### Eventos

O componente emite eventos com `bubbles: true` e `composed: true`.

- `input-teste-submit`: emitido em todo submit.
- `input-teste-transcription-success`: emitido quando a transcricao termina com sucesso.
- `input-teste-error`: emitido quando ocorre erro na transcricao.

Exemplo:

```ts
const input = document.querySelector("input-teste");

input?.addEventListener("input-teste-transcription-success", (event) => {
  console.log(event.detail.text);
});
```

## Gravacao de audio

O botao de microfone usa as APIs nativas do navegador:

- `navigator.mediaDevices.getUserMedia({ audio: true })`
- `MediaRecorder`

Ao parar a gravacao, o componente cria um `File` chamado `gravacao.webm` e envia esse arquivo para o adapter configurado. Em navegadores sem suporte ou sem permissao de microfone, o componente emite `input-teste-error`.

Se aparecer erro de microfone mesmo apos aceitar a permissao no prompt do navegador, o bloqueio pode estar no app hospedeiro, no macOS ou em uma politica do browser. No macOS, verifique em Ajustes do Sistema > Privacidade e Seguranca > Microfone se o navegador/app usado para abrir `http://localhost:5173/` esta liberado. Depois recarregue a pagina e tente gravar novamente.

## Onde alterar a requisicao de transcricao

O ponto principal esta em:

- `src/services/transcription-client.ts`: escolhe qual adapter usar.
- `src/services/homologation-transcription-client.ts`: chamada para futura API de homologacao.
- `src/services/openai-transcription-client.ts`: chamada opcional para OpenAI.
- `src/config/transcription-config.ts`: leitura das variaveis de ambiente.

Para trocar para uma API real de homologacao, configure:

```env
VITE_TRANSCRIPTION_PROVIDER=homolog
VITE_TRANSCRIPTION_API_URL=https://sua-api-homologacao.exemplo.com/transcriptions
```

O adapter de homologacao envia `multipart/form-data` com:

- `audio`: arquivo gerado pela gravacao no navegador.
- `text`: texto opcional digitado no componente.

Ele aceita resposta no formato:

```json
{ "text": "transcricao" }
```

ou:

```json
{ "transcription": "transcricao" }
```

## Mock local sem custo

Por padrao, o projeto usa:

```env
VITE_TRANSCRIPTION_PROVIDER=mock
```

Esse modo nao chama rede externa e retorna uma transcricao ficticia. E o modo usado para desenvolvimento local e testes automatizados.

## OpenAI opcional

A chamada real para OpenAI fica em `src/services/openai-transcription-client.ts`.

Para habilitar:

```env
VITE_TRANSCRIPTION_PROVIDER=openai
VITE_OPENAI_API_KEY=sua_chave
VITE_OPENAI_TRANSCRIPTION_MODEL=whisper-1
```

Importante: chamadas reais para a API da OpenAI podem consumir creditos da sua conta. O projeto nao chama OpenAI por padrao.

Tambem vale considerar um backend/proxy para nao expor `VITE_OPENAI_API_KEY` no navegador em ambientes compartilhados.

## Scripts

- `npm run dev`: inicia o demo local.
- `npm run build`: gera a biblioteca em `dist`.
- `npm run preview`: serve o build localmente.
- `npm run test`: roda testes.
- `npm run test:coverage`: roda testes com cobertura minima de 90%.

## Publicacao no GitHub

Este ambiente nao possui `gh` instalado e o conector disponivel nao cria repositorios novos. O fluxo definido e:

1. Crie um repositorio privado vazio no GitHub.
2. Informe o `owner/name`.
3. Publique este projeto local como commit inicial nesse repositorio.
