// ZWL · 方言朗读：使用浏览器内置语音合成（Web Speech API）把句子读出来

const DIALECT_LANGS = {
  guangdong: 'zh-HK',
};

function getSpeechApi() {
  if (typeof window === 'undefined') return null;
  const synth = window.speechSynthesis;
  if (!synth || typeof synth.speak !== 'function') return null;
  const Utterance =
    typeof SpeechSynthesisUtterance !== 'undefined'
      ? SpeechSynthesisUtterance
      : window.SpeechSynthesisUtterance;
  if (typeof Utterance !== 'function') return null;
  return { synth, Utterance };
}

export function isSpeechSupported() {
  return Boolean(getSpeechApi());
}

function resolveLang(dialectId) {
  return DIALECT_LANGS[dialectId] || 'zh-CN';
}

function pickChineseVoice(synth, lang) {
  if (typeof synth.getVoices !== 'function') return null;
  let voices = [];
  try {
    voices = synth.getVoices() || [];
  } catch {
    return null;
  }
  const chinese = voices.filter((voice) => /^zh|cmn/i.test(String(voice?.lang || '')));
  const target = lang.toLowerCase();
  return (
    chinese.find((voice) => String(voice.lang || '').toLowerCase() === target) ||
    chinese.find((voice) => /zh[-_]?cn|cmn/i.test(String(voice.lang || ''))) ||
    chinese[0] ||
    null
  );
}

export function speakDialectText(
  text,
  { dialectId = 'sichuan', rate = 0.96, pitch = 1.05, onStart, onEnd } = {},
) {
  const content = String(text ?? '').trim();
  if (!content) return false;
  const api = getSpeechApi();
  if (!api) return false;
  const { synth, Utterance } = api;
  try {
    synth.cancel();
  } catch {
    // 忽略取消异常，继续尝试朗读
  }
  const lang = resolveLang(dialectId);
  const utterance = new Utterance(content);
  utterance.lang = lang;
  utterance.rate = rate;
  utterance.pitch = pitch;
  utterance.volume = 1;
  const voice = pickChineseVoice(synth, lang);
  if (voice) {
    try {
      utterance.voice = voice;
    } catch {
      // 某些环境的语音对象不兼容时退回使用系统默认语音
    }
  }
  const finish = () => {
    if (typeof onEnd === 'function') onEnd();
  };
  utterance.onstart = () => {
    if (typeof onStart === 'function') onStart();
  };
  utterance.onend = finish;
  utterance.onerror = finish;
  try {
    synth.speak(utterance);
  } catch {
    return false;
  }
  return true;
}

export function stopSpeaking() {
  const api = getSpeechApi();
  if (!api) return false;
  try {
    api.synth.cancel();
    return true;
  } catch {
    return false;
  }
}
