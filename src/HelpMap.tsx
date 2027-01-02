import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';

import {
  CATEGORY_COLORS,
  DEFAULT_MAP_CENTER,
  HELP_CATEGORY_LABELS,
  distanceInMeters,
  formatDistance,
  isGeoPoint,
} from './helpLocations';
import type { GeoPoint, HelpCategory, MapHelpRecord } from './helpLocations';
import { loadInbox } from './qrExchange';
import { loadHelpRequests } from './mutualAid';
import { getTheme } from './theme';

const MAP_TILES = 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';
const MAP_ATTRIBUTION = '&copy; OpenStreetMap contributors';

interface MapCanvasProps {
  readonly records: readonly MapHelpRecord[];
  readonly selectedPoint?: GeoPoint;
  readonly currentPoint?: GeoPoint;
  readonly selectable?: boolean;
  readonly onSelect?: (point: GeoPoint) => void;
  readonly onRespond?: (record: MapHelpRecord) => void;
  readonly height?: number;
}

function createPopup(record: MapHelpRecord, onRespond?: (record: MapHelpRecord) => void): HTMLDivElement {
  const root = document.createElement('div');
  const category = document.createElement('strong');
  category.textContent = HELP_CATEGORY_LABELS[record.category];
  category.style.color = CATEGORY_COLORS[record.category];
  root.appendChild(category);

  const title = document.createElement('div');
  title.textContent = record.title;
  title.style.fontWeight = '600';
  title.style.marginTop = '4px';
  root.appendChild(title);

  const description = document.createElement('div');
  description.textContent = record.description;
  description.style.marginTop = '4px';
  root.appendChild(description);

  const sender = document.createElement('div');
  sender.textContent = `Отправитель: ${record.senderId}`;
  sender.style.marginTop = '6px';
  root.appendChild(sender);

  const time = document.createElement('div');
  time.textContent = `Время: ${new Date(record.createdAt).toLocaleString('ru-RU')}`;
  time.style.fontSize = '12px';
  time.style.color = '#475569';
  time.style.marginTop = '4px';
  root.appendChild(time);

  if (onRespond) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = 'Откликнуться';
    button.style.marginTop = '8px';
    button.style.padding = '6px 10px';
    button.style.border = 'none';
    button.style.borderRadius = '6px';
    button.style.background = CATEGORY_COLORS[record.category];
    button.style.color = '#fff';
    button.style.cursor = 'pointer';
    button.addEventListener('click', () => onRespond(record));
    root.appendChild(button);
  }

  return root;
}

export function MapCanvas({
  records,
  selectedPoint,
  currentPoint,
  selectable = false,
  onSelect,
  onRespond,
  height = 360,
}: MapCanvasProps) {
  const elementRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerRef = useRef<L.LayerGroup | null>(null);
  const onSelectRef = useRef(onSelect);
  const onRespondRef = useRef(onRespond);
  onSelectRef.current = onSelect;
  onRespondRef.current = onRespond;

  useEffect(() => {
    if (!elementRef.current) return;
    const map = L.map(elementRef.current).setView(
      [DEFAULT_MAP_CENTER.lat, DEFAULT_MAP_CENTER.lng],
      11
    );
    L.tileLayer(MAP_TILES, { attribution: MAP_ATTRIBUTION, maxZoom: 19 }).addTo(map);
    const layers = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerRef.current = layers;

    const handleClick = (event: L.LeafletMouseEvent) => {
      if (selectable) onSelectRef.current?.({ lat: event.latlng.lat, lng: event.latlng.lng });
    };
    map.on('click', handleClick);
    const resizeTimer = window.setTimeout(() => map.invalidateSize(), 0);

    return () => {
      window.clearTimeout(resizeTimer);
      map.off('click', handleClick);
      map.remove();
      mapRef.current = null;
      layerRef.current = null;
    };
  }, [selectable]);

  useEffect(() => {
    const map = mapRef.current;
    const layers = layerRef.current;
    if (!map || !layers) return;
    layers.clearLayers();

    for (const record of records) {
      const marker = L.circleMarker([record.location.lat, record.location.lng], {
        radius: 9,
        color: CATEGORY_COLORS[record.category],
        fillColor: CATEGORY_COLORS[record.category],
        fillOpacity: 0.82,
        weight: 2,
      });
      marker.bindPopup(createPopup(record, onRespondRef.current));
      marker.addTo(layers);
    }

    if (selectedPoint) {
      L.circleMarker([selectedPoint.lat, selectedPoint.lng], {
        radius: 8,
        color: '#111827',
        fillColor: '#facc15',
        fillOpacity: 0.95,
        weight: 3,
      })
        .bindTooltip('Выбранная точка')
        .addTo(layers);
      map.setView([selectedPoint.lat, selectedPoint.lng], Math.max(map.getZoom(), 13));
    }

    if (currentPoint) {
      L.circleMarker([currentPoint.lat, currentPoint.lng], {
        radius: 7,
        color: '#0f172a',
        fillColor: '#38bdf8',
        fillOpacity: 0.95,
        weight: 3,
      })
        .bindTooltip('Вы здесь')
        .addTo(layers);
    }
    map.invalidateSize();
  }, [records, selectedPoint, currentPoint]);

  return <div ref={elementRef} style={{ width: '100%', height, borderRadius: 8, overflow: 'hidden' }} />;
}

function readMapRecords(): readonly MapHelpRecord[] {
  const localRecords: MapHelpRecord[] = loadHelpRequests()
    .filter((request) => request.status !== 'FULFILLED' && isGeoPoint(request.location))
    .map((request) => ({
      id: request.id,
      senderId: request.authorId,
      category: request.category,
      title: request.title,
      description: request.description,
      location: request.location as GeoPoint,
      createdAt: request.createdAt,
      source: 'LOCAL',
    }));
  const qrRecords: MapHelpRecord[] = loadInbox()
    .filter((entry) => isGeoPoint(entry.payload.location))
    .map((entry) => ({
      id: `QR-${entry.payload.senderId}-${entry.payload.createdAt}-${entry.payload.text.title}`,
      senderId: entry.payload.senderId,
      category: entry.payload.category,
      title: entry.payload.text.title,
      description: entry.payload.text.description,
      location: entry.payload.location as GeoPoint,
      createdAt: entry.payload.createdAt,
      source: 'QR',
    }));
  return [...localRecords, ...qrRecords];
}

export default function HelpMapTab({ oled, onRespond }: { oled: boolean; onRespond: (record: MapHelpRecord) => void }) {
  const theme = getTheme(oled);
  const [records, setRecords] = useState<readonly MapHelpRecord[]>(() => readMapRecords());
  const [currentPoint, setCurrentPoint] = useState<GeoPoint>();
  const [gpsError, setGpsError] = useState('');

  useEffect(() => {
    const refresh = () => setRecords(readMapRecords());
    window.addEventListener('help-data-updated', refresh);
    return () => window.removeEventListener('help-data-updated', refresh);
  }, []);

  const findMe = () => {
    if (!navigator.geolocation) {
      setGpsError('GPS не поддерживается этим устройством.');
      return;
    }
    setGpsError('');
    navigator.geolocation.getCurrentPosition(
      (position) => setCurrentPoint({ lat: position.coords.latitude, lng: position.coords.longitude }),
      () => setGpsError('Не удалось получить GPS. Список ниже будет работать без него, но без расстояний.'),
      { enableHighAccuracy: true, maximumAge: 30000, timeout: 15000 }
    );
  };

  const sortedRecords = [...records].sort((a, b) => {
    if (!currentPoint) return a.createdAt < b.createdAt ? 1 : -1;
    return distanceInMeters(currentPoint, a.location) - distanceInMeters(currentPoint, b.location);
  });

  return (
    <div style={{
      background: theme.cardBg,
      border: `1px solid ${theme.border}`,
      borderRadius: 10,
      padding: 16,
      color: theme.text,
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 8 }}>
        <div>
          <h3 style={{ margin: 0 }}>Карта помощи</h3>
          <p style={{ color: theme.muted, fontSize: 13, margin: '4px 0 0' }}>Таллин и Эстония · {records.length} меток</p>
        </div>
        <button
          type="button"
          onClick={findMe}
          style={{ padding: '7px 10px', background: theme.primary, color: theme.primaryText, border: 0, borderRadius: 7, fontWeight: 600, cursor: 'pointer' }}
        >
          Найти меня по GPS
        </button>
      </div>
      <MapCanvas records={records} currentPoint={currentPoint} onRespond={onRespond} />
      {gpsError && <div style={{ color: theme.errorText, fontSize: 13, marginTop: 8 }}>{gpsError}</div>}
      <p style={{ color: theme.muted, fontSize: 12, margin: '10px 0 8px' }}>
        Цвета: зелёный — продукты, красный — лекарства, синий — транспорт, янтарный — кров, бирюзовый — молитва.
      </p>
      <div>
        {sortedRecords.length === 0 ? (
          <p style={{ color: theme.faint }}>Пока нет просьб с указанной точкой.</p>
        ) : (
          sortedRecords.map((record) => (
            <div key={`${record.source}-${record.id}`} style={{ borderTop: `1px solid ${theme.itemBorder}`, padding: '10px 0' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                <strong style={{ color: CATEGORY_COLORS[record.category] }}>{HELP_CATEGORY_LABELS[record.category]}</strong>
                <span style={{ color: theme.muted, fontSize: 12 }}>
                  {currentPoint ? formatDistance(distanceInMeters(currentPoint, record.location)) : 'Расстояние: GPS не задан'}
                </span>
              </div>
              <div style={{ fontWeight: 600, marginTop: 3 }}>{record.title}</div>
              <div style={{ fontSize: 13, color: theme.textSecondary }}>{record.description}</div>
              <div style={{ color: theme.muted, fontSize: 12, marginTop: 3 }}>
                {record.senderId} · {new Date(record.createdAt).toLocaleString('ru-RU')}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
