import { useState } from 'react';
import {
  AlertCircle,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  ExternalLink,
  FileText,
  RefreshCw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { MarkdownRenderer } from './MarkdownRenderer';
import { HUGGED_DAY_AVATAR, formatBytes } from '../utils/chatLogic';
import type { ChatMessage } from '../types/chat';

interface MessageListProps {
  messages: ChatMessage[];
  isStreaming: boolean;
  onRegenerate: (messageId: string) => void;
}

function formatTime(ts: number): string {
  try {
    return new Intl.DateTimeFormat('pt-BR', {
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(ts));
  } catch {
    return '';
  }
}

export function MessageList({ messages, isStreaming, onRegenerate }: MessageListProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [expandedThoughtIds, setExpandedThoughtIds] = useState<Record<string, boolean>>({});
  const [imgFailed, setImgFailed] = useState(false);

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
    } catch {
      // Clipboard permission ignored
    }
  };

  const handleSpeak = (id: string, text: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      return;
    }
    if (speakingId === id) {
      window.speechSynthesis.cancel();
      setSpeakingId(null);
      return;
    }
    window.speechSynthesis.cancel();
    const cleanText = text.replace(/```[\s\S]*?```/g, ' bloco de código ').replace(/[#*_`>]/g, '');
    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.lang = 'pt-BR';
    utterance.onend = () => setSpeakingId(null);
    utterance.onerror = () => setSpeakingId(null);
    setSpeakingId(id);
    window.speechSynthesis.speak(utterance);
  };

  const toggleThought = (id: string) => {
    setExpandedThoughtIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-6 space-y-6">
      {messages.map((msg, index) => {
        const isLastAssistant =
          msg.role === 'assistant' && index === messages.length - 1;
        const activelyStreamingThis = isLastAssistant && isStreaming;

        if (msg.role === 'user') {
          return (
            <article key={msg.id} className="flex flex-col items-end">
              {msg.attachments && msg.attachments.length > 0 && (
                <div className="mb-2 flex flex-wrap justify-end gap-2">
                  {msg.attachments.map((att) =>
                    att.kind === 'image' && att.previewUrl ? (
                      <img
                        key={att.id}
                        src={att.previewUrl}
                        alt={att.name}
                        referrerPolicy="no-referrer"
                        className="h-28 w-28 rounded-xl border border-violet-200 object-cover dark:border-violet-700"
                      />
                    ) : (
                      <div
                        key={att.id}
                        className="inline-flex items-center gap-2 rounded-lg border border-violet-200 bg-white/90 px-3 py-1.5 text-xs text-slate-700 dark:border-violet-700 dark:bg-[#231D3A] dark:text-slate-200"
                      >
                        <FileText className="h-3.5 w-3.5 shrink-0 text-violet-600 dark:text-violet-300" aria-hidden="true" />
                        <span className="max-w-[160px] truncate">{att.name}</span>
                        <span className="text-slate-400 tabular-nums">
                          {formatBytes(att.sizeBytes)}
                        </span>
                      </div>
                    )
                  )}
                </div>
              )}

              <div className="max-w-[85%] rounded-2xl border border-fuchsia-300/60 bg-gradient-to-r from-violet-600 to-fuchsia-600 px-4 py-3 text-[15px] leading-relaxed text-white shadow-xs dark:border-fuchsia-500/40">
                <p className="whitespace-pre-wrap break-words">{msg.content}</p>
              </div>
              <span className="mt-1.5 px-1 text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
                {formatTime(msg.createdAt)}
              </span>
            </article>
          );
        }

        const thoughtExpanded = Boolean(expandedThoughtIds[msg.id]);

        return (
          <article
            key={msg.id}
            className="flex items-start gap-3.5 rounded-2xl border-2 border-amber-300/90 bg-white/94 p-4 shadow-xs backdrop-blur-xs dark:border-fuchsia-800/70 dark:bg-[#1E1436]/94"
          >
            <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-amber-300 bg-white p-0.5 dark:border-violet-400/60">
              {!imgFailed ? (
                <img
                  src={HUGGED_DAY_AVATAR}
                  alt="Hugged Day"
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed(true)}
                  className="h-full w-full object-contain"
                />
              ) : (
                <span className="font-display text-xs font-bold text-amber-500">H</span>
              )}
            </div>

            <div className="min-w-0 flex-1">
              <div className="mb-1.5 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span className="font-display font-semibold text-slate-900 dark:text-white">
                  Hugged Day
                </span>
                {msg.webSearch && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>Pesquisa Web</span>
                  </>
                )}
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{formatTime(msg.createdAt)}</span>
              </div>

              {msg.thoughtSummary && (
                <div className="mb-3">
                  <button
                    type="button"
                    onClick={() => toggleThought(msg.id)}
                    aria-expanded={thoughtExpanded}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-violet-700 hover:text-violet-900 dark:text-violet-300 dark:hover:text-violet-100"
                  >
                    <span>Linha de raciocínio</span>
                    {thoughtExpanded ? (
                      <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                  </button>
                  {thoughtExpanded && (
                    <div className="mt-2 rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-xs leading-relaxed text-slate-700 dark:border-violet-800 dark:bg-[#241E3B] dark:text-slate-300">
                      <p className="whitespace-pre-wrap">{msg.thoughtSummary}</p>
                    </div>
                  )}
                </div>
              )}

              {msg.error ? (
                <div
                  role="alert"
                  className="rounded-xl border border-rose-200 bg-rose-50/80 p-4 text-sm text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200"
                >
                  <div className="flex items-start gap-2.5">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" aria-hidden="true" />
                    <div className="space-y-2.5">
                      <p>{msg.error}</p>
                      <button
                        type="button"
                        onClick={() => onRegenerate(msg.id)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-rose-300 bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-50 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-200 dark:hover:bg-rose-900/50"
                      >
                        <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Tentar novamente</span>
                      </button>
                    </div>
                  </div>
                </div>
              ) : msg.content ? (
                <div>
                  <MarkdownRenderer content={msg.content} />
                  {activelyStreamingThis && (
                    <span
                      aria-label="Gerando resposta"
                      className="mt-1 inline-block h-4 w-1.5 bg-violet-600 align-middle dark:bg-amber-400"
                    />
                  )}
                </div>
              ) : activelyStreamingThis ? (
                <div className="space-y-2.5 py-1" aria-label="Hugged Day está escrevendo">
                  <p className="text-xs font-medium text-violet-700 dark:text-amber-300">
                    {msg.webSearch
                      ? 'Pesquisando fontes e escrevendo com carinho…'
                      : 'Escrevendo resposta com carinho…'}
                  </p>
                  <div className="h-3 w-3/4 rounded bg-amber-100 dark:bg-violet-900/60" />
                  <div className="h-3 w-1/2 rounded bg-emerald-100 dark:bg-violet-900/40" />
                </div>
              ) : (
                <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-3.5 text-sm text-slate-700 dark:border-violet-800 dark:bg-[#241E3B] dark:text-slate-300">
                  <p>A resposta foi interrompida antes de ser concluída.</p>
                  <button
                    type="button"
                    onClick={() => onRegenerate(msg.id)}
                    className="mt-2.5 inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 transition-colors hover:bg-amber-50 dark:border-violet-700 dark:bg-violet-900/50 dark:text-slate-100 dark:hover:bg-violet-800/60"
                  >
                    <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Tentar novamente</span>
                  </button>
                </div>
              )}

              {msg.sources && msg.sources.length > 0 && (
                <div className="mt-4 border-t border-amber-200/70 pt-3 dark:border-violet-800/70">
                  <div className="mb-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                    Fontes verificadas
                  </div>
                  <div className="flex flex-wrap gap-x-4 gap-y-1.5">
                    {msg.sources.map((src, idx) => {
                      let label = src.title;
                      if (!label) {
                        try {
                          label = new URL(src.url).hostname.replace(/^www\./, '');
                        } catch {
                          label = src.url;
                        }
                      }
                      return (
                        <a
                          key={src.url}
                          href={src.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-medium text-violet-700 hover:underline dark:text-violet-300"
                        >
                          <span className="tabular-nums text-slate-400">[{idx + 1}]</span>
                          <span className="max-w-[220px] truncate">{label}</span>
                          <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                        </a>
                      );
                    })}
                  </div>
                </div>
              )}

              {!activelyStreamingThis && !msg.error && msg.content && (
                <div className="mt-3 flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => handleCopy(msg.id, msg.content)}
                    aria-label="Copiar resposta"
                    className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-amber-100/70 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-violet-900/50 dark:hover:text-slate-100"
                  >
                    {copiedId === msg.id ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                        <span>Copiado</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Copiar</span>
                      </>
                    )}
                  </button>

                  {typeof window !== 'undefined' && 'speechSynthesis' in window && (
                    <button
                      type="button"
                      onClick={() => handleSpeak(msg.id, msg.content)}
                      aria-label={speakingId === msg.id ? 'Parar leitura em voz' : 'Ouvir resposta'}
                      className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-amber-100/70 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-violet-900/50 dark:hover:text-slate-100"
                    >
                      {speakingId === msg.id ? (
                        <>
                          <VolumeX className="h-3.5 w-3.5 text-violet-600 dark:text-amber-300" aria-hidden="true" />
                          <span>Parar</span>
                        </>
                      ) : (
                        <>
                          <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Ouvir</span>
                        </>
                      )}
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => onRegenerate(msg.id)}
                    aria-label="Regenerar resposta"
                    className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-amber-100/70 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-violet-900/50 dark:hover:text-slate-100"
                  >
                    <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Regenerar</span>
                  </button>
                </div>
              )}
            </div>
          </article>
        );
      })}
    </div>
  );
}
