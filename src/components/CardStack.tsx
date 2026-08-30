import { useCallback, useEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react';
import { isCardAvailable, type Card } from '../types/bingo';

const SWIPE_THRESHOLD = 56;

interface Props {
  cards: Card[];
  winners?: string[];
  startIndex?: number;
  renderFront: (card: Card) => ReactNode;
  minHeightClass?: string;
  showAvailability?: boolean;
  onIndexChange?: (index: number) => void;
}

export function CardStack({
  cards,
  winners = [],
  startIndex = 0,
  renderFront,
  minHeightClass,
  showAvailability = false,
  onIndexChange,
}: Props) {
  const [index, setIndex] = useState(startIndex);
  const [dragX, setDragX] = useState(0);
  const [dragging, setDragging] = useState(false);
  const startX = useRef<number | null>(null);
  const startY = useRef(0);
  const axis = useRef<'h' | 'v' | null>(null);
  const dragXRef = useRef(0);
  const didDrag = useRef(false);

  useEffect(() => {
    if (cards.length === 0) {
      setIndex(0);
      return;
    }
    setIndex(Math.min(Math.max(0, startIndex), cards.length - 1));
  }, [startIndex, cards.length]);

  useEffect(() => {
    onIndexChange?.(index);
  }, [index, onIndexChange]);

  const go = useCallback(
    (dir: -1 | 1) => {
      setIndex((current) => Math.min(cards.length - 1, Math.max(0, current + dir)));
      dragXRef.current = 0;
      setDragX(0);
    },
    [cards.length],
  );

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    startX.current = event.clientX;
    startY.current = event.clientY;
    axis.current = null;
    didDrag.current = false;
    setDragging(false);
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (startX.current == null) return;
    const dx = event.clientX - startX.current;
    const dy = event.clientY - startY.current;
    if (!axis.current) {
      if (Math.abs(dx) < 12 && Math.abs(dy) < 12) return;
      axis.current = Math.abs(dx) > Math.abs(dy) ? 'h' : 'v';
      if (axis.current === 'h') {
        event.currentTarget.setPointerCapture(event.pointerId);
        setDragging(true);
      }
    }
    if (axis.current !== 'h') return;
    event.preventDefault();
    didDrag.current = true;
    const atStart = index === 0 && dx > 0;
    const atEnd = index === cards.length - 1 && dx < 0;
    const next = atStart || atEnd ? dx * 0.28 : dx;
    dragXRef.current = next;
    setDragX(next);
  };

  const endDrag = () => {
    if (startX.current == null) return;
    const dx = dragXRef.current;
    startX.current = null;
    axis.current = null;
    setDragging(false);
    if (didDrag.current) {
      if (dx <= -SWIPE_THRESHOLD) go(1);
      else if (dx >= SWIPE_THRESHOLD) go(-1);
      else {
        dragXRef.current = 0;
        setDragX(0);
      }
    }
  };

  if (cards.length === 0) return null;

  const card = cards[index]!;
  const behind = cards.slice(index + 1, index + 3);
  const isWinner = winners.includes(card.id);

  return (
    <div className="mx-auto flex w-full max-w-sm flex-col gap-4">
      <div className="flex items-center justify-between text-sm text-amber-200/90">
        <span>
          Cartela {index + 1} de {cards.length}
        </span>
        <span className="font-mono tracking-widest">{card.id}</span>
      </div>
      {showAvailability && (
        <p className="text-center text-xs font-black uppercase tracking-widest">
          <span className={isCardAvailable(card) ? 'text-emerald-400' : 'text-zinc-400'}>
            {isCardAvailable(card) ? 'Disponível' : 'Indisponível'}
          </span>
        </p>
      )}

      {cards.length > 1 && (
        <div className="flex flex-wrap gap-1.5">
          {cards.map((item, i) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setIndex(i)}
              className={`rounded-lg px-2 py-1 text-[11px] font-bold tracking-wider ${
                i === index ? 'bg-amber-400 text-emerald-950' : 'bg-emerald-950/70 text-amber-100/80'
              } ${showAvailability && !isCardAvailable(item) ? 'opacity-50' : ''}`}
            >
              {item.id}
            </button>
          ))}
        </div>
      )}

      <div
        className={`relative touch-pan-y select-none pb-8 ${minHeightClass ?? ''}`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onClickCapture={(event) => {
          if (didDrag.current) {
            event.preventDefault();
            event.stopPropagation();
          }
        }}
      >
        {behind.map((peek, i) => (
          <div
            key={peek.id}
            aria-hidden
            className="pointer-events-none absolute inset-x-0 top-0 rounded-2xl border border-amber-500/20 bg-emerald-950/80 shadow-lg"
            style={{
              transform: `translateY(${(i + 1) * 10}px) scale(${1 - (i + 1) * 0.04})`,
              zIndex: 2 - i,
              opacity: 0.85 - i * 0.2,
              height: '100%',
            }}
          >
            <p className="px-4 py-3 text-center text-xs tracking-widest text-amber-200/50">
              CARTELA {peek.id}
            </p>
          </div>
        ))}

        <div
          className={`relative z-10 ${isWinner ? 'rounded-2xl ring-4 ring-rose-500' : ''}`}
          style={{
            transform: `translateX(${dragX}px)`,
            transition: dragging ? 'none' : 'transform 180ms ease-out',
          }}
        >
          {renderFront(card)}
        </div>
      </div>

      <div className="flex gap-2">
        <button
          type="button"
          disabled={index === 0}
          onClick={() => go(-1)}
          className="flex-1 rounded-xl border border-white/20 px-4 py-3 font-bold disabled:opacity-40"
        >
          Anterior
        </button>
        <button
          type="button"
          disabled={index === cards.length - 1}
          onClick={() => go(1)}
          className="flex-1 rounded-xl bg-amber-400 px-4 py-3 font-black text-emerald-950 disabled:opacity-40"
        >
          Próxima cartela
        </button>
      </div>
      <p className="text-center text-xs text-emerald-100/60">
        Deslize para a esquerda para a próxima · para a direita volta a anterior
      </p>
    </div>
  );
}
