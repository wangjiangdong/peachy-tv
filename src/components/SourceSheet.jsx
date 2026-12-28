import { useEffect, useRef, useState } from 'react';
import { Clapperboard, Database, Info, Link2, LoaderCircle, Plus, X } from 'lucide-react';
import { BUILTIN_SOURCE_NAME, validateSourceDraft } from '../lib/sources';

export default function SourceSheet({ existingSources, onSubmit, onClose }) {
  const [name, setName] = useState('');
  const [url, setUrl] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const nameRef = useRef(null);

  useEffect(() => {
    const timer = window.setTimeout(() => nameRef.current?.focus(), 80);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    const handleKey = (event) => {
      if (event.key === 'Escape' && !submitting) onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose, submitting]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submitting) return;
    setError('');
    let draft;
    try {
      draft = validateSourceDraft({ name, url }, [
        { name: BUILTIN_SOURCE_NAME },
        ...existingSources,
      ]);
    } catch (validationError) {
      setError(validationError.message || '请检查填写内容');
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit(draft);
    } catch (submitError) {
      setError(submitError?.message || '添加失败，请检查地址后重试');
      setSubmitting(false);
    }
  };

  return (
    <div
      className="sheet-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !submitting) onClose();
      }}
    >
      <div
        className="sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby="source-sheet-title"
      >
        <span className="sheet__handle" aria-hidden="true" />
        <div className="sheet__head">
          <div>
            <span className="sheet__kicker">DATA SOURCE · 数据源</span>
            <h2 id="source-sheet-title">添加数据源</h2>
          </div>
          <button
            type="button"
            className="icon-btn icon-btn--soft"
            onClick={onClose}
            disabled={submitting}
            aria-label="关闭"
          >
            <X size={18} strokeWidth={2.3} />
          </button>
        </div>

        <form className="source-form" onSubmit={handleSubmit} noValidate>
          <label className="field">
            <span className="field__label">名称</span>
            <input
              ref={nameRef}
              type="text"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="例如：我的追剧片源"
              maxLength={24}
              disabled={submitting}
              autoComplete="off"
            />
          </label>

          <label className="field">
            <span className="field__label">地址</span>
            <input
              type="text"
              inputMode="url"
              value={url}
              onChange={(event) => setUrl(event.target.value)}
              placeholder="https://example.com/api.php/provide/vod/"
              disabled={submitting}
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
            />
          </label>

          {error ? (
            <div className="form-error" role="alert">
              <Info size={15} strokeWidth={2.2} />
              <span>{error}</span>
            </div>
          ) : null}

          <div className="source-types">
            <div className="source-type">
              <span className="source-type__icon">
                <Clapperboard size={15} strokeWidth={2.1} />
              </span>
              <div>
                <strong>苹果CMS 接口</strong>
                <em>自动识别片单并解析选集</em>
              </div>
            </div>
            <div className="source-type">
              <span className="source-type__icon">
                <Link2 size={15} strokeWidth={2.1} />
              </span>
              <div>
                <strong>视频直链</strong>
                <em>.m3u8 / .mp4，添加即可播放</em>
              </div>
            </div>
            <div className="source-type">
              <span className="source-type__icon">
                <Database size={15} strokeWidth={2.1} />
              </span>
              <div>
                <strong>JSON 片单</strong>
                <em>{'数组或 { list: [...] } 结构'}</em>
              </div>
            </div>
          </div>

          <p className="source-form__hint">
            添加后会同步到分类、搜索与首页「我的片源」。若接口无法访问，请确认地址正确且允许跨域（CORS）。
          </p>

          <button
            type="submit"
            className="btn btn--primary btn--lg source-submit"
            disabled={submitting}
          >
            {submitting ? (
              <>
                <LoaderCircle size={17} className="spin" />
                正在连接数据源…
              </>
            ) : (
              <>
                <Plus size={17} strokeWidth={2.5} />
                添加数据源
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
