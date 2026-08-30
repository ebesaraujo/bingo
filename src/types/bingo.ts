export const LETTERS = ['B', 'I', 'N', 'G', 'O'] as const;
export type BingoLetter = (typeof LETTERS)[number];
export type WinMode = 'full' | 'quina';
export type GamePhase = 'setup' | 'playing' | 'finished';
export type CardStatus = 'available' | 'unavailable';

export function winModeLabel(mode: WinMode): string {
  return mode === 'full' ? 'Cartela cheia' : 'Quina';
}

/** Matriz 5x5, numbers[linha][coluna], coluna 0 = B (1–15), etc. */
export interface Card {
  id: string;
  numbers: number[][];
  status: CardStatus;
  winMode: WinMode;
}

export function isCardAvailable(card: Card): boolean {
  return card.status !== 'unavailable';
}

export interface Draw {
  number: number;
  letter: BingoLetter;
  order: number;
  drawnAt: number;
}

export interface GameState {
  phase: GamePhase;
  winMode: WinMode;
  cards: Card[];
  draws: Draw[];
  remaining: number[];
  winners: string[];
}
