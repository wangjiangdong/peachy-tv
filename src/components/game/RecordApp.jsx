import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  ChevronRight,
  Cpu,
  Download,
  ExternalLink,
  Flame,
  FolderOpen,
  HardDrive,
  Heart,
  LoaderCircle,
  MessageCircle,
  MessagesSquare,
  Package,
  RotateCcw,
  Send,
  Sparkles,
  Trash2,
  Volume2,
  X,
} from 'lucide-react';
import ZwlLogo from '../ZwlLogo';
import DemonMascot3D from './DemonMascot3D';
import { useAcgImage } from '../../hooks/useAcgImage';
import { CHUANYU_SCOLD_PHRASES, getChuanyuScoldPhrases } from '../../data/dialects';
import { AI_CATALOG, detectPlatform, getAi, getAiSavePath } from '../../data/ais';
import {
  DEMON_SYSTEM_PROMPT,
  askDemonAi,
} from '../../lib/omniroute';
import {
  buildAiDownloadRecord,
  clearAllDownloads,
  listAiDownloads,
  listDialectFavorites,
  removeAiDownload,
  removeDialectFavorite,
  saveAiDownload,
  toggleDialectFavorite,
} from '../../lib/recordDownloads';
import { speakDialectText, stopSpeaking } from '../../lib/speech';

const PAGE_SIZE = 40;
const INSTALL_STEP_MS = 110;
const INSTALL_THRESHOLD = 10;

const FALLBACK_REPLIES = [
  '哼，AI 现在在打盹呢，网络恢复后再问我吧～想听川渝方言的话，我可以先读给你听！',
  '莫急莫急，本恶魔的 AI 大脑正在歇气，一会儿就能接着回答你的问题。',
  '切，网速不给力还想让我开麦？稍等片刻再来问我嘛～',
];

const INSTALL_STEPS = [
  '检测本机环境与 Node 运行时',
  '下载安装包与依赖文件',
  '写入配置文件与启动参数',
  '校验文件并保存到「我的下载」',
];

function formatInstallTime(iso) {
  if (!iso) return '';
  const date = new Date(iso);
  if (!Number.isFinite(date.getTime())) return '';
  return date.toLocaleString('zh-CN', { hour12: false });
}

function stepIndexFor(progress) {
  return Math.min(INSTALL_STEPS.length - 1, Math.floor(progress / 25));
}

export default function RecordApp({ onBack }) {
  const { url: acgUrl, refresh: refreshAcg } = useAcgImage();
  const [photoFailed, setPhotoFailed] = useState(false);
  const [bubble, setBubble] = useState(
    '你好呀，我是恶魔娘～有什么想问的尽管说：学习、编程、写作、生活都能聊，和 DeepSeek 一样有问必答！',
  );
  const [aiMode, setAiMode] = useState('idle');
  const [aiProvider, setAiProvider] = useState('');
  const [aiNote, setAiNote] = useState('');
  const [chatDraft, setChatDraft] = useState('');
  const [chatBusy, setChatBusy] = useState(false);
  const [speakingKey, setSpeakingKey] = useState(null);
  const [panel, setPanel] = useState(null);
  const [scoldFilter, setScoldFilter] = useState('all');
  const [scoldVisible, setScoldVisible] = useState(PAGE_SIZE);
  const [scoldNow, setScoldNow] = useState('');
  const [activeAiId, setActiveAiId] = useState(null);
  const [install, setInstall] = useState({
    aiId: '',
    status: 'idle',
    progress: 0,
  });
  const [favorites, setFavorites] = useState([]);
  const [downloads, setDownloads] = useState([]);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const modelRef = useRef(null);
  const panelRef = useRef(null);
  const historyRef = useRef([]);

  const platform = useMemo(
    () => detectPlatform(typeof navigator !== 'undefined' ? navigator.userAgent : ''),
    [],
  );
  const activeAi = useMemo(() => (activeAiId ? getAi(activeAiId) : null), [activeAiId]);
  const installedIds = useMemo(() => new Set(downloads.map((item) => item.id)), [downloads]);
  const favoriteIds = useMemo(() => new Set(favorites.map((item) => item.id)), [favorites]);
  const scoldBase = useMemo(() => getChuanyuScoldPhrases(scoldFilter), [scoldFilter]);
  const scoldList = useMemo(() => scoldBase.slice(0, scoldVisible), [scoldBase, scoldVisible]);
  const totalFiles = useMemo(
    () => downloads.reduce((sum, item) => sum + (item.files?.length || 0), 0),
    [downloads],
  );
  const activeDownload = activeAi ? downloads.find((item) => item.id === activeAi.id) : null;
  const showPhoto = Boolean(acgUrl) && !photoFailed;

  const refreshStore = useCallback(() => {
    setFavorites(listDialectFavorites());
    setDownloads(listAiDownloads());
  }, []);

  useEffect(() => {
    refreshStore();
    return () => {
      stopSpeaking();
    };
  }, [refreshStore]);

  useEffect(() => {
    if (panel) {
      panelRef.current?.focus?.();
    }
  }, [panel]);

  useEffect(() => {
    if (install.status !== 'installing' || !install.aiId) return undefined;
    const timer = setInterval(() => {
      setInstall((prev) =>
        prev.status === 'installing'
          ? { ...prev, progress: Math.min(100, prev.progress + INSTALL_THRESHOLD) }
          : prev,
      );
    }, INSTALL_STEP_MS);
    return () => clearInterval(timer);
  }, [install.status, install.aiId]);

  useEffect(() => {
    if (install.status !== 'installing' || install.progress < 100 || !install.aiId) return;
    const ai = getAi(install.aiId);
    if (ai) {
      const record = buildAiDownloadRecord(ai, { platform });
      if (record) saveAiDownload(record);
      setDownloads(listAiDownloads());
    }
    setInstall((prev) => ({ ...prev, status: 'done', progress: 100 }));
  }, [install.status, install.progress, install.aiId, platform]);

  const speak = useCallback(
    (text, dialectId, key, options = {}) => {
      const content = String(text ?? '').trim();
      if (!content) return;
      if (speakingKey === key) {
        stopSpeaking();
        setSpeakingKey(null);
        return;
      }
      stopSpeaking();
      setSpeakingKey(key);
      const started = speakDialectText(content, {
        dialectId,
        rate: options.rate ?? 0.98,
        pitch: options.pitch ?? 1.08,
        onEnd: () => setSpeakingKey((current) => (current === key ? null : current)),
      });
      if (!started) {
        setSpeakingKey(null);
        setBubble('当前设备不支持朗读，换用 Edge / Chrome 浏览器试试～');
      }
    },
    [speakingKey],
  );

  const handlePhraseClick = useCallback(
    (phrase) => {
      setScoldNow(phrase.text);
      setBubble(phrase.text);
      speak(phrase.text, phrase.dialectId, `phrase-${phrase.id}`);
    },
    [speak],
  );

  const handleDemonClick = useCallback(() => {
    if (!CHUANYU_SCOLD_PHRASES.length) return;
    const phrase =
      CHUANYU_SCOLD_PHRASES[Math.floor(Math.random() * CHUANYU_SCOLD_PHRASES.length)];
    setScoldNow(phrase.text);
    setBubble(phrase.text);
    speak(phrase.text, phrase.dialectId, `phrase-${phrase.id}`);
  }, [speak]);

  const handleToggleFavorite = useCallback(
    (phrase) => {
      const next = toggleDialectFavorite(phrase);
      setFavorites(next);
      setBubble(
        next.some((item) => item.id === phrase.id)
          ? '哼哼，这句我替你收进「我的下载」啦！'
          : '行吧，这句先不收藏了～',
      );
    },
    [],
  );

  const handleRemoveFavorite = useCallback((id) => {
    setFavorites(removeDialectFavorite(id));
  }, []);

  const handleRemoveAi = useCallback((aiId) => {
    setDownloads(removeAiDownload(aiId));
  }, []);

  const handleChat = useCallback(
    async (event) => {
      event.preventDefault();
      const content = chatDraft.trim();
      if (!content || chatBusy) return;
      setChatBusy(true);
      setAiNote('');
      setBubble('恶魔娘正在想怎么回你…');
      try {
        let streamingStarted = false;
        const userMessage = { role: 'user', content };
        const priorHistory = historyRef.current.slice(-8);
        const { reply, provider } = await askDemonAi(
          [
            { role: 'system', content: DEMON_SYSTEM_PROMPT },
            ...priorHistory,
            userMessage,
          ],
          {
            timeoutMs: 20000,
            onDelta: (partial, meta) => {
              if (!partial) return;
              if (!streamingStarted) {
                streamingStarted = true;
                setAiMode('online');
                setAiProvider(meta?.provider || '');
                setScoldNow('');
              }
              setBubble(partial);
            },
          },
        );
        setAiMode('online');
        setAiProvider(provider || '');
        setAiNote('');
        setBubble(reply);
        setScoldNow('');
        historyRef.current = [
          ...priorHistory,
          userMessage,
          { role: 'assistant', content: reply },
        ].slice(-10);
        if (reply.length <= 100) speak(reply, 'sichuan', 'chat', { pitch: 1.14 });
      } catch (error) {
        setAiMode('offline');
        setAiProvider('');
        const fallback = FALLBACK_REPLIES[Math.floor(Math.random() * FALLBACK_REPLIES.length)];
        setBubble(fallback);
        setAiNote(error?.message || 'AI 暂时连不上');
      } finally {
        setChatBusy(false);
        setChatDraft('');
      }
    },
    [chatBusy, chatDraft, speak],
  );

  const openPanel = useCallback((next) => {
    stopSpeaking();
    setSpeakingKey(null);
    setPanel(next);
    setConfirmOpen(false);
    if (next === 'scold') {
      setScoldVisible(PAGE_SIZE);
    }
    if (next === 'ai') {
      setActiveAiId(null);
    }
  }, []);

  const closePanel = useCallback(() => {
    setPanel(null);
    setConfirmOpen(false);
  }, []);

  const openAiDetail = useCallback(
    (aiId) => {
      setActiveAiId(aiId);
      setInstall((prev) => (prev.aiId === aiId ? prev : { aiId: '', status: 'idle', progress: 0 }));
    },
    [],
  );

  const startInstall = useCallback((ai) => {
    if (!ai) return;
    setInstall({ aiId: ai.id, status: 'installing', progress: 0 });
    setBubble(`AI 正在协助安装 ${ai.name}，马上就好…`);
  }, []);

  const requestDeleteAll = useCallback(() => {
    if (!favorites.length && !downloads.length) return;
    setConfirmOpen(true);
  }, [favorites.length, downloads.length]);

  const confirmDeleteAll = useCallback(() => {
    clearAllDownloads();
    setFavorites([]);
    setDownloads([]);
    setConfirmOpen(false);
    setBubble('哼哼，收藏的方言和下载的 AI 文件全都清干净啦！');
  }, []);

  const handleTilt = useCallback((event) => {
    const node = modelRef.current;
    if (!node) return;
    const rect = node.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const x = (event.clientX - rect.left) / rect.width - 0.5;
    const y = (event.clientY - rect.top) / rect.height - 0.5;
    node.style.setProperty('--tilt-y', `${(x * 18).toFixed(2)}deg`);
    node.style.setProperty('--tilt-x', `${(-y * 14).toFixed(2)}deg`);
  }, []);

  const resetTilt = useCallback(() => {
    const node = modelRef.current;
    if (!node) return;
    node.style.setProperty('--tilt-y', '0deg');
    node.style.setProperty('--tilt-x', '0deg');
  }, []);

  const handleRefreshPhoto = useCallback(async () => {
    setPhotoFailed(false);
    const next = await refreshAcg();
    if (!next) setPhotoFailed(true);
  }, [refreshAcg]);

  const aiModeLabel =
    aiMode === 'online'
      ? aiProvider === 'omniroute'
        ? 'OmniRoute 已响应'
        : '在线 AI 已响应'
      : aiMode === 'offline'
        ? 'AI 离线 · 本地人格'
        : chatBusy
          ? 'AI 输出中…'
          : 'AI 已就绪 · 无需部署';

  const scoldCounts = useMemo(
    () => ({
      all: CHUANYU_SCOLD_PHRASES.length,
      sichuan: CHUANYU_SCOLD_PHRASES.filter((item) => item.dialectId === 'sichuan').length,
      chongqing: CHUANYU_SCOLD_PHRASES.filter((item) => item.dialectId === 'chongqing').length,
    }),
    [],
  );

  const installActive = install.status === 'installing';
  const installDone = install.status === 'done' && activeAi && install.aiId === activeAi.id;

  return (
    <div className="record-shell record-shell--demon">
      <header className="game-topbar">
        <button type="button" className="game-back" onClick={onBack} aria-label="返回入口">
          <ArrowLeft size={18} />
          <span>返回</span>
        </button>
        <div className="game-brand">
          <ZwlLogo className="game-brand__logo" decorative />
        </div>
        <span className="record-chip" title="恶魔娘 · AI 助手 · 川渝方言">
          <Flame size={14} aria-hidden="true" />
          <span>恶魔娘</span>
        </span>
      </header>

      <main className="record-main record-main--demon">
        <section className="record-intro record-intro--demon" aria-label="恶魔娘说明">
          <p className="record-kicker">ZWL · DEMON AI 助手</p>
          <h1>恶魔娘 · AI 助手</h1>
          <p>
            恶魔娘接入通用 AI，和 DeepSeek 一样有问必答：学习、编程、写作、生活都能聊，支持连续对话；也可以点她或打开「川渝骂人方言」听她用声音念词条。收藏的方言和安装的 AI 都会存进「我的下载」。
          </p>
        </section>

        <section
          className="demon-stage"
          aria-label="恶魔娘 3D 立体形象"
          data-testid="demon-stage"
          data-visual={showPhoto ? 'acg' : 'mascot'}
        >
          <span className="demon-ai-chip" data-status={aiMode} title="恶魔娘由 OmniRoute / 在线 AI 驱动">
            <Sparkles size={13} aria-hidden="true" />
            {aiModeLabel}
          </span>

          <div className="demon-bubble" role="status" aria-live="polite">
            <MessageCircle size={14} aria-hidden="true" />
            <span>{bubble}</span>
          </div>

          <div
            className="demon-stage__model"
            ref={modelRef}
            onPointerMove={handleTilt}
            onPointerLeave={resetTilt}
            data-visual={showPhoto ? 'acg' : 'mascot'}
          >
            <span className="demon-3d__ring demon-3d__ring--1" aria-hidden="true" />
            <span className="demon-3d__ring demon-3d__ring--2" aria-hidden="true" />
            <button
              type="button"
              className="demon-figure"
              onClick={handleDemonClick}
              aria-label="点击恶魔娘随机骂一句川渝方言"
              title="点我随机骂一句"
            >
              {showPhoto ? (
                <img
                  className="demon-photo"
                  src={acgUrl}
                  alt="恶魔娘 3D 立体二次元形象"
                  referrerPolicy="no-referrer"
                  draggable="false"
                  onError={() => setPhotoFailed(true)}
                />
              ) : (
                <DemonMascot3D speaking={Boolean(speakingKey)} />
              )}
            </button>
            <span className="demon-3d__ground" aria-hidden="true" />
          </div>

          <div className="demon-stage__foot">
            <p className="demon-name">
              <strong>恶魔娘</strong>
              <span>3D 立体形象 · AI 对话</span>
            </p>
            <button
              type="button"
              className="demon-refresh"
              onClick={handleRefreshPhoto}
              aria-label="换一张 3D 立体形象"
            >
              <RotateCcw size={12} aria-hidden="true" /> 换一张
            </button>
          </div>

          <form className="demon-chat" onSubmit={handleChat}>
            <label className="sr-only" htmlFor="demon-chat-input">
              跟恶魔娘说句话
            </label>
            <input
              id="demon-chat-input"
              type="text"
              value={chatDraft}
              onChange={(event) => setChatDraft(event.target.value)}
              placeholder="问恶魔娘任何问题，像 DeepSeek 一样有问必答…"
              maxLength={300}
              disabled={chatBusy}
              autoComplete="off"
            />
            <button
              type="submit"
              className="demon-chat__send"
              disabled={chatBusy || !chatDraft.trim()}
            >
              {chatBusy ? (
                <LoaderCircle size={15} className="spin" aria-hidden="true" />
              ) : (
                <Send size={15} aria-hidden="true" />
              )}
              发送
            </button>
          </form>
          {aiNote ? (
            <p className="demon-ai-note" role="note">
              {aiNote}（不会影响方言朗读，网络恢复后会自动重连 AI）
            </p>
          ) : null}
        </section>

        <nav className="record-actions" aria-label="恶魔娘功能按键">
          <button
            type="button"
            className="record-action record-action--scold"
            data-action="scold"
            onClick={() => openPanel('scold')}
          >
            <span className="record-action__icon" aria-hidden="true">
              <MessagesSquare size={22} />
            </span>
            <span className="record-action__text">
              <strong>川渝骂人方言</strong>
              <em>{scoldCounts.all} 条不重复 · 点词条恶魔娘就读出来</em>
            </span>
            <span className="record-action__count">{scoldCounts.all}</span>
            <ChevronRight size={18} aria-hidden="true" />
          </button>

          <button
            type="button"
            className="record-action record-action--ai"
            data-action="ai"
            onClick={() => openPanel('ai')}
          >
            <span className="record-action__icon" aria-hidden="true">
              <Sparkles size={22} />
            </span>
            <span className="record-action__text">
              <strong>AI 连接</strong>
              <em>OmniRoute 等 {AI_CATALOG.length} 个 AI 的用处、链接与直接安装</em>
            </span>
            <span className="record-action__count">{AI_CATALOG.length}</span>
            <ChevronRight size={18} aria-hidden="true" />
          </button>

          <button
            type="button"
            className="record-action record-action--downloads"
            data-action="downloads"
            onClick={() => openPanel('downloads')}
          >
            <span className="record-action__icon" aria-hidden="true">
              <Download size={22} />
            </span>
            <span className="record-action__text">
              <strong>我的下载</strong>
              <em>
                收藏的方言 {favorites.length} 条 · 下载的 AI {downloads.length} 个
              </em>
            </span>
            <span className="record-action__count">{favorites.length + downloads.length}</span>
            <ChevronRight size={18} aria-hidden="true" />
          </button>
        </nav>

        <p className="record-disclaimer">
          <MessagesSquare size={13} aria-hidden="true" />
          恶魔娘是通用 AI 助手，可以问学习、编程、生活等任何问题；川渝方言词条纯属搞笑吐槽，不针对具体的人，点击词条会调用浏览器语音朗读。
        </p>
      </main>

      {panel ? (
        <div className="record-overlay" role="presentation" onClick={closePanel}>
          <div
            className={`record-sheet record-sheet--${panel}`}
            role="dialog"
            aria-modal="true"
            aria-labelledby="record-sheet-title"
            tabIndex={-1}
            ref={panelRef}
            onClick={(event) => event.stopPropagation()}
          >
            {panel === 'scold' ? (
              <>
                <div className="record-sheet__head">
                  <div>
                    <p className="record-sheet__kicker">DEMON · CHUANYU</p>
                    <h2 id="record-sheet-title">川渝骂人方言</h2>
                    <p className="scold-summary">
                      共 <strong>{scoldCounts.all}</strong> 条 · 四川话 {scoldCounts.sichuan} 条 +
                      重庆话 {scoldCounts.chongqing} 条 · 已全部去重
                    </p>
                  </div>
                  <button
                    type="button"
                    className="record-sheet__close"
                    onClick={closePanel}
                    aria-label="关闭川渝方言"
                  >
                    <X size={18} />
                  </button>
                </div>

                <div className="scold-now" data-speaking={speakingKey ? 'true' : undefined}>
                  <Volume2 size={15} aria-hidden="true" />
                  <span>
                    {scoldNow
                      ? `恶魔娘正在读：${scoldNow}`
                      : '点下面任意一条，恶魔娘就会用川渝腔读出来～'}
                  </span>
                </div>

                <div className="scold-filters" role="group" aria-label="川渝方言筛选">
                  {[
                    { id: 'all', label: `全部 ${scoldCounts.all}` },
                    { id: 'sichuan', label: `四川话 ${scoldCounts.sichuan}` },
                    { id: 'chongqing', label: `重庆话 ${scoldCounts.chongqing}` },
                  ].map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      className={`chip ${scoldFilter === item.id ? 'is-active' : ''}`}
                      onClick={() => {
                        setScoldFilter(item.id);
                        setScoldVisible(PAGE_SIZE);
                      }}
                      aria-pressed={scoldFilter === item.id}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>

                <ul className="scold-list" aria-label="川渝骂人方言词条">
                  {scoldList.map((phrase) => {
                    const active = speakingKey === `phrase-${phrase.id}`;
                    const favorited = favoriteIds.has(phrase.id);
                    return (
                      <li
                        key={phrase.id}
                        className={`scold-item ${active ? 'is-speaking' : ''}`}
                        data-phrase-id={phrase.id}
                        data-dialect={phrase.dialectId}
                      >
                        <button
                          type="button"
                          className="scold-item__speak"
                          onClick={() => handlePhraseClick(phrase)}
                          aria-label={`朗读${phrase.dialect}：${phrase.text}`}
                          title="点击让恶魔娘读出来"
                        >
                          <span className="scold-item__dialect">{phrase.dialect}</span>
                          <span className="scold-item__text">{phrase.text}</span>
                          {active ? (
                            <span className="scold-item__eq" aria-hidden="true">
                              <i /><i /><i />
                            </span>
                          ) : (
                            <Volume2 size={15} aria-hidden="true" />
                          )}
                        </button>
                        <button
                          type="button"
                          className={`scold-item__fav ${favorited ? 'is-active' : ''}`}
                          onClick={() => handleToggleFavorite(phrase)}
                          aria-pressed={favorited}
                          aria-label={favorited ? `取消收藏：${phrase.text}` : `收藏这句${phrase.dialect}方言`}
                          title={favorited ? '取消收藏' : '收藏到我的下载'}
                        >
                          <Heart
                            size={16}
                            fill={favorited ? 'currentColor' : 'none'}
                            aria-hidden="true"
                          />
                        </button>
                      </li>
                    );
                  })}
                </ul>

                {scoldVisible < scoldBase.length ? (
                  <div className="scold-more-wrap">
                    <button
                      type="button"
                      className="scold-more"
                      onClick={() => setScoldVisible((value) => value + PAGE_SIZE)}
                    >
                      加载更多
                      <span>还有 {scoldBase.length - scoldVisible} 条</span>
                    </button>
                  </div>
                ) : (
                  <p className="list-end-note">已经到底啦，川渝骂人方言共 {scoldCounts.all} 条不重复</p>
                )}
              </>
            ) : null}

            {panel === 'ai' ? (
              <>
                <div className="record-sheet__head">
                  <div>
                    {activeAi ? (
                      <button
                        type="button"
                        className="ai-detail__back"
                        onClick={() => setActiveAiId(null)}
                      >
                        <ArrowLeft size={15} aria-hidden="true" /> 返回 AI 列表
                      </button>
                    ) : (
                      <p className="record-sheet__kicker">DEMON · AI LINK</p>
                    )}
                    <h2 id="record-sheet-title">{activeAi ? activeAi.name : 'AI 连接'}</h2>
                    {!activeAi ? (
                      <p className="scold-summary">
                        选一个 AI 查看用处、介绍链接与安装配置；点「直接安装」由接入的 AI 自动下载，完成后保存到「我的下载」。
                      </p>
                    ) : null}
                  </div>
                  <button
                    type="button"
                    className="record-sheet__close"
                    onClick={closePanel}
                    aria-label="关闭 AI 连接"
                  >
                    <X size={18} />
                  </button>
                </div>

                {activeAi ? (
                  <div className="ai-detail" data-ai-id={activeAi.id}>
                    <div className="ai-detail__hero">
                      <span className="ai-detail__badge">{activeAi.badge}</span>
                      <p className="ai-detail__tagline">{activeAi.tagline}</p>
                      <p className="ai-detail__summary">{activeAi.summary}</p>
                      <div className="ai-detail__links">
                        <a
                          className="ai-link"
                          href={activeAi.link}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <ExternalLink size={14} aria-hidden="true" /> {activeAi.linkLabel}
                        </a>
                        <a
                          className="ai-link ai-link--ghost"
                          href={activeAi.docsLink}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          官网 / 文档
                        </a>
                      </div>
                    </div>

                    <section className="ai-block" aria-label="AI 用处">
                      <h3>它能帮你做什么</h3>
                      <ul className="ai-uses">
                        {activeAi.uses.map((use) => (
                          <li key={use}>
                            <Check size={13} aria-hidden="true" /> {use}
                          </li>
                        ))}
                      </ul>
                    </section>

                    <section className="ai-block" aria-label="安装配置">
                      <h3>安装信息与配置</h3>
                      <dl className="ai-spec">
                        <div>
                          <dt>
                            <FolderOpen size={14} aria-hidden="true" /> 保存位置
                          </dt>
                          <dd data-field="save-path">{getAiSavePath(activeAi, platform)}</dd>
                        </div>
                        <div>
                          <dt>
                            <Cpu size={14} aria-hidden="true" /> 需要内存
                          </dt>
                          <dd>
                            <strong>{activeAi.install.memoryMb} MB</strong>
                            <span>{activeAi.install.memoryNote}</span>
                          </dd>
                        </div>
                        <div>
                          <dt>
                            <HardDrive size={14} aria-hidden="true" /> 磁盘占用
                          </dt>
                          <dd>
                            <strong>{activeAi.install.diskMb} MB</strong>
                            <span>{activeAi.install.version}</span>
                          </dd>
                        </div>
                        <div>
                          <dt>
                            <Package size={14} aria-hidden="true" /> 安装方式
                          </dt>
                          <dd>
                            <strong>{activeAi.install.method}</strong>
                            <code>{activeAi.install.command}</code>
                          </dd>
                        </div>
                      </dl>
                      <ul className="ai-config">
                        {activeAi.install.config.map((entry) => (
                          <li key={entry.key}>
                            <span>{entry.key}</span>
                            <code>{entry.value}</code>
                          </li>
                        ))}
                      </ul>
                    </section>

                    <div className="ai-install-bar">
                      <button
                        type="button"
                        className="ai-install-btn"
                        onClick={() => startInstall(activeAi)}
                        disabled={installActive}
                        aria-label={`直接安装 ${activeAi.name}`}
                      >
                        {installActive ? (
                          <>
                            <LoaderCircle size={16} className="spin" aria-hidden="true" /> 正在下载安装…
                          </>
                        ) : (
                          <>
                            <Download size={16} aria-hidden="true" />
                            {installedIds.has(activeAi.id) ? '重新安装' : '直接安装'}
                          </>
                        )}
                      </button>
                      {installedIds.has(activeAi.id) ? (
                        <span className="ai-installed-tag">
                          <Check size={12} aria-hidden="true" /> 已下载到我的下载
                        </span>
                      ) : null}
                    </div>

                    {install.aiId === activeAi.id && install.status !== 'idle' ? (
                      <div
                        className={`ai-install-status ${
                          installDone ? 'is-done' : installActive ? 'is-installing' : ''
                        }`}
                        role="status"
                        aria-live="polite"
                        data-status={install.status}
                      >
                        {installDone ? (
                          <>
                            <h4>
                              <Check size={16} aria-hidden="true" /> 安装完成，已保存到「我的下载」
                            </h4>
                            <p className="ai-result__where">
                              保存位置：{activeDownload?.savePath || getAiSavePath(activeAi, platform)}
                            </p>
                            <p>
                              占用内存：{activeAi.install.memoryMb} MB（{activeAi.install.memoryNote}）
                              · 磁盘占用：{activeAi.install.diskMb} MB
                            </p>
                            <ul className="ai-result__files">
                              {(activeDownload?.files || activeAi.install.files).map((file) => (
                                <li key={file.path}>
                                  <span>{file.path}</span>
                                  <em>{file.sizeMb} MB</em>
                                </li>
                              ))}
                            </ul>
                            <p className="ai-result__note">
                              已由 OmniRoute 自动完成下载与配置写入，在「我的下载 → 下载的 AI」里可以查看或一键删除。
                            </p>
                          </>
                        ) : (
                          <>
                            <div className="ai-progress">
                              <span
                                className="ai-progress__bar"
                                style={{ width: `${install.progress}%` }}
                              />
                            </div>
                            <p>
                              {INSTALL_STEPS[stepIndexFor(install.progress)]} · {install.progress}%
                            </p>
                            <p className="ai-progress__hint">
                              正在下载 {activeAi.name} {activeAi.install.version}，
                              完成后保存在 {getAiSavePath(activeAi, platform)}
                            </p>
                          </>
                        )}
                      </div>
                    ) : null}
                  </div>
                ) : (
                  <ul className="ai-list" aria-label="可连接的 AI 列表">
                    {AI_CATALOG.map((ai) => (
                      <li key={ai.id}>
                        <button
                          type="button"
                          className="ai-card"
                          data-ai-id={ai.id}
                          onClick={() => openAiDetail(ai.id)}
                        >
                          <span className="ai-card__icon" aria-hidden="true">
                            <Sparkles size={20} />
                          </span>
                          <span className="ai-card__text">
                            <span className="ai-card__title">
                              <strong>{ai.name}</strong>
                              <em>{ai.badge}</em>
                              {installedIds.has(ai.id) ? (
                                <i className="ai-card__done">
                                  <Check size={11} aria-hidden="true" /> 已下载
                                </i>
                              ) : null}
                            </span>
                            <span className="ai-card__tagline">
                              {ai.tagline} · {ai.install.memoryMb} MB 内存 · {ai.install.diskMb} MB 磁盘
                            </span>
                            <span className="ai-card__use">{ai.uses[0]}</span>
                          </span>
                          <ChevronRight size={18} aria-hidden="true" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </>
            ) : null}

            {panel === 'downloads' ? (
              <>
                <div className="record-sheet__head">
                  <div>
                    <p className="record-sheet__kicker">DEMON · MY DOWNLOADS</p>
                    <h2 id="record-sheet-title">我的下载</h2>
                    <p className="scold-summary">
                      收藏的方言 {favorites.length} 条 · 下载的 AI {downloads.length} 个（共 {totalFiles} 个文件）
                    </p>
                  </div>
                  <div className="downloads-head__actions">
                    <button
                      type="button"
                      className="downloads-clear"
                      onClick={requestDeleteAll}
                      disabled={!favorites.length && !downloads.length}
                      aria-label="删除全部下载"
                    >
                      <Trash2 size={14} aria-hidden="true" /> 删除
                    </button>
                    <button
                      type="button"
                      className="record-sheet__close"
                      onClick={closePanel}
                      aria-label="关闭我的下载"
                    >
                      <X size={18} />
                    </button>
                  </div>
                </div>

                <section className="downloads-section" data-section="favorites" aria-label="收藏的方言">
                  <h3>
                    <Heart size={15} aria-hidden="true" /> 收藏的方言
                    <span>{favorites.length}</span>
                  </h3>
                  {favorites.length ? (
                    <ul className="dl-fav-list">
                      {favorites.map((item) => (
                        <li key={item.id} className="dl-fav" data-fav-id={item.id}>
                          <span className="dl-fav__dialect">{item.dialect}</span>
                          <button
                            type="button"
                            className="dl-fav__speak"
                            onClick={() => handlePhraseClick(item)}
                            aria-label={`朗读收藏的${item.dialect}方言：${item.text}`}
                          >
                            {item.text}
                          </button>
                          <button
                            type="button"
                            className="dl-fav__remove"
                            onClick={() => handleRemoveFavorite(item.id)}
                            aria-label={`删除收藏的方言：${item.text}`}
                          >
                            <X size={14} aria-hidden="true" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="downloads-empty">
                      还没有收藏的方言，去「川渝骂人方言」里点小爱心收藏吧～
                    </p>
                  )}
                </section>

                <section className="downloads-section" data-section="ai" aria-label="下载的 AI">
                  <h3>
                    <Sparkles size={15} aria-hidden="true" /> 下载的 AI
                    <span>{downloads.length}</span>
                  </h3>
                  {downloads.length ? (
                    <ul className="dl-ai-list">
                      {downloads.map((item) => (
                        <li key={item.id} className="dl-ai" data-ai-id={item.id}>
                          <div className="dl-ai__head">
                            <span className="dl-ai__name">
                              <strong>{item.name}</strong>
                              <em>{item.version || '已安装'}</em>
                              <i>{item.time || formatInstallTime(item.installedAt)}</i>
                            </span>
                            <button
                              type="button"
                              className="dl-ai__remove"
                              onClick={() => handleRemoveAi(item.id)}
                              aria-label={`删除下载的 ${item.name} 及其文件`}
                            >
                              <Trash2 size={13} aria-hidden="true" /> 删除
                            </button>
                          </div>
                          <dl className="dl-ai__meta">
                            <div>
                              <dt>保存位置</dt>
                              <dd>{item.savePath}</dd>
                            </div>
                            <div>
                              <dt>需要内存</dt>
                              <dd>
                                {item.memoryMb} MB{item.memoryNote ? ` · ${item.memoryNote}` : ''}
                              </dd>
                            </div>
                            <div>
                              <dt>配置</dt>
                              <dd>
                                {(item.config || [])
                                  .slice(0, 3)
                                  .map((entry) => `${entry.key}：${entry.value}`)
                                  .join('；') || '默认配置'}
                              </dd>
                            </div>
                          </dl>
                          <ul className="dl-ai__files" aria-label={`${item.name} 的下载文件`}>
                            {(item.files || []).map((file) => (
                              <li key={file.path}>
                                <span>{file.path}</span>
                                <em>{file.sizeMb} MB</em>
                              </li>
                            ))}
                          </ul>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="downloads-empty">
                      还没有下载的 AI，去「AI 连接」点「直接安装」试试吧～
                    </p>
                  )}
                </section>

                <p className="downloads-note">
                  <Download size={13} aria-hidden="true" />
                  点右上角「删除」会弹出确认框，确认后一次性清空全部收藏的方言和已下载的 AI 文件。
                </p>
              </>
            ) : null}
          </div>
        </div>
      ) : null}

      {confirmOpen ? (
        <div
          className="confirm-overlay"
          role="presentation"
          onClick={() => setConfirmOpen(false)}
        >
          <div
            className="confirm-dialog"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="confirm-dialog-title"
            aria-describedby="confirm-dialog-desc"
            onClick={(event) => event.stopPropagation()}
          >
            <span className="confirm-dialog__icon" aria-hidden="true">
              <Trash2 size={22} />
            </span>
            <h3 id="confirm-dialog-title">确认删除全部下载？</h3>
            <p id="confirm-dialog-desc">
              将删除 {favorites.length} 条收藏的方言与 {downloads.length} 个已下载 AI 的全部文件（共{' '}
              {totalFiles} 个文件），删除后无法恢复。
            </p>
            <div className="confirm-dialog__actions">
              <button
                type="button"
                className="record-ghost confirm-dialog__cancel"
                onClick={() => setConfirmOpen(false)}
              >
                取消
              </button>
              <button
                type="button"
                className="record-primary confirm-dialog__confirm"
                onClick={confirmDeleteAll}
              >
                <Trash2 size={15} aria-hidden="true" /> 确认删除
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
