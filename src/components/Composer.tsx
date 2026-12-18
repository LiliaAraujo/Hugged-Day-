import { useRef, useState, type ChangeEvent, type KeyboardEvent } from 'react';
import {
  ArrowUp,
  FileText,
  Globe,
  Paperclip,
  Square,
  X,
} from 'lucide-react';
import {
  DEPTH_OPTIONS,
  formatBytes,
  validateAttachmentCandidate,
} from '../utils/chatLogic';
import type { AttachmentItem, ThinkingDepth } from '../types/chat';

interface ComposerProps {
  prompt: string;
  onPromptChange: (value: string) => void;
  thinkingDepth: ThinkingDepth;
  onThinkingDepthChange: (depth: ThinkingDepth) => void;
  webSearch: boolean;
  onWebSearchToggle: () => void;
  attachments: AttachmentItem[];
  onAddAttachments: (items: AttachmentItem[]) => void;
  onRemoveAttachment: (id: string) => void;
  isStreaming: boolean;
  onSend: () => void;
  onStop: () => void;
}

function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error('Falha ao ler arquivo'));
    reader.readAsDataURL(file);
  });
}

export function Composer({
  prompt,
  onPromptChange,
  thinkingDepth,
  onThinkingDepthChange,
  webSearch,
  onWebSearchToggle,
  attachments,
  onAddAttachments,
  onRemoveAttachment,
  isStreaming,
  onSend,
  onStop,
}: ComposerProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [attachmentError, setAttachmentError] = useState<string | null>(null);

  const canSend =
    !isStreaming && (prompt.trim().length > 0 || attachments.length > 0);

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (canSend) {
        onSend();
      }
    }
  };

  const handleFileSelect = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (files.length === 0) return;

    setAttachmentError(null);
    const validItems: AttachmentItem[] = [];

    for (const file of files.slice(0, 4)) {
      const check = validateAttachmentCandidate(file.type, file.size, file.name);
      if (!check.valid) {
        setAttachmentError(check.reason);
        continue;
      }
      try {
        const dataBase64 = await readFileAsBase64(file);
        const previewUrl =
          check.kind === 'image' ? URL.createObjectURL(file) : undefined;
        validItems.push({
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          name: file.name,
          mimeType: file.type || 'text/plain',
          dataBase64,
          sizeBytes: file.size,
          kind: check.kind,
          previewUrl,
        });
      } catch {
        setAttachmentError(`Não foi possível processar o arquivo "${file.name}".`);
      }
    }

    if (validItems.length > 0) {
      onAddAttachments(validItems);
    }
  };

  return (
    <div className="mx-auto w-full max-w-3xl px-3 pb-3 pt-2 sm:px-4 sm:pb-5">
      {/* Controls bar: Depth + Web Search */}
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <span className="rounded-lg bg-white/85 px-2.5 py-1 font-display text-xs font-semibold text-fuchsia-700 shadow-2xs backdrop-blur-xs dark:bg-[#23173F]/85 dark:text-amber-300 whitespace-nowrap">
          Hugged Day<span className="hidden sm:inline"> · Pronta pra conversar</span>
        </span>

        <div className="flex items-center gap-2 shrink-0">
          <select
            value={thinkingDepth}
            onChange={(e) => onThinkingDepthChange(e.target.value as ThinkingDepth)}
            aria-label="Profundidade de raciocínio"
            className="h-8 rounded-xl border border-amber-200 bg-white/95 px-2.5 text-xs font-medium text-slate-700 focus:border-violet-500 focus:outline-none dark:border-violet-800 dark:bg-[#1E1833] dark:text-slate-200"
          >
            {DEPTH_OPTIONS.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.label}
              </option>
            ))}
          </select>

          <button
            type="button"
            aria-pressed={webSearch}
            onClick={onWebSearchToggle}
            className={`inline-flex h-8 items-center gap-1.5 rounded-xl border px-2.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-violet-500 ${
              webSearch
                ? 'border-emerald-500 bg-emerald-50 text-emerald-800 dark:border-emerald-500/50 dark:bg-emerald-950/60 dark:text-emerald-300'
                : 'border-amber-200 bg-white/95 text-slate-600 hover:text-slate-900 dark:border-violet-800 dark:bg-[#1E1833] dark:text-slate-300 dark:hover:text-white'
            }`}
          >
            <Globe className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Pesquisa Web</span>
          </button>
        </div>
      </div>

      {attachmentError && (
        <div
          role="alert"
          className="mb-2 flex items-center justify-between rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200"
        >
          <span>{attachmentError}</span>
          <button
            type="button"
            onClick={() => setAttachmentError(null)}
            aria-label="Fechar aviso de anexo"
            className="ml-2 rounded p-0.5 hover:bg-rose-200/50 dark:hover:bg-rose-900/50"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Main Composer Card */}
      <div className="rounded-2xl border-2 border-amber-200 bg-white/95 p-3 shadow-xs backdrop-blur-xs focus-within:border-violet-500 dark:border-violet-800/80 dark:bg-[#1D1830]/95 dark:focus-within:border-violet-400">
        {attachments.length > 0 && (
          <div className="mb-2.5 flex flex-wrap gap-2">
            {attachments.map((att) => (
              <div
                key={att.id}
                className="flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50/70 px-2.5 py-1.5 text-xs text-slate-700 dark:border-violet-700 dark:bg-[#26203E] dark:text-slate-200"
              >
                {att.kind === 'image' && att.previewUrl ? (
                  <img
                    src={att.previewUrl}
                    alt={att.name}
                    referrerPolicy="no-referrer"
                    className="h-6 w-6 rounded object-cover"
                  />
                ) : (
                  <FileText className="h-3.5 w-3.5 shrink-0 text-violet-600 dark:text-violet-300" aria-hidden="true" />
                )}
                <span className="max-w-[140px] truncate">{att.name}</span>
                <span className="text-slate-400 tabular-nums">
                  {formatBytes(att.sizeBytes)}
                </span>
                <button
                  type="button"
                  onClick={() => onRemoveAttachment(att.id)}
                  aria-label={`Remover anexo ${att.name}`}
                  className="rounded p-0.5 text-slate-400 hover:text-slate-800 dark:hover:text-white"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        )}

        <textarea
          ref={textareaRef}
          rows={2}
          value={prompt}
          onChange={(e) => onPromptChange(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Escreva qualquer pergunta para a Hugged Day…"
          aria-label="Escreva qualquer pergunta para a Hugged Day"
          className="max-h-44 w-full resize-none bg-transparent text-[15px] leading-relaxed text-slate-900 placeholder:text-slate-400 focus:outline-none dark:text-slate-100 dark:placeholder:text-slate-400"
        />

        <div className="mt-2 flex items-center justify-between gap-2 pt-1">
          <div className="flex items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept="image/*,.pdf,.txt,.md,.csv,.json,.ts,.tsx,.js,.jsx,.py,.html,.css,.sql,.xml,.yaml,.yml"
              onChange={handleFileSelect}
              className="hidden"
              aria-label="Selecionar arquivos para anexar"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              aria-label="Anexar imagem ou documento"
              className="inline-flex h-9 items-center gap-1.5 rounded-xl px-2.5 text-xs font-medium text-slate-600 transition-colors hover:bg-amber-100/70 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-violet-900/50 dark:hover:text-white whitespace-nowrap"
            >
              <Paperclip className="h-4 w-4 shrink-0 text-violet-600 dark:text-amber-300" aria-hidden="true" />
              <span>Anexar</span>
            </button>
          </div>

          {isStreaming ? (
            <button
              type="button"
              onClick={onStop}
              aria-label="Parar geração"
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 text-xs font-semibold text-white transition-colors hover:bg-slate-800 dark:bg-amber-400 dark:text-slate-950 dark:hover:bg-amber-300 whitespace-nowrap shrink-0"
            >
              <Square className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
              <span>Parar</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onSend}
              disabled={!canSend}
              aria-label="Enviar pergunta"
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 px-4 text-xs font-semibold text-white transition-opacity hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-violet-500 whitespace-nowrap shrink-0"
            >
              <span>Enviar</span>
              <ArrowUp className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
