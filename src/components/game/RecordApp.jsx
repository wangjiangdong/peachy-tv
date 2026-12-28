import { useCallback, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  Clock,
  Flame,
  Heart,
  LoaderCircle,
  Mail,
  Send,
  Sparkles,
  X,
} from 'lucide-react';
import CartoonCharacter from './CartoonCharacter';
import { usePersistentState } from '../../hooks/usePersistentState';
import { STORAGE_KEYS } from '../../lib/theme';
import {
  RECORD_EMAIL,
  RECORD_TARGETS,
  buildMailtoLink,
  getRecordTarget,
  sendRecordEmail,
} from '../../lib/records';

const CHARACTERS = [
  {
    id: 'angel',
    name: '天使娘',
    mood: '心情好',
    badge: '好心情',
    icon: Heart,
    hair: 'curly',
    outfit: 'angelGown',
    shoes: 'crystal',
    accessory: 'angel',
    idleExpression: 'happy',
    idleAction: 'float',
    idleLine: '今天有什么开心的小事呀？说给我听，我帮你寄出去～',
    clickExpression: 'love',
    clickAction: 'heart',
    clickLine: '嘿嘿，被摸头啦～把好心情写下来吧！',
    sentLine: '好心情已经寄到邮箱啦，愿快乐一直陪着你～',
  },
  {
    id: 'demon',
    name: '恶魔娘',
    mood: '心情不好',
    badge: '坏心情',
    icon: Flame,
    hair: 'long',
    outfit: 'demonGown',
    shoes: 'boots',
    accessory: 'demon',
    idleExpression: 'angry',
    idleAction: 'idle',
    idleLine: '哼，谁惹你不开心了？尽管向我吐槽，我帮你寄出去！',
    clickExpression: 'surprised',
    clickAction: 'stomp',
    clickLine: '喂喂，别戳我啦！有气就写下来，我替你出气！',
    sentLine: '哼哼，坏心情已经打包寄走啦，现在有没有舒服一点？',
  },
];

function sanitizeRecords(value) {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item) => item && typeof item === 'object' && typeof item.content === 'string')
    .map((item) => ({
      id: typeof item.id === 'string' ? item.id : `${Date.now()}-${Math.random()}`,
      target: item.target === 'demon' ? 'demon' : 'angel',
      content: item.content.slice(0, 600),
      time: typeof item.time === 'string' ? item.time : '',
      via: item.via === 'mailto' ? 'mailto' : 'email',
    }))
    .slice(0, 12);
}

export default function RecordApp({ onBack }) {
  const [history, setHistory] = usePersistentState(STORAGE_KEYS.records, [], sanitizeRecords);
  const [bubbles, setBubbles] = useState(() => ({
    angel: CHARACTERS[0].idleLine,
    demon: CHARACTERS[1].idleLine,
  }));
  const [poses, setPoses] = useState(() => ({
    angel: { expression: 'happy', action: 'float', key: 0 },
    demon: { expression: 'angry', action: 'idle', key: 0 },
  }));
  const [activeId, setActiveId] = useState(null);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const [mailto, setMailto] = useState('');
  const timersRef = useRef({});

  const activeTarget = activeId ? getRecordTarget(activeId) : null;
  const activeMeta = useMemo(
    () => CHARACTERS.find((item) => item.id === activeId) || null,
    [activeId],
  );

  const setPose = useCallback((id, expression, action) => {
    setPoses((prev) => ({
      ...prev,
      [id]: { expression, action, key: prev[id].key + 1 },
    }));
    clearTimeout(timersRef.current[id]);
    timersRef.current[id] = setTimeout(() => {
      const meta = CHARACTERS.find((item) => item.id === id);
      if (!meta) return;
      setPoses((prev) => ({
        ...prev,
        [id]: { expression: meta.idleExpression, action: meta.idleAction, key: prev[id].key + 1 },
      }));
    }, 2600);
  }, []);

  const openSheet = useCallback(
    (id) => {
      const meta = CHARACTERS.find((item) => item.id === id);
      if (!meta) return;
      setBubbles((prev) => ({ ...prev, [id]: meta.clickLine }));
      setPose(id, meta.clickExpression, meta.clickAction);
      setActiveId(id);
      setDraft('');
      setError('');
      setMailto('');
      setSent(false);
      setSending(false);
    },
    [setPose],
  );

  const closeSheet = useCallback(() => {
    if (sending) return;
    setActiveId(null);
    setError('');
    setMailto('');
    setSent(false);
  }, [sending]);

  const handleSend = async (event) => {
    event.preventDefault();
    if (!activeId || sending) return;
    const content = draft.trim();
    if (!content) {
      setError('先写点什么再发送吧～');
      return;
    }
    setSending(true);
    setError('');
    setMailto('');
    const result = await sendRecordEmail({ target: activeId, content });
    setSending(false);
    const meta = CHARACTERS.find((item) => item.id === activeId);
    if (result.ok) {
      const entry = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        target: activeId,
        content,
        time: new Date().toLocaleString('zh-CN', { hour12: false }),
        via: 'email',
      };
      setHistory((prev) => [entry, ...prev].slice(0, 12));
      setSent(true);
      setBubbles((prev) => ({ ...prev, [activeId]: meta?.sentLine || '已经寄出去啦～' }));
      setPose(activeId, meta?.clickExpression || 'happy', meta?.clickAction || 'heart');
    } else {
      setError(result.error || '发送失败，请稍后再试');
      setMailto(buildMailtoLink({ target: activeId, content }));
      setBubbles((prev) => ({
        ...prev,
        [activeId]: '呜…直接发送失败了，可以点下面的按钮用邮箱客户端发出哦',
      }));
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard?.writeText(RECORD_EMAIL);
    } catch {
      // 忽略剪贴板不可用
    }
  };

  return (
    <div className="record-shell">
      <header className="game-topbar">
        <button type="button" className="game-back" onClick={onBack} aria-label="返回入口">
          <ArrowLeft size={18} />
          <span>返回</span>
        </button>
        <div className="game-brand">
          <span className="game-brand__mark" aria-hidden="true">
            <Sparkles size={15} />
          </span>
          <strong>心情信箱</strong>
        </div>
        <span className="record-mail-chip" title={`记录会发送到 ${RECORD_EMAIL}`}>
          <Mail size={14} aria-hidden="true" />
          <span>记录</span>
        </span>
      </header>

      <main className="record-main">
        <section className="record-intro" aria-label="心情信箱说明">
          <p className="record-kicker">PEACHY DIARY</p>
          <h1>今天的心情，交给谁保管？</h1>
          <p>点一下卡通形象，写下想说的话，发送后会寄到 {RECORD_EMAIL}</p>
        </section>

        <div className="record-duo">
          {CHARACTERS.map((meta) => {
            const pose = poses[meta.id];
            const Icon = meta.icon;
            const info = RECORD_TARGETS[meta.id];
            return (
              <section
                key={meta.id}
                className={`record-card record-card--${meta.id}`}
                aria-label={`${meta.name} · ${meta.mood}`}
                data-target={meta.id}
              >
                <div className="record-card__head">
                  <span className="record-card__badge">
                    <Icon size={13} aria-hidden="true" />
                    {meta.badge}
                  </span>
                  <h2>{meta.name}</h2>
                </div>
                <div className="record-card__stage">
                  <div className={`record-bubble ${meta.id === 'demon' ? 'record-bubble--demon' : ''}`}>
                    {bubbles[meta.id]}
                  </div>
                  <CartoonCharacter
                    hair={meta.hair}
                    outfit={meta.outfit}
                    shoes={meta.shoes}
                    accessory={meta.accessory}
                    expression={pose.expression}
                    action={pose.action}
                    actionKey={pose.key}
                    onClick={() => openSheet(meta.id)}
                    ariaLabel={`点击${meta.name}写下${meta.mood}`}
                  />
                </div>
                <p className="record-card__hint">{info.hint}</p>
                <button
                  type="button"
                  className={`record-write-btn record-write-btn--${meta.id}`}
                  onClick={() => openSheet(meta.id)}
                >
                  <Mail size={15} aria-hidden="true" />
                  写一封给{meta.name}
                </button>
              </section>
            );
          })}
        </div>

        {history.length > 0 ? (
          <section className="record-history" aria-label="最近的记录">
            <div className="record-history__head">
              <h2>
                <Clock size={15} aria-hidden="true" /> 最近寄出的心情
              </h2>
              <span>{history.length} 条</span>
            </div>
            <ul>
              {history.map((item) => {
                const meta = CHARACTERS.find((entry) => entry.id === item.target) || CHARACTERS[0];
                return (
                  <li key={item.id} className={`record-history__item record-history__item--${item.target}`}>
                    <div className="record-history__meta">
                      <strong>{meta.name}</strong>
                      <span>{item.time}</span>
                    </div>
                    <p>{item.content}</p>
                    <span className="record-history__tag">已寄往 {RECORD_EMAIL}</span>
                  </li>
                );
              })}
            </ul>
          </section>
        ) : null}
      </main>

      {activeTarget && activeMeta ? (
        <div className="record-overlay" role="presentation" onClick={closeSheet}>
          <div
            className={`record-sheet record-sheet--${activeTarget.id}`}
            role="dialog"
            aria-modal="true"
            aria-labelledby="record-sheet-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="record-sheet__head">
              <div>
                <p className="record-sheet__kicker">{activeMeta.badge}</p>
                <h2 id="record-sheet-title">写给{activeMeta.name}</h2>
              </div>
              <button
                type="button"
                className="record-sheet__close"
                onClick={closeSheet}
                aria-label="关闭输入页"
                disabled={sending}
              >
                <X size={18} />
              </button>
            </div>

            {sent ? (
              <div className="record-sent" role="status" aria-live="polite">
                <span className="record-sent__icon" aria-hidden="true">
                  <Check size={26} strokeWidth={3} />
                </span>
                <h3>已经寄出去啦！</h3>
                <p>
                  {activeTarget.name}把这份{activeTarget.mood}发送到了
                  <strong> {RECORD_EMAIL}</strong>
                </p>
                <button type="button" className="record-primary" onClick={closeSheet}>
                  完成
                </button>
              </div>
            ) : (
              <form className="record-form" onSubmit={handleSend}>
                <p className="record-sheet__hint">{activeTarget.hint}</p>
                <label className="sr-only" htmlFor="record-input">
                  写下想说的话
                </label>
                <textarea
                  id="record-input"
                  className="record-textarea"
                  value={draft}
                  onChange={(event) => setDraft(event.target.value)}
                  placeholder={activeTarget.placeholder}
                  maxLength={600}
                  rows={5}
                  disabled={sending}
                  autoFocus
                />
                <div className="record-form__meta">
                  <span>{draft.trim().length} / 600</span>
                  <span>将发送至 {RECORD_EMAIL}</span>
                </div>
                {error ? (
                  <p className="record-error" role="alert">
                    <AlertCircle size={15} aria-hidden="true" />
                    {error}
                  </p>
                ) : null}
                {mailto ? (
                  <div className="record-fallback">
                    <a className="record-mailto" href={mailto}>
                      <Mail size={15} aria-hidden="true" />
                      用邮箱客户端发送到 {RECORD_EMAIL}
                    </a>
                    <button type="button" className="record-copy" onClick={handleCopy}>
                      复制邮箱地址
                    </button>
                  </div>
                ) : null}
                <div className="record-form__actions">
                  <button type="button" className="record-ghost" onClick={closeSheet} disabled={sending}>
                    取消
                  </button>
                  <button type="submit" className="record-primary" disabled={sending || !draft.trim()}>
                    {sending ? (
                      <>
                        <LoaderCircle size={16} className="spin" aria-hidden="true" /> 发送中…
                      </>
                    ) : (
                      <>
                        <Send size={16} aria-hidden="true" /> 发送
                      </>
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
