import { useState } from 'react';
import { X } from 'lucide-react';

interface CustomInstructionsModalProps {
  open: boolean;
  initialValue: string;
  onSave: (value: string) => void;
  onClose: () => void;
}

export function CustomInstructionsModal({
  open,
  initialValue,
  onSave,
  onClose,
}: CustomInstructionsModalProps) {
  const [draft, setDraft] = useState(initialValue);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="custom-instructions-title"
    >
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-[#131922]">
        <div className="flex items-center justify-between gap-4">
          <h2
            id="custom-instructions-title"
            className="font-display text-lg font-semibold text-slate-900 dark:text-white"
          >
            Instruções personalizadas
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar instruções personalizadas"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
          Defina preferências permanentes para a Hugged Day (como seus interesses, nível de detalhe ou formato preferido de resposta).
        </p>

        <textarea
          rows={5}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Ex.: Gosto de respostas bem explicadas, com ideias criativas e exemplos fáceis de entender."
          aria-label="Texto das instruções personalizadas"
          className="mt-4 w-full rounded-xl border border-amber-200 bg-amber-50/40 p-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-violet-500 focus:outline-none dark:border-violet-800 dark:bg-[#1E1833] dark:text-slate-100 dark:placeholder:text-slate-400"
        />

        <div className="mt-5 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={() => {
              onSave(draft.trim());
              onClose();
            }}
            className="rounded-xl bg-violet-600 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-700"
          >
            Salvar
          </button>
        </div>
      </div>
    </div>
  );
}
