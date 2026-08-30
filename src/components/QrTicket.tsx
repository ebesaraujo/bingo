import { QRCodeSVG } from 'qrcode.react';
import { isCardAvailable, winModeLabel, type Card } from '../types/bingo';
import { cardQrUrl } from '../utils/qr';
import { BingoCard } from './BingoCard';

interface Props {
  card: Card;
  onCapture?: (cardId: string) => void;
}

export function AvailabilityLabel({ available }: { available: boolean }) {
  return (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-xs font-black uppercase tracking-widest ${
        available ? 'bg-emerald-600 text-white' : 'bg-zinc-600 text-zinc-100'
      }`}
    >
      {available ? 'Disponível' : 'Indisponível'}
    </span>
  );
}

export function QrTicket({ card, onCapture }: Props) {
  const available = isCardAvailable(card);
  const url = available ? cardQrUrl(card) : '';
  return (
    <article className="flex flex-col gap-3 rounded-2xl border border-amber-500/20 bg-emerald-950/50 p-4">
      <div className="flex flex-wrap items-center justify-center gap-2">
        <AvailabilityLabel available={available} />
        <span className="inline-flex rounded-full bg-amber-400 px-3 py-1 text-xs font-black uppercase tracking-widest text-emerald-950">
          {winModeLabel(card.winMode)}
        </span>
      </div>
      {available ? (
        <div className="mx-auto rounded-xl bg-white p-3">
          <QRCodeSVG value={url} size={180} marginSize={2} level="M" title={`Cartela ${card.id}`} />
          <p className="mt-2 text-center text-[10px] font-semibold uppercase tracking-widest text-emerald-900/70">
            Código da cartela
          </p>
          <p className="text-center font-black text-2xl tracking-[0.18em] text-emerald-950">
            {card.id}
          </p>
        </div>
      ) : (
        <div className="mx-auto flex h-[204px] w-[204px] items-center justify-center rounded-xl bg-zinc-800 p-3 text-center">
          <p className="text-sm font-bold uppercase tracking-widest text-zinc-300">
            QR indisponível
          </p>
        </div>
      )}
      <BingoCard card={card} compact />
      {onCapture && (
        <button
          type="button"
          disabled={!available}
          onClick={() => onCapture(card.id)}
          className="rounded-xl bg-amber-400 px-4 py-3 font-black text-emerald-950 disabled:cursor-not-allowed disabled:bg-zinc-700 disabled:text-zinc-300"
        >
          {available ? 'Confirmar captura' : 'Cartela capturada'}
        </button>
      )}
    </article>
  );
}
