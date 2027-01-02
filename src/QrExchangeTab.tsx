import { useEffect, useRef, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Html5Qrcode } from 'html5-qrcode';

import {
  QR_TYPE_LABELS,
  buildQrPayload,
  clearInbox,
  loadInbox,
  saveToInbox,
  verifyQrCipher,
} from './qrExchange';
import type { QrInboxEntry, QrPayloadType } from './qrExchange';
import { getTheme } from './theme';
import { HELP_CATEGORY_LABELS, MAP_HELP_CATEGORIES } from './helpLocations';
import type { GeoPoint, HelpCategory } from './helpLocations';
import LocationPicker from './LocationPicker';
import { playScanChime } from './sound';
import {
  downloadBackupFile,
  restoreBackupFile,
} from './backup';

const SCANNER_DIV_ID = 'qr-exchange-scanner-region';

export default function QrExchangeTab({ senderId, oled }: { senderId: string; oled: boolean }) {
  const theme = getTheme(oled);
  const [mode, setMode] = useState<'SHOW' | 'RECEIVE'>('SHOW');

  // «Показать QR-код»
  const [qrType, setQrType] = useState<QrPayloadType>('HELP_REQUEST');
  const [category, setCategory] = useState<HelpCategory>('PRAYER');
  const [location, setLocation] = useState<GeoPoint>();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [qrJson, setQrJson] = useState('');
  const [copied, setCopied] = useState(false);

  // «Принять с другого телефона»
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const [cameraOn, setCameraOn] = useState(false);
  const [pasteInput, setPasteInput] = useState('');
  const [receiveError, setReceiveError] = useState('');
  const [receiveNotice, setReceiveNotice] = useState('');
  const [inbox, setInbox] = useState<readonly QrInboxEntry[]>(() => loadInbox());
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    return () => {
      const scanner = scannerRef.current;
      if (scanner) {
        scanner.clear();
        scannerRef.current = null;
      }
    };
  }, []);

  const onGenerate = (e: React.FormEvent) => {
    e.preventDefault();
    setCopied(false);
    const payload = buildQrPayload(qrType, senderId, title, description, category, location);
    setQrJson(JSON.stringify(payload));
  };

  const onCopy = async () => {
    try {
      await navigator.clipboard.writeText(qrJson);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  const acceptPayload = (raw: string) => {
    const result = verifyQrCipher(raw.trim());
    if (!result.ok) {
      setReceiveError(result.error);
      setReceiveNotice('');
      return;
    }
    playScanChime();
    const { entries, added } = saveToInbox(result.payload);
    setInbox(entries);
    setReceiveError('');
    if (!added) {
      setReceiveNotice(
        `Запись от ${result.payload.senderId} уже есть в списке принятых — повтор не добавлен.`
      );
      return;
    }
    setReceiveNotice(
      result.payload.type === 'HELP_REQUEST'
        ? `Просьба о помощи от ${result.payload.senderId} сохранена в список принятых.`
        : `Передача Добра от ${result.payload.senderId} сохранена в список принятых.`
    );
  };

  const onStartCamera = async () => {
    setReceiveError('');
    setReceiveNotice('');
    try {
      const scanner = new Html5Qrcode(SCANNER_DIV_ID);
      scannerRef.current = scanner;
      await scanner.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 240, height: 240 } },
        (decodedText) => {
          acceptPayload(decodedText);
          void onStopCamera();
        },
        () => {}
      );
      setCameraOn(true);
    } catch {
      setCameraOn(false);
      setReceiveError(
        'Камера недоступна. Разрешите доступ к камере в браузере или воспользуйтесь полем вставки шифр-кода ниже.'
      );
      try {
        await scannerRef.current?.clear();
      } catch {}
      scannerRef.current = null;
    }
  };

  const onStopCamera = async () => {
    const scanner = scannerRef.current;
    if (!scanner) return;
    scannerRef.current = null;
    try {
      await scanner.stop();
      scanner.clear();
    } catch {
      scanner.clear();
    }
    setCameraOn(false);
  };

  const onClearInbox = () => {
    setInbox(clearInbox());
    setReceiveNotice('');
    setReceiveError('');
  };

  const onRestoreFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setReceiveError('');
    setReceiveNotice('');
    const reader = new FileReader();
    reader.onload = () => {
      const result = restoreBackupFile(String(reader.result ?? ''));
      if (!result.ok) {
        setReceiveError(result.error);
        return;
      }
      setInbox(loadInbox());
      playScanChime();
      setReceiveNotice(
        `Копия восстановлена: просьб — ${result.requests}, принятых QR-записей — ${result.inbox}` +
          (result.duplicates > 0 ? `, повторов пропущено — ${result.duplicates}.` : '.')
      );
    };
    reader.onerror = () => {
      setReceiveError('Не удалось прочитать файл с карты памяти или из памяти телефона.');
    };
    reader.readAsText(file);
  };

  const onPasteAccept = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pasteInput.trim()) return;
    acceptPayload(pasteInput);
    setPasteInput('');
  };

  const card: React.CSSProperties = {
    background: theme.cardBg,
    border: `1px solid ${theme.border}`,
    borderRadius: 10,
    padding: 16,
    marginBottom: 14,
    color: theme.text,
  };
  const btn: React.CSSProperties = {
    padding: '10px 14px',
    background: theme.primary,
    color: theme.primaryText,
    border: 'none',
    borderRadius: 8,
    fontWeight: 600,
    width: '100%',
    cursor: 'pointer',
  };
  const inp: React.CSSProperties = {
    width: '100%',
    padding: 10,
    borderRadius: 8,
    border: `1px solid ${theme.border}`,
    marginBottom: 10,
    boxSizing: 'border-box',
    background: theme.cardBg,
    color: theme.text,
  };

  return (
    <>
      <div style={{ display: 'flex', gap: 6, marginBottom: 14 }}>
        <button
          onClick={() => setMode('SHOW')}
          style={{
            ...btn,
            background: mode === 'SHOW' ? theme.primary : theme.tabIdle,
          }}
        >
          Показать QR-код
        </button>
        <button
          onClick={() => setMode('RECEIVE')}
          style={{
            ...btn,
            background: mode === 'RECEIVE' ? theme.primary : theme.tabIdle,
          }}
        >
          Принять с другого телефона
        </button>
      </div>

      {mode === 'SHOW' && (
        <div style={card}>
          <h3 style={{ marginTop: 0 }}>Показать QR-код</h3>
          <form onSubmit={onGenerate}>
            <select
              value={qrType}
              onChange={(e) => setQrType(e.target.value as QrPayloadType)}
              style={inp}
            >
              {(Object.keys(QR_TYPE_LABELS) as QrPayloadType[]).map((t) => (
                <option key={t} value={t}>
                  {QR_TYPE_LABELS[t]}
                </option>
              ))}
            </select>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as HelpCategory)}
              style={inp}
            >
              {MAP_HELP_CATEGORIES.map((item) => (
                <option key={item} value={item}>
                  {HELP_CATEGORY_LABELS[item]}
                </option>
              ))}
            </select>
            <input
              placeholder="Заголовок"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              style={inp}
            />
            <textarea
              rows={2}
              placeholder="Описание"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              required
              style={inp}
            />
            <LocationPicker location={location} onChange={setLocation} oled={oled} />
            <button type="submit" style={btn}>
              Создать QR-код
            </button>
          </form>

          {qrJson && (
            <div style={{ marginTop: 16, textAlign: 'center' }}>
              <QRCodeSVG value={qrJson} size={208} includeMargin />
              <div
                style={{
                  fontSize: 13,
                  color: theme.primarySoft,
                  marginTop: 8,
                  wordBreak: 'break-all',
                }}
              >
                Печать Символа веры: {JSON.parse(qrJson).seal}
              </div>
              <button onClick={onCopy} style={{ ...btn, marginTop: 10 }}>
                {copied ? 'Скопировано' : 'Скопировать шифр-код'}
              </button>
            </div>
          )}
        </div>
      )}

      {mode === 'RECEIVE' && (
        <>
          <div style={card}>
            <h3 style={{ marginTop: 0 }}>Принять с другого телефона</h3>
            <div id={SCANNER_DIV_ID} style={{ width: '100%' }} />
            <button
              onClick={cameraOn ? onStopCamera : onStartCamera}
              style={{
                ...btn,
                background: cameraOn ? theme.danger : theme.primary,
                marginTop: 10,
              }}
            >
              {cameraOn ? 'Остановить камеру' : 'Сканировать камерой'}
            </button>

            <form onSubmit={onPasteAccept} style={{ marginTop: 14 }}>
              <textarea
                rows={3}
                placeholder="Вставьте шифр-код вручную (JSON)…"
                value={pasteInput}
                onChange={(e) => setPasteInput(e.target.value)}
                style={inp}
              />
              <button type="submit" style={btn}>
                Проверить и сохранить
              </button>
            </form>

            {receiveError && (
              <div style={{ color: theme.errorText, marginTop: 10 }}>{receiveError}</div>
            )}
            {receiveNotice && (
              <div style={{ color: theme.noticeText, marginTop: 10 }}>{receiveNotice}</div>
            )}
          </div>

          <div style={card}>
            <h3 style={{ marginTop: 0 }}>Перенос базы без интернета</h3>
            <p style={{ fontSize: 13, color: theme.muted, marginTop: 0 }}>
              Сохраните копию в файл и перенесите её по Bluetooth, через память телефона или карту памяти на другое устройство.
            </p>
            <button onClick={downloadBackupFile} style={btn}>
              Сохранить копию в файл (.json)
            </button>
            <button
              onClick={() => fileInputRef.current?.click()}
              style={{
                ...btn,
                background: theme.tabIdle,
                marginTop: 10,
              }}
            >
              Загрузить из файла
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={onRestoreFile}
              style={{ display: 'none' }}
            />
          </div>

          <div style={card}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0 }}>Принятые ({inbox.length})</h3>
              {inbox.length > 0 && (
                <button
                  onClick={onClearInbox}
                  style={{
                    padding: '6px 10px',
                    background: theme.cardBg,
                    color: theme.danger,
                    border: `1px solid ${theme.danger}`,
                    borderRadius: 8,
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  Очистить список
                </button>
              )}
            </div>
            {inbox.length === 0 ? (
              <p style={{ color: theme.faint }}>Пока ничего не принято.</p>
            ) : (
              inbox.map((entry, i) => (
                <div
                  key={`${entry.payload.seal}-${entry.receivedAt}-${i}`}
                  style={{
                    borderBottom: `1px solid ${theme.itemBorder}`,
                    paddingBottom: 10,
                    marginBottom: 10,
                  }}
                >
                  <small style={{ color: theme.primarySoft, fontWeight: 600 }}>
                    {QR_TYPE_LABELS[entry.payload.type]} · {HELP_CATEGORY_LABELS[entry.payload.category]} · {entry.payload.senderId}
                  </small>
                  <div style={{ fontWeight: 600 }}>{entry.payload.text.title}</div>
                  <div style={{ fontSize: 14, color: theme.textSecondary }}>
                    {entry.payload.text.description}
                  </div>
                  <div style={{ fontSize: 12, color: theme.muted, marginTop: 4 }}>
                    Печать: {entry.payload.seal}
                  </div>
                </div>
              ))
            )}
          </div>
        </>
      )}
    </>
  );
}
