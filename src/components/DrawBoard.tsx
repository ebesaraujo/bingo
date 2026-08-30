import { LETTERS } from '../types/bingo';
import { COLUMN_RANGES } from '../utils/bingo';

interface Props {
  drawn: Set<number>;
  last?: number;
}

export function DrawBoard({ drawn, last }: Props) {
  return (
    <div className="rounded-2xl border border-amber-500/30 bg-emerald-900/60 p-4">
      <h2 className="mb-3 text-center text-sm font-semibold uppercase tracking-[0.3em] text-amber-200">
        Tábua de pedras
      </h2>
      <div className="grid grid-cols-5 gap-2">
        {LETTERS.map((letter, col) => {
          const [min, max] = COLUMN_RANGES[col]!;
          const nums = Array.from({ length: max - min + 1 }, (_, i) => min + i);
          return (
            <div key={letter} className="flex flex-col items-center gap-1">
              <span className="text-amber-400 font-black">{letter}</span>
              {nums.map((n) => {
                const isDrawn = drawn.has(n);
                const isLast = n === last;
                return (
                  <div
                    key={n}
                    className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold tabular-nums
                      ${isLast ? 'bg-rose-500 text-white ring-2 ring-white' : isDrawn ? 'bg-amber-400 text-emerald-950' : 'bg-emerald-950/70 text-emerald-100/40'}`}
                  >
                    {n}
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
    </div>
  );
}
