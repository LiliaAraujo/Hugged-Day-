import { useEffect, useMemo, useRef, useState } from 'react';
import { Menu, Plus } from 'lucide-react';
import { Composer } from './components/Composer';
import { CustomInstructionsModal } from './components/CustomInstructionsModal';
import { MessageList } from './components/MessageList';
import { Sidebar } from './components/Sidebar';
import { WelcomeScreen } from './components/WelcomeScreen';
import {
  deriveConversationTitle,
  filterConversations,
  sanitizeAttachmentsForStorage,
} from './utils/chatLogic';
import type {
  AttachmentItem,
  ChatMessage,
  CitationSource,
  Conversation,
  ThinkingDepth,
} from './types/chat';

const STORAGE_CONVERSATIONS_KEY = 'hugged_day_conversations_v2';
const STORAGE_ACTIVE_ID_KEY = 'hugged_day_active_conversation_v2';
const STORAGE_THEME_KEY = 'hugged_day_theme_v2';
const STORAGE_INSTRUCTIONS_KEY = 'hugged_day_custom_instructions_v2';

function createEmptyConversation(
  thinkingDepth: ThinkingDepth = 'low',
  webSearch = false
): Conversation {
  const now = Date.now();
  return {
    id: `conv-${now}-${Math.random().toString(36).slice(2, 7)}`,
    title: 'Nova conversa',
    createdAt: now,
    updatedAt: now,
    mode: 'hugged',
    thinkingDepth,
    webSearch,
    messages: [],
  };
}

function loadInitialConversations(): Conversation[] {
  try {
    const raw = localStorage.getItem(STORAGE_CONVERSATIONS_KEY);
    if (!raw) return [createEmptyConversation()];
    const parsed = JSON.parse(raw) as Conversation[];
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed.map((c) => ({ ...c, mode: 'hugged' as const }));
    }
  } catch {
    // Fallback to clean starter thread
  }
  return [createEmptyConversation()];
}

function loadInitialTheme(): 'light' | 'dark' {
  try {
    const stored = localStorage.getItem(STORAGE_THEME_KEY);
    if (stored === 'light' || stored === 'dark') {
      return stored;
    }
  } catch {
    // Ignore storage read errors
  }
  return 'light';
}

export default function App() {
  const [conversations, setConversations] = useState<Conversation[]>(loadInitialConversations);
  const [activeId, setActiveId] = useState<string>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_ACTIVE_ID_KEY);
      if (saved) return saved;
    } catch {
      // Ignore
    }
    return '';
  });
  const [theme, setTheme] = useState<'light' | 'dark'>(loadInitialTheme);
  const [customInstructions, setCustomInstructions] = useState<string>(() => {
    try {
      return localStorage.getItem(STORAGE_INSTRUCTIONS_KEY) ?? '';
    } catch {
      return '';
    }
  });
  const [instructionsOpen, setInstructionsOpen] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [prompt, setPrompt] = useState('');
  const [attachments, setAttachments] = useState<AttachmentItem[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);

  const abortControllerRef = useRef<AbortController | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const activeConversation = useMemo(() => {
    return (
      conversations.find((c) => c.id === activeId) ??
      conversations[0] ??
      createEmptyConversation()
    );
  }, [conversations, activeId]);

  useEffect(() => {
    if (activeConversation && activeConversation.id !== activeId) {
      setActiveId(activeConversation.id);
    }
  }, [activeConversation, activeId]);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(STORAGE_THEME_KEY, theme);
    } catch {
      // Ignore
    }
  }, [theme]);

  useEffect(() => {
    try {
      const serializable = conversations.map((conv) => ({
        ...conv,
        messages: conv.messages.map((m) => ({
          ...m,
          attachments: sanitizeAttachmentsForStorage(m.attachments),
        })),
      }));
      localStorage.setItem(STORAGE_CONVERSATIONS_KEY, JSON.stringify(serializable));
    } catch {
      // Ignore storage quota errors
    }
  }, [conversations]);

  useEffect(() => {
    if (activeId) {
      try {
        localStorage.setItem(STORAGE_ACTIVE_ID_KEY, activeId);
      } catch {
        // Ignore
      }
    }
  }, [activeId]);

  useEffect(() => {
    const el = scrollContainerRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [activeConversation.messages.length, isStreaming]);

  const filteredConversations = useMemo(
    () => filterConversations(conversations, searchQuery),
    [conversations, searchQuery]
  );

  const updateConversation = (
    convId: string,
    updater: (conv: Conversation) => Conversation
  ) => {
    setConversations((prev) =>
      prev.map((c) => (c.id === convId ? updater(c) : c))
    );
  };

  const handleNewConversation = () => {
    if (isStreaming) {
      abortControllerRef.current?.abort();
      setIsStreaming(false);
    }
    const existingEmpty = conversations.find((c) => c.messages.length === 0);
    if (existingEmpty) {
      setActiveId(existingEmpty.id);
      setPrompt('');
      setAttachments([]);
      return;
    }
    const fresh = createEmptyConversation(
      activeConversation.thinkingDepth,
      activeConversation.webSearch
    );
    setConversations((prev) => [fresh, ...prev]);
    setActiveId(fresh.id);
    setPrompt('');
    setAttachments([]);
  };

  const handleDeleteConversation = (id: string) => {
    if (id === activeConversation.id && isStreaming) {
      abortControllerRef.current?.abort();
      setIsStreaming(false);
    }
    setConversations((prev) => {
      const remaining = prev.filter((c) => c.id !== id);
      if (remaining.length === 0) {
        const fresh = createEmptyConversation();
        setActiveId(fresh.id);
        return [fresh];
      }
      if (id === activeId) {
        setActiveId(remaining[0].id);
      }
      return remaining;
    });
  };

  const streamAnswer = async (
    convId: string,
    userText: string,
    currentAttachments: AttachmentItem[],
    historyForRequest: ChatMessage[],
    thinkingDepth: ThinkingDepth,
    webSearch: boolean,
    assistantMsgId: string
  ) => {
    const controller = new AbortController();
    abortControllerRef.current = controller;
    setIsStreaming(true);

    try {
      const response = await fetch('/api/chat/stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          prompt: userText,
          mode: 'hugged',
          thinkingDepth,
          webSearch,
          customInstruction: customInstructions,
          history: historyForRequest,
          attachments: currentAttachments.map((a) => ({
            id: a.id,
            name: a.name,
            mimeType: a.mimeType,
            dataBase64: a.dataBase64,
            sizeBytes: a.sizeBytes,
            kind: a.kind,
          })),
        }),
      });

      if (!response.ok) {
        let errorMsg = `Erro ${response.status} ao comunicar com o servidor.`;
        try {
          const json = (await response.json()) as { error?: string };
          if (json.error) errorMsg = json.error;
        } catch {
          // Keep generic HTTP error
        }
        updateConversation(convId, (c) => ({
          ...c,
          updatedAt: Date.now(),
          messages: c.messages.map((m) =>
            m.id === assistantMsgId ? { ...m, error: errorMsg } : m
          ),
        }));
        return;
      }

      const reader = response.body?.getReader();
      if (!reader) {
        throw new Error('Fluxo de resposta indisponível.');
      }

      const decoder = new TextDecoder();
      let buffer = '';

      const processEventBlock = (block: string) => {
        const lines = block.split('\n');
        let eventName = 'message';
        const dataLines: string[] = [];

        for (const line of lines) {
          if (line.startsWith('event:')) {
            eventName = line.slice(6).trim();
          } else if (line.startsWith('data:')) {
            dataLines.push(line.slice(5).trim());
          }
        }

        if (dataLines.length === 0) return;
        const payloadRaw = dataLines.join('\n');
        let payload: Record<string, unknown> = {};
        try {
          payload = JSON.parse(payloadRaw) as Record<string, unknown>;
        } catch {
          return;
        }

        if (eventName === 'delta' && typeof payload.text === 'string') {
          const deltaText = payload.text;
          updateConversation(convId, (c) => ({
            ...c,
            updatedAt: Date.now(),
            messages: c.messages.map((m) =>
              m.id === assistantMsgId ? { ...m, content: m.content + deltaText } : m
            ),
          }));
        } else if (eventName === 'thought' && typeof payload.text === 'string') {
          const thoughtDelta = payload.text;
          updateConversation(convId, (c) => ({
            ...c,
            messages: c.messages.map((m) =>
              m.id === assistantMsgId
                ? { ...m, thoughtSummary: (m.thoughtSummary ?? '') + thoughtDelta }
                : m
            ),
          }));
        } else if (eventName === 'done') {
          const interactionId =
            typeof payload.interactionId === 'string' ? payload.interactionId : undefined;
          const sources = Array.isArray(payload.sources)
            ? (payload.sources as CitationSource[])
            : undefined;
          const fullThought =
            typeof payload.thoughtSummary === 'string' ? payload.thoughtSummary : undefined;

          updateConversation(convId, (c) => ({
            ...c,
            updatedAt: Date.now(),
            lastInteractionId: interactionId || c.lastInteractionId,
            messages: c.messages.map((m) =>
              m.id === assistantMsgId
                ? {
                    ...m,
                    interactionId,
                    sources: sources && sources.length > 0 ? sources : m.sources,
                    thoughtSummary: fullThought || m.thoughtSummary,
                  }
                : m
            ),
          }));
        } else if (eventName === 'error' && typeof payload.message === 'string') {
          const errMsg = payload.message;
          updateConversation(convId, (c) => ({
            ...c,
            updatedAt: Date.now(),
            messages: c.messages.map((m) =>
              m.id === assistantMsgId ? { ...m, error: errMsg } : m
            ),
          }));
        }
      };

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        let boundaryIdx = buffer.indexOf('\n\n');
        while (boundaryIdx !== -1) {
          const block = buffer.slice(0, boundaryIdx).trim();
          buffer = buffer.slice(boundaryIdx + 2);
          if (block) {
            processEventBlock(block);
          }
          boundaryIdx = buffer.indexOf('\n\n');
        }
      }
    } catch (err) {
      if ((err as Error)?.name === 'AbortError') {
        return;
      }
      const message =
        err instanceof Error
          ? err.message
          : 'Erro de rede ao conectar com a Hugged Day.';
      updateConversation(convId, (c) => ({
        ...c,
        updatedAt: Date.now(),
        messages: c.messages.map((m) =>
          m.id === assistantMsgId ? { ...m, error: message } : m
        ),
      }));
    } finally {
      abortControllerRef.current = null;
      setIsStreaming(false);
    }
  };

  const submitPrompt = async (overridePrompt?: string) => {
    const targetText = (overridePrompt ?? prompt).trim();
    const currentAttachments = overridePrompt ? [] : attachments;
    if (!targetText && currentAttachments.length === 0) return;
    if (isStreaming) return;

    const conv = activeConversation;
    const now = Date.now();
    const userMsg: ChatMessage = {
      id: `msg-u-${now}`,
      role: 'user',
      content: targetText || 'Analise os arquivos anexados.',
      createdAt: now,
      attachments: currentAttachments.length > 0 ? currentAttachments : undefined,
    };
    const assistantMsgId = `msg-a-${now + 1}`;
    const assistantPlaceholder: ChatMessage = {
      id: assistantMsgId,
      role: 'assistant',
      content: '',
      createdAt: now + 1,
      mode: 'hugged',
      thinkingDepth: conv.thinkingDepth,
      webSearch: conv.webSearch,
    };

    const isFirstMessage = conv.messages.length === 0;
    const historySnapshot = conv.messages;

    updateConversation(conv.id, (c) => ({
      ...c,
      mode: 'hugged',
      title: isFirstMessage ? deriveConversationTitle(userMsg.content) : c.title,
      updatedAt: now,
      messages: [...c.messages, userMsg, assistantPlaceholder],
    }));

    if (!overridePrompt) {
      setPrompt('');
      setAttachments([]);
    }

    await streamAnswer(
      conv.id,
      userMsg.content,
      currentAttachments,
      historySnapshot,
      conv.thinkingDepth,
      conv.webSearch,
      assistantMsgId
    );
  };

  const handleRegenerate = async (assistantMessageId: string) => {
    if (isStreaming) return;
    const conv = activeConversation;
    const idx = conv.messages.findIndex((m) => m.id === assistantMessageId);
    if (idx <= 0) return;

    let userIdx = idx - 1;
    while (userIdx >= 0 && conv.messages[userIdx].role !== 'user') {
      userIdx -= 1;
    }
    if (userIdx < 0) return;

    const userMsg = conv.messages[userIdx];
    const priorMessages = conv.messages.slice(0, userIdx);

    const newAssistantId = `msg-a-${Date.now()}`;
    const replacementAssistant: ChatMessage = {
      id: newAssistantId,
      role: 'assistant',
      content: '',
      createdAt: Date.now(),
      mode: 'hugged',
      thinkingDepth: conv.thinkingDepth,
      webSearch: conv.webSearch,
    };

    updateConversation(conv.id, (c) => ({
      ...c,
      updatedAt: Date.now(),
      messages: [...priorMessages, userMsg, replacementAssistant],
    }));

    await streamAnswer(
      conv.id,
      userMsg.content,
      userMsg.attachments ?? [],
      priorMessages,
      conv.thinkingDepth,
      conv.webSearch,
      newAssistantId
    );
  };

  return (
    <div className="hugged-garden-bg flex h-dvh w-full overflow-hidden text-slate-900 dark:text-slate-100">
      <Sidebar
        conversations={filteredConversations}
        activeId={activeConversation.id}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onSelectConversation={(id) => setActiveId(id)}
        onNewConversation={handleNewConversation}
        onDeleteConversation={handleDeleteConversation}
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
        onOpenInstructions={() => setInstructionsOpen(true)}
        mobileOpen={mobileSidebarOpen}
        onCloseMobile={() => setMobileSidebarOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar Contract: compact single-row header */}
        <header className="flex h-13 shrink-0 items-center justify-between gap-4 border-b border-pink-200/90 bg-gradient-to-r from-amber-50/88 via-white/88 to-pink-50/88 px-4 backdrop-blur-md dark:border-fuchsia-900/50 dark:bg-gradient-to-r dark:from-[#24163D]/88 dark:via-[#1E1536]/88 dark:to-[#182332]/88">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              aria-label="Abrir histórico de conversas"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-600 hover:bg-amber-100/70 hover:text-slate-900 md:hidden dark:text-slate-300 dark:hover:bg-violet-900/50 dark:hover:text-white"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
            <span className="font-display truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
              {activeConversation.title}
            </span>
          </div>

          <button
            type="button"
            onClick={handleNewConversation}
            aria-label="Iniciar nova conversa"
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-amber-300 bg-white/90 px-3 text-xs font-semibold text-slate-800 transition-colors hover:bg-amber-50 dark:border-violet-700 dark:bg-[#231D3A] dark:text-slate-100 dark:hover:bg-violet-900/60 whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5 shrink-0 text-violet-600 dark:text-amber-300" aria-hidden="true" />
            <span>Nova conversa</span>
          </button>
        </header>

        {/* Scrollable Chat Viewport */}
        <main
          ref={scrollContainerRef}
          className="flex flex-1 flex-col overflow-y-auto"
        >
          {activeConversation.messages.length === 0 ? (
            <WelcomeScreen onSelectStarter={(starterText) => submitPrompt(starterText)} />
          ) : (
            <MessageList
              messages={activeConversation.messages}
              isStreaming={isStreaming}
              onRegenerate={handleRegenerate}
            />
          )}
        </main>

        {/* Prompt Composer */}
        <Composer
          prompt={prompt}
          onPromptChange={setPrompt}
          thinkingDepth={activeConversation.thinkingDepth}
          onThinkingDepthChange={(nextDepth) =>
            updateConversation(activeConversation.id, (c) => ({
              ...c,
              thinkingDepth: nextDepth,
            }))
          }
          webSearch={activeConversation.webSearch}
          onWebSearchToggle={() =>
            updateConversation(activeConversation.id, (c) => ({
              ...c,
              webSearch: !c.webSearch,
            }))
          }
          attachments={attachments}
          onAddAttachments={(items) =>
            setAttachments((prev) => [...prev, ...items].slice(0, 4))
          }
          onRemoveAttachment={(id) =>
            setAttachments((prev) => prev.filter((a) => a.id !== id))
          }
          isStreaming={isStreaming}
          onSend={() => submitPrompt()}
          onStop={() => {
            abortControllerRef.current?.abort();
            setIsStreaming(false);
          }}
        />
      </div>

      <CustomInstructionsModal
        key={instructionsOpen ? 'open' : 'closed'}
        open={instructionsOpen}
        initialValue={customInstructions}
        onSave={(val) => {
          setCustomInstructions(val);
          try {
            localStorage.setItem(STORAGE_INSTRUCTIONS_KEY, val);
          } catch {
            // Ignore
          }
        }}
        onClose={() => setInstructionsOpen(false)}
      />
    </div>
  );
}
