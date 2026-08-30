import type { Card } from '../types/bingo';

const CARDS_KEY = 'mybingo.player.cards';
const MARKED_KEY = 'mybingo.player.marked';

function isCard(value: unknown): value is Card {
  if (!value || typeof value !== 'object') return false;
  const card = value as Card;
  return (
    typeof card.id === 'string' &&
    Array.isArray(card.numbers) &&
    card.numbers.length === 5 &&
    card.numbers.every((row) => Array.isArray(row) && row.length === 5)
  );
}

export function loadPlayerCards(): Card[] {
  try {
    const raw = localStorage.getItem(CARDS_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isCard).map((card) => ({
      ...card,
      status: card.status === 'unavailable' ? 'unavailable' as const : 'available' as const,
      winMode: card.winMode === 'full' ? 'full' as const : 'quina' as const,
    }));
  } catch {
    return [];
  }
}

export function savePlayerCards(cards: Card[]): void {
  try {
    localStorage.setItem(CARDS_KEY, JSON.stringify(cards));
  } catch {
    /* quota / private mode */
  }
}

export function loadMarkedNumbers(): number[] {
  try {
    const raw = localStorage.getItem(MARKED_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((n): n is number => typeof n === 'number' && n >= 1 && n <= 75);
  } catch {
    return [];
  }
}

export function saveMarkedNumbers(numbers: number[]): void {
  try {
    localStorage.setItem(MARKED_KEY, JSON.stringify(numbers));
  } catch {
    /* quota / private mode */
  }
}
