import type { Card, WinMode } from '../types/bingo';

const MODE_TOKEN: Record<WinMode, 'q' | 'f'> = {
  quina: 'q',
  full: 'f',
};

function winModeFromToken(token: string): WinMode {
  if (token === 'f') return 'full';
  if (token === 'q') return 'quina';
  throw new Error('QR Code inválido.');
}

export function encodeCardPayload(card: Card): string {
  const body = card.numbers
    .flat()
    .map((n) => String(n).padStart(2, '0'))
    .join('');
  return `${card.id}.${MODE_TOKEN[card.winMode]}.${body}`;
}

export function decodeCardPayload(payload: string): Card {
  const decoded = decodeURIComponent(payload);
  const parts = decoded.split('.');
  let id: string | undefined;
  let body: string | undefined;
  let winMode: WinMode = 'quina';
  if (parts.length === 3) {
    const [rawId, token, rawBody] = parts;
    id = rawId;
    body = rawBody;
    winMode = winModeFromToken(token ?? '');
  } else if (parts.length === 2) {
    [id, body] = parts;
  } else {
    throw new Error('QR Code inválido.');
  }
  if (!id || !body || body.length !== 50 || !/^\d{50}$/.test(body)) {
    throw new Error('QR Code inválido.');
  }
  const values = Array.from({ length: 25 }, (_, i) =>
    Number(body.slice(i * 2, i * 2 + 2)),
  );
  if (values.some((n) => n < 1 || n > 75)) {
    throw new Error('QR Code com números inválidos.');
  }
  const numbers = [0, 1, 2, 3, 4].map((r) => values.slice(r * 5, r * 5 + 5));
  return { id, numbers, status: 'available', winMode };
}

export function cardQrUrl(card: Card): string {
  const payload = encodeCardPayload(card);
  const base = `${window.location.origin}${window.location.pathname}`;
  return `${base}#/jogador/${payload}`;
}

/** Extrai o payload da cartela a partir do texto lido no QR (URL ou payload puro). */
export function payloadFromQrText(raw: string): string {
  const text = raw.trim();
  const fromHash = text.match(/#\/jogador\/([^/?#]+)/);
  if (fromHash?.[1]) return decodeURIComponent(fromHash[1]);
  const fromPath = text.match(/\/jogador\/([^/?#]+)/);
  if (fromPath?.[1]) return decodeURIComponent(fromPath[1]);
  decodeCardPayload(text);
  return text;
}
