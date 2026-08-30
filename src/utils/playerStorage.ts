import type { Card } from '../types/bingo';

const STORAGE_KEY = 'mybingo.player.game.json';
const LEGACY_CARDS_KEY = 'mybingo.player.cards';
const LEGACY_MARKED_KEY = 'mybingo.player.marked';

export interface PlayerSnapshot {
  version: 1;
  savedAt: number;
  cards: Card[];
  marked: number[];
  lastDrawn: number | null;
  stackStart: number;
  acknowledgedWinners: string[];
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

function parseMarked(value: unknown): number[] {
  if (!Array.isArray(value)) return [];
  return value.filter((n): n is number => typeof n === 'number' && n >= 1 && n <= 75);
}

function emptySnapshot(): PlayerSnapshot {
  return {
    version: 1,
    savedAt: Date.now(),
    cards: [],
    marked: [],
    lastDrawn: null,
    stackStart: 0,
    acknowledgedWinners: [],
  };
}

function loadLegacySnapshot(): PlayerSnapshot | null {
  try {
    const rawCards = localStorage.getItem(LEGACY_CARDS_KEY);
    const rawMarked = localStorage.getItem(LEGACY_MARKED_KEY);
    if (!rawCards && !rawMarked) return null;
    const cardsParsed: unknown = rawCards ? JSON.parse(rawCards) : [];
    const markedParsed: unknown = rawMarked ? JSON.parse(rawMarked) : [];
    const cards = Array.isArray(cardsParsed)
      ? cardsParsed.map(parseCard).filter((card): card is Card => card !== null)
      : [];
    return {
      ...emptySnapshot(),
      cards,
      marked: parseMarked(markedParsed),
    };
  } catch {
    return null;
  }
}

export function loadPlayerSnapshot(): PlayerSnapshot {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        const data = parsed as PlayerSnapshot;
        const cards = Array.isArray(data.cards)
          ? data.cards.map(parseCard).filter((card): card is Card => card !== null)
          : [];
        const marked = parseMarked(data.marked);
        const lastDrawn =
          typeof data.lastDrawn === 'number' && data.lastDrawn >= 1 && data.lastDrawn <= 75
            ? data.lastDrawn
            : null;
        const stackStart =
          typeof data.stackStart === 'number' && data.stackStart >= 0
            ? Math.min(data.stackStart, Math.max(0, cards.length - 1))
            : 0;
        const cardIds = new Set(cards.map((card) => card.id));
        const acknowledgedWinners = Array.isArray(data.acknowledgedWinners)
          ? data.acknowledgedWinners.filter((id): id is string => typeof id === 'string' && cardIds.has(id))
          : [];
        return {
          version: 1,
          savedAt: typeof data.savedAt === 'number' ? data.savedAt : Date.now(),
          cards,
          marked,
          lastDrawn,
          stackStart,
          acknowledgedWinners,
        };
      }
    }
  } catch {
    /* fall through to legacy */
  }
  return loadLegacySnapshot() ?? emptySnapshot();
}

export function savePlayerSnapshot(snapshot: Omit<PlayerSnapshot, 'version' | 'savedAt'>): void {
  const payload: PlayerSnapshot = {
    version: 1,
    savedAt: Date.now(),
    cards: snapshot.cards,
    marked: snapshot.marked,
    lastDrawn: snapshot.lastDrawn,
    stackStart: snapshot.stackStart,
    acknowledgedWinners: snapshot.acknowledgedWinners,
  };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    localStorage.removeItem(LEGACY_CARDS_KEY);
    localStorage.removeItem(LEGACY_MARKED_KEY);
  } catch {
    /* quota / private mode */
  }
}
