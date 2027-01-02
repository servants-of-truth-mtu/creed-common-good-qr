import { useState } from 'react';

import { getTheme } from './theme';
import { MapCanvas } from './HelpMap';
import type { GeoPoint } from './helpLocations';

interface LocationPickerProps {
  readonly location?: GeoPoint;
  readonly onChange: (location: GeoPoint | undefined) => void;
  readonly oled: boolean;
}

export default function LocationPicker({ location, onChange, oled }: LocationPickerProps) {
  const theme = getTheme(oled);
  const [error, setError] = useState('');

  const findMe = () => {
    if (!navigator.geolocation) {
      setError('GPS не поддерживается этим устройством. Выберите точку на карте вручную.');
      return;
    }
    setError('');
    navigator.geolocation.getCurrentPosition(
      (position) => onChange({ lat: position.coords.latitude, lng: position.coords.longitude }),
      () => setError('Не удалось получить GPS. Выберите приблизительную точку на карте вручную.'),
      { enableHighAccuracy: true, maximumAge: 30000, timeout: 15000 }
    );
  };

  return (
    <div style={{ marginBottom: 10 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'center', marginBottom: 8 }}>
        <strong style={{ fontSize: 14 }}>Точка помощи</strong>
        <button
          type="button"
          onClick={findMe}
          style={{
            padding: '6px 10px',
            background: theme.primary,
            color: theme.primaryText,
            border: 'none',
            borderRadius: 7,
            fontWeight: 600,
            cursor: 'pointer',
          }}
        >
          Найти меня по GPS
        </button>
      </div>
      <p style={{ color: theme.muted, fontSize: 12, margin: '0 0 8px' }}>
        Нажмите на карту, чтобы указать приблизительное место без раскрытия адреса квартиры.
      </p>
      <MapCanvas records={[]} selectedPoint={location} selectable onSelect={onChange} height={230} />
      {location && (
        <button
          type="button"
          onClick={() => onChange(undefined)}
          style={{ marginTop: 6, background: 'transparent', color: theme.danger, border: 0, cursor: 'pointer', padding: 0 }}
        >
          Убрать точку
        </button>
      )}
      {error && <div style={{ color: theme.errorText, fontSize: 12, marginTop: 6 }}>{error}</div>}
    </div>
  );
}
