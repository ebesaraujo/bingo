import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { BingoCard } from '../components/BingoCard';
import { CardStack } from '../components/CardStack';
import { QrScanner } from '../components/QrScanner';
import { winModeLabel, type Card } from '../types/bingo';
import { findPlayerWinners, letterFor } from '../utils/bingo';
import {
  loadPlayerSnapshot,
  savePlayerSnapshot,
} from '../utils/playerStorage';
import { decodeCardPayload, payloadFromQrText } from '../utils/qr';

export function PlayerPage() {
  const { payload, id, mode, body } = useParams();
  const routePayload =
    id && mode && body ? `${id}.${mode}.${body}` : payload;
  const navigate = useNavigate();
  const [initial] = useState(loadPlayerSnapshot);
  const [cards, setCards] = useState<Card[]>(initial.cards);
  const [marked, setMarked] = useState<Set<number>>(() => new Set(initial.marked));
  const [lastDrawn, setLastDrawn] = useState<number | null>(initial.lastDrawn);
  const [draft, setDraft] = useState('');
  const [inputError, setInputError] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);
  const [stackStart, setStackStart] = useState(initial.stackStart);
  const [payloadError, setPayloadError] = useState(false);
  const [confirmNewGame, setConfirmNewGame] = useState(false);
  const [acknowledgedWinners, setAcknowledgedWinners] = useState<string[]>(
    () => initial.acknowledgedWinners,
  );
  const [winAlertIds, setWinAlertIds] = useState<string[] | null>(null);

  const markedList = useMemo(() => [...marked], [marked]);
  const winners = useMemo(() => findPlayerWinners(cards, marked), [cards, marked]);
  const pendingWinKey = winners.filter((id) => !acknowledgedWinners.includes(id)).join(',');

  useEffect(() => {
    savePlayerSnapshot({
      cards,
      marked: markedList,
      lastDrawn,
      stackStart,
      acknowledgedWinners,
    });
  }, [cards, markedList, lastDrawn, stackStart, acknowledgedWinners]);

  useEffect(() => {
    if (!pendingWinKey) {
      setWinAlertIds((current) => (current == null ? current : null));
      return;
    }
    setWinAlertIds(pendingWinKey.split(','));
  }, [pendingWinKey]);

  const addCard = (card: Card) => {
    setPayloadError(false);
    setCards((prev) => {
      const existing = prev.findIndex((item) => item.id === card.id);
      if (existing >= 0) {
        setStackStart(existing);
        return prev;
      }
      setStackStart(prev.length);
      return [...prev, card];
    });
  };

  useEffect(() => {
    if (!routePayload) {
      setPayloadError(false);
      return;
    }
    try {
      const card = decodeCardPayload(routePayload);
      setPayloadError(false);
      setCards((prev) => {
        const existing = prev.findIndex((item) => item.id === card.id);
        if (existing >= 0) {
          setStackStart(existing);
          return prev;
        }
        setStackStart(prev.length);
        return [...prev, card];
      });
      navigate('/jogador', { replace: true });
    } catch {
      setPayloadError(true);
    }
  }, [routePayload, navigate]);

  const handleQrText = (text: string): boolean => {
    try {
      addCard(decodeCardPayload(payloadFromQrText(text)));
      setScanning(false);
      return true;
    } catch {
      return false;
    }
  };

  const markNumber = (n: number) => {
    setMarked((prev) => new Set(prev).add(n));
    setLastDrawn(n);
  };

  const toggleNumber = (n: number) => {
    setMarked((prev) => {
      const next = new Set(prev);
      if (next.has(n)) {
        next.delete(n);
        setLastDrawn((current) => (current === n ? null : current));
      } else {
        next.add(n);
        setLastDrawn(n);
      }
      return next;
    });
  };

  const submitDrawn = (event: FormEvent) => {
    event.preventDefault();
    const n = Number(draft.trim());
    if (!Number.isInteger(n) || n < 1 || n > 75) {
      setInputError('Digite um número de 1 a 75.');
      return;
    }
    setInputError(null);
    markNumber(n);
    setDraft('');
  };

  const cardsWithLast =
    lastDrawn == null
      ? 0
      : cards.filter((card) => card.numbers.flat().includes(lastDrawn)).length;

  const startNewGame = () => {
    setCards([]);
    setMarked(new Set());
    setLastDrawn(null);
    setDraft('');
    setInputError(null);
    setStackStart(0);
    setPayloadError(false);
    setConfirmNewGame(false);
    setAcknowledgedWinners([]);
    setWinAlertIds(null);
  };

  const dismissWinAlert = () => {
    if (winAlertIds) {
      setAcknowledgedWinners((prev) => [...new Set([...prev, ...winAlertIds])]);
    }
    setWinAlertIds(null);
  };

  const winAlertCards = winAlertIds
    ? cards.filter((card) => winAlertIds.includes(card.id))
    : [];
  const winAlertModes = [...new Set(winAlertCards.map((card) => winModeLabel(card.winMode)))];

  const scanButton = (
    <button
      type="button"
      onClick={() => setScanning(true)}
      className="w-full rounded-2xl bg-amber-400 px-6 py-4 text-lg font-black text-emerald-950"
    >
      Obter cartela da Mesa
    </button>
  );

  const drawnForm = cards.length > 0 && (
    <form onSubmit={submitDrawn} className="rounded-2xl border border-amber-500/30 bg-emerald-900/50 p-4">
      <label htmlFor="ultimo-numero" className="mb-2 block text-xs font-semibold uppercase tracking-widest text-amber-200">
        Último número sorteado pela Mesa
      </label>
      <div className="flex gap-2">
        <input
          id="ultimo-numero"
          type="number"
          inputMode="numeric"
          min={1}
          max={75}
          value={draft}
          onChange={(event) => {
            setDraft(event.target.value);
            setInputError(null);
          }}
          placeholder="Ex: 42"
          className="w-full rounded-xl border border-amber-500/30 bg-emerald-950 px-4 py-3 text-lg font-bold tabular-nums text-amber-50 placeholder:text-emerald-100/30"
        />
        <button
          type="submit"
          className="shrink-0 rounded-xl bg-rose-600 px-5 py-3 font-black text-white"
        >
          Marcar
        </button>
      </div>
      {inputError && <p className="mt-2 text-sm text-rose-300">{inputError}</p>}
      {lastDrawn != null && (
        <p className="mt-3 text-sm text-emerald-100/80">
          Última pedra:{' '}
          <span className="font-black text-rose-400">
            {letterFor(lastDrawn)}-{lastDrawn}
          </span>
          {' · '}
          {cardsWithLast === 0
            ? 'não está em nenhuma das suas cartelas'
            : `marcada em ${cardsWithLast} de ${cards.length} cartela${cards.length === 1 ? '' : 's'}`}
        </p>
      )}
    </form>
  );

  return (
    <>
      {winAlertIds && winAlertIds.length > 0 && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 px-6">
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="cartela-batida-titulo"
            aria-describedby="cartela-batida-codigo"
            className="w-full max-w-sm rounded-2xl border border-rose-400/40 bg-emerald-950 p-6 text-center shadow-2xl"
          >
            <p className="text-xs font-black uppercase tracking-[0.3em] text-rose-300">Bingo</p>
            <h2 id="cartela-batida-titulo" className="mt-2 text-2xl font-black">
              Cartela batida
            </h2>
            <p
              id="cartela-batida-codigo"
              className="mt-4 font-mono text-4xl font-black tracking-[0.18em] text-amber-300"
            >
              {winAlertIds.join(' · ')}
            </p>
            <p className="mt-3 text-sm text-emerald-100/80">
              Condição da Mesa: {winAlertModes.join(' · ') || '—'}
            </p>
            <button
              type="button"
              onClick={dismissWinAlert}
              className="mt-6 w-full rounded-xl bg-rose-600 px-4 py-3 font-black text-white"
            >
              OK
            </button>
          </div>
        </div>
      )}
      {confirmNewGame && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-6"
          onClick={() => setConfirmNewGame(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="nova-partida-titulo"
            className="w-full max-w-sm rounded-2xl border border-amber-500/30 bg-emerald-950 p-6 text-center shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <h2 id="nova-partida-titulo" className="text-2xl font-black">
              Iniciar nova partida?
            </h2>
            <p className="mt-3 text-sm text-emerald-100/80">
              Todas as cartelas carregadas e as marcações serão liberadas. Esta ação não pode ser desfeita.
            </p>
            <div className="mt-6 flex gap-2">
              <button
                type="button"
                onClick={() => setConfirmNewGame(false)}
                className="flex-1 rounded-xl border border-white/20 px-4 py-3 font-bold"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={startNewGame}
                className="flex-1 rounded-xl bg-rose-600 px-4 py-3 font-black text-white"
              >
                Confirmar
              </button>
            </div>
          </div>
        </div>
      )}
      {scanning && (
        <QrScanner onResult={handleQrText} onCancel={() => setScanning(false)} />
      )}
      {cards.length === 0 ? (
        <main className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center gap-4 px-6 text-center">
          <h1 className="text-3xl font-black">Jogador</h1>
          <p className="text-emerald-100/80">
            Toque no botão para abrir a câmera e ler o QR Code gerado na Mesa.
            Você pode obter várias cartelas; elas ficam empilhadas.
          </p>
          {payloadError && <p className="text-rose-300">QR Code inválido. Peça outra cartela à Mesa.</p>}
          {scanButton}
          <Link to="/" className="text-amber-300 underline">Voltar</Link>
        </main>
      ) : (
        <main className="mx-auto flex min-h-screen max-w-md flex-col gap-6 px-4 py-8">
          <header className="flex flex-col items-center gap-3 text-center">
            <Link to="/" className="text-xs uppercase tracking-[0.3em] text-amber-300">Bingo</Link>
            <h1 className="text-3xl font-black">Suas cartelas</h1>
            <p className="text-sm text-emerald-100/70">
              Digite o número cantado pela Mesa para marcar em todas as cartelas.
            </p>
            <p className="text-sm font-black uppercase tracking-widest text-amber-300">
              {[...new Set(cards.map((card) => winModeLabel(card.winMode)))].join(' · ')}
            </p>
            <p className="text-xs text-emerald-100/50">Progresso gravado automaticamente neste aparelho.</p>
            {winners.length > 0 && (
              <p className="rounded-xl bg-rose-600 px-4 py-2 text-sm font-black text-white">
                Cartela batida: {winners.join(', ')}
              </p>
            )}
            <button
              type="button"
              onClick={() => setConfirmNewGame(true)}
              className="rounded-xl border border-white/20 px-4 py-2 text-sm font-bold"
            >
              Iniciar nova partida
            </button>
          </header>
          {drawnForm}
          <CardStack
            cards={cards}
            winners={winners}
            startIndex={stackStart}
            onIndexChange={setStackStart}
            renderFront={(card) => (
              <BingoCard
                card={card}
                marked={marked}
                lastDrawn={lastDrawn ?? undefined}
                onToggle={toggleNumber}
              />
            )}
          />
          {scanButton}
        </main>
      )}
    </>
  );
}
