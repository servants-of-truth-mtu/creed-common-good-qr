import { DobroEconomyEngine, EQUAL_DOBRO_MEASURE } from './nonProfitCovenant';
import type { GeoPoint, HelpCategory } from './helpLocations';
export type { HelpCategory } from './helpLocations';

export interface HelpRequest {
  readonly id: string;
  readonly authorId: string;
  readonly category: HelpCategory;
  readonly title: string;
  readonly description: string;
  readonly location?: GeoPoint;
  readonly cityOrParish?: string;
  readonly status: 'OPEN' | 'IN_PROGRESS' | 'FULFILLED';
  readonly helperId?: string;
  readonly createdAt: string;
}

const STORAGE_KEY = 'mutual_aid_requests_v1';

const CATEGORIES: HelpCategory[] = [
  'FOOD',
  'MEDICINE',
  'TRANSPORT',
  'SHELTER',
  'PRAYER',
  'PRACTICAL_DEED',
  'COUNSEL',
];

const FORBIDDEN_COMMERCIAL_PATTERNS = [
  'переведите на карту',
  'номер карты',
  'криптовалюта',
  'кошелек',
  'продам',
  'куплю',
  'займ',
  'кредит',
];

function loadAll(): HelpRequest[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (r: any) =>
        r &&
        typeof r.id === 'string' &&
        typeof r.authorId === 'string' &&
        (CATEGORIES as string[]).includes(r.category) &&
        typeof r.title === 'string' &&
        typeof r.description === 'string'
    );
  } catch {
    return [];
  }
}

export function saveHelpRequests(requests: readonly HelpRequest[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(requests));
  window.dispatchEvent(new Event('help-data-updated'));
}

function validatePureIntent(title: string, description: string): void {
  const combinedText = `${title} ${description}`.toLowerCase();
  for (const pattern of FORBIDDEN_COMMERCIAL_PATTERNS) {
    if (combinedText.includes(pattern)) {
      throw new Error(
        'В приложении запрещены денежные сборы и коммерция. Помощь оказывается только молитвой, делом или словом.'
      );
    }
  }
}

export class MutualAidService {
  private dobroEngine: DobroEconomyEngine;

  constructor(accessKey: string) {
    this.dobroEngine = new DobroEconomyEngine(accessKey);
  }

  public async createRequest(params: {
    authorId: string;
    category: HelpCategory;
    title: string;
    description: string;
    location?: GeoPoint;
    cityOrParish?: string;
  }): Promise<HelpRequest> {
    validatePureIntent(params.title, params.description);

    const all = loadAll();
    const mine = all.filter(
      (req) =>
        req.authorId === params.authorId &&
        (req.status === 'OPEN' || req.status === 'IN_PROGRESS')
    );
    if (mine.length >= EQUAL_DOBRO_MEASURE) {
      throw new Error(
        'У вас уже есть активная просьба о помощи. Завершите её, чтобы открыть новую (принцип равной меры).'
      );
    }

    const newRequest: HelpRequest = {
      id: `REQ-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      authorId: params.authorId,
      category: params.category,
      title: params.title.trim(),
      description: params.description.trim(),
      location: params.location,
      cityOrParish: params.cityOrParish?.trim() || undefined,
      status: 'OPEN',
      createdAt: new Date().toISOString(),
    };

    saveHelpRequests([newRequest, ...all]);
    return newRequest;
  }

  public async respondToRequest(requestId: string, helperId: string): Promise<HelpRequest> {
    const all = loadAll();
    const request = all.find((r) => r.id === requestId);
    if (!request) throw new Error('Просьба о помощи не найдена.');
    if (request.status !== 'OPEN') {
      throw new Error('На эту просьбу уже откликнулся другой участник или она закрыта.');
    }
    if (request.authorId === helperId) {
      throw new Error('Нельзя откликнуться на собственную просьбу.');
    }

    this.dobroEngine.registerParticipant(helperId);

    const updated: HelpRequest = { ...request, status: 'IN_PROGRESS', helperId };
    saveHelpRequests(all.map((r) => (r.id === requestId ? updated : r)));
    return updated;
  }

  public async confirmHelpFulfilled(
    requestId: string,
    authorId: string
  ): Promise<{ request: HelpRequest; dobroMessage: string; equalShare: number }> {
    const all = loadAll();
    const request = all.find((r) => r.id === requestId);
    if (!request) throw new Error('Просьба не найдена.');
    if (request.authorId !== authorId) {
      throw new Error('Подтвердить выполнение помощи может только тот, кто о ней просил.');
    }
    if (request.status !== 'IN_PROGRESS' || !request.helperId) {
      throw new Error('Невозможно закрыть просьбу: помощь ещё не принята в работу.');
    }

    const result = this.dobroEngine.recordActOfKindness(request.helperId, request.authorId);

    const fulfilled: HelpRequest = { ...request, status: 'FULFILLED' };
    saveHelpRequests(all.map((r) => (r.id === requestId ? fulfilled : r)));
    return {
      request: fulfilled,
      dobroMessage: result.status,
      equalShare: EQUAL_DOBRO_MEASURE,
    };
  }

  public async listOpenRequests(): Promise<readonly HelpRequest[]> {
    return loadAll()
      .filter((r) => r.status !== 'FULFILLED')
      .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  }

  public async listFulfilledByAuthor(authorId: string): Promise<readonly HelpRequest[]> {
    return loadAll().filter((r) => r.authorId === authorId && r.status === 'FULFILLED');
  }
}

export function loadHelpRequests(): readonly HelpRequest[] {
  return loadAll();
}
