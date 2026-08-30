import { LETTERS, type BingoLetter, type Card, type WinMode } from '../types/bingo';

export const COLUMN_RANGES: ReadonlyArray<readonly [number, number]> = [
  [1, 15],
  [16, 30],
  [31, 45],
  [46, 60],
  [61, 75],
];

export function letterFor(n: number): BingoLetter {
  if (n < 1 || n > 75) throw new Error(`Número fora do globo: ${n}`);
  return LETTERS[Math.floor((n - 1) / 15)]!;
}

export function shuffle<T>(items: T[]): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

export function fullGlobo(): number[] {
  return shuffle(Array.from({ length: 75 }, (_, i) => i + 1));
}

function sampleSorted(min: number, max: number, count: number): number[] {
  const pool = Array.from({ length: max - min + 1 }, (_, i) => min + i);
  return shuffle(pool).slice(0, count).sort((a, b) => a - b);
}

function columnKey(values: number[]): string {
  return values.join(',');
}

function cardKey(card: Card): string {
  return card.numbers.flat().join(',');
}

function mainDiagonal(card: Card): number[] {
  return card.numbers.map((row, i) => row[i]!);
}

function antiDiagonal(card: Card): number[] {
  return card.numbers.map((row, i) => row[4 - i]!);
}

function columnsOf(card: Card): number[][] {
  return [0, 1, 2, 3, 4].map((c) => card.numbers.map((row) => row[c]!));
}

function newCardId(existing: Card[]): string {
  const used = new Set(existing.map((c) => c.id));
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  for (let i = 0; i < 200; i++) {
    let id = 'C';
    for (let k = 0; k < 4; k++) {
      id += alphabet[Math.floor(Math.random() * alphabet.length)];
    }
    if (!used.has(id)) return id;
  }
  throw new Error('Falha ao gerar ID de cartela.');
}

interface Registry {
  cards: Set<string>;
  columns: [Set<string>, Set<string>, Set<string>, Set<string>, Set<string>];
  diagonals: Set<string>;
}

function registryFrom(existing: Card[]): Registry {
  const registry: Registry = {
    cards: new Set(),
    columns: [new Set(), new Set(), new Set(), new Set(), new Set()],
    diagonals: new Set(),
  };
  for (const card of existing) {
    registry.cards.add(cardKey(card));
    columnsOf(card).forEach((col, i) => registry.columns[i]!.add(columnKey(col)));
    registry.diagonals.add(columnKey(mainDiagonal(card)));
    registry.diagonals.add(columnKey(antiDiagonal(card)));
  }
  return registry;
}

function rowsFromColumns(columns: number[][]): number[][] {
  return [0, 1, 2, 3, 4].map((r) => columns.map((col) => col[r]!));
}

export function generateUniqueCard(
  existing: Card[],
  winMode: WinMode,
  maxAttempts = 500,
): Card {
  const registry = registryFrom(existing);
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const columns: number[][] = [];
    let failed = false;
    for (let c = 0; c < 5; c++) {
      let picked: number[] | null = null;
      const [min, max] = COLUMN_RANGES[c]!;
      for (let inner = 0; inner < 80; inner++) {
        const candidate = sampleSorted(min, max, 5);
        if (!registry.columns[c]!.has(columnKey(candidate))) {
          picked = candidate;
          break;
        }
      }
      if (!picked) {
        failed = true;
        break;
      }
      columns.push(picked);
    }
    if (failed) continue;
    const card: Card = {
      id: newCardId(existing),
      numbers: rowsFromColumns(columns),
      status: 'available',
      winMode,
    };
    const d1 = columnKey(mainDiagonal(card));
    const d2 = columnKey(antiDiagonal(card));
    if (registry.cards.has(cardKey(card))) continue;
    if (registry.diagonals.has(d1) || registry.diagonals.has(d2)) continue;
    return card;
  }
  throw new Error(
    'Não foi possível gerar uma cartela única com as restrições atuais.',
  );
}

export function lineComplete(values: number[], drawn: ReadonlySet<number>): boolean {
  return values.every((n) => drawn.has(n));
}

export function hasWon(
  card: Card,
  drawn: ReadonlySet<number>,
  winMode: WinMode,
): boolean {
  if (winMode === 'full') {
    return card.numbers.flat().every((n) => drawn.has(n));
  }
  const rows = card.numbers;
  const cols = columnsOf(card);
  const lines = [
    ...rows,
    ...cols,
    mainDiagonal(card),
    antiDiagonal(card),
  ];
  return lines.some((line) => lineComplete(line, drawn));
}

export function findWinners(
  cards: Card[],
  drawn: ReadonlySet<number>,
  winMode: WinMode,
): string[] {
  return cards
    .filter((card) => card.status === 'unavailable' && hasWon(card, drawn, winMode))
    .map((c) => c.id);
}

/** Vitória no aparelho do jogador: usa a condição gravada em cada cartela pela Mesa. */
export function findPlayerWinners(cards: Card[], marked: ReadonlySet<number>): string[] {
  return cards.filter((card) => hasWon(card, marked, card.winMode)).map((card) => card.id);
}
