// 桃气小伴 · 记录页：把心情发送到指定邮箱
// 支持两个免后端通道：
//   1) Web3Forms（推荐，国内访问快，需要配置一次 Access Key）
//   2) FormSubmit（默认，首次需要在收件邮箱点击激活邮件，服务端响应较慢）

export const RECORD_EMAIL = '15736514172@163.com';
export const RECORD_ENDPOINT = `https://formsubmit.co/ajax/${RECORD_EMAIL}`;
export const WEB3FORMS_ENDPOINT = 'https://api.web3forms.com/submit';
export const RECORD_TIMEOUT_MS = 60000;
export const WEB3FORMS_TIMEOUT_MS = 15000;
export const ACTIVATION_GUIDE =
  '邮箱首次使用需要激活：请打开 15736514172@163.com 收件箱（含垃圾邮件/订阅邮件），找到 FormSubmit 发来的「Action Required: Activate FormSubmit」邮件，点击「ACTIVATE FORM」链接（只需一次），然后回来点「我已激活，重新发送」。';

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

function timeoutSignal(ms) {
  return typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? AbortSignal.timeout(ms) : undefined;
}

function formatTime(time) {
  return time.toLocaleString('zh-CN', { hour12: false });
}

// FormSubmit 使用 ASCII 字段名，避免中文键名被服务端丢弃
export function buildRecordPayload({ target, content, time = new Date() }) {
  const info = getRecordTarget(target);
  const text = String(content ?? '').trim();
  return {
    _subject: info.subject,
    _template: 'table',
    _captcha: 'false',
    from: '桃气 TV · 心情信箱',
    name: `${info.name}（${info.mood}）`,
    role: info.name,
    mood: info.mood,
    message: text,
    time: formatTime(time),
  };
}

export function buildWeb3FormsPayload({ target, content, accessKey, time = new Date() }) {
  const info = getRecordTarget(target);
  const text = String(content ?? '').trim();
  return {
    access_key: String(accessKey ?? '').trim(),
    subject: info.subject,
    from_name: '桃气 TV · 心情信箱',
    botcheck: '',
    name: `${info.name}（${info.mood}）`,
    role: info.name,
    mood: info.mood,
    message: text,
    time: formatTime(time),
  };
}

export function buildMailtoLink({ target, content }) {
  const info = getRecordTarget(target);
  const body = `【${info.name} · ${info.mood}】\n${String(content ?? '').trim()}\n\n—— 来自桃气 TV 记录`;
  return `mailto:${RECORD_EMAIL}?subject=${encodeURIComponent(info.subject)}&body=${encodeURIComponent(body)}`;
}

export function buildRecordText({ target, content }) {
  const info = getRecordTarget(target);
  return `收件人：${RECORD_EMAIL}\n主题：${info.subject}\n角色：${info.name}（${info.mood}）\n\n${String(content ?? '').trim()}\n\n—— 来自桃气 TV 记录`;
}

function translateWeb3Message(message) {
  const raw = String(message ?? '');
  if (/access key/i.test(raw)) return 'Access Key 无效或已失效，请到 web3forms.com 用收件邮箱重新获取后粘贴保存';
  if (/spam|blocked|block/i.test(raw)) return '提交被拦截，请稍后再试或换一个网络';
  if (/limit|quota|exceed/i.test(raw)) return '今日免费额度已用完，请明天再试或改用邮箱客户端发送';
  return raw || '发送失败';
}

export async function sendViaWeb3Forms({ target, content, accessKey, fetchImpl = fetch }) {
  const key = String(accessKey ?? '').trim();
  const text = String(content ?? '').trim();
  if (!key) {
    return { ok: false, channel: 'web3forms', error: '还没有配置 Web3Forms Access Key，请先在记录页「邮件通道设置」中保存' };
  }
  if (!text) return { ok: false, channel: 'web3forms', error: '先写点什么再发送吧～' };
  try {
    const response = await fetchImpl(WEB3FORMS_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(buildWeb3FormsPayload({ target, content: text, accessKey: key })),
      signal: timeoutSignal(WEB3FORMS_TIMEOUT_MS),
    });
    const data = await response.json().catch(() => ({}));
    if (response.ok && data?.success === true) {
      return { ok: true, channel: 'web3forms', message: data?.message || '已发送' };
    }
    return {
      ok: false,
      channel: 'web3forms',
      error: `Web3Forms 发送失败：${translateWeb3Message(data?.message) || `HTTP ${response.status}`}`,
    };
  } catch (error) {
    const message =
      error?.name === 'TimeoutError'
        ? '连接 Web3Forms 超时，请检查网络后重试'
        : '网络异常，暂时无法连接 Web3Forms，请检查网络后重试';
    return { ok: false, channel: 'web3forms', error: message };
  }
}

export async function sendViaFormSubmit({ target, content, fetchImpl = fetch }) {
  const text = String(content ?? '').trim();
  if (!text) return { ok: false, channel: 'formsubmit', error: '先写点什么再发送吧～' };
  try {
    const response = await fetchImpl(RECORD_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(buildRecordPayload({ target, content: text })),
      signal: timeoutSignal(RECORD_TIMEOUT_MS),
    });
    const data = await response.json().catch(() => ({}));
    const success = String(data?.success ?? '').toLowerCase();
    if (response.ok && success !== 'false') {
      return { ok: true, channel: 'formsubmit', message: data?.message || '已发送' };
    }
    const rawMessage = String(data?.message || `发送失败（HTTP ${response.status}）`);
    if (/activat/i.test(rawMessage)) {
      return {
        ok: false,
        channel: 'formsubmit',
        activationRequired: true,
        error: ACTIVATION_GUIDE,
        rawError: rawMessage,
      };
    }
    return { ok: false, channel: 'formsubmit', error: `邮件发送失败：${rawMessage}`, rawError: rawMessage };
  } catch (error) {
    const message =
      error?.name === 'TimeoutError'
        ? '等待邮件服务响应超时：默认通道此刻较慢，邮件可能仍在路上，请 1 分钟后查看邮箱（含垃圾邮件）；若未收到，请改用「配置 Web3Forms 通道」或「用 163 邮箱手动发送」'
        : '网络异常，暂时无法连接邮件服务，请检查网络后重试，或改用邮箱客户端手动发送';
    return { ok: false, channel: 'formsubmit', error: message };
  }
}

export async function sendRecordEmail({ target, content, accessKey = '', fetchImpl = fetch }) {
  const text = String(content ?? '').trim();
  if (!text) return { ok: false, error: '先写点什么再发送吧～' };
  if (String(accessKey ?? '').trim()) {
    return sendViaWeb3Forms({ target, content: text, accessKey, fetchImpl });
  }
  return sendViaFormSubmit({ target, content: text, fetchImpl });
}
