import { MASTER_ACCESS_KEY, computeFoundationSeal } from './creedFoundation';
import type { GeoPoint, HelpCategory } from './helpLocations';
import { isGeoPoint } from './helpLocations';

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
  readonly category: HelpCategory;
  readonly senderId: string;
  readonly text: QrText;
  readonly location?: GeoPoint;
  readonly createdAt: string;
  readonly seal: string;
}

export interface QrInboxEntry {
  readonly payload: QrPayload;
  readonly receivedAt: string;
}

const INBOX_KEY = 'qr_exchange_inbox_v1';

function isCategoryValue(value: unknown): value is HelpCategory {
  return (
    value === 'FOOD' ||
    value === 'MEDICINE' ||
    value === 'TRANSPORT' ||
    value === 'SHELTER' ||
    value === 'PRAYER' ||
    value === 'PRACTICAL_DEED' ||
    value === 'COUNSEL'
  );
}

function sealSource(
  type: QrPayloadType,
  senderId: string,
  title: string,
  description: string,
  category: HelpCategory,
  location?: GeoPoint
): string {
  return `${MASTER_ACCESS_KEY}|${type}|${senderId}|${title}|${description}|${category}|${location?.lat ?? ''}|${location?.lng ?? ''}`;
}

function legacySealSource(
  type: QrPayloadType,
  senderId: string,
  title: string,
  description: string
): string {
  return `${MASTER_ACCESS_KEY}|${type}|${senderId}|${title}|${description}`;
}

export function buildQrPayload(
  type: QrPayloadType,
  senderId: string,
  title: string,
  description: string,
  category: HelpCategory = 'PRAYER',
  location?: GeoPoint
): QrPayload {
  const cleanSenderId = senderId.trim();
  const cleanTitle = title.trim();
  const cleanDescription = description.trim();
  return {
    app: 'creed-common-good-mtu',
    v: 1,
    type,
    category,
    senderId: cleanSenderId,
    text: { title: cleanTitle, description: cleanDescription },
    location,
    createdAt: new Date().toISOString(),
    seal: computeFoundationSeal(
      sealSource(type, cleanSenderId, cleanTitle, cleanDescription, category, location)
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
  const isCategory = isCategoryValue(p.category);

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

  if (p.location !== undefined && !isGeoPoint(p.location)) {
    return { ok: false, error: 'Координаты в шифр-коде повреждены.' };
  }

  const payloadType = p.type as QrPayloadType;
  const category: HelpCategory = isCategory ? (p.category as HelpCategory) : 'PRAYER';
  const location = p.location as GeoPoint | undefined;
  const expected = computeFoundationSeal(
    sealSource(
      payloadType,
      p.senderId.trim(),
      text.title.trim(),
      text.description.trim(),
      category,
      location
    )
  );
  const legacyExpected = computeFoundationSeal(
    legacySealSource(payloadType, p.senderId.trim(), text.title.trim(), text.description.trim())
  );
  const isLegacy = category === 'PRAYER' && location === undefined;

  if (p.seal !== expected && (!isLegacy || p.seal !== legacyExpected)) {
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
      category,
      senderId: p.senderId.trim(),
      text: { title: text.title.trim(), description: text.description.trim() },
      location,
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
    return parsed
      .filter(
        (e: any) => e && typeof e.receivedAt === 'string' && e.payload && typeof e.payload.seal === 'string'
      )
      .map((entry: any): QrInboxEntry => ({
        ...entry,
        payload: {
          ...entry.payload,
          category: isCategoryValue(entry.payload.category) ? entry.payload.category : 'PRAYER',
        },
      }));
  } catch {
    return [];
  }
}

export function saveToInbox(payload: QrPayload): { entries: readonly QrInboxEntry[]; added: boolean } {
  const existing = loadInbox();
  const isDuplicate = existing.some(
    (e) =>
      e.payload.senderId === payload.senderId &&
      e.payload.text.title === payload.text.title &&
      e.payload.text.description === payload.text.description
  );
  if (isDuplicate) {
    return { entries: existing, added: false };
  }
  const entry: QrInboxEntry = { payload, receivedAt: new Date().toISOString() };
  const next = [entry, ...existing];
  localStorage.setItem(INBOX_KEY, JSON.stringify(next));
  window.dispatchEvent(new Event('help-data-updated'));
  return { entries: next, added: true };
}

export function clearInbox(): readonly QrInboxEntry[] {
  localStorage.removeItem(INBOX_KEY);
  window.dispatchEvent(new Event('help-data-updated'));
  return [];
}
