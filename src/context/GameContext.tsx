import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  type ReactNode,
} from 'react';
import type { GameState, WinMode } from '../types/bingo';
import { findWinners, fullGlobo, generateUniqueCard, letterFor } from '../utils/bingo';
import { loadMesaGame, saveMesaGame } from '../utils/mesaStorage';

type Action =
  | { type: 'SET_WIN_MODE'; winMode: WinMode }
  | { type: 'ADD_CARDS'; count: number }
  | { type: 'CAPTURE_CARD'; cardId: string }
  | { type: 'START' }
  | { type: 'DRAW' }
  | { type: 'RESET' };

const initialState = (): GameState => ({
  phase: 'setup',
  winMode: 'quina',
  cards: [],
  draws: [],
  remaining: fullGlobo(),
  winners: [],
});

function reducer(state: GameState, action: Action): GameState {
  switch (action.type) {
    case 'SET_WIN_MODE':
      if (state.cards.length > 0) return state;
      return { ...state, winMode: action.winMode };
    case 'ADD_CARDS': {
      if (state.phase !== 'setup' || action.count < 1) return state;
      const cards = [...state.cards];
      try {
        for (let i = 0; i < action.count; i++) {
          cards.push(generateUniqueCard(cards, state.winMode));
        }
      } catch {
        /* keep whatever unique cards were produced */
      }
      return { ...state, cards };
    }
    case 'CAPTURE_CARD': {
      if (state.cards.every((card) => card.id !== action.cardId)) return state;
      const cards = state.cards.map((card) =>
        card.id === action.cardId && card.status === 'available'
          ? { ...card, status: 'unavailable' as const }
          : card,
      );
      const drawn = new Set(state.draws.map((d) => d.number));
      const winners = findWinners(cards, drawn, state.winMode);
      const phase =
        state.phase === 'playing' && (winners.length > 0 || state.remaining.length === 0)
          ? 'finished'
          : state.phase;
      return { ...state, cards, winners, phase };
    }
    case 'START':
      if (state.cards.length === 0) return state;
      return { ...state, phase: 'playing' };
    case 'DRAW': {
      if (state.phase !== 'playing') return state;
      const [number, ...remaining] = state.remaining;
      if (number === undefined) {
        return { ...state, phase: 'finished' };
      }
      const draws = [
        ...state.draws,
        {
          number,
          letter: letterFor(number),
          order: state.draws.length + 1,
          drawnAt: Date.now(),
        },
      ];
      const drawn = new Set(draws.map((d) => d.number));
      const winners = findWinners(state.cards, drawn, state.winMode);
      return {
        ...state,
        remaining,
        draws,
        winners,
        phase: winners.length > 0 || remaining.length === 0 ? 'finished' : 'playing',
      };
    }
    case 'RESET':
      return initialState();
    default:
      return state;
  }
}

interface GameContextValue {
  state: GameState;
  setWinMode: (winMode: WinMode) => void;
  addCards: (count: number) => void;
  captureCard: (cardId: string) => void;
  startGame: () => void;
  drawNumber: () => void;
  resetGame: () => void;
  drawnSet: Set<number>;
}

const GameContext = createContext<GameContextValue | null>(null);

export function GameProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, () => loadMesaGame() ?? initialState());
  useEffect(() => {
    saveMesaGame(state);
  }, [state]);
  const setWinMode = useCallback((winMode: WinMode) => {
    dispatch({ type: 'SET_WIN_MODE', winMode });
  }, []);
  const addCards = useCallback((count: number) => {
    dispatch({ type: 'ADD_CARDS', count });
  }, []);
  const captureCard = useCallback((cardId: string) => {
    dispatch({ type: 'CAPTURE_CARD', cardId });
  }, []);
  const startGame = useCallback(() => dispatch({ type: 'START' }), []);
  const drawNumber = useCallback(() => dispatch({ type: 'DRAW' }), []);
  const resetGame = useCallback(() => dispatch({ type: 'RESET' }), []);
  const drawnSet = useMemo(
    () => new Set(state.draws.map((d) => d.number)),
    [state.draws],
  );
  const value = useMemo(
    () => ({
      state,
      setWinMode,
      addCards,
      captureCard,
      startGame,
      drawNumber,
      resetGame,
      drawnSet,
    }),
    [state, setWinMode, addCards, captureCard, startGame, drawNumber, resetGame, drawnSet],
  );
  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
}

export function useGame() {
  const ctx = useContext(GameContext);
  if (!ctx) throw new Error('useGame deve ser usado dentro de GameProvider');
  return ctx;
}
