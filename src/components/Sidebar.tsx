import { useState } from 'react';
import {
  MessageSquare,
  Moon,
  Plus,
  Search,
  SlidersHorizontal,
  Sun,
  Trash2,
  X,
} from 'lucide-react';
import { HUGGED_DAY_AVATAR } from '../utils/chatLogic';
import type { Conversation } from '../types/chat';

interface SidebarProps {
  conversations: Conversation[];
  activeId: string;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onSelectConversation: (id: string) => void;
  onNewConversation: () => void;
  onDeleteConversation: (id: string) => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onOpenInstructions: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({
  conversations,
  activeId,
  searchQuery,
  onSearchChange,
  onSelectConversation,
  onNewConversation,
  onDeleteConversation,
  theme,
  onToggleTheme,
  onOpenInstructions,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const [imgFailed, setImgFailed] = useState(false);

  const sidebarBody = (
    <div className="flex h-full flex-col border-r border-pink-200/90 bg-gradient-to-b from-amber-50/95 via-pink-50/92 to-violet-100/92 text-slate-900 backdrop-blur-md dark:border-fuchsia-900/50 dark:bg-gradient-to-b dark:from-[#24163D]/95 dark:via-[#1D1536]/95 dark:to-[#14202E]/95 dark:text-slate-100">
      {/* Brand + New Chat */}
      <div className="flex items-center justify-between gap-3 px-4 pt-4 pb-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-xl border-2 border-amber-400 bg-white p-0.5 shadow-xs dark:border-pink-400/70">
            {!imgFailed ? (
              <img
                src={HUGGED_DAY_AVATAR}
                alt="Hugged Day"
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="h-full w-full object-contain"
              />
            ) : (
              <span className="font-display text-sm font-bold text-amber-500">H</span>
            )}
          </div>
          <span className="font-display text-lg font-bold tracking-tight text-violet-900 dark:text-amber-200 whitespace-nowrap">
            Hugged Day
          </span>
        </div>

        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Fechar menu lateral"
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-600 hover:bg-pink-100 hover:text-slate-900 md:hidden dark:text-slate-300 dark:hover:bg-violet-900/50 dark:hover:text-white"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      <div className="px-4 pb-3">
        <button
          type="button"
          onClick={() => {
            onNewConversation();
            onCloseMobile();
          }}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-opacity hover:opacity-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-500 whitespace-nowrap"
        >
          <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Nova conversa</span>
        </button>
      </div>

      {/* Search */}
      <div className="px-4 pb-3">
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Buscar conversas…"
            aria-label="Buscar conversas"
            className="w-full rounded-xl border border-amber-200 bg-amber-50/50 py-2 pl-9 pr-8 text-sm text-slate-900 placeholder:text-slate-400 focus:border-violet-500 focus:bg-white focus:outline-none dark:border-violet-800/70 dark:bg-[#221C38] dark:text-slate-100 dark:placeholder:text-slate-400 dark:focus:border-violet-400"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Limpar busca"
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Conversation List */}
      <nav
        aria-label="Histórico de conversas"
        className="flex-1 overflow-y-auto px-3 py-1 space-y-1"
      >
        <div className="px-2 pb-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
          Conversas recentes
        </div>

        {conversations.length === 0 ? (
          <div className="px-3 py-6 text-center text-xs text-slate-500 dark:text-slate-400">
            {searchQuery
              ? 'Nenhuma conversa encontrada.'
              : 'Suas conversas aparecerão aqui.'}
          </div>
        ) : (
          conversations.map((conv) => {
            const isActive = conv.id === activeId;
            return (
              <div
                key={conv.id}
                className={`group flex items-center gap-1 rounded-xl transition-colors ${
                  isActive
                    ? 'bg-amber-100/90 text-slate-950 dark:bg-violet-900/55 dark:text-white'
                    : 'text-slate-700 hover:bg-amber-50 dark:text-slate-300 dark:hover:bg-violet-950/50'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    onSelectConversation(conv.id);
                    onCloseMobile();
                  }}
                  aria-current={isActive ? 'page' : undefined}
                  className="flex flex-1 items-center gap-2.5 px-2.5 py-2.5 text-left text-sm min-w-0 focus-visible:outline-2 focus-visible:outline-violet-500 rounded-xl"
                >
                  <MessageSquare
                    className={`h-4 w-4 shrink-0 ${
                      isActive
                        ? 'text-violet-600 dark:text-amber-300'
                        : 'text-slate-400 dark:text-slate-500'
                    }`}
                    aria-hidden="true"
                  />
                  <span className="truncate font-medium">{conv.title}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteConversation(conv.id)}
                  aria-label={`Excluir conversa ${conv.title}`}
                  className="mr-1.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 opacity-70 transition-opacity hover:bg-rose-100 hover:text-rose-600 focus-visible:opacity-100 group-hover:opacity-100 dark:hover:bg-rose-950/60 dark:hover:text-rose-300"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            );
          })
        )}
      </nav>

      {/* Footer Actions */}
      <div className="border-t border-amber-200/80 p-3 space-y-1.5 dark:border-violet-900/50">
        <button
          type="button"
          onClick={onOpenInstructions}
          className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-amber-100/70 dark:text-slate-300 dark:hover:bg-violet-900/40 whitespace-nowrap"
        >
          <SlidersHorizontal className="h-4 w-4 shrink-0 text-violet-600 dark:text-violet-300" aria-hidden="true" />
          <span>Instruções personalizadas</span>
        </button>

        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={theme === 'dark' ? 'Alternar para jardim florido claro' : 'Alternar para jardim noturno'}
          className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-amber-100/70 dark:text-slate-300 dark:hover:bg-violet-900/40 whitespace-nowrap"
        >
          {theme === 'dark' ? (
            <>
              <Sun className="h-4 w-4 shrink-0 text-amber-300" aria-hidden="true" />
              <span>Jardim claro</span>
            </>
          ) : (
            <>
              <Moon className="h-4 w-4 shrink-0 text-violet-600" aria-hidden="true" />
              <span>Jardim noturno</span>
            </>
          )}
        </button>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden md:block w-72 shrink-0 h-full">{sidebarBody}</aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-[2px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-72 max-w-[85vw] h-full shadow-2xl">
            {sidebarBody}
          </aside>
        </div>
      )}
    </>
  );
}
