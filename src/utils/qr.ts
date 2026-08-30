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

function numbersBody(card: Card): string {
  return card.numbers
    .flat()
    .map((n) => String(n).padStart(2, '0'))
    .join('');
}

/** Payload interno: ID.modo.números — o ID é o código da cartela. */
export function encodeCardPayload(card: Card): string {
  return `${card.id}.${MODE_TOKEN[card.winMode]}.${numbersBody(card)}`;
}

export function decodeCardPayload(payload: string): Card {
  const decoded = decodeURIComponent(payload);
  const slashParts = decoded.split('/');
  let dotted = decoded;
  if (slashParts.length === 3) {
    dotted = `${slashParts[0]}.${slashParts[1]}.${slashParts[2]}`;
  }
  const parts = dotted.split('.');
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
  const mode = MODE_TOKEN[card.winMode];
  const body = numbersBody(card);
  const base = `${window.location.origin}${window.location.pathname}`;
  return `${base}#/jogador/${encodeURIComponent(card.id)}/${mode}/${body}`;
}

/** Extrai o payload da cartela a partir do texto lido no QR (URL ou payload puro). */
export function payloadFromQrText(raw: string): string {
  const text = raw.trim();
  const slash = text.match(/#\/jogador\/([^/?#]+)\/([qf])\/(\d{50})/i);
  if (slash?.[1] && slash[2] && slash[3]) {
    return `${decodeURIComponent(slash[1])}.${slash[2].toLowerCase()}.${slash[3]}`;
  }
  const fromHash = text.match(/#\/jogador\/([^/?#]+)/);
  if (fromHash?.[1]) return decodeURIComponent(fromHash[1]);
  const fromPath = text.match(/\/jogador\/([^/?#]+(?:\/[^/?#]+)*)/);
  if (fromPath?.[1]) return decodeURIComponent(fromPath[1]);
  decodeCardPayload(text);
  return text.includes('/') ? text.replaceAll('/', '.') : text;
}
