import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CardStack } from '../components/CardStack';
import { DrawBoard } from '../components/DrawBoard';
import { QrTicket } from '../components/QrTicket';
import { useGame } from '../context/GameContext';
import type { WinMode } from '../types/bingo';
import { loadMesaTab, saveMesaTab, type MesaTab } from '../utils/mesaStorage';

export function MesaPage() {
  const { state, setWinMode, addCards, captureCard, startGame, drawNumber, resetGame, drawnSet } = useGame();
  const [stackStart, setStackStart] = useState(0);
  const [tab, setTab] = useState<MesaTab>(() => loadMesaTab() ?? 'cards');
  const last = state.draws.at(-1);
  const capturedCards = state.cards.filter((card) => card.status === 'unavailable');

  useEffect(() => {
    saveMesaTab(tab);
  }, [tab]);

  const generate = (count: number) => {
    setStackStart(state.cards.length);
    addCards(count);
  };

  const handleReset = () => {
    setStackStart(0);
    setTab('cards');
    resetGame();
  };

  const handleStart = () => {
    startGame();
    setTab('draw');
  };

  return (
    <main className="mx-auto min-h-screen max-w-7xl px-4 py-6">
      <header className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link to="/" className="text-xs uppercase tracking-[0.3em] text-amber-300">Bingo</Link>
          <h1 className="text-3xl font-black">Mesa</h1>
          <p className="text-xs text-emerald-100/50">Progresso gravado automaticamente neste aparelho.</p>
        </div>
        <button type="button" onClick={handleReset} className="rounded-xl border border-white/20 px-4 py-2 text-sm">
          Novo jogo
        </button>
      </header>
      {state.winners.length > 0 && (
        <div className="mb-6 rounded-2xl bg-rose-600 px-5 py-4 text-center text-xl font-black text-white shadow-lg">
          Cartela batida: {state.winners.join(', ')}
        </div>
      )}

      <div role="tablist" aria-label="Áreas da Mesa" className="mb-6 grid grid-cols-2 gap-2 rounded-2xl border border-amber-500/20 bg-emerald-900/40 p-1">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'cards'}
          onClick={() => setTab('cards')}
          className={`rounded-xl px-4 py-3 text-sm font-black uppercase tracking-widest ${
            tab === 'cards' ? 'bg-amber-400 text-emerald-950' : 'text-amber-100'
          }`}
        >
          Cartelas
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'draw'}
          onClick={() => setTab('draw')}
          className={`rounded-xl px-4 py-3 text-sm font-black uppercase tracking-widest ${
            tab === 'draw' ? 'bg-amber-400 text-emerald-950' : 'text-amber-100'
          }`}
        >
          Tábua de pedras
        </button>
      </div>

      {tab === 'cards' ? (
        <div role="tabpanel">
          <section className="mb-6 grid gap-4 rounded-2xl border border-amber-500/20 bg-emerald-900/40 p-4 md:grid-cols-2">
            <div>
              <h2 className="mb-2 text-sm font-semibold uppercase tracking-widest text-amber-200">
                Condição de vitória
              </h2>
              <div className="flex gap-2">
                {([
                  ['quina', 'Quina'],
                  ['full', 'Cartela cheia'],
                ] as const satisfies ReadonlyArray<readonly [WinMode, string]>).map(([mode, label]) => (
                  <button
                    key={mode}
                    type="button"
                    disabled={state.cards.length > 0}
                    onClick={() => setWinMode(mode)}
                    className={`rounded-xl px-4 py-2 font-bold ${
                      state.winMode === mode ? 'bg-amber-400 text-emerald-950' : 'bg-emerald-950/60'
                    } disabled:opacity-40`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <p className="mt-2 text-xs text-emerald-100/60">
                {state.cards.length > 0
                  ? 'A condição de vitória fica travada depois de gerar cartelas.'
                  : 'Padrão: Quina. Só pode alterar enquanto não houver cartelas.'}
              </p>
            </div>
            <div className="flex flex-wrap items-end gap-2">
              <button
                type="button"
                disabled={state.phase !== 'setup'}
                onClick={() => generate(1)}
                className="rounded-xl bg-emerald-700 px-4 py-2 font-bold disabled:opacity-40"
              >
                Gerar cartela
              </button>
              <button
                type="button"
                disabled={state.phase !== 'setup'}
                onClick={() => generate(10)}
                className="rounded-xl bg-emerald-700 px-4 py-2 font-bold disabled:opacity-40"
              >
                Gerar 10 cartelas
              </button>
              <button
                type="button"
                disabled={state.phase !== 'setup'}
                onClick={() => generate(100)}
                className="rounded-xl bg-emerald-700 px-4 py-2 font-bold disabled:opacity-40"
              >
                Gerar 100 cartelas
              </button>
              <button
                type="button"
                disabled={state.cards.length === 0 || state.phase !== 'setup'}
                onClick={handleStart}
                className="rounded-xl bg-amber-400 px-4 py-2 font-black text-emerald-950 disabled:opacity-40"
              >
                Iniciar sorteio
              </button>
            </div>
          </section>
          <section>
            <h2 className="mb-3 text-sm font-semibold uppercase tracking-widest text-amber-200">
              Cartelas distribuídas ({state.cards.length})
              {state.cards.length > 0 && (
                <span className="ml-2 font-normal normal-case tracking-normal text-emerald-100/70">
                  · {state.cards.filter((card) => card.status === 'available').length} disponíveis
                  {' · '}
                  {state.cards.filter((card) => card.status === 'unavailable').length} indisponíveis
                </span>
              )}
            </h2>
            {state.cards.length === 0 ? (
              <p className="text-emerald-100/60">Gere cartelas e mostre o QR para cada jogador.</p>
            ) : (
              <CardStack
                cards={state.cards}
                winners={state.winners}
                startIndex={stackStart}
                minHeightClass="min-h-[28rem]"
                showAvailability
                renderFront={(card) => <QrTicket card={card} onCapture={captureCard} />}
              />
            )}
          </section>
        </div>
      ) : (
        <div role="tabpanel">
          <section className="grid items-start gap-6 lg:grid-cols-[280px_1fr]">
            <div className="flex flex-col items-center gap-4 rounded-2xl border border-amber-500/30 bg-emerald-900/50 p-6">
              <p className="text-xs uppercase tracking-[0.3em] text-amber-200">Última pedra</p>
              <div className="flex h-36 w-36 items-center justify-center rounded-full bg-rose-600 text-5xl font-black shadow-2xl">
                {last ? (
                  <span>
                    <span className="block text-sm">{last.letter}</span>
                    {last.number}
                  </span>
                ) : (
                  '—'
                )}
              </div>
              <button
                type="button"
                disabled={state.phase !== 'playing'}
                onClick={drawNumber}
                className="w-full rounded-2xl bg-amber-400 py-3 text-lg font-black text-emerald-950 disabled:opacity-40"
              >
                {state.winners.length > 0 ? 'Continuar jogando' : 'Sortear número'}
              </button>
              <p className="text-sm text-emerald-100/70">
                {state.draws.length} / 75 · restam {state.remaining.length}
              </p>
            </div>
            <DrawBoard drawn={drawnSet} last={last?.number} />
          </section>
          <section className="mt-8">
            <h2 className="mb-3 text-sm font-semibold uppercase tracking-widest text-amber-200">
              Cartelas capturadas ({capturedCards.length})
            </h2>
            <div className="rounded-2xl border border-amber-500/20 bg-emerald-900/40 p-4">
              {capturedCards.length === 0 ? (
                <p className="text-emerald-100/60">
                  Nenhuma cartela capturada ainda. Confirme a captura na guia Cartelas.
                </p>
              ) : (
                <ul className="flex flex-wrap gap-2">
                  {capturedCards.map((card) => (
                    <li
                      key={card.id}
                      className={`rounded-lg px-3 py-2 font-mono text-sm font-bold tracking-widest ${
                        state.winners.includes(card.id)
                          ? 'bg-rose-600 text-white'
                          : 'bg-emerald-950/70 text-amber-100'
                      }`}
                    >
                      {card.id}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
