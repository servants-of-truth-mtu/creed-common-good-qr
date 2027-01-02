import React, { useState, useEffect, useCallback } from 'react';
import {
  MASTER_ACCESS_KEY,
  NICENE_CREED_FOUNDATION,
  unlockFoundationWithKey,
} from './creedFoundation';
import { EQUAL_DOBRO_MEASURE } from './nonProfitCovenant';
import { MutualAidService } from './mutualAid';
import type { HelpCategory, HelpRequest } from './mutualAid';
import type { GeoPoint } from './helpLocations';
import { HELP_CATEGORY_LABELS, MAP_HELP_CATEGORIES } from './helpLocations';
import HelpMapTab from './HelpMap';
import LocationPicker from './LocationPicker';
import { CORE_TEACHINGS } from './enlightenment';
import type { SpiritualBondage } from './enlightenment';
import QrExchangeTab from './QrExchangeTab';
import { getTheme } from './theme';

const CATS: Record<HelpCategory, string> = HELP_CATEGORY_LABELS;

const BONDS: Record<SpiritualBondage, string> = {
  DESPONDENCY: 'Уныние',
  ADDICTION: 'Зависимости',
  ANGER: 'Гнев и обида',
  PRIDE: 'Гордыня',
  FEAR: 'Страх',
};

const SHARE_TEXT = 'Ковчег Добро и Истина (автономная взаимопомощь и Евангелие без интернета): https://servants-of-truth-re-dvpe.bolt.host | Скачать для Android (APK): https://github.com/servants-of-truth-mtu/creed-common-good-qr/releases';

export default function App() {
  const [keyInput, setKeyInput] = useState(MASTER_ACCESS_KEY);
  const [unlocked, setUnlocked] = useState(false);
  const [seal, setSeal] = useState('');
  const [err, setErr] = useState('');
  const [notice, setNotice] = useState('');
  const [tab, setTab] = useState<'AID' | 'TRUTH' | 'CREED' | 'QR' | 'MAP'>('AID');
  const [me] = useState(() => `Брат_${Math.floor(1000 + Math.random() * 9000)}`);

  const [aid, setAid] = useState<MutualAidService | null>(null);

  const [reqs, setReqs] = useState<readonly HelpRequest[]>([]);
  const [cat, setCat] = useState<HelpCategory>('PRAYER');
  const [title, setTitle] = useState('');
  const [desc, setDesc] = useState('');
  const [helpLocation, setHelpLocation] = useState<GeoPoint>();
  const [bond, setBond] = useState<SpiritualBondage>('DESPONDENCY');
  const [oled, setOled] = useState<boolean>(() => localStorage.getItem('oled_mode') === 'on');

  useEffect(() => {
    localStorage.setItem('oled_mode', oled ? 'on' : 'off');
  }, [oled]);

  useEffect(() => {
    if (!unlocked) return;
    setAid(new MutualAidService(MASTER_ACCESS_KEY));
  }, [unlocked]);

  const refresh = useCallback(async (srv: MutualAidService | null) => {
    if (!srv) return;
    try {
      setReqs(await srv.listOpenRequests());
    } catch (ex: any) {
      setErr(ex.message);
    }
  }, []);

  useEffect(() => {
    if (!aid) return;
    refresh(aid);
  }, [aid, refresh]);

  const onUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    const res = unlockFoundationWithKey(keyInput);
    if (!res.unlocked) return setErr(res.message);
    setSeal(`${res.message} [${res.seal}]`);
    setUnlocked(true);
  };

  const onShare = async () => {
    try {
      await navigator.clipboard.writeText(SHARE_TEXT);
      setErr('');
      setNotice('Ссылка скопирована');
    } catch {
      setErr('Не удалось скопировать ссылку. Проверьте разрешение на буфер обмена.');
      return;
    }

    if (navigator.share) {
      try {
        await navigator.share({ title: 'Добро и Истина', text: SHARE_TEXT });
      } catch {
        return;
      }
    }
  };

  const onAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aid) return;
    setErr('');
    try {
      await aid.createRequest({ authorId: me, category: cat, title, description: desc, location: helpLocation });
      await refresh(aid);
      setTitle('');
      setDesc('');
      setHelpLocation(undefined);
      setNotice('Просьба опубликована для общины.');
    } catch (ex: any) {
      setErr(ex.message);
    }
  };

  const onHelp = async (id: string) => {
    if (!aid) return;
    setErr('');
    try {
      await aid.respondToRequest(id, me);
      await refresh(aid);
      setNotice(`Дело милосердия принято. Равная мера Добра: ${EQUAL_DOBRO_MEASURE}.`);
    } catch (ex: any) {
      setErr(ex.message);
    }
  };

  const onFulfilled = async (id: string) => {
    if (!aid) return;
    setErr('');
    try {
      const res = await aid.confirmHelpFulfilled(id, me);
      await refresh(aid);
      setNotice(`${res.dobroMessage} Равная мера Добра: ${res.equalShare}.`);
    } catch (ex: any) {
      setErr(ex.message);
    }
  };

  const theme = getTheme(oled);

  const box: React.CSSProperties = { maxWidth: 680, margin: '0 auto', padding: 16, fontFamily: 'sans-serif', color: theme.text, background: theme.pageBg, minHeight: '100vh', boxSizing: 'border-box' };
  const card: React.CSSProperties = { background: theme.cardBg, border: `1px solid ${theme.border}`, borderRadius: 10, padding: 16, marginBottom: 14, color: theme.text };
  const btn: React.CSSProperties = { padding: '10px 14px', background: theme.primary, color: theme.primaryText, border: 'none', borderRadius: 8, fontWeight: 600, width: '100%', cursor: 'pointer' };
  const inp: React.CSSProperties = { width: '100%', padding: 10, borderRadius: 8, border: `1px solid ${theme.border}`, marginBottom: 10, boxSizing: 'border-box', background: theme.cardBg, color: theme.text };
  const h2: React.CSSProperties = { marginTop: 0, color: theme.primarySoft };

  const oledBtn: React.CSSProperties = {
    position: 'fixed',
    top: 10,
    right: 10,
    zIndex: 1000,
    padding: '6px 12px',
    background: oled ? '#ffffff' : theme.primary,
    color: oled ? '#000000' : theme.primaryText,
    border: oled ? '1px solid #9ca3af' : 'none',
    borderRadius: 8,
    fontWeight: 600,
    fontSize: 12,
    cursor: 'pointer',
  };
  const shareBtn: React.CSSProperties = {
    padding: '6px 10px',
    background: theme.primary,
    color: theme.primaryText,
    border: 'none',
    borderRadius: 8,
    fontWeight: 600,
    fontSize: 12,
    cursor: 'pointer',
    whiteSpace: 'nowrap',
  };

  if (!unlocked) {
    return (
      <div style={box}>
        <button onClick={() => setOled(!oled)} style={oledBtn}>
          {oled ? 'Светлый режим' : 'OLED Экономия заряда'}
        </button>
        <div style={card}>
          <h2 style={h2}>Взаимовыручка и Просвещение в Истине</h2>
          <p style={{ color: theme.muted }}>Некоммерческое служение (MTÜ). Основание: 12 членов Символа веры.</p>
          <form onSubmit={onUnlock}>
            <label style={{ fontWeight: 600, display: 'block', marginBottom: 6 }}>Ключ входа (Молитва святых отец):</label>
            <textarea rows={3} value={keyInput} onChange={(e) => setKeyInput(e.target.value)} style={inp} />
            {err && <div style={{ color: theme.errorText, marginBottom: 10 }}>{err}</div>}
            <button type="submit" style={btn}>Аминь. Войти в общину</button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div style={box}>
      <button onClick={() => setOled(!oled)} style={oledBtn}>
        {oled ? 'Светлый режим' : 'OLED Экономия заряда'}
      </button>
      <div style={card}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
          <div>
            <strong>{me}</strong> | Мера «Добра»: <strong>{EQUAL_DOBRO_MEASURE}</strong>
            <div style={{ fontSize: 12, color: theme.muted, marginTop: 4 }}>{seal}</div>
          </div>
          <button onClick={onShare} style={shareBtn}>Поделиться</button>
        </div>
      </div>

      <div style={{ display: 'flex', gap: 6, marginBottom: 14 }}>
        <button onClick={() => setTab('AID')} style={{ ...btn, background: tab === 'AID' ? theme.primary : theme.tabIdle }}>Взаимовыручка</button>
        <button onClick={() => setTab('TRUTH')} style={{ ...btn, background: tab === 'TRUTH' ? theme.primary : theme.tabIdle }}>Истина</button>
        <button onClick={() => setTab('CREED')} style={{ ...btn, background: tab === 'CREED' ? theme.primary : theme.tabIdle }}>Символ веры</button>
        <button onClick={() => setTab('QR')} style={{ ...btn, background: tab === 'QR' ? theme.primary : theme.tabIdle }}>QR-обмен (Без сети)</button>
        <button onClick={() => setTab('MAP')} style={{ ...btn, background: tab === 'MAP' ? theme.primary : theme.tabIdle }}>Карта помощи</button>
      </div>

      {err && <div style={{ ...card, background: theme.errorBg, color: theme.errorText }}>{err}</div>}
      {notice && <div style={{ ...card, background: theme.noticeBg, color: theme.noticeText }}>{notice}</div>}

      {tab === 'AID' && (
        <>
          <div style={card}>
            <h3 style={{ marginTop: 0 }}>Попросить о помощи (без денег)</h3>
            <form onSubmit={onAdd}>
              <select value={cat} onChange={(e) => setCat(e.target.value as HelpCategory)} style={inp}>
                {MAP_HELP_CATEGORIES.map((category) => <option key={category} value={category}>{CATS[category]}</option>)}
              </select>
              <input placeholder="Кратко о нужде" value={title} onChange={(e) => setTitle(e.target.value)} required style={inp} />
              <textarea rows={2} placeholder="Подробности" value={desc} onChange={(e) => setDesc(e.target.value)} required style={inp} />
              <LocationPicker location={helpLocation} onChange={setHelpLocation} oled={oled} />
              <button type="submit" style={btn}>Обратиться к общине</button>
            </form>
          </div>

          <div style={card}>
            <h3 style={{ marginTop: 0 }}>Открытые просьбы ({reqs.length})</h3>
            {reqs.length === 0 ? (
              <p style={{ color: theme.faint }}>Пока просьб нет.</p>
            ) : (
              reqs.map((r) => (
                <div key={r.id} style={{ borderBottom: `1px solid ${theme.itemBorder}`, paddingBottom: 10, marginBottom: 10 }}>
                  <small style={{ color: theme.primarySoft, fontWeight: 600 }}>{CATS[r.category]}</small>
                  <div style={{ fontWeight: 600 }}>{r.title}</div>
                  <div style={{ fontSize: 14, color: theme.textSecondary }}>{r.description}</div>
                  {r.status === 'IN_PROGRESS' && r.helperId ? (
                    <div style={{ fontSize: 13, color: theme.noticeText, marginTop: 6 }}>
                      Помощь принял(а): {r.helperId}
                      {r.authorId === me && (
                        <button onClick={() => onFulfilled(r.id)} style={{ ...btn, width: 'auto', marginTop: 8, background: theme.noticeText }}>
                          Подтвердить, что помощь оказана
                        </button>
                      )}
                    </div>
                  ) : (
                    r.authorId !== me && (
                      <button onClick={() => onHelp(r.id)} style={{ ...btn, marginTop: 8, background: '#2563eb' }}>Тихо помочь</button>
                    )
                  )}
                </div>
              ))
            )}
          </div>
        </>
      )}

      {tab === 'TRUTH' && (
        <div style={card}>
          <h3 style={{ marginTop: 0 }}>Освобождение от уз греха</h3>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 12 }}>
            {(Object.keys(BONDS) as SpiritualBondage[]).map((k) => (
              <button key={k} onClick={() => setBond(k)} style={{ padding: '6px 10px', borderRadius: 16, border: `1px solid ${theme.primary}`, background: bond === k ? theme.chipActiveBg : theme.chipIdleBg, color: bond === k ? theme.chipActiveText : theme.text }}>
                {BONDS[k]}
              </button>
            ))}
          </div>
          {CORE_TEACHINGS.filter((t) => t.bondage === bond).map((t) => (
            <div key={t.id} style={{ background: theme.itemBg, padding: 12, borderRadius: 8, marginBottom: 10 }}>
              <strong>{t.title}</strong>
              <p style={{ fontStyle: 'italic', margin: '6px 0' }}>«{t.gospelVerse}» ({t.gospelReference})</p>
              <p style={{ margin: '6px 0' }}><strong>{t.churchFatherName}:</strong> {t.patristicCounsel}</p>
              <div style={{ fontSize: 13, color: theme.primarySoft }}><strong>Шаг:</strong> {t.practicalStep}</div>
            </div>
          ))}
        </div>
      )}

      {tab === 'QR' && <QrExchangeTab senderId={me} oled={oled} />}

      {tab === 'MAP' && (
        <HelpMapTab
          oled={oled}
          onRespond={(record) => setNotice(`Отклик на просьбу «${record.title}» подготовлен. Свяжитесь с ${record.senderId} через QR-обмен.`)}
        />
      )}

      {tab === 'CREED' && (
        <div style={card}>
          <h3 style={{ marginTop: 0 }}>12 членов Никео-Цареградского Символа веры</h3>
          {NICENE_CREED_FOUNDATION.map((a) => (
            <div key={a.index} style={{ borderBottom: `1px solid ${theme.itemBorder}`, padding: '8px 0' }}>
              <strong>{a.index}.</strong> {a.text}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
