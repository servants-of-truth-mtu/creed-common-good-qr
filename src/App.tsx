import React, { useState, useEffect, useCallback } from 'react';
import {
  MASTER_ACCESS_KEY,
  NICENE_CREED_FOUNDATION,
  unlockFoundationWithKey,
} from './creedFoundation';
import { EQUAL_DOBRO_MEASURE } from './nonProfitCovenant';
import { MutualAidService } from './mutualAid';
import type { HelpCategory, HelpRequest } from './mutualAid';
import { CORE_TEACHINGS } from './enlightenment';
import type { SpiritualBondage } from './enlightenment';
import QrExchangeTab from './QrExchangeTab';

const CATS: Record<HelpCategory, string> = {
  PRAYER: 'Молитвенная помощь',
  PRACTICAL_DEED: 'Помощь делом',
  COUNSEL: 'Духовное утешение',
};

const BONDS: Record<SpiritualBondage, string> = {
  DESPONDENCY: 'Уныние',
  ADDICTION: 'Зависимости',
  ANGER: 'Гнев и обида',
  PRIDE: 'Гордыня',
  FEAR: 'Страх',
};

export default function App() {
  const [keyInput, setKeyInput] = useState(MASTER_ACCESS_KEY);
  const [unlocked, setUnlocked] = useState(false);
  const [seal, setSeal] = useState('');
  const [err, setErr] = useState('');
  const [notice, setNotice] = useState('');
  const [tab, setTab] = useState<'AID' | 'TRUTH' | 'CREED' | 'QR'>('AID');
  const [me] = useState(() => `Брат_${Math.floor(1000 + Math.random() * 9000)}`);

  const [aid, setAid] = useState<MutualAidService | null>(null);

  const [reqs, setReqs] = useState<readonly HelpRequest[]>([]);
  const [cat, setCat] = useState<HelpCategory>('PRAYER');
  const [title, setTitle] = useState('');
  const [desc, setDesc] = useState('');
  const [bond, setBond] = useState<SpiritualBondage>('DESPONDENCY');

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

  const onAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aid) return;
    setErr('');
    try {
      await aid.createRequest({ authorId: me, category: cat, title, description: desc });
      await refresh(aid);
      setTitle('');
      setDesc('');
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

  const box: React.CSSProperties = { maxWidth: 680, margin: '0 auto', padding: 16, fontFamily: 'sans-serif', color: '#111' };
  const card: React.CSSProperties = { background: '#fff', border: '1px solid #ddd', borderRadius: 10, padding: 16, marginBottom: 14 };
  const btn: React.CSSProperties = { padding: '10px 14px', background: '#1e3a8a', color: '#fff', border: 'none', borderRadius: 8, fontWeight: 600, width: '100%' };
  const inp: React.CSSProperties = { width: '100%', padding: 10, borderRadius: 8, border: '1px solid #ccc', marginBottom: 10, boxSizing: 'border-box' };
  const h2: React.CSSProperties = { marginTop: 0, color: '#1e3a8a' };

  if (!unlocked) {
    return (
      <div style={box}>
        <div style={card}>
          <h2 style={h2}>Взаимовыручка и Просвещение в Истине</h2>
          <p style={{ color: '#555' }}>Некоммерческое служение (MTÜ). Основание: 12 членов Символа веры.</p>
          <form onSubmit={onUnlock}>
            <label style={{ fontWeight: 600, display: 'block', marginBottom: 6 }}>Ключ входа (Молитва святых отец):</label>
            <textarea rows={3} value={keyInput} onChange={(e) => setKeyInput(e.target.value)} style={inp} />
            {err && <div style={{ color: '#b91c1c', marginBottom: 10 }}>{err}</div>}
            <button type="submit" style={btn}>Аминь. Войти в общину</button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div style={box}>
      <div style={card}>
        <strong>{me}</strong> | Мера «Добра»: <strong>{EQUAL_DOBRO_MEASURE}</strong>
        <div style={{ fontSize: 12, color: '#555', marginTop: 4 }}>{seal}</div>
      </div>

      <div style={{ display: 'flex', gap: 6, marginBottom: 14 }}>
        <button onClick={() => setTab('AID')} style={{ ...btn, background: tab === 'AID' ? '#1e3a8a' : '#64748b' }}>Взаимовыручка</button>
        <button onClick={() => setTab('TRUTH')} style={{ ...btn, background: tab === 'TRUTH' ? '#1e3a8a' : '#64748b' }}>Истина</button>
        <button onClick={() => setTab('CREED')} style={{ ...btn, background: tab === 'CREED' ? '#1e3a8a' : '#64748b' }}>Символ веры</button>
        <button onClick={() => setTab('QR')} style={{ ...btn, background: tab === 'QR' ? '#1e3a8a' : '#64748b' }}>QR-обмен (Без сети)</button>
      </div>

      {err && <div style={{ ...card, background: '#fef2f2', color: '#991b1b' }}>{err}</div>}
      {notice && <div style={{ ...card, background: '#ecfdf5', color: '#065f46' }}>{notice}</div>}

      {tab === 'AID' && (
        <>
          <div style={card}>
            <h3 style={{ marginTop: 0 }}>Попросить о помощи (без денег)</h3>
            <form onSubmit={onAdd}>
              <select value={cat} onChange={(e) => setCat(e.target.value as HelpCategory)} style={inp}>
                {Object.entries(CATS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
              <input placeholder="Кратко о нужде" value={title} onChange={(e) => setTitle(e.target.value)} required style={inp} />
              <textarea rows={2} placeholder="Подробности" value={desc} onChange={(e) => setDesc(e.target.value)} required style={inp} />
              <button type="submit" style={btn}>Обратиться к общине</button>
            </form>
          </div>

          <div style={card}>
            <h3 style={{ marginTop: 0 }}>Открытые просьбы ({reqs.length})</h3>
            {reqs.length === 0 ? (
              <p style={{ color: '#666' }}>Пока просьб нет.</p>
            ) : (
              reqs.map((r) => (
                <div key={r.id} style={{ borderBottom: '1px solid #eee', paddingBottom: 10, marginBottom: 10 }}>
                  <small style={{ color: '#1e3a8a', fontWeight: 600 }}>{CATS[r.category]}</small>
                  <div style={{ fontWeight: 600 }}>{r.title}</div>
                  <div style={{ fontSize: 14, color: '#333' }}>{r.description}</div>
                  {r.status === 'IN_PROGRESS' && r.helperId ? (
                    <div style={{ fontSize: 13, color: '#065f46', marginTop: 6 }}>
                      Помощь принял(а): {r.helperId}
                      {r.authorId === me && (
                        <button onClick={() => onFulfilled(r.id)} style={{ ...btn, width: 'auto', marginTop: 8, background: '#065f46' }}>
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
              <button key={k} onClick={() => setBond(k)} style={{ padding: '6px 10px', borderRadius: 16, border: '1px solid #1e3a8a', background: bond === k ? '#dbeafe' : '#fff' }}>
                {BONDS[k]}
              </button>
            ))}
          </div>
          {CORE_TEACHINGS.filter((t) => t.bondage === bond).map((t) => (
            <div key={t.id} style={{ background: '#f8fafc', padding: 12, borderRadius: 8, marginBottom: 10 }}>
              <strong>{t.title}</strong>
              <p style={{ fontStyle: 'italic', margin: '6px 0' }}>«{t.gospelVerse}» ({t.gospelReference})</p>
              <p style={{ margin: '6px 0' }}><strong>{t.churchFatherName}:</strong> {t.patristicCounsel}</p>
              <div style={{ fontSize: 13, color: '#1e3a8a' }}><strong>Шаг:</strong> {t.practicalStep}</div>
            </div>
          ))}
        </div>
      )}

      {tab === 'QR' && <QrExchangeTab senderId={me} />}

      {tab === 'CREED' && (
        <div style={card}>
          <h3 style={{ marginTop: 0 }}>12 членов Никео-Цареградского Символа веры</h3>
          {NICENE_CREED_FOUNDATION.map((a) => (
            <div key={a.index} style={{ borderBottom: '1px solid #eee', padding: '8px 0' }}>
              <strong>{a.index}.</strong> {a.text}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
