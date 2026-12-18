import { useState } from 'react';
import { HUGGED_DAY_FULL_ART, STARTER_PROMPTS } from '../utils/chatLogic';

interface WelcomeScreenProps {
  onSelectStarter: (prompt: string) => void;
}

const CARD_STYLES = [
  'border-amber-300 bg-amber-50/92 hover:bg-amber-50 hover:border-amber-500 dark:border-amber-500/40 dark:bg-[#2B201E]/90 dark:hover:bg-[#342622]',
  'border-emerald-300 bg-emerald-50/92 hover:bg-emerald-50 hover:border-emerald-500 dark:border-emerald-500/40 dark:bg-[#172B24]/90 dark:hover:bg-[#1C342B]',
  'border-pink-300 bg-pink-50/92 hover:bg-pink-50 hover:border-pink-500 dark:border-pink-500/40 dark:bg-[#2B1830]/90 dark:hover:bg-[#351D3B]',
  'border-sky-300 bg-sky-50/92 hover:bg-sky-50 hover:border-sky-500 dark:border-sky-500/40 dark:bg-[#172436]/90 dark:hover:bg-[#1C2D42]',
];

const TAG_COLORS = [
  'text-amber-800 dark:text-amber-300',
  'text-emerald-800 dark:text-emerald-300',
  'text-pink-800 dark:text-pink-300',
  'text-sky-800 dark:text-sky-300',
];

export function WelcomeScreen({ onSelectStarter }: WelcomeScreenProps) {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-center justify-center px-4 py-8 md:py-12">
      {/* Character Portrait surrounded by colorful floral clusters */}
      <div className="relative mb-5">
        <svg
          aria-hidden="true"
          viewBox="0 0 48 48"
          className="pointer-events-none absolute -top-4 -left-6 h-10 w-10 drop-shadow-xs"
        >
          <circle cx="24" cy="11" r="7" fill="#FACC15" />
          <circle cx="36" cy="20" r="7" fill="#FB923C" />
          <circle cx="31" cy="34" r="7" fill="#FACC15" />
          <circle cx="17" cy="34" r="7" fill="#FB923C" />
          <circle cx="12" cy="20" r="7" fill="#FACC15" />
          <circle cx="24" cy="24" r="7" fill="#FFFBEB" stroke="#F59E0B" strokeWidth="2" />
        </svg>

        <svg
          aria-hidden="true"
          viewBox="0 0 48 48"
          className="pointer-events-none absolute -top-3 -right-5 h-8 w-8 drop-shadow-xs"
        >
          <circle cx="24" cy="12" r="6" fill="#38BDF8" />
          <circle cx="35" cy="20" r="6" fill="#818CF8" />
          <circle cx="31" cy="33" r="6" fill="#38BDF8" />
          <circle cx="17" cy="33" r="6" fill="#818CF8" />
          <circle cx="13" cy="20" r="6" fill="#38BDF8" />
          <circle cx="24" cy="24" r="6" fill="#FDE047" />
        </svg>

        <svg
          aria-hidden="true"
          viewBox="0 0 48 48"
          className="pointer-events-none absolute -right-6 -bottom-4 h-10 w-10 drop-shadow-xs"
        >
          <circle cx="24" cy="11" r="7" fill="#F472B6" />
          <circle cx="36" cy="20" r="7" fill="#C084FC" />
          <circle cx="31" cy="34" r="7" fill="#F472B6" />
          <circle cx="17" cy="34" r="7" fill="#4ADE80" />
          <circle cx="12" cy="20" r="7" fill="#C084FC" />
          <circle cx="24" cy="24" r="7" fill="#FEF08A" />
        </svg>

        <svg
          aria-hidden="true"
          viewBox="0 0 48 48"
          className="pointer-events-none absolute -bottom-3 -left-5 h-8 w-8 drop-shadow-xs"
        >
          <circle cx="24" cy="12" r="6" fill="#4ADE80" />
          <circle cx="35" cy="20" r="6" fill="#2DD4BF" />
          <circle cx="31" cy="33" r="6" fill="#4ADE80" />
          <circle cx="17" cy="33" r="6" fill="#2DD4BF" />
          <circle cx="13" cy="20" r="6" fill="#4ADE80" />
          <circle cx="24" cy="24" r="6" fill="#FDE047" />
        </svg>

        <div className="flex h-32 w-32 items-center justify-center overflow-hidden rounded-3xl border-2 border-pink-400 bg-white p-2 shadow-sm dark:border-amber-300">
          {!imgFailed ? (
            <img
              src={HUGGED_DAY_FULL_ART}
              alt="Personagem Hugged Day"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="h-full w-full object-contain"
            />
          ) : (
            <span className="font-display text-3xl font-bold text-amber-500">H</span>
          )}
        </div>
      </div>

      <div className="rounded-2xl border border-amber-200/90 bg-white/88 px-6 py-4 text-center shadow-xs backdrop-blur-sm dark:border-fuchsia-800/60 dark:bg-[#1E1436]/88">
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white [text-wrap:balance]">
          Oi! Que bom falar com você!
        </h1>

        <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-700 dark:text-slate-200">
          Eu sou a <span className="font-semibold text-fuchsia-700 dark:text-amber-300">Hugged Day</span> — sua amiga carinhosa, criativa e super inteligente pra conversar de tudo, estudar, criar ideias e mandar aquele abraço do dia!
        </p>
      </div>

      <div className="mt-7 grid w-full grid-cols-1 gap-3 sm:grid-cols-2">
        {STARTER_PROMPTS.map((item, idx) => (
          <button
            key={item.title}
            type="button"
            onClick={() => onSelectStarter(item.prompt)}
            className={`group flex flex-col items-start rounded-2xl border-2 p-4 text-left shadow-xs backdrop-blur-xs transition-colors focus-visible:outline-2 focus-visible:outline-violet-500 ${
              CARD_STYLES[idx % CARD_STYLES.length]
            }`}
          >
            <span className={`text-xs font-semibold ${TAG_COLORS[idx % TAG_COLORS.length]}`}>
              {item.tag}
            </span>
            <span className="mt-1 font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
              {item.title}
            </span>
            <span className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
              {item.prompt}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
