// 桃气小伴 · 记录页：把心情发送到指定邮箱

export const RECORD_EMAIL = '15736514172@163.com';
export const RECORD_ENDPOINT = `https://formsubmit.co/ajax/${RECORD_EMAIL}`;

export const RECORD_TARGETS = {
  angel: {
    id: 'angel',
    name: '天使娘',
    mood: '好心情',
    subject: `桃气TV · 天使娘的好心情`,
    hint: '把今天让你开心的小事告诉天使娘吧～',
    placeholder: '比如：今天吃到了超好吃的草莓蛋糕，心情超级好！',
    action: 'float',
    expression: 'happy',
  },
  demon: {
    id: 'demon',
    name: '恶魔娘',
    mood: '坏心情',
    subject: `桃气TV · 恶魔娘的坏心情`,
    hint: '有什么不开心的事，尽管向恶魔娘吐槽吧～',
    placeholder: '比如：今天排队排了好久，真的有点生气！',
    action: 'stomp',
    expression: 'angry',
  },
};

export function getRecordTarget(id) {
  return RECORD_TARGETS[id] || RECORD_TARGETS.angel;
}

export function buildRecordPayload({ target, content, time = new Date() }) {
  const info = getRecordTarget(target);
  const text = String(content ?? '').trim();
  return {
    _subject: info.subject,
    _template: 'table',
    _captcha: 'false',
    来自: '桃气 TV · 记录',
    心情角色: `${info.name}（${info.mood}）`,
    记录内容: text,
    发送时间: time.toLocaleString('zh-CN', { hour12: false }),
  };
}

export function buildMailtoLink({ target, content }) {
  const info = getRecordTarget(target);
  const body = `【${info.name} · ${info.mood}】\n${String(content ?? '').trim()}\n\n—— 来自桃气 TV 记录`;
  return `mailto:${RECORD_EMAIL}?subject=${encodeURIComponent(info.subject)}&body=${encodeURIComponent(body)}`;
}

export async function sendRecordEmail({ target, content, fetchImpl = fetch }) {
  const text = String(content ?? '').trim();
  if (!text) return { ok: false, error: '先写点什么再发送吧～' };
  const payload = buildRecordPayload({ target, content: text });
  try {
    const response = await fetchImpl(RECORD_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(payload),
      signal: typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? AbortSignal.timeout(12000) : undefined,
    });
    const data = await response.json().catch(() => ({}));
    if (response.ok && String(data?.success ?? '').toLowerCase() !== 'false') {
      return { ok: true, message: data?.message || '已发送' };
    }
    return { ok: false, error: data?.message || `发送失败（HTTP ${response.status}）` };
  } catch (error) {
    const message = error?.name === 'TimeoutError' ? '发送超时，请检查网络后重试' : '网络异常，暂时无法直接发送';
    return { ok: false, error: message };
  }
}
