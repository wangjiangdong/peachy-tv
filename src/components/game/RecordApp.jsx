import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  Flame,
  Heart,
  LoaderCircle,
  MessagesSquare,
  RefreshCw,
  Trash2,
  Volume2,
  X,
} from 'lucide-react';
import CartoonCharacter from './CartoonCharacter';
import ZwlLogo from '../ZwlLogo';
import { DIALECTS, getDialect, pickDialectLine } from '../../data/dialects';
import { speakDialectText, stopSpeaking } from '../../lib/speech';
import {
  buildRecordEntry,
  clearRecords,
  deleteRecord,
  downloadRecordsFile,
  listRecords,
  saveRecord,
} from '../../lib/recordDb';

const CHARACTERS = [
  {
    id: 'angel',
    name: '天使娘',
    badge: '暖心安慰',
    tone: '温柔安慰',
    icon: Heart,
    hair: 'curly',
    outfit: 'angelGown',
    shoes: 'crystal',
    accessory: 'angel',
    idleExpression: 'happy',
    idleAction: 'float',
    idleLine: '累了就歇会儿，选个方言，我替你说句暖心话～',
    clickExpression: 'love',
    clickAction: 'heart',
    clickLine: '怎么啦？想听哪里的方言安慰？',
    savedLine: '嘿嘿，这句暖心话已经帮你记下来啦，想翻旧账随时来看～',
    prompt: '软软地安慰你，给你加满元气～',
    placeholder: '写一句想听的方言安慰～',
    cta: '让天使娘安慰我',
    sheetTitle: '找天使娘方言安慰',
    actionLabel: '方言安慰',
  },
  {
    id: 'demon',
    name: '恶魔娘',
    badge: '火力全开',
    tone: '毒舌开骂',
    icon: Flame,
    hair: 'long',
    outfit: 'demonGown',
    shoes: 'boots',
    accessory: 'demon',
    idleExpression: 'angry',
    idleAction: 'idle',
    idleLine: '哼，谁惹你不开心了？报上方言，我替你骂回去！',
    clickExpression: 'surprised',
    clickAction: 'stomp',
    clickLine: '喂喂，别戳我啦！要骂谁？先选方言！',
    savedLine: '哼哼，火力全开的一句已经帮你记下来啦！',
    prompt: '方言火力拉满，专治各种不服～',
    placeholder: '选个方言，让恶魔娘替你痛快开骂～',
    cta: '让恶魔娘开骂',
    sheetTitle: '找恶魔娘方言骂人',
    actionLabel: '方言骂人',
  },
];

export default function RecordApp({ onBack }) {
  const [history, setHistory] = useState([]);
  const [dbState, setDbState] = useState('loading');
  const [bubbles, setBubbles] = useState(() => ({
    angel: CHARACTERS[0].idleLine,
    demon: CHARACTERS[1].idleLine,
  }));
  const [poses, setPoses] = useState(() => ({
    angel: { expression: 'happy', action: 'float', key: 0 },
    demon: { expression: 'angry', action: 'idle', key: 0 },
  }));
  const [activeId, setActiveId] = useState(null);
  const [dialectId, setDialectId] = useState(DIALECTS[0].id);
  const [draft, setDraft] = useState('');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');
  const [speakingId, setSpeakingId] = useState(null);
  const timersRef = useRef({});

  const activeMeta = useMemo(
    () => CHARACTERS.find((item) => item.id === activeId) || null,
    [activeId],
  );
  const activeDialect = useMemo(() => getDialect(dialectId), [dialectId]);
  const dialectIndex = useMemo(() => {
    const index = DIALECTS.findIndex((item) => item.id === dialectId);
    return index >= 0 ? index : 0;
  }, [dialectId]);

  const refreshHistory = useCallback(async () => {
    const records = await listRecords();
    setHistory(records);
    setDbState('ready');
    return records;
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const records = await listRecords();
        if (!cancelled) {
          setHistory(records);
          setDbState('ready');
        }
      } catch {
        if (!cancelled) setDbState('error');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(
    () => () => {
      Object.values(timersRef.current).forEach((timer) => clearTimeout(timer));
      stopSpeaking();
    },
    [],
  );

  const stopSpeech = useCallback(() => {
    stopSpeaking();
    setSpeakingId(null);
  }, []);

  const handleSpeak = useCallback(
    (text, speechDialectId, key) => {
      const content = String(text ?? '').trim();
      if (!content) return;
      if (speakingId === key) {
        stopSpeaking();
        setSpeakingId(null);
        return;
      }
      setSpeakingId(key);
      const started = speakDialectText(content, {
        dialectId: speechDialectId,
        onEnd: () => setSpeakingId((current) => (current === key ? null : current)),
      });
      if (!started) {
        setSpeakingId((current) => (current === key ? null : current));
        setBubbles((prev) => ({
          ...prev,
          angel: '当前设备不支持朗读，换用 Edge / Chrome 浏览器试试～',
        }));
      }
    },
    [speakingId],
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
      stopSpeaking();
      setSpeakingId(null);
      setBubbles((prev) => ({ ...prev, [id]: meta.clickLine }));
      setPose(id, meta.clickExpression, meta.clickAction);
      setActiveId(id);
      setDraft(pickDialectLine({ dialectId, target: id }));
      setError('');
      setSaved(false);
      setSaving(false);
    },
    [dialectId, setPose],
  );

  const closeSheet = useCallback(() => {
    if (saving) return;
    stopSpeaking();
    setSpeakingId(null);
    setActiveId(null);
    setError('');
    setSaved(false);
  }, [saving]);

  const selectDialect = (nextId) => {
    if (!activeId) return;
    stopSpeech();
    setDialectId(nextId);
    setDraft(pickDialectLine({ dialectId: nextId, target: activeId }));
    setError('');
  };

  // 左右小箭头按固定顺序切换方言：右箭头下一个，左箭头上一个，循环列表
  const stepDialect = (step) => {
    if (!activeId) return;
    const nextIndex = (dialectIndex + step + DIALECTS.length) % DIALECTS.length;
    selectDialect(DIALECTS[nextIndex].id);
  };

  const refreshLine = () => {
    if (!activeId) return;
    stopSpeech();
    setDraft(pickDialectLine({ dialectId, target: activeId, previous: draft.trim() }));
    setError('');
  };

  const submitRecord = async () => {
    if (!activeId || saving) return;
    const content = draft.trim();
    if (!content) {
      setError('先写一句再保存吧～');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await saveRecord(buildRecordEntry({ target: activeId, content, dialectId }));
      await refreshHistory();
      setSaved(true);
      const meta = CHARACTERS.find((item) => item.id === activeId);
      setBubbles((prev) => ({ ...prev, [activeId]: meta?.savedLine || '已经帮你记下来啦～' }));
      setPose(activeId, meta?.clickExpression || 'happy', meta?.clickAction || 'heart');
    } catch (err) {
      setError(err?.message || '保存失败，请稍后再试');
    } finally {
      setSaving(false);
    }
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    submitRecord();
  };

  const handleAgain = () => {
    if (!activeId) return;
    stopSpeech();
    setSaved(false);
    setError('');
    setDraft(pickDialectLine({ dialectId, target: activeId }));
  };

  const handleDelete = async (id) => {
    try {
      await deleteRecord(id);
      await refreshHistory();
    } catch {
      setBubbles((prev) => ({ ...prev, angel: '删除没有成功，请稍后再试～' }));
    }
  };

  const handleClear = async () => {
    if (!history.length) return;
    const confirmed =
      typeof window === 'undefined' || typeof window.confirm !== 'function'
        ? true
        : window.confirm('确定清空全部方言记录吗？此操作不能恢复。');
    if (!confirmed) return;
    try {
      await clearRecords();
      await refreshHistory();
    } catch {
      setBubbles((prev) => ({ ...prev, angel: '清空没有成功，请稍后再试～' }));
    }
  };

  const handleExport = () => {
    if (!history.length) return;
    downloadRecordsFile(history, 'json');
    setBubbles((prev) => ({
      ...prev,
      angel: `已把 ${history.length} 条方言记录导出成文件，可以在下载目录查看～`,
    }));
  };

  return (
    <div className="record-shell">
      <header className="game-topbar">
        <button type="button" className="game-back" onClick={onBack} aria-label="返回入口">
          <ArrowLeft size={18} />
          <span>返回</span>
        </button>
        <div className="game-brand">
          <ZwlLogo className="game-brand__logo" decorative />
        </div>
        <span
          className="record-chip"
          title={`${DIALECTS.length} 种方言，点击句子就能朗读`}
        >
          <MessagesSquare size={14} aria-hidden="true" />
          <span>方言 {DIALECTS.length} 种</span>
        </span>
      </header>

      <main className="record-main">
        <section className="record-intro" aria-label="方言安慰与吐槽说明">
          <p className="record-kicker">ZWL · DIALECT</p>
          <h1>今天想听哪句方言？</h1>
          <p>
            选一种方言：让天使娘温柔安慰你，或让恶魔娘替你痛快开骂；点句子就能朗读，写好的句子会帮你记下来，想翻旧账随时来看。
          </p>
        </section>

        <p className="record-disclaimer">
          <MessagesSquare size={13} aria-hidden="true" />
          纯属搞笑吐槽与暖心安慰，不针对具体的人，也别往心里去哦～
        </p>

        <div className="record-duo">
          {CHARACTERS.map((meta) => {
            const pose = poses[meta.id];
            const Icon = meta.icon;
            return (
              <section
                key={meta.id}
                className={`record-card record-card--${meta.id}`}
                aria-label={`${meta.name} · ${meta.badge}`}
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
                    ariaLabel={`点击${meta.name}${meta.actionLabel}`}
                  />
                </div>
                <p className="record-card__hint">{meta.prompt}</p>
                <button
                  type="button"
                  className={`record-write-btn record-write-btn--${meta.id}`}
                  onClick={() => openSheet(meta.id)}
                >
                  <MessagesSquare size={15} aria-hidden="true" />
                  {meta.cta}
                </button>
              </section>
            );
          })}
        </div>

        <section
          className="record-history"
          aria-label="方言记录"
          data-db-state={dbState}
          data-testid="record-db"
        >
          <div className="record-history__head">
            <h2>
              <MessagesSquare size={15} aria-hidden="true" /> 方言记录
            </h2>
            <span>{history.length} 条</span>
          </div>
          <div className="record-db-bar">
            <span className="record-db-bar__name">保存在当前设备 · 可随时导出</span>
            <div className="record-db-bar__actions">
              <button
                type="button"
                className="record-db-action"
                onClick={handleExport}
                disabled={!history.length}
                aria-label="导出记录文件"
              >
                <Download size={13} aria-hidden="true" /> 导出文件
              </button>
              <button
                type="button"
                className="record-db-action record-db-action--danger"
                onClick={handleClear}
                disabled={!history.length}
                aria-label="清空方言记录"
              >
                <Trash2 size={13} aria-hidden="true" /> 清空
              </button>
            </div>
          </div>
          {history.length > 0 ? (
            <ul>
              {history.map((item) => {
                const meta = CHARACTERS.find((entry) => entry.id === item.target) || CHARACTERS[0];
                return (
                  <li
                    key={item.id}
                    className={`record-history__item record-history__item--${item.target}`}
                    data-record-id={item.id}
                    data-dialect={item.dialectId}
                  >
                    <div className="record-history__meta">
                      <span className="record-history__who">
                        <strong>{meta.name}</strong>
                        <em>{item.dialect}</em>
                      </span>
                      <span>{item.time}</span>
                    </div>
                    <button
                      type="button"
                      className={`record-history__speak ${speakingId === item.id ? 'is-speaking' : ''}`}
                      onClick={() => handleSpeak(item.content, item.dialectId, item.id)}
                      aria-label={`朗读这条${item.dialect}方言记录：${item.content}`}
                      title="点击朗读"
                      data-speaking={speakingId === item.id ? 'true' : undefined}
                    >
                      <span className="record-history__say">{item.content}</span>
                      <Volume2 size={14} aria-hidden="true" className="record-history__say-icon" />
                    </button>
                    <div className="record-history__foot">
                      <span className="record-history__tag">
                        <Check size={11} aria-hidden="true" /> 已保存 · {item.style}
                      </span>
                      <button
                        type="button"
                        className="record-history__delete"
                        onClick={() => handleDelete(item.id)}
                        aria-label={`删除这条${meta.name}的方言记录`}
                      >
                        <Trash2 size={12} aria-hidden="true" /> 删除
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="record-history__empty">
              {dbState === 'loading'
                ? '正在读取记录…'
                : '还没有方言记录，让天使娘或恶魔娘说一句试试～'}
            </p>
          )}
        </section>
      </main>

      {activeMeta ? (
        <div className="record-overlay" role="presentation" onClick={closeSheet}>
          <div
            className={`record-sheet record-sheet--${activeMeta.id}`}
            role="dialog"
            aria-modal="true"
            aria-labelledby="record-sheet-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="record-sheet__head">
              <div>
                <p className="record-sheet__kicker">
                  {activeMeta.badge} · {activeMeta.tone}
                </p>
                <h2 id="record-sheet-title">{activeMeta.sheetTitle}</h2>
              </div>
              <button
                type="button"
                className="record-sheet__close"
                onClick={closeSheet}
                aria-label="关闭输入页"
                disabled={saving}
              >
                <X size={18} />
              </button>
            </div>

            {saved ? (
              <div className="record-sent record-saved" role="status" aria-live="polite">
                <span className="record-sent__icon" aria-hidden="true">
                  <Check size={26} strokeWidth={3} />
                </span>
                <h3>已经保存好啦！</h3>
                <p>
                  {activeMeta.name}用「{activeDialect.name}」说了一句，已经帮你记下来啦。
                </p>
                <p className="record-saved__quote">
                  <button
                    type="button"
                    className={`record-saved__speak ${speakingId === 'saved' ? 'is-speaking' : ''}`}
                    onClick={() => handleSpeak(draft, dialectId, 'saved')}
                    aria-label="点击朗读这句方言"
                    title="点击朗读"
                  >
                    <span>「{draft.trim()}」</span>
                    <Volume2 size={14} aria-hidden="true" />
                  </button>
                </p>
                <div className="record-sent__actions">
                  <button type="button" className="record-ghost" onClick={handleAgain}>
                    再来一句
                  </button>
                  <button type="button" className="record-primary" onClick={closeSheet}>
                    完成
                  </button>
                </div>
              </div>
            ) : (
              <form className="record-form" onSubmit={handleSubmit}>
                <p className="record-sheet__hint">
                  {activeMeta.prompt} 用左右小箭头换方言，不满意就点「换一句」、直接改字，或点「朗读」听它念出来。
                </p>

                <div className="dialect-section">
                  <span className="dialect-section__label">
                    选择方言 <b>{DIALECTS.length}</b> 种
                  </span>
                  <div className="dialect-nav" role="group" aria-label="切换方言">
                    <button
                      type="button"
                      className="dialect-arrow dialect-arrow--prev"
                      onClick={() => stepDialect(-1)}
                      aria-label="上一个方言"
                      title="上一个方言"
                    >
                      <ChevronLeft size={20} aria-hidden="true" />
                    </button>
                    <div
                      className="dialect-current"
                      role="status"
                      aria-live="polite"
                      data-dialect-id={activeDialect.id}
                      style={{ '--dialect-color': activeDialect.color }}
                    >
                      <strong>{activeDialect.name}</strong>
                      <span>
                        {activeDialect.region} · {dialectIndex + 1} / {DIALECTS.length}
                      </span>
                    </div>
                    <button
                      type="button"
                      className="dialect-arrow dialect-arrow--next"
                      onClick={() => stepDialect(1)}
                      aria-label="下一个方言"
                      title="下一个方言"
                    >
                      <ChevronRight size={20} aria-hidden="true" />
                    </button>
                  </div>
                </div>

                <div className="record-form__meta">
                  <span>
                    {activeDialect.name} · {activeDialect.hint}
                  </span>
                  <span>{draft.trim().length} / 600</span>
                </div>
                <label className="sr-only" htmlFor="record-input">
                  写下想骂的方言
                </label>
                <textarea
                  id="record-input"
                  className="record-textarea"
                  value={draft}
                  onChange={(event) => setDraft(event.target.value)}
                  placeholder={activeMeta.placeholder}
                  maxLength={600}
                  rows={4}
                  disabled={saving}
                  autoFocus
                />
                <div className="record-form__pills">
                  <span
                    className="record-dialect-pill"
                    style={{ '--dialect-color': activeDialect.color }}
                  >
                    <MessagesSquare size={12} aria-hidden="true" /> {activeDialect.name} ·{' '}
                    {activeMeta.tone}
                  </span>
                  <button
                    type="button"
                    className="record-refresh"
                    onClick={refreshLine}
                    disabled={saving}
                  >
                    <RefreshCw size={12} aria-hidden="true" /> 换一句
                  </button>
                  <button
                    type="button"
                    className={`record-speak ${speakingId === 'draft' ? 'is-speaking' : ''}`}
                    onClick={() => handleSpeak(draft, dialectId, 'draft')}
                    disabled={saving || !draft.trim()}
                    aria-label="朗读这句方言"
                    title="朗读这句方言"
                  >
                    <Volume2 size={12} aria-hidden="true" />{' '}
                    {speakingId === 'draft' ? '停止朗读' : '朗读'}
                  </button>
                </div>

                {error ? (
                  <p className="record-error" role="alert">
                    <AlertCircle size={15} aria-hidden="true" />
                    {error}
                  </p>
                ) : null}

                <div className="record-form__actions">
                  <button type="button" className="record-ghost" onClick={closeSheet} disabled={saving}>
                    取消
                  </button>
                  <button type="submit" className="record-primary" disabled={saving || !draft.trim()}>
                    {saving ? (
                      <>
                        <LoaderCircle size={16} className="spin" aria-hidden="true" /> 保存中…
                      </>
                    ) : (
                      <>
                        <Check size={16} aria-hidden="true" /> 保存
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
