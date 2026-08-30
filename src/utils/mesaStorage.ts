import { LETTERS, type BingoLetter, type Card, type Draw, type GamePhase, type GameState, type WinMode } from '../types/bingo';
import { findWinners } from './bingo';

const STORAGE_KEY = 'mybingo.mesa.game.json';

export type MesaTab = 'cards' | 'draw';

export interface MesaSnapshot {
  version: 1;
  savedAt: number;
  tab: MesaTab;
  game: GameState;
}

function isWinMode(value: unknown): value is WinMode {
  return value === 'quina' || value === 'full';
}

function isPhase(value: unknown): value is GamePhase {
  return value === 'setup' || value === 'playing' || value === 'finished';
}

function isLetter(value: unknown): value is BingoLetter {
  return typeof value === 'string' && (LETTERS as readonly string[]).includes(value);
}

function isTab(value: unknown): value is MesaTab {
  return value === 'cards' || value === 'draw';
}

function parseCard(value: unknown): Card | null {
  if (!value || typeof value !== 'object') return null;
  const card = value as Card;
  if (typeof card.id !== 'string' || !Array.isArray(card.numbers) || card.numbers.length !== 5) {
    return null;
  }
  if (!card.numbers.every((row) => Array.isArray(row) && row.length === 5 && row.every((n) => typeof n === 'number'))) {
    return null;
  }
  return {
    id: card.id,
    numbers: card.numbers,
    status: card.status === 'unavailable' ? 'unavailable' : 'available',
    winMode: card.winMode === 'full' ? 'full' : 'quina',
  };
}

function parseDraw(value: unknown): Draw | null {
  if (!value || typeof value !== 'object') return null;
  const draw = value as Draw;
  if (typeof draw.number !== 'number' || draw.number < 1 || draw.number > 75) return null;
  if (!isLetter(draw.letter)) return null;
  if (typeof draw.order !== 'number' || typeof draw.drawnAt !== 'number') return null;
  return {
    number: draw.number,
    letter: draw.letter,
    order: draw.order,
    drawnAt: draw.drawnAt,
  };
}

function parseGame(value: unknown): GameState | null {
  if (!value || typeof value !== 'object') return null;
  const raw = value as GameState;
  if (!isPhase(raw.phase) || !isWinMode(raw.winMode)) return null;
  if (!Array.isArray(raw.cards) || !Array.isArray(raw.draws) || !Array.isArray(raw.remaining) || !Array.isArray(raw.winners)) {
    return null;
  }
  const cards = raw.cards.map(parseCard).filter((card): card is Card => card !== null);
  const draws = raw.draws.map(parseDraw).filter((draw): draw is Draw => draw !== null);
  const drawn = new Set(draws.map((draw) => draw.number));
  const remainingSource = raw.remaining.filter(
    (n): n is number => typeof n === 'number' && n >= 1 && n <= 75 && !drawn.has(n),
  );
  const expected = Array.from({ length: 75 }, (_, i) => i + 1).filter((n) => !drawn.has(n));
  const remaining =
    remainingSource.length === expected.length && expected.every((n) => remainingSource.includes(n))
      ? remainingSource
      : expected;
  const winners = findWinners(cards, drawn, raw.winMode);
  let phase = raw.phase;
  if (winners.length > 0 && phase === 'playing') {
    phase = 'finished';
  } else if (phase === 'finished' && winners.length === 0 && remaining.length > 0) {
    phase = draws.length === 0 ? 'setup' : 'playing';
  }
  return {
    phase,
    winMode: raw.winMode,
    cards,
    draws,
    remaining,
    winners,
  };
}

function readSnapshot(): MesaSnapshot | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    const data = parsed as { version?: unknown; savedAt?: unknown; tab?: unknown; game?: unknown };
    const game = parseGame(data.game);
    if (!game) return null;
    return {
      version: 1,
      savedAt: typeof data.savedAt === 'number' ? data.savedAt : Date.now(),
      tab: isTab(data.tab) ? data.tab : game.phase === 'setup' ? 'cards' : 'draw',
      game,
    };
  } catch {
    return null;
  }
}

function writeSnapshot(game: GameState, tab: MesaTab): void {
  const snapshot: MesaSnapshot = {
    version: 1,
    savedAt: Date.now(),
    tab,
    game,
  };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
  } catch {
    /* quota / private mode */
  }
}

export function loadMesaGame(): GameState | null {
  return readSnapshot()?.game ?? null;
}

export function loadMesaTab(): MesaTab | null {
  return readSnapshot()?.tab ?? null;
}

export function saveMesaGame(game: GameState): void {
  const tab = readSnapshot()?.tab ?? (game.phase === 'setup' ? 'cards' : 'draw');
  writeSnapshot(game, tab);
}

export function saveMesaTab(tab: MesaTab): void {
  const game = readSnapshot()?.game;
  if (!game) return;
  writeSnapshot(game, tab);
}
