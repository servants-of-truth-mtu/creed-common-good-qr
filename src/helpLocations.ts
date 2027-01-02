export type HelpCategory =
  | 'FOOD'
  | 'MEDICINE'
  | 'TRANSPORT'
  | 'SHELTER'
  | 'PRAYER'
  | 'PRACTICAL_DEED'
  | 'COUNSEL';

export const HELP_CATEGORY_LABELS: Record<HelpCategory, string> = {
  FOOD: 'Продукты',
  MEDICINE: 'Лекарства',
  TRANSPORT: 'Транспорт',
  SHELTER: 'Кров',
  PRAYER: 'Молитвенная помощь',
  PRACTICAL_DEED: 'Помощь делом',
  COUNSEL: 'Духовное утешение',
};

export const MAP_HELP_CATEGORIES: readonly HelpCategory[] = [
  'FOOD',
  'MEDICINE',
  'TRANSPORT',
  'SHELTER',
  'PRAYER',
];

export interface GeoPoint {
  readonly lat: number;
  readonly lng: number;
}

export interface MapHelpRecord {
  readonly id: string;
  readonly senderId: string;
  readonly category: HelpCategory;
  readonly title: string;
  readonly description: string;
  readonly location: GeoPoint;
  readonly createdAt: string;
  readonly source: 'LOCAL' | 'QR';
}

export const DEFAULT_MAP_CENTER: GeoPoint = { lat: 59.437, lng: 24.7536 };

export const CATEGORY_COLORS: Record<HelpCategory, string> = {
  FOOD: '#16a34a',
  MEDICINE: '#dc2626',
  TRANSPORT: '#2563eb',
  SHELTER: '#d97706',
  PRAYER: '#0f766e',
  PRACTICAL_DEED: '#475569',
  COUNSEL: '#64748b',
};

export function isGeoPoint(value: unknown): value is GeoPoint {
  if (!value || typeof value !== 'object') return false;
  const point = value as Record<string, unknown>;
  return (
    typeof point.lat === 'number' &&
    Number.isFinite(point.lat) &&
    point.lat >= -90 &&
    point.lat <= 90 &&
    typeof point.lng === 'number' &&
    Number.isFinite(point.lng) &&
    point.lng >= -180 &&
    point.lng <= 180
  );
}

export function distanceInMeters(from: GeoPoint, to: GeoPoint): number {
  const earthRadius = 6371000;
  const lat1 = (from.lat * Math.PI) / 180;
  const lat2 = (to.lat * Math.PI) / 180;
  const deltaLat = ((to.lat - from.lat) * Math.PI) / 180;
  const deltaLng = ((to.lng - from.lng) * Math.PI) / 180;
  const a =
    Math.sin(deltaLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(deltaLng / 2) ** 2;
  return earthRadius * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function formatDistance(meters: number): string {
  return meters < 1000 ? `${Math.round(meters)} м` : `${(meters / 1000).toFixed(1)} км`;
}
