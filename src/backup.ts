import { MASTER_ACCESS_KEY, computeFoundationSeal } from './creedFoundation';
import { loadInbox, saveToInbox } from './qrExchange';
import type { QrInboxEntry } from './qrExchange';

export interface HelpRequestRecord {
  readonly id: string;
  readonly authorId: string;
  readonly category: string;
  readonly title: string;
  readonly description: string;
  readonly status: string;
  readonly createdAt: string;
}

const REQUESTS_KEY = 'mutual_aid_requests_v1';

function loadRequests(): readonly HelpRequestRecord[] {
  try {
    const raw = localStorage.getItem(REQUESTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveRequests(requests: readonly HelpRequestRecord[]): void {
  localStorage.setItem(REQUESTS_KEY, JSON.stringify(requests));
}

export interface BackupFile {
  readonly app: 'creed-common-good-mtu';
  readonly kind: 'BACKUP_V1';
  readonly exportedAt: string;
  readonly helpRequests: readonly HelpRequestRecord[];
  readonly qrInbox: readonly QrInboxEntry[];
}

export function buildBackupFile(): { backup: BackupFile; json: string } {
  const backup: BackupFile = {
    app: 'creed-common-good-mtu',
    kind: 'BACKUP_V1',
    exportedAt: new Date().toISOString(),
    helpRequests: loadRequests(),
    qrInbox: loadInbox(),
  };
  return { backup, json: JSON.stringify(backup, null, 2) };
}

export function downloadBackupFile(): void {
  const { backup, json } = buildBackupFile();
  const stamp = backup.exportedAt.slice(0, 10);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `creed-common-good-backup-${stamp}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export type RestoreResult =
  | { ok: true; requests: number; inbox: number; duplicates: number }
  | { ok: false; error: string };

export function restoreBackupFile(raw: string): RestoreResult {
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return { ok: false, error: 'Файл не распознан: это не корректный файл копии приложения.' };
  }

  if (!data || typeof data !== 'object') {
    return { ok: false, error: 'Файл копии повреждён: неверная структура.' };
  }

  const p = data as Record<string, unknown>;
  if (p.app !== 'creed-common-good-mtu' || p.kind !== 'BACKUP_V1') {
    return { ok: false, error: 'Это не файл копии приложения Взаимовыручка.' };
  }
  if (!Array.isArray(p.helpRequests) || !Array.isArray(p.qrInbox)) {
    return { ok: false, error: 'В файле копии нет записей просьб или принятых QR-сообщений.' };
  }

  const inboxRaw = p.qrInbox as QrInboxEntry[];
  for (const entry of inboxRaw) {
    if (!entry || !entry.payload || typeof entry.payload.seal !== 'string') continue;
    const payload = entry.payload;
    const resealed = computeFoundationSeal(
      `${MASTER_ACCESS_KEY}|${payload.type}|${payload.senderId}|${payload.text?.title ?? ''}|${payload.text?.description ?? ''}`
    );
    if (payload.seal !== resealed) {
      return {
        ok: false,
        error: 'Печать Никео-Цареградского Символа веры в файле не совпала. Импорт отменён, записи не сохранены.',
      };
    }
  }

  let restoredRequests = 0;
  const existingRequests = [...loadRequests()];
  const knownRequestIds = new Set(existingRequests.map((r) => r.id));
  for (const req of p.helpRequests as HelpRequestRecord[]) {
    if (
      req &&
      typeof req.id === 'string' &&
      typeof req.authorId === 'string' &&
      typeof req.title === 'string' &&
      typeof req.description === 'string' &&
      !knownRequestIds.has(req.id)
    ) {
      existingRequests.push(req);
      knownRequestIds.add(req.id);
      restoredRequests++;
    }
  }
  saveRequests(existingRequests);

  let restoredInbox = 0;
  let duplicates = 0;
  for (const entry of inboxRaw) {
    if (!entry || !entry.payload || typeof entry.payload.seal !== 'string') continue;
    const { added } = saveToInbox(entry.payload);
    if (added) {
      restoredInbox++;
    } else {
      duplicates++;
    }
  }

  return { ok: true, requests: restoredRequests, inbox: restoredInbox, duplicates };
}
