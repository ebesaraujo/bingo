import { LETTERS, winModeLabel, type Card } from '../types/bingo';

interface Props {
  card: Card;
  marked?: Set<number>;
  onToggle?: (n: number) => void;
  highlight?: Set<number>;
  lastDrawn?: number;
  compact?: boolean;
}

export function BingoCard({ card, marked, onToggle, highlight, lastDrawn, compact }: Props) {
  const cell = compact ? 'h-8 text-xs' : 'h-14 text-lg sm:h-16 sm:text-xl';
  return (
    <div className="overflow-hidden rounded-2xl border border-amber-500/40 bg-emerald-900/80 shadow-xl">
      <div className="grid grid-cols-5 bg-amber-400 text-emerald-950">
        {LETTERS.map((letter) => (
          <div key={letter} className={`flex items-center justify-center font-black ${compact ? 'py-1 text-sm' : 'py-2 text-2xl'}`}>
            {letter}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-5">
        {card.numbers.flatMap((row, r) =>
          row.map((n, c) => {
            const isLast = lastDrawn === n;
            const isMarked = Boolean(marked?.has(n) || highlight?.has(n) || isLast);
            return (
              <button
                key={`${r}-${c}`}
                type="button"
                disabled={!onToggle}
                onClick={() => onToggle?.(n)}
                className={`${cell} border border-emerald-800 font-bold tabular-nums transition
                  ${isLast ? 'bg-rose-500 text-white ring-2 ring-inset ring-white' : isMarked ? 'bg-rose-700 text-white' : 'bg-emerald-950/40 text-amber-50'}
                  ${onToggle ? 'cursor-pointer active:scale-95' : 'cursor-default'}`}
              >
                {n}
              </button>
            );
          }),
        )}
      </div>
      <p className="bg-emerald-950 px-3 py-2 text-center text-xs tracking-widest text-amber-200/80">
        CARTELA {card.id} · {winModeLabel(card.winMode).toUpperCase()}
      </p>
    </div>
  );
}
