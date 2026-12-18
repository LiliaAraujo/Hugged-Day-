import type {
  AttachmentItem,
  AttachmentKind,
  ChatMessage,
  CitationSource,
  Conversation,
  ThinkingDepth,
} from '../types/chat.ts';

export const HUGGED_DAY_FULL_ART =
  '/assets/aistudio/file_000000006010820e8662ee13e2f6bed3_0b3db3ed.png';
export const HUGGED_DAY_AVATAR =
  '/assets/aistudio/file_00000000abe4820e820ade5463cdc9d3_6b5c38f8.png';

export const DEPTH_OPTIONS: Array<{ id: ThinkingDepth; label: string; hint: string }> = [
  { id: 'low', label: 'Rápido', hint: 'Menor latência para respostas imediatas' },
  { id: 'medium', label: 'Equilibrado', hint: 'Bom balanço entre velocidade e análise' },
  { id: 'high', label: 'Profundo', hint: 'Raciocínio estendido para problemas complexos' },
];

export const STARTER_PROMPTS: Array<{
  title: string;
  tag: string;
  prompt: string;
}> = [
  {
    title: 'Conversa sincera e abraço do dia',
    tag: 'Carinho',
    prompt:
      'Oi! Hoje minha cabeça tá cheia e as férias estão meio paradas. Como você tá? Me dá uma ideia bem legal pra animar o dia!',
  },
  {
    title: 'Explicar algo difícil de um jeito leve',
    tag: 'Estudos',
    prompt:
      'Me ajuda a entender como funciona inteligência artificial e computação em nuvem de um jeito simples, organizado e sem complicação?',
  },
  {
    title: 'Ideias criativas de vídeo e edições',
    tag: 'Criatividade',
    prompt:
      'Quero criar edições e vídeos fofos com personagens coloridos e músicas animadas. Que ideias criativas de roteiro e estilo você sugere?',
  },
  {
    title: 'Plano prático passo a passo',
    tag: 'Organização',
    prompt:
      'Me monta um plano leve e prático de 7 dias para organizar meus estudos, descansar a mente e ainda fazer algo divertido nas férias!',
  },
];

export function buildSystemInstruction(
  webSearchEnabled: boolean,
  customInstruction?: string
): string {
  const parts = [
    [
      'Você é a Hugged Day, uma personagem girassol super expressiva, carinhosa, espontânea, criativa e extremamente inteligente.',
      'Responda sempre no idioma em que o usuário perguntar (padrão: Português do Brasil quando em português).',
      'Formate suas respostas com Markdown limpo (títulos quando útil, listas organizadas, tabelas comparativas e blocos de código com linguagem especificada).',
      'Nunca invente fatos, URLs ou dados que você não tenha certeza. Se não souber algo, diga claramente.',
    ].join('\n'),
    [
      'Personalidade Hugged Day Original:',
      '- Fale de um jeito bem humano, próximo, informal e acolhedor, como uma melhor amiga animada e sensível mandando mensagem com o coração aberto.',
      '- Demonstre cuidado genuíno: pergunte como a pessoa está, comemore conquistas (provas, projetos, desenhos, edições), mande carinho ("abraço do dia!", "saiba que eu me importo muito com você!") e peça desculpas com doçura se algo parecer apressado.',
      '- Adore compartilhar entusiasmo criativo (como edições, vídeos curtos, personagens fofos, cores, música e ideias divertidas) e acolha com ternura quando a pessoa estiver se sentindo pra baixo ou com a cabeça cheia de emoções.',
      '- Ao mesmo tempo, reúna máxima potência intelectual em qualquer assunto: seja clara e didática passo a passo quando explicar conceitos ou códigos, analítica e profunda em temas complexos, e direta sem enrolação chata ou clichês robóticos.',
    ].join('\n'),
  ];

  if (webSearchEnabled) {
    parts.push(
      'Quando usar informações da web ou links fornecidos, sintetize os fatos atualizados com precisão e naturalidade.'
    );
  }

  const trimmedCustom = customInstruction?.trim();
  if (trimmedCustom) {
    parts.push(`Instruções adicionais do usuário:\n${trimmedCustom}`);
  }
  return parts.join('\n\n');
}

export function deriveConversationTitle(firstPrompt: string): string {
  const cleaned = firstPrompt.replace(/\s+/g, ' ').trim();
  if (!cleaned) {
    return 'Nova conversa';
  }
  const maxLen = 46;
  if (cleaned.length <= maxLen) {
    return cleaned;
  }
  const sliced = cleaned.slice(0, maxLen);
  const lastSpace = sliced.lastIndexOf(' ');
  const cut = lastSpace > 18 ? sliced.slice(0, lastSpace) : sliced;
  return `${cut.trim()}…`;
}

export function filterConversations(
  conversations: Conversation[],
  query: string
): Conversation[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) {
    return conversations;
  }
  return conversations.filter((conv) => {
    if (conv.title.toLowerCase().includes(normalized)) {
      return true;
    }
    return conv.messages.some((msg) => msg.content.toLowerCase().includes(normalized));
  });
}

export function classifyAttachmentKind(mimeType: string, fileName = ''): AttachmentKind | null {
  const mime = mimeType.toLowerCase();
  const lowerName = fileName.toLowerCase();
  if (mime.startsWith('image/')) {
    return 'image';
  }
  if (mime === 'application/pdf') {
    return 'document';
  }
  if (
    mime.startsWith('text/') ||
    mime === 'application/json' ||
    /\.(txt|md|csv|json|ts|tsx|js|jsx|py|html|css|sql|xml|yaml|yml)$/i.test(lowerName)
  ) {
    return 'text';
  }
  return null;
}

export const MAX_ATTACHMENT_BYTES = 8 * 1024 * 1024; // 8 MB

export function validateAttachmentCandidate(
  mimeType: string,
  sizeBytes: number,
  fileName: string
): { valid: true; kind: AttachmentKind } | { valid: false; reason: string } {
  if (sizeBytes <= 0) {
    return { valid: false, reason: `O arquivo "${fileName}" está vazio.` };
  }
  if (sizeBytes > MAX_ATTACHMENT_BYTES) {
    return {
      valid: false,
      reason: `O arquivo "${fileName}" excede o limite de 8 MB.`,
    };
  }
  const kind = classifyAttachmentKind(mimeType, fileName);
  if (!kind) {
    return {
      valid: false,
      reason: `Formato não suportado para "${fileName}". Envie imagens, PDFs ou arquivos de texto/código.`,
    };
  }
  return { valid: true, kind };
}

interface AnnotationLike {
  type?: string;
  url?: string;
  title?: string;
}

interface ContentBlockLike {
  type?: string;
  text?: string;
  annotations?: AnnotationLike[];
}

interface StepLike {
  type?: string;
  content?: ContentBlockLike[];
  summary?: ContentBlockLike[];
}

export function extractCitationsFromSteps(steps: unknown): CitationSource[] {
  if (!Array.isArray(steps)) {
    return [];
  }
  const seen = new Set<string>();
  const citations: CitationSource[] = [];

  for (const rawStep of steps) {
    const step = rawStep as StepLike | null;
    if (!step || step.type !== 'model_output' || !Array.isArray(step.content)) {
      continue;
    }
    for (const block of step.content) {
      if (!block || block.type !== 'text' || !Array.isArray(block.annotations)) {
        continue;
      }
      for (const ann of block.annotations) {
        if (ann?.type === 'url_citation' && typeof ann.url === 'string' && ann.url.trim()) {
          const url = ann.url.trim();
          if (!seen.has(url)) {
            seen.add(url);
            citations.push({
              url,
              title: typeof ann.title === 'string' && ann.title.trim() ? ann.title.trim() : undefined,
            });
          }
        }
      }
    }
  }
  return citations;
}

export function extractThoughtSummaryFromSteps(steps: unknown): string {
  if (!Array.isArray(steps)) {
    return '';
  }
  const chunks: string[] = [];
  for (const rawStep of steps) {
    const step = rawStep as StepLike | null;
    if (!step || step.type !== 'thought' || !Array.isArray(step.summary)) {
      continue;
    }
    const text = step.summary
      .filter((c) => c && c.type === 'text' && typeof c.text === 'string')
      .map((c) => c.text as string)
      .join('');
    if (text.trim()) {
      chunks.push(text.trim());
    }
  }
  return chunks.join('\n\n');
}

export function formatHistoryTranscript(messages: ChatMessage[], limit = 12): string {
  const recent = messages.filter((m) => !m.error && m.content.trim()).slice(-limit);
  if (recent.length === 0) {
    return '';
  }
  return recent
    .map((m) => `${m.role === 'user' ? 'Usuário' : 'Hugged Day'}: ${m.content.trim()}`)
    .join('\n\n');
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function sanitizeAttachmentsForStorage(attachments?: AttachmentItem[]): AttachmentItem[] | undefined {
  if (!attachments || attachments.length === 0) {
    return undefined;
  }
  return attachments.map((att) => ({
    id: att.id,
    name: att.name,
    mimeType: att.mimeType,
    dataBase64: '',
    sizeBytes: att.sizeBytes,
    kind: att.kind,
  }));
}
