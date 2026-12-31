import { MASTER_ACCESS_KEY, computeFoundationSeal } from './creedFoundation';

export type QrPayloadType = 'HELP_REQUEST' | 'DOBRO_TRANSFER';

export const QR_TYPE_LABELS: Record<QrPayloadType, string> = {
  HELP_REQUEST: 'Просьба о помощи',
  DOBRO_TRANSFER: 'Передача Добра',
};

export interface QrText {
  readonly title: string;
  readonly description: string;
}

export interface QrPayload {
  readonly app: 'creed-common-good-mtu';
  readonly v: 1;
  readonly type: QrPayloadType;
  readonly senderId: string;
  readonly text: QrText;
  readonly createdAt: string;
  readonly seal: string;
}

export interface QrInboxEntry {
  readonly payload: QrPayload;
  readonly receivedAt: string;
}

const INBOX_KEY = 'qr_exchange_inbox_v1';

export function buildQrPayload(
  type: QrPayloadType,
  senderId: string,
  title: string,
  description: string
): QrPayload {
  const cleanTitle = title.trim();
  const cleanDescription = description.trim();
  return {
    app: 'creed-common-good-mtu',
    v: 1,
    type,
    senderId: senderId.trim(),
    text: { title: cleanTitle, description: cleanDescription },
    createdAt: new Date().toISOString(),
    seal: computeFoundationSeal(
      `${MASTER_ACCESS_KEY}|${type}|${senderId.trim()}|${cleanTitle}|${cleanDescription}`
    ),
  };
}

export type QrVerifyResult =
  | { ok: true; payload: QrPayload }
  | { ok: false; error: string };

export function verifyQrCipher(raw: string): QrVerifyResult {
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return { ok: false, error: 'Шифр-код не распознан: это не корректный QR-обмен приложения.' };
  }

  if (!data || typeof data !== 'object') {
    return { ok: false, error: 'Шифр-код не распознан: неверная структура.' };
  }

  const p = data as Record<string, unknown>;
  const isType = p.type === 'HELP_REQUEST' || p.type === 'DOBRO_TRANSFER';
  const text = p.text as Record<string, unknown> | undefined;

  if (
    !isType ||
    typeof p.senderId !== 'string' ||
    !p.senderId.trim() ||
    !text ||
    typeof text.title !== 'string' ||
    !text.title.trim() ||
    typeof text.description !== 'string' ||
    typeof p.seal !== 'string'
  ) {
    return { ok: false, error: 'В шифр-коде не хватает данных (отправитель или текст).' };
  }

  const payloadType = p.type as QrPayloadType;

  const expected = computeFoundationSeal(
    `${MASTER_ACCESS_KEY}|${payloadType}|${p.senderId.trim()}|${text.title.trim()}|${text.description.trim()}`
  );

  if (p.seal !== expected) {
    return {
      ok: false,
      error: 'Печать Никео-Цареградского Символа веры не совпала. Шифр-код подделан или повреждён.',
    };
  }

  return {
    ok: true,
    payload: {
      app: 'creed-common-good-mtu',
      v: 1,
      type: payloadType,
      senderId: p.senderId.trim(),
      text: { title: text.title.trim(), description: text.description.trim() },
      createdAt: typeof p.createdAt === 'string' ? p.createdAt : new Date().toISOString(),
      seal: p.seal,
    },
  };
}

export function loadInbox(): readonly QrInboxEntry[] {
  try {
    const raw = localStorage.getItem(INBOX_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (e: any) => e && typeof e.receivedAt === 'string' && e.payload && typeof e.payload.seal === 'string'
    );
  } catch {
    return [];
  }
}

export function saveToInbox(payload: QrPayload): { entries: readonly QrInboxEntry[]; added: boolean } {
  const existing = loadInbox();
  const isDuplicate = existing.some(
    (e) => e.payload.senderId === payload.senderId && e.payload.createdAt === payload.createdAt
  );
  if (isDuplicate) {
    return { entries: existing, added: false };
  }
  const entry: QrInboxEntry = { payload, receivedAt: new Date().toISOString() };
  const next = [entry, ...existing];
  localStorage.setItem(INBOX_KEY, JSON.stringify(next));
  return { entries: next, added: true };
}

export function clearInbox(): readonly QrInboxEntry[] {
  localStorage.removeItem(INBOX_KEY);
  return [];
}
