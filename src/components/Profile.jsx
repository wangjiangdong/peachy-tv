import {
  ArrowLeft,
  Check,
  Clapperboard,
  Database,
  Flower2,
  Link2,
  LoaderCircle,
  MonitorPlay,
  Palette,
  Plus,
  RefreshCw,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Undo2,
} from 'lucide-react';
import {
  PALETTES,
  PATTERN_OPTIONS,
  RADIUS_OPTIONS,
  mix,
  resolvePalette,
  sanitizeSettings,
} from '../lib/theme';
import { BUILTIN_SHOWS } from '../data/catalog';
import AcgImage from './AcgImage';

const SOURCE_KIND_LABEL = {
  direct: '视频直链',
  cms: '苹果CMS',
  json: 'JSON 片单',
};

function Switch({ checked, onChange, label }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      className={`switch ${checked ? 'is-on' : ''}`}
      onClick={onChange}
    >
      <span className="switch__thumb" />
    </button>
  );
}

function Segmented({ options, value, onChange, label }) {
  return (
    <div className="segmented" role="radiogroup" aria-label={label}>
      {options.map((option) => (
        <button
          key={option.id}
          type="button"
          role="radio"
          aria-checked={value === option.id}
          className={`segmented__item ${value === option.id ? 'is-active' : ''}`}
          onClick={() => onChange(option.id)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

export default function Profile({
  settings: rawSettings,
  onSettingsChange,
  favoritesCount,
  watchedCount,
  sources,
  sourceStates,
  onToggleSource,
  onDeleteSource,
  onRetrySource,
  onRefreshSources,
  onAddSource,
  onClearHistory,
  onResetAppearance,
  onBackToEntry,
  liveInfo,
}) {
  const settings = sanitizeSettings(rawSettings);
  const palette = resolvePalette(settings);
  const enabledCount = 1 + sources.filter((source) => source.enabled !== false).length;
  const liveReady = Boolean(liveInfo?.ready);
  const liveUpdatedAt = liveInfo?.updatedAt ? new Date(liveInfo.updatedAt) : null;
  const liveUpdatedLabel =
    liveUpdatedAt && !Number.isNaN(liveUpdatedAt.getTime())
      ? `${liveUpdatedAt.getMonth() + 1}月${liveUpdatedAt.getDate()}日 ${String(liveUpdatedAt.getHours()).padStart(2, '0')}:${String(liveUpdatedAt.getMinutes()).padStart(2, '0')}`
      : '';

  const update = (patch) => onSettingsChange({ ...settings, ...patch });

  const handlePrimaryColor = (color) => {
    update({ paletteId: 'custom', custom: { ...settings.custom, primary: color } });
  };
  const handleSecondaryColor = (color) => {
    update({ paletteId: 'custom', custom: { ...settings.custom, secondary: color } });
  };

  return (
    <div className="page profile-page">
      <header className="page-head">
        <span className="page-kicker">MY SPACE · 用户中心</span>
        <h1>用户</h1>
        <p>把喜欢的剧和顺眼的颜色，都调成自己的样子。</p>
      </header>

      {onBackToEntry ? (
        <button type="button" className="profile-entry-btn" onClick={onBackToEntry}>
          <ArrowLeft size={14} aria-hidden="true" />
          返回入口选择（视频 / 游戏 / 记录）
        </button>
      ) : null}

      <section className="profile-card" aria-label="个人概览">
        <div className="profile-card__main">
          <span className="profile-card__avatar" aria-hidden="true">
            <AcgImage
              className="profile-card__avatar-img"
              fallback={<Flower2 size={25} strokeWidth={2.1} />}
            />
          </span>
          <div className="profile-card__who">
            <h2>ZWL 观众</h2>
            <p>今天也要看一部让人心动的剧</p>
          </div>
        </div>
        <div className="profile-card__stats">
          <div>
            <strong>{favoritesCount}</strong>
            <span>追剧</span>
          </div>
          <div>
            <strong>{watchedCount}</strong>
            <span>看过</span>
          </div>
          <div>
            <strong>{enabledCount}</strong>
            <span>启用片源</span>
          </div>
        </div>
      </section>

      <div className="profile-columns">
        <div className="profile-col">
          <section className="panel" aria-label="外观与配色">
        <div className="panel-head">
          <span className="panel-head__icon">
            <Palette size={18} strokeWidth={2.1} />
          </span>
          <div className="panel-head__text">
            <h2>外观与配色</h2>
            <p>
              当前：{palette.name} · {settings.mode === 'dark' ? '夜览' : '浅色'} ·{' '}
              {RADIUS_OPTIONS.find((item) => item.id === settings.radius)?.label}圆角
            </p>
          </div>
        </div>

        <div className="setting-block">
          <div className="setting-label">主题配色</div>
          <div className="palette-grid">
            {PALETTES.map((item) => {
              const active = settings.paletteId === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`palette-option ${active ? 'is-active' : ''}`}
                  onClick={() => update({ paletteId: item.id })}
                  aria-pressed={active}
                >
                  <span className="palette-dots" aria-hidden="true">
                    <i style={{ background: item.primary }} />
                    <i style={{ background: item.secondary }} />
                    <i style={{ background: mix(item.primary, item.secondary, 0.5) }} />
                  </span>
                  <span className="palette-option__text">
                    <strong>{item.name}</strong>
                    <em>{item.hint}</em>
                  </span>
                  {active ? (
                    <span className="palette-option__check" aria-hidden="true">
                      <Check size={11} strokeWidth={3} />
                    </span>
                  ) : null}
                </button>
              );
            })}
            <button
              type="button"
              className={`palette-option palette-option--custom ${
                settings.paletteId === 'custom' ? 'is-active' : ''
              }`}
              onClick={() => update({ paletteId: 'custom' })}
              aria-pressed={settings.paletteId === 'custom'}
            >
              <span className="palette-dots" aria-hidden="true">
                <i style={{ background: settings.custom.primary }} />
                <i style={{ background: settings.custom.secondary }} />
                <i
                  style={{
                    background: mix(settings.custom.primary, settings.custom.secondary, 0.5),
                  }}
                />
              </span>
              <span className="palette-option__text">
                <strong>自定义配色</strong>
                <em>使用下面色盘调出的专属颜色</em>
              </span>
              {settings.paletteId === 'custom' ? (
                <span className="palette-option__check" aria-hidden="true">
                  <Check size={11} strokeWidth={3} />
                </span>
              ) : null}
            </button>
          </div>
        </div>

        <div className="setting-block">
          <div className="setting-label">
            自定义颜色
            <span className="setting-hint">点击色块即可打开色盘</span>
          </div>
          <div className="color-pickers">
            <label className="color-picker">
              <input
                type="color"
                value={settings.custom.primary}
                onChange={(event) => handlePrimaryColor(event.target.value.toUpperCase())}
                aria-label="自定义主色"
              />
              <span className="color-picker__text">
                <strong>主色</strong>
                <em>{settings.custom.primary}</em>
              </span>
            </label>
            <label className="color-picker">
              <input
                type="color"
                value={settings.custom.secondary}
                onChange={(event) => handleSecondaryColor(event.target.value.toUpperCase())}
                aria-label="自定义辅色"
              />
              <span className="color-picker__text">
                <strong>辅色</strong>
                <em>{settings.custom.secondary}</em>
              </span>
            </label>
          </div>
        </div>

        <div className="setting-row">
          <div className="setting-row__text">
            <span className="setting-name">外观模式</span>
            <span className="setting-desc">浅色更清爽，夜览更护眼</span>
          </div>
          <Segmented
            label="外观模式"
            value={settings.mode}
            onChange={(mode) => update({ mode })}
            options={[
              { id: 'light', label: '浅色' },
              { id: 'dark', label: '夜览' },
            ]}
          />
        </div>

        <div className="setting-row">
          <div className="setting-row__text">
            <span className="setting-name">圆角风格</span>
            <span className="setting-desc">调整卡片与封面的圆润程度</span>
          </div>
          <Segmented
            label="圆角风格"
            value={settings.radius}
            onChange={(radius) => update({ radius })}
            options={RADIUS_OPTIONS}
          />
        </div>

        <div className="setting-row">
          <div className="setting-row__text">
            <span className="setting-name">背景样式</span>
            <span className="setting-desc">柔雾渐变、纯色或点点纹理</span>
          </div>
          <Segmented
            label="背景样式"
            value={settings.pattern}
            onChange={(pattern) => update({ pattern })}
            options={PATTERN_OPTIONS}
          />
        </div>
      </section>

      <section className="panel" aria-label="播放设置">
        <div className="panel-head">
          <span className="panel-head__icon panel-head__icon--blue">
            <MonitorPlay size={18} strokeWidth={2.1} />
          </span>
          <div className="panel-head__text">
            <h2>播放设置</h2>
            <p>按你的习惯来播放</p>
          </div>
        </div>
        <div className="setting-row setting-row--plain">
          <div className="setting-row__text">
            <span className="setting-name">自动连播下一集</span>
            <span className="setting-desc">当前一集播完，自动接着播放下一集</span>
          </div>
          <Switch
            checked={settings.autoplay}
            onChange={() => update({ autoplay: !settings.autoplay })}
            label="自动连播下一集"
          />
        </div>
      </section>
        </div>

        <div className="profile-col">
          <section className="panel" aria-label="数据源管理">
        <div className="panel-head panel-head--with-action">
          <span className="panel-head__icon panel-head__icon--mint">
            <Database size={18} strokeWidth={2.1} />
          </span>
          <div className="panel-head__text">
            <h2>数据源</h2>
            <p>
              共 {sources.length + 1} 个片源，{enabledCount} 个已启用
            </p>
          </div>
          <div className="panel-head__actions">
            <button
              type="button"
              className="icon-btn icon-btn--soft"
              onClick={onRefreshSources}
              aria-label="刷新全部数据源"
              title="刷新全部数据源"
            >
              <RefreshCw size={15} strokeWidth={2.2} />
            </button>
            <button type="button" className="add-source-btn" onClick={onAddSource}>
              <Plus size={14} strokeWidth={2.6} />
              添加
            </button>
          </div>
        </div>

        <div className="source-list">
          <div className="source-row">
            <span className="source-row__icon source-row__icon--builtin" aria-hidden="true">
              <Sparkles size={17} strokeWidth={2.2} />
            </span>
            <div className="source-row__main">
              <span className="source-row__name" title={liveReady ? liveInfo.api : undefined}>
                {liveReady
                  ? `${liveInfo.sourceName || '量子资源'} · ${liveInfo.sourceCount || 1} 个接口`
                  : 'ZWL 演示片库'}
              </span>
              <span className="source-row__status">
                {liveReady
                  ? `聚合电视剧片源 · ${liveInfo.count} 部电视剧${liveUpdatedLabel ? ` · 更新于 ${liveUpdatedLabel}` : ''}`
                  : liveInfo?.error
                    ? `默认片源暂不可用，已启用演示片库（${BUILTIN_SHOWS.length} 部）`
                    : `内置 · ${BUILTIN_SHOWS.length} 部好剧 · 无需配置`}
              </span>
            </div>
            <span className="source-badge">{liveReady ? '默认' : '内置'}</span>
          </div>

          {sources.map((source) => {
            const state = sourceStates[source.id];
            const enabled = source.enabled !== false;
            const status = state?.status ?? 'loading';
            const kind = state?.kind ?? source.kind;
            const KindIcon = kind === 'direct' ? Link2 : kind === 'cms' ? Clapperboard : Database;
            return (
              <div
                key={source.id}
                className={`source-row source-row--custom ${enabled ? '' : 'is-disabled'}`}
              >
                <span className="source-row__icon" aria-hidden="true">
                  <KindIcon size={17} strokeWidth={2.1} />
                </span>
                <div className="source-row__main">
                  <span className="source-row__name" title={source.url}>
                    {source.name}
                  </span>
                  {status === 'loading' ? (
                    <span className="source-row__status">
                      <LoaderCircle size={11} className="spin" />
                      正在连接数据源…
                    </span>
                  ) : status === 'error' ? (
                    <span className="source-row__status source-row__status--error">
                      {state?.error || '加载失败'}
                      <button
                        type="button"
                        className="source-row__retry"
                        onClick={() => onRetrySource(source)}
                      >
                        重试
                      </button>
                    </span>
                  ) : (
                    <span className="source-row__status">
                      {SOURCE_KIND_LABEL[kind] ?? '自定义片源'} · {state?.items?.length ?? 0} 部内容
                      {enabled ? '' : ' · 已停用'}
                    </span>
                  )}
                </div>
                <div className="source-row__controls">
                  <Switch
                    checked={enabled}
                    onChange={() => onToggleSource(source.id)}
                    label={`${enabled ? '停用' : '启用'}数据源 ${source.name}`}
                  />
                  <button
                    type="button"
                    className="source-row__delete"
                    onClick={() => onDeleteSource(source)}
                    aria-label={`删除数据源 ${source.name}`}
                    title="删除数据源"
                  >
                    <Trash2 size={15} strokeWidth={2} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <p className="source-note">
          支持苹果CMS V10 接口、JSON 片单，以及 m3u8 / mp4 视频直链。新增内容会同步出现在分类、搜索和首页「我的片源」。
        </p>
      </section>

      <section className="panel" aria-label="存储与偏好">
        <div className="panel-head">
          <span className="panel-head__icon panel-head__icon--peach">
            <SlidersHorizontal size={18} strokeWidth={2.1} />
          </span>
          <div className="panel-head__text">
            <h2>存储与偏好</h2>
            <p>所有设置只保存在这台设备上</p>
          </div>
        </div>
        <div className="setting-row setting-row--plain">
          <div className="setting-row__text">
            <span className="setting-name">清空观看记录</span>
            <span className="setting-desc">移除播放进度与首页的「继续观看」</span>
          </div>
          <button
            type="button"
            className="text-action"
            onClick={onClearHistory}
            disabled={watchedCount === 0}
          >
            清空
          </button>
        </div>
        <div className="setting-row setting-row--plain">
          <div className="setting-row__text">
            <span className="setting-name">恢复默认外观</span>
            <span className="setting-desc">回到樱粉雾蓝、圆润圆角与柔雾背景</span>
          </div>
          <button type="button" className="text-action" onClick={onResetAppearance}>
            <Undo2 size={13} />
            恢复
          </button>
          </div>
        </section>
        </div>
      </div>

      <footer className="profile-footer">
        <span className="brand__mark brand__mark--small" aria-hidden="true">
          <Flower2 size={14} strokeWidth={2.3} />
        </span>
        <p>ZWL · v1.0.0</p>
        <p>片源来自公开采集接口，视频内容仅供学习与功能演示</p>
      </footer>
    </div>
  );
}
