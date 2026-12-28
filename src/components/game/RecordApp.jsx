import { useCallback, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  Clock,
  ExternalLink,
  Flame,
  Heart,
  KeyRound,
  LoaderCircle,
  Mail,
  RefreshCw,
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
  buildRecordText,
  getRecordTarget,
  sendRecordEmail,
} from '../../lib/records';

const WEB3FORMS_SITE = 'https://web3forms.com/';
const MAIL163_URL = 'https://mail.163.com/';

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
      via: ['web3forms', 'formsubmit', 'mailto'].includes(item.via) ? item.via : 'email',
    }))
    .slice(0, 12);
}

function sanitizeMail(value) {
  const key =
    value && typeof value === 'object' && typeof value.web3formsKey === 'string'
      ? value.web3formsKey.trim().slice(0, 120)
      : '';
  return { web3formsKey: key };
}

export default function RecordApp({ onBack }) {
  const [history, setHistory] = usePersistentState(STORAGE_KEYS.records, [], sanitizeRecords);
  const [mail, setMail] = usePersistentState(STORAGE_KEYS.mail, { web3formsKey: '' }, sanitizeMail);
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
  const [activationNeeded, setActivationNeeded] = useState(false);
  const [showMailSetup, setShowMailSetup] = useState(false);
  const [keyDraft, setKeyDraft] = useState('');
  const [copied, setCopied] = useState(false);
  const timersRef = useRef({});
  const copyTimerRef = useRef(null);

  const activeTarget = activeId ? getRecordTarget(activeId) : null;
  const activeMeta = useMemo(
    () => CHARACTERS.find((item) => item.id === activeId) || null,
    [activeId],
  );
  const hasMailKey = Boolean(mail.web3formsKey);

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
      setActivationNeeded(false);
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
    setActivationNeeded(false);
    setSent(false);
  }, [sending]);

  const submitRecord = async () => {
    if (!activeId || sending) return;
    const content = draft.trim();
    if (!content) {
      setError('先写点什么再发送吧～');
      return;
    }
    setSending(true);
    setError('');
    setMailto('');
    setActivationNeeded(false);
    const result = await sendRecordEmail({
      target: activeId,
      content,
      accessKey: mail.web3formsKey,
    });
    setSending(false);
    const meta = CHARACTERS.find((item) => item.id === activeId);
    if (result.ok) {
      const entry = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        target: activeId,
        content,
        time: new Date().toLocaleString('zh-CN', { hour12: false }),
        via: result.channel === 'web3forms' ? 'web3forms' : 'formsubmit',
      };
      setHistory((prev) => [entry, ...prev].slice(0, 12));
      setSent(true);
      setBubbles((prev) => ({ ...prev, [activeId]: meta?.sentLine || '已经寄出去啦～' }));
      setPose(activeId, meta?.clickExpression || 'happy', meta?.clickAction || 'heart');
    } else {
      setError(result.error || '发送失败，请稍后再试');
      setActivationNeeded(Boolean(result.activationRequired));
      setMailto(buildMailtoLink({ target: activeId, content }));
      setBubbles((prev) => ({
        ...prev,
        [activeId]: result.activationRequired
          ? '还差一步：请到 163 邮箱点击激活邮件，然后再重新发送哦～'
          : '呜…直接发送没有成功，可以点下面的按钮用邮箱客户端发出哦',
      }));
    }
  };

  const handleSend = (event) => {
    event.preventDefault();
    submitRecord();
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard?.writeText(RECORD_EMAIL);
      setCopied(true);
      clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setCopied(false), 1800);
    } catch {
      // 忽略剪贴板不可用
    }
  };

  const handleOpen163 = async () => {
    if (activeTarget) {
      try {
        await navigator.clipboard?.writeText(
          buildRecordText({ target: activeTarget.id, content: draft }),
        );
      } catch {
        // 忽略剪贴板不可用
      }
    }
    window.open(MAIL163_URL, '_blank', 'noopener,noreferrer');
  };

  const toggleMailSetup = () => {
    setKeyDraft(mail.web3formsKey);
    setShowMailSetup((prev) => !prev);
  };

  const handleSaveKey = (event) => {
    event.preventDefault();
    const key = keyDraft.trim();
    setMail({ web3formsKey: key });
    setShowMailSetup(false);
    setBubbles((prev) => ({
      ...prev,
      angel: key
        ? 'Web3Forms 快速通道已开启，现在发送会直接到达邮箱啦～'
        : prev.angel,
    }));
  };

  const handleClearKey = () => {
    setKeyDraft('');
    setMail({ web3formsKey: '' });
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

        <section
          className={`record-channel ${hasMailKey ? 'is-ready' : ''}`}
          aria-label="邮件通道设置"
          data-channel={hasMailKey ? 'web3forms' : 'formsubmit'}
        >
          <div className="record-channel__status">
            <span className="record-channel__icon" aria-hidden="true">
              <Mail size={16} />
            </span>
            <div className="record-channel__text">
              <strong>{hasMailKey ? 'Web3Forms 直邮通道已开启' : '默认邮件通道：FormSubmit'}</strong>
              <span>
                {hasMailKey
                  ? `发送后会直接寄到 ${RECORD_EMAIL}，通常几秒内完成。`
                  : '首次使用需在 163 邮箱点一次激活邮件；若觉得慢，可配置更快的 Web3Forms 通道。'}
              </span>
            </div>
            <button type="button" className="record-channel__toggle" onClick={toggleMailSetup}>
              {showMailSetup ? '收起' : '设置'}
            </button>
          </div>

          {showMailSetup ? (
            <div className="record-channel__setup">
              <p className="record-channel__lead">
                <KeyRound size={14} aria-hidden="true" /> 推荐：开启 Web3Forms 通道（发送更快、更稳定）
              </p>
              <ol className="record-channel__steps">
                <li>
                  打开{' '}
                  <a href={WEB3FORMS_SITE} target="_blank" rel="noreferrer">
                    web3forms.com <ExternalLink size={11} aria-hidden="true" />
                  </a>
                  ，输入邮箱 <b>{RECORD_EMAIL}</b>
                </li>
                <li>到 163 邮箱查收 Web3Forms 发来的邮件，复制里面的 Access Key</li>
                <li>把 Access Key 粘贴到下面并保存（只保存在本机浏览器）</li>
              </ol>
              <form className="record-channel__form" onSubmit={handleSaveKey}>
                <label className="sr-only" htmlFor="record-mail-key">
                  Web3Forms Access Key
                </label>
                <input
                  id="record-mail-key"
                  type="text"
                  value={keyDraft}
                  onChange={(event) => setKeyDraft(event.target.value)}
                  placeholder="粘贴 Web3Forms Access Key（形如 xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx）"
                  maxLength={120}
                  autoComplete="off"
                  spellCheck={false}
                />
                <button type="submit" className="record-primary record-primary--small" disabled={!keyDraft.trim()}>
                  保存
                </button>
              </form>
              <div className="record-channel__actions">
                <a className="record-channel__link" href={MAIL163_URL} target="_blank" rel="noreferrer">
                  <Mail size={13} aria-hidden="true" /> 打开 163 邮箱
                </a>
                {hasMailKey ? (
                  <button type="button" className="record-channel__clear" onClick={handleClearKey}>
                    清除通道
                  </button>
                ) : null}
              </div>
              <p className="record-channel__note">
                未配置 Access Key 时仍使用 FormSubmit：第一次发送后请到 163 邮箱（含垃圾邮件）点击
                FormSubmit 的「ACTIVATE FORM」激活邮件，之后即可正常收信。
              </p>
            </div>
          ) : null}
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
                <div className="record-channel-pill">
                  <Mail size={12} aria-hidden="true" />
                  {hasMailKey ? '发送通道：Web3Forms（快速直达）' : '发送通道：FormSubmit（默认，首次需激活）'}
                </div>

                {sending ? (
                  <p className="record-sending-hint" role="status">
                    <LoaderCircle size={14} className="spin" aria-hidden="true" />
                    {hasMailKey
                      ? '正在通过 Web3Forms 发送，请稍候…'
                      : '正在通过 FormSubmit 发送，默认通道可能需要 10–60 秒，请勿关闭页面或重复点击…'}
                  </p>
                ) : null}

                {activationNeeded ? (
                  <div className="record-activation" role="alert">
                    <strong>还差一步：激活收件邮箱（只需一次）</strong>
                    <ol>
                      <li>
                        打开 <b>{RECORD_EMAIL}</b> 收件箱（也要看垃圾邮件 / 订阅邮件）
                      </li>
                      <li>找到 FormSubmit 发来的「Action Required: Activate FormSubmit」邮件</li>
                      <li>点击邮件里的「ACTIVATE FORM」按钮完成激活</li>
                      <li>回到这里点下面的「我已激活，重新发送」</li>
                    </ol>
                    <div className="record-activation__actions">
                      <a className="record-mailto" href={MAIL163_URL} target="_blank" rel="noreferrer">
                        <Mail size={14} aria-hidden="true" /> 打开 163 邮箱查收
                      </a>
                      <button
                        type="button"
                        className="record-copy record-copy--accent"
                        onClick={submitRecord}
                        disabled={sending}
                      >
                        <RefreshCw size={13} aria-hidden="true" /> 我已激活，重新发送
                      </button>
                    </div>
                    <button type="button" className="record-copy" onClick={handleOpen163}>
                      复制内容并打开 163 邮箱手动发送
                    </button>
                  </div>
                ) : error ? (
                  <p className="record-error" role="alert">
                    <AlertCircle size={15} aria-hidden="true" />
                    {error}
                  </p>
                ) : null}

                {mailto && !sent ? (
                  <div className="record-fallback">
                    <a className="record-mailto" href={mailto}>
                      <Mail size={15} aria-hidden="true" />
                      用邮箱客户端发送到 {RECORD_EMAIL}
                    </a>
                    <div className="record-fallback__row">
                      <button type="button" className="record-copy" onClick={handleOpen163}>
                        复制内容并打开 163 邮箱
                      </button>
                      <button type="button" className="record-copy" onClick={handleCopy}>
                        {copied ? '已复制邮箱地址' : '复制邮箱地址'}
                      </button>
                    </div>
                    {!hasMailKey ? (
                      <p className="record-fallback__tip">
                        提示：在记录页「邮件通道设置」中保存 Web3Forms Access Key 后，可直接快速寄到邮箱。
                      </p>
                    ) : null}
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
