import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import {
  buildSystemInstruction,
  extractCitationsFromSteps,
  extractThoughtSummaryFromSteps,
  formatHistoryTranscript,
} from './src/utils/chatLogic.ts';
import type {
  AttachmentItem,
  ChatMessage,
  CitationSource,
  ThinkingDepth,
} from './src/types/chat.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL_NAME = 'gemini-4-hydrogen';

function createAiClient(): GoogleGenAI {
  return new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

interface ChatStreamRequestBody {
  prompt?: string;
  thinkingDepth?: ThinkingDepth;
  webSearch?: boolean;
  previousInteractionId?: string;
  customInstruction?: string;
  history?: ChatMessage[];
  attachments?: AttachmentItem[];
}

function buildContentBlocks(prompt: string, attachments: AttachmentItem[]) {
  const blocks: Array<
    | { type: 'text'; text: string }
    | { type: 'image'; mime_type: string; data: string }
    | { type: 'document'; mime_type: string; data: string }
  > = [];

  for (const att of attachments) {
    if (!att.dataBase64) continue;
    if (att.kind === 'image') {
      blocks.push({
        type: 'image',
        mime_type: att.mimeType || 'image/png',
        data: att.dataBase64,
      });
    } else if (att.kind === 'document') {
      blocks.push({
        type: 'document',
        mime_type: att.mimeType || 'application/pdf',
        data: att.dataBase64,
      });
    } else if (att.kind === 'text') {
      try {
        const decoded = Buffer.from(att.dataBase64, 'base64').toString('utf-8');
        blocks.push({
          type: 'text',
          text: `[Arquivo anexado: ${att.name}]\n\`\`\`\n${decoded.slice(0, 32000)}\n\`\`\``,
        });
      } catch {
        // Ignore malformed base64 text attachments
      }
    }
  }

  blocks.push({
    type: 'text',
    text: prompt,
  });

  return blocks;
}

function formatAiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err ?? 'Erro desconhecido');
  const lower = raw.toLowerCase();

  if (lower.includes('api_key_invalid') || lower.includes('api key not valid') || lower.includes('401')) {
    return {
      status: 401,
      message:
        'Chave da API inválida ou não configurada. Verifique a chave de acesso nas configurações do projeto.',
    };
  }
  if (lower.includes('permission_denied') || lower.includes('403')) {
    return {
      status: 403,
      message:
        'Permissão negada no serviço de IA. Verifique a chave de acesso nas configurações do projeto.',
    };
  }
  if (lower.includes('resource_exhausted') || lower.includes('429') || lower.includes('quota')) {
    return {
      status: 429,
      message:
        'Limite de requisições atingido temporariamente. Aguarde alguns segundos e tente novamente.',
    };
  }
  return {
    status: 500,
    message: `Não foi possível obter resposta da Hugged Day: ${raw}`,
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '16mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      hasApiKey: Boolean(process.env.GEMINI_API_KEY?.trim()),
      model: MODEL_NAME,
    });
  });

  app.post('/api/chat/stream', async (req, res) => {
    const body = (req.body ?? {}) as ChatStreamRequestBody;
    const prompt = typeof body.prompt === 'string' ? body.prompt.trim() : '';
    const attachments = Array.isArray(body.attachments) ? body.attachments : [];

    if (!prompt && attachments.length === 0) {
      res.status(400).json({ error: 'Digite uma pergunta ou anexe um arquivo para continuar.' });
      return;
    }

    if (!process.env.GEMINI_API_KEY?.trim()) {
      res.status(503).json({
        error:
          'Chave da API não configurada no ambiente do servidor. Adicione a chave de acesso para ativar a Hugged Day.',
      });
      return;
    }

    const thinkingDepth: ThinkingDepth =
      body.thinkingDepth === 'low' || body.thinkingDepth === 'medium' || body.thinkingDepth === 'high'
        ? body.thinkingDepth
        : 'low';
    const webSearch = body.webSearch === true;
    const history = Array.isArray(body.history) ? body.history : [];

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();
    res.write(': connected\n\n');

    const sendEvent = (event: string, data: unknown) => {
      if (res.writableEnded) return;
      res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
    };

    const ai = createAiClient();
    const systemInstruction = buildSystemInstruction(webSearch, body.customInstruction);
    const hasUrls = /https?:\/\/\S+/i.test(prompt);
    const tools = webSearch
      ? hasUrls
        ? [{ type: 'google_search' as const }, { type: 'url_context' as const }]
        : [{ type: 'google_search' as const }]
      : hasUrls
      ? [{ type: 'url_context' as const }]
      : undefined;

    const runInteractionStream = async () => {
      const effectivePrompt = prompt || 'Analise o conteúdo anexado e responda de forma clara.';
      const transcript = formatHistoryTranscript(history);
      const fullPrompt = transcript
        ? `Contexto recente da conversa:\n${transcript}\n\nNova mensagem do usuário:\n${effectivePrompt}`
        : effectivePrompt;

      const input =
        attachments.length > 0
          ? buildContentBlocks(fullPrompt, attachments)
          : fullPrompt;

      const selectedModel =
        thinkingDepth === 'low' ? 'gemini-3.5-flash-lite' : MODEL_NAME;

      const stream = await ai.interactions.create({
        model: selectedModel,
        input,
        system_instruction: systemInstruction,
        generation_config:
          selectedModel === 'gemini-3.5-flash-lite'
            ? { thinking_level: 'minimal' }
            : { thinking_level: thinkingDepth },
        tools,
        store: false,
        stream: true,
      });

      let nextInteractionId = '';
      let sources: CitationSource[] = [];
      let thoughtSummary = '';
      let accumulatedText = '';

      for await (const event of stream) {
        if (res.closed) break;

        if (event.event_type === 'error') {
          const errPayload = (event as { error?: { message?: string } }).error;
          throw new Error(errPayload?.message || 'Erro durante a geração da resposta.');
        } else if (event.event_type === 'interaction.created') {
          nextInteractionId = event.interaction.id || '';
          if (nextInteractionId) {
            sendEvent('meta', { interactionId: nextInteractionId });
          }
        } else if (event.event_type === 'step.delta') {
          if (event.delta?.type === 'text' && event.delta.text) {
            accumulatedText += event.delta.text;
            sendEvent('delta', { text: event.delta.text });
            const annotations = (
              event.delta as {
                annotations?: Array<{ type?: string; url?: string; title?: string }>;
              }
            ).annotations;
            if (Array.isArray(annotations)) {
              for (const ann of annotations) {
                if (ann?.type === 'url_citation' && ann.url && !sources.some((s) => s.url === ann.url)) {
                  sources.push({ url: ann.url, title: ann.title });
                }
              }
            }
          } else if (event.delta?.type === 'thought_summary') {
            const content = event.delta.content;
            if (content && content.type === 'text' && content.text) {
              thoughtSummary += content.text;
              sendEvent('thought', { text: content.text });
            }
          }
        } else if (event.event_type === 'interaction.completed') {
          nextInteractionId = event.interaction.id || nextInteractionId;
          const stepCitations = extractCitationsFromSteps(event.interaction.steps);
          for (const cit of stepCitations) {
            if (!sources.some((s) => s.url === cit.url)) {
              sources.push(cit);
            }
          }
          const fullThought = extractThoughtSummaryFromSteps(event.interaction.steps);
          if (fullThought) {
            thoughtSummary = fullThought;
          }
          if (!accumulatedText && Array.isArray(event.interaction.steps)) {
            const fallbackText = event.interaction.steps
              .filter((s) => s.type === 'model_output' && Array.isArray(s.content))
              .flatMap((s) => (s.type === 'model_output' ? s.content ?? [] : []))
              .filter((b) => b.type === 'text' && typeof b.text === 'string')
              .map((b) => (b.type === 'text' ? b.text ?? '' : ''))
              .join('');
            if (fallbackText) {
              sendEvent('delta', { text: fallbackText });
            }
          }
        }
      }

      sendEvent('done', {
        interactionId: nextInteractionId || undefined,
        sources,
        thoughtSummary: thoughtSummary || undefined,
      });
    };

    try {
      await runInteractionStream();
    } catch (err) {
      const formatted = formatAiError(err);
      sendEvent('error', { status: formatted.status, message: formatted.message });
    } finally {
      if (!res.writableEnded) {
        res.end();
      }
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Hugged Day server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
