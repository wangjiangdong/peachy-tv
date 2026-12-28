import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Home,
  LoaderCircle,
  Mic,
  Music,
  RotateCcw,
  Settings,
  Shirt,
  Sparkles,
  Square,
  Volume2,
} from 'lucide-react';
import CartoonCharacter from './CartoonCharacter';
import EnvironmentScene from './EnvironmentScene';
import {
  CLICK_REACTIONS,
  DEFAULT_GAME_SETTINGS,
  ENVIRONMENTS,
  HAIR_STYLES,
  OUTFITS,
  SHOES,
  getEnvironment,
  getHair,
  getOutfit,
  getShoes,
  nextInList,
  sanitizeGameSettings,
} from '../../data/companion';
import { EASTER_EGG_COUNT, findEasterEgg } from '../../data/easterEggs';
import { usePersistentState } from '../../hooks/usePersistentState';
import { STORAGE_KEYS } from '../../lib/theme';
import {
  VOICE_TIMBRES,
  cancelSpeech,
  classifyMusic,
  getRecognitionCtor,
  getTimbre,
  isRecognitionSupported,
  searchMusicPreview,
  speakText,
} from '../../lib/voice';

const GAME_TABS = [
  { id: 'home', label: '首页', icon: Home },
  { id: 'wardrobe', label: '换装', icon: Shirt },
  { id: 'settings', label: '设置', icon: Settings },
];

const WELCOME_TEXT = '嗨～我是桃气小伴！点我开始聊天吧，也可以对我说「播放音乐」哦～';
const IDLE_MUSIC = { status: 'idle', song: '', title: '', artist: '', genre: null, source: '', message: '' };
const QUICK_PROMPTS = ['播放音乐', '跳个舞', '王姜东', '古风', '换环境'];
const SONG_SUGGESTIONS = ['青花瓷', '小星星', '双截棍'];
const PERSIST_DANCE_ACTIONS = new Set(['guofengDance', 'cuteDance', 'coolDance']);

function FxLayer({ fx }) {
  if (!fx) return null;
  return (
    <div className="fx-layer" key={fx.id} aria-hidden="true">
      {fx.hearts
        ? Array.from({ length: 9 }).map((_, index) => (
            <span
              key={`heart-${index}`}
              className="fx-heart"
              style={{
                left: `${10 + index * 9}%`,
                animationDelay: `${(index % 5) * 0.09}s`,
                fontSize: `${15 + (index % 3) * 8}px`,
              }}
            >
              ♥
            </span>
          ))
        : null}
      {fx.confetti
        ? Array.from({ length: 16 }).map((_, index) => (
            <span
              key={`confetti-${index}`}
              className={`fx-confetti fx-confetti--${index % 4}`}
              style={{
                left: `${5 + index * 5.8}%`,
                animationDelay: `${(index % 6) * 0.06}s`,
              }}
            />
          ))
        : null}
    </div>
  );
}

// 本地旋律合成：在线试听不可用时的兜底伴奏
function createSynth(genreId) {
  if (typeof window === 'undefined') return null;
  const AudioCtor = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtor) return null;
  const patterns = {
    guofeng: {
      noteLen: 0.5,
      type: 'triangle',
      gain: 0.075,
      notes: [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 440.0, 392.0, 329.63, 293.66],
      bass: [130.81, 146.83, 164.81, 196.0],
    },
    cute: {
      noteLen: 0.23,
      type: 'square',
      gain: 0.035,
      notes: [523.25, 659.25, 783.99, 659.25, 880.0, 783.99, 659.25, 587.33, 523.25, 659.25, 783.99, 1046.5],
      bass: [261.63, 293.66, 329.63, 392.0],
    },
    cool: {
      noteLen: 0.28,
      type: 'sawtooth',
      gain: 0.04,
      notes: [220.0, 220.0, 261.63, 293.66, 220.0, 329.63, 293.66, 261.63],
      bass: [110.0, 110.0, 130.81, 146.83],
    },
    pop: {
      noteLen: 0.34,
      type: 'triangle',
      gain: 0.07,
      notes: [261.63, 329.63, 392.0, 440.0, 392.0, 329.63, 293.66, 261.63],
      bass: [130.81, 164.81, 196.0, 174.61],
    },
  };
  const pattern = patterns[genreId] || patterns.pop;
  let ctx;
  try {
    ctx = new AudioCtor();
  } catch {
    return null;
  }
  const master = ctx.createGain();
  master.gain.value = 0.9;
  master.connect(ctx.destination);
  let step = 0;
  const playTone = (freq, duration, type, gainValue) => {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainValue, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration * 0.92);
    osc.connect(gain);
    gain.connect(master);
    osc.start(now);
    osc.stop(now + duration);
  };
  const playStep = () => {
    try {
      const note = pattern.notes[step % pattern.notes.length];
      playTone(note, pattern.noteLen, pattern.type, pattern.gain);
      if (step % 2 === 0) {
        const bass = pattern.bass[Math.floor(step / 2) % pattern.bass.length];
        playTone(bass, pattern.noteLen * 1.6, 'sine', pattern.gain * 0.9);
      }
      step += 1;
    } catch {
      // 忽略单次合成失败
    }
  };
  try {
    ctx.resume?.();
  } catch {
    // 忽略
  }
  playStep();
  const timer = setInterval(playStep, pattern.noteLen * 1000);
  return { ctx, timer };
}

export default function GameApp({ onBack }) {
  const [game, setGame] = usePersistentState(
    STORAGE_KEYS.game,
    DEFAULT_GAME_SETTINGS,
    sanitizeGameSettings,
  );
  const [tab, setTab] = useState('home');
  const [bubble, setBubble] = useState(WELCOME_TEXT);
  const [expression, setExpression] = useState('happy');
  const [action, setAction] = useState('idle');
  const [actionKey, setActionKey] = useState(0);
  const [accessory, setAccessory] = useState('none');
  const [speaking, setSpeaking] = useState(false);
  const [listenMode, setListenMode] = useState(false);
  const [listening, setListening] = useState(false);
  const [micError, setMicError] = useState('');
  const [awaitingSong, setAwaitingSong] = useState(false);
  const [music, setMusic] = useState(IDLE_MUSIC);
  const [fx, setFx] = useState(null);
  const [draft, setDraft] = useState('');

  const micSupported = useMemo(() => isRecognitionSupported(), []);
  const timbre = getTimbre(game.voiceId);
  const hair = getHair(game.hair);
  const outfit = getOutfit(game.outfit);
  const shoes = getShoes(game.shoes);
  const environment = getEnvironment(game.environment);

  const gameRef = useRef(game);
  const bubbleRef = useRef(bubble);
  const speakingRef = useRef(speaking);
  const musicRef = useRef(music);
  const pendingMusicRef = useRef(false);
  const recognitionRef = useRef(null);
  const speakTokenRef = useRef(0);
  const musicTokenRef = useRef(0);
  const actionTimerRef = useRef(null);
  const fxTimerRef = useRef(null);
  const audioRef = useRef(null);
  const synthRef = useRef(null);
  const clickIndexRef = useRef(0);
  const genrePickRef = useRef({});
  const processInputRef = useRef(null);

  gameRef.current = game;
  bubbleRef.current = bubble;
  speakingRef.current = speaking;
  musicRef.current = music;

  const triggerFx = useCallback((payload) => {
    clearTimeout(fxTimerRef.current);
    setFx({ id: Date.now() + Math.random(), ...payload });
    fxTimerRef.current = setTimeout(() => setFx(null), 2600);
  }, []);

  const triggerAction = useCallback((name, { persist = false } = {}) => {
    clearTimeout(actionTimerRef.current);
    setAction(name);
    setActionKey((key) => key + 1);
    if (!persist) {
      actionTimerRef.current = setTimeout(() => {
        setAction((current) => (current === name ? 'idle' : current));
      }, 2400);
    }
  }, []);

  const stopAudioElement = useCallback(() => {
    const audio = audioRef.current;
    audioRef.current = null;
    if (audio) {
      try {
        audio.pause();
        audio.removeAttribute('src');
        audio.load?.();
      } catch {
        // 忽略
      }
    }
  }, []);

  const stopSynthNow = useCallback(() => {
    const synth = synthRef.current;
    synthRef.current = null;
    if (synth) {
      clearInterval(synth.timer);
      try {
        synth.ctx.close();
      } catch {
        // 忽略
      }
    }
  }, []);

  const runSpeech = useCallback(
    (text, { timbreId, onDone } = {}) => {
      const content = String(text ?? '').trim();
      if (!content) {
        onDone?.();
        return;
      }
      const token = ++speakTokenRef.current;
      setBubble(content);
      setSpeaking(true);
      cancelSpeech();
      speakText(content, {
        timbreId: timbreId || gameRef.current.voiceId,
        onStart: () => {
          if (speakTokenRef.current === token) setSpeaking(true);
        },
        onEnd: () => {
          if (speakTokenRef.current !== token) return;
          setSpeaking(false);
          onDone?.();
          const activeMusic = musicRef.current;
          if (activeMusic.status === 'playing' && activeMusic.genre) {
            setExpression(activeMusic.genre.expression);
            triggerAction(activeMusic.genre.action, { persist: true });
          }
        },
      });
    },
    [triggerAction],
  );

  const stopMusic = useCallback(
    ({ silent = false } = {}) => {
      musicTokenRef.current += 1;
      stopAudioElement();
      stopSynthNow();
      const wasActive = musicRef.current.status !== 'idle';
      setMusic(IDLE_MUSIC);
      if (wasActive) {
        setAction('idle');
        setBubble('音乐停啦～还想听什么可以再告诉我哦');
        if (!silent) triggerAction('wave');
      }
    },
    [stopAudioElement, stopSynthNow, triggerAction],
  );

  const resumeBlockedMusic = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio
      .play()
      .then(() => {
        setMusic((prev) => (prev.status === 'blocked' ? { ...prev, status: 'playing', message: '' } : prev));
      })
      .catch(() => {
        // 仍然无法播放，保持提示
      });
  }, []);

  const playSong = useCallback(
    async (rawName) => {
      const song = String(rawName ?? '').trim().slice(0, 60);
      if (!song) return;
      musicTokenRef.current += 1;
      const token = musicTokenRef.current;
      speakTokenRef.current += 1;
      cancelSpeech();
      setSpeaking(false);
      stopAudioElement();
      stopSynthNow();

      const genre = classifyMusic(song);
      const choices = genre.outfits;
      const pickCount = genrePickRef.current[genre.id] || 0;
      genrePickRef.current[genre.id] = pickCount + 1;
      const nextOutfit = choices[pickCount % choices.length] || 'tshirt';

      setGame((prev) => ({ ...prev, outfit: nextOutfit }));
      setExpression(genre.expression);
      triggerAction(genre.action, { persist: true });
      setBubble(`好呀～为你播放《${song}》！${genre.bubble}`);
      setMusic({
        status: 'loading',
        song,
        title: song,
        artist: '',
        genre,
        source: '',
        message: '正在连接音乐…',
      });

      let preview = null;
      try {
        preview = await searchMusicPreview(song);
      } catch {
        preview = null;
      }
      if (musicTokenRef.current !== token) return;

      if (preview?.previewUrl) {
        const audio = new Audio(preview.previewUrl);
        audio.loop = true;
        audio.volume = 0.85;
        audioRef.current = audio;
        audio.addEventListener('error', () => {
          if (musicTokenRef.current !== token || audioRef.current !== audio) return;
          audioRef.current = null;
          const synth = createSynth(genre.id);
          if (musicTokenRef.current !== token) {
            if (synth) {
              clearInterval(synth.timer);
              try {
                synth.ctx.close();
              } catch {
                // 忽略
              }
            }
            return;
          }
          if (synth) {
            synthRef.current = synth;
            setMusic({
              status: 'playing',
              song,
              title: song,
              artist: '',
              genre,
              source: 'local',
              message: '在线试听暂时不可用，已切换成本地旋律',
            });
          }
        });
        try {
          await audio.play();
          if (musicTokenRef.current !== token) {
            audio.pause();
            return;
          }
          setMusic({
            status: 'playing',
            song,
            title: preview.title || song,
            artist: preview.artist || '',
            genre,
            source: 'online',
            message: '',
          });
          return;
        } catch (error) {
          if (musicTokenRef.current !== token) return;
          // 自动播放被浏览器拦截时保留音频，让用户点一下按钮继续
          if (error?.name === 'NotAllowedError' && audioRef.current === audio) {
            setMusic({
              status: 'blocked',
              song,
              title: preview.title || song,
              artist: preview.artist || '',
              genre,
              source: 'online',
              message: '点击「播放」继续',
            });
            return;
          }
          stopAudioElement();
        }
      }

      if (musicTokenRef.current !== token) return;
      const synth = createSynth(genre.id);
      if (synth) {
        synthRef.current = synth;
        setMusic({
          status: 'playing',
          song,
          title: song,
          artist: '',
          genre,
          source: 'local',
          message: '在线试听不可用，已用本地旋律为你伴奏',
        });
      } else {
        setMusic({
          status: 'error',
          song,
          title: song,
          artist: '',
          genre,
          source: '',
          message: '当前设备无法播放音乐，但我还会继续为你跳舞～',
        });
      }
    },
    [setGame, stopAudioElement, stopSynthNow, triggerAction],
  );

  const applyEffect = useCallback(
    (effect = {}) => {
      if (effect.voice && VOICE_TIMBRES.some((item) => item.id === effect.voice)) {
        setGame((prev) => ({ ...prev, voiceId: effect.voice }));
      }
      if (effect.outfit || effect.hair || effect.shoes || effect.environment) {
        setGame((prev) => {
          const next = { ...prev };
          if (effect.outfit === 'next') next.outfit = nextInList(OUTFITS, prev.outfit).id;
          else if (effect.outfit === 'random') {
            const pool = OUTFITS.filter((item) => item.id !== prev.outfit);
            next.outfit = pool[Math.floor(Math.random() * pool.length)]?.id || prev.outfit;
          } else if (OUTFITS.some((item) => item.id === effect.outfit)) next.outfit = effect.outfit;

          if (effect.hair === 'next') next.hair = nextInList(HAIR_STYLES, prev.hair).id;
          else if (effect.hair === 'random') next.hair = HAIR_STYLES[Math.floor(Math.random() * HAIR_STYLES.length)].id;
          else if (HAIR_STYLES.some((item) => item.id === effect.hair)) next.hair = effect.hair;

          if (effect.shoes === 'next') next.shoes = nextInList(SHOES, prev.shoes).id;
          else if (effect.shoes === 'random') next.shoes = SHOES[Math.floor(Math.random() * SHOES.length)].id;
          else if (SHOES.some((item) => item.id === effect.shoes)) next.shoes = effect.shoes;

          if (effect.environment === 'next') next.environment = nextInList(ENVIRONMENTS, prev.environment).id;
          else if (effect.environment === 'random') {
            next.environment = ENVIRONMENTS[Math.floor(Math.random() * ENVIRONMENTS.length)].id;
          } else if (ENVIRONMENTS.some((item) => item.id === effect.environment)) {
            next.environment = effect.environment;
          }
          return next;
        });
      }
      if (effect.accessory === 'angel' || effect.accessory === 'demon' || effect.accessory === 'none') {
        setAccessory(effect.accessory);
      }
      if (effect.expression) setExpression(effect.expression);
      if (effect.action) {
        triggerAction(effect.action, { persist: PERSIST_DANCE_ACTIONS.has(effect.action) });
      }
      if (effect.hearts || effect.confetti) {
        triggerFx({ hearts: effect.hearts, confetti: effect.confetti });
      }
    },
    [setGame, triggerAction, triggerFx],
  );

  const processInput = useCallback(
    (rawText) => {
      const text = String(rawText ?? '').trim();
      if (!text) return;
      setMicError('');

      if (pendingMusicRef.current) {
        if (/^(取消|不听了|算了|不要|不用了)$/.test(text.replace(/\s+/g, ''))) {
          pendingMusicRef.current = false;
          setAwaitingSong(false);
          setBubble('好呀～想听的时候再告诉我吧');
          triggerAction('wave');
          return;
        }
        pendingMusicRef.current = false;
        setAwaitingSong(false);
        playSong(text);
        return;
      }

      const egg = findEasterEgg(text);
      if (egg) {
        const effect = egg.effect || {};
        if (effect.requestMusic) {
          pendingMusicRef.current = true;
          setAwaitingSong(true);
          setExpression(effect.expression || 'happy');
          triggerAction(effect.action || 'wave');
          runSpeech(egg.reply);
          return;
        }
        applyEffect(effect);
        runSpeech(egg.reply, { timbreId: effect.voice || gameRef.current.voiceId });
        return;
      }

      // 没有命中彩蛋时，用当前音色重复听到的这句话
      setExpression('happy');
      triggerAction('talk');
      runSpeech(text);
    },
    [applyEffect, playSong, runSpeech, triggerAction],
  );
  processInputRef.current = processInput;

  // 语音识别：聆听 → 识别出一句 → 暂停聆听并开始重复 → 说完后（连续聆听开启时）自动继续听
  useEffect(() => {
    if (!listenMode || !micSupported || speaking) return undefined;
    const Ctor = getRecognitionCtor();
    if (!Ctor) return undefined;
    let disposed = false;
    let rec;
    try {
      rec = new Ctor();
    } catch {
      setMicError('当前环境无法启动语音识别，可以用文字和我聊天哦');
      setListenMode(false);
      return undefined;
    }
    rec.lang = 'zh-CN';
    rec.continuous = false;
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.onstart = () => {
      if (!disposed) setListening(true);
    };
    rec.onresult = (event) => {
      if (disposed) return;
      let transcript = '';
      try {
        transcript = Array.from(event.results || [])
          .map((result) => result?.[0]?.transcript || '')
          .join('')
          .trim();
      } catch {
        transcript = '';
      }
      if (!transcript) return;
      if (!gameRef.current.autoListen) setListenMode(false);
      processInputRef.current?.(transcript);
    };
    rec.onerror = (event) => {
      if (disposed) return;
      const code = event?.error || '';
      if (code === 'not-allowed' || code === 'service-not-allowed') {
        setMicError('麦克风权限未开启或语音识别不可用，可以直接在下方输入文字哦');
        setListenMode(false);
      } else if (code === 'audio-capture') {
        setMicError('没有检测到麦克风，可以在下方输入文字哦');
        setListenMode(false);
      } else if (code !== 'no-speech' && code !== 'aborted') {
        setMicError('语音识别暂时不可用，可以再试一次或用文字输入哦');
      }
    };
    rec.onend = () => {
      if (!disposed) setListening(false);
    };
    recognitionRef.current = rec;
    try {
      rec.start();
    } catch {
      setMicError('语音识别启动失败，请稍后再试或使用文字输入');
      setListenMode(false);
    }
    return () => {
      disposed = true;
      recognitionRef.current = null;
      try {
        rec.onresult = null;
        rec.onerror = null;
        rec.onend = null;
        rec.onstart = null;
        rec.abort?.();
      } catch {
        // 忽略
      }
      setListening(false);
    };
  }, [listenMode, speaking, micSupported]);

  // 切换底部页面时回到顶部
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [tab]);

  // 离开游戏页时清理语音、音乐与计时器
  useEffect(() => {
    return () => {
      speakTokenRef.current += 1;
      cancelSpeech();
      clearTimeout(actionTimerRef.current);
      clearTimeout(fxTimerRef.current);
      musicTokenRef.current += 1;
      try {
        recognitionRef.current?.abort?.();
      } catch {
        // 忽略
      }
      const audio = audioRef.current;
      if (audio) {
        try {
          audio.pause();
        } catch {
          // 忽略
        }
      }
      const synth = synthRef.current;
      if (synth) {
        clearInterval(synth.timer);
        try {
          synth.ctx.close();
        } catch {
          // 忽略
        }
      }
    };
  }, []);

  const toggleListening = useCallback(() => {
    setMicError('');
    if (listenMode || listening) {
      setListenMode(false);
      return;
    }
    if (!micSupported) {
      setMicError('当前浏览器不支持语音识别，可以在下方输入文字，我一样会学你说哦');
      return;
    }
    setListenMode(true);
  }, [listenMode, listening, micSupported]);

  const handlePetClick = useCallback(() => {
    const reaction = CLICK_REACTIONS[clickIndexRef.current % CLICK_REACTIONS.length];
    clickIndexRef.current += 1;
    setExpression(reaction.expression);
    triggerAction(reaction.action);
    if (reaction.action === 'heart') triggerFx({ hearts: true });
    runSpeech(reaction.line);
  }, [runSpeech, triggerAction, triggerFx]);

  const selectPart = useCallback(
    (kind, id) => {
      setGame((prev) => ({ ...prev, [kind]: id }));
      if (kind === 'hair') {
        const next = getHair(id);
        setBubble(`换成「${next.name}」啦，是不是很合适～`);
      } else if (kind === 'outfit') {
        const next = getOutfit(id);
        setBubble(`换上「${next.name}」！转个圈给你看～`);
        if (next.id === 'lolita' || next.id === 'jk') triggerFx({ hearts: true });
      } else {
        const next = getShoes(id);
        setBubble(`穿上「${next.name}」，走两步轻快多啦～`);
      }
      setExpression('happy');
      triggerAction('spin');
    },
    [setGame, triggerAction, triggerFx],
  );

  const selectEnvironment = useCallback(
    (id) => {
      const next = getEnvironment(id);
      setGame((prev) => ({ ...prev, environment: next.id }));
      setExpression(next.reaction.expression);
      triggerAction(next.reaction.action);
      setBubble(next.reaction.line);
      if (next.id === 'stage') triggerFx({ confetti: true });
      if (next.id === 'cloud') triggerFx({ hearts: true });
    },
    [setGame, triggerAction, triggerFx],
  );

  const selectVoice = useCallback(
    (voice) => {
      setGame((prev) => ({ ...prev, voiceId: voice.id }));
      setExpression('happy');
      triggerAction('wave');
      runSpeech(`你好呀，我是你的小伴，现在是「${voice.name}」的声音～`, { timbreId: voice.id });
    },
    [runSpeech, setGame, triggerAction],
  );

  const toggleAutoListen = useCallback(() => {
    const next = !gameRef.current.autoListen;
    setGame((prev) => ({ ...prev, autoListen: next }));
    if (!next) setListenMode(false);
  }, [setGame]);

  const resetCompanion = useCallback(() => {
    stopMusic({ silent: true });
    speakTokenRef.current += 1;
    cancelSpeech();
    setSpeaking(false);
    setListenMode(false);
    setMicError('');
    pendingMusicRef.current = false;
    setAwaitingSong(false);
    setGame(DEFAULT_GAME_SETTINGS);
    setAccessory('none');
    setExpression('happy');
    setAction('idle');
    setBubble(WELCOME_TEXT);
    setFx(null);
  }, [setGame, stopMusic]);

  const handleSubmit = (event) => {
    event.preventDefault();
    const text = draft.trim();
    if (!text) return;
    setDraft('');
    processInput(text);
  };

  const handleChip = (text) => {
    if (text === '取消') {
      setDraft('');
      processInput('取消');
      return;
    }
    processInput(text);
  };

  const isSinging = speaking || music.status === 'playing';
  const statusTitle = speaking
    ? '正在学你说…'
    : listening
      ? '我在听，继续说一句吧～'
      : listenMode
        ? '准备聆听…'
        : micSupported
          ? '点麦克风，我开始学你说话'
          : '当前浏览器不支持语音识别';
  const statusDetail =
    micError ||
    (micSupported
      ? `你说一句，我会用「${timbre.name}」的声音重复一句`
      : '可以在下方输入文字，我一样会重复你说的话');

  const character = (
    <CartoonCharacter
      hair={game.hair}
      outfit={game.outfit}
      shoes={game.shoes}
      expression={expression}
      action={action}
      actionKey={actionKey}
      speaking={isSinging}
      accessory={accessory}
      onClick={handlePetClick}
    />
  );

  return (
    <div className="game-shell">
      <header className="game-topbar">
        <button type="button" className="game-back" onClick={onBack} aria-label="返回入口">
          <ArrowLeft size={18} />
          <span>返回</span>
        </button>
        <div className="game-brand">
          <span className="game-brand__mark" aria-hidden="true">
            <Sparkles size={15} />
          </span>
          <strong>桃气小伴</strong>
        </div>
        <button
          type="button"
          className="game-voice-chip"
          onClick={() => setTab('settings')}
          aria-label={`当前音色 ${timbre.name}，点击切换`}
        >
          <Volume2 size={14} />
          <span>{timbre.name}</span>
        </button>
      </header>

      <main className={`game-main game-main--${tab}`}>
        {tab === 'home' ? (
          <div className="game-home">
            <section className="game-stage-card" aria-label="桃气小伴互动舞台">
              <EnvironmentScene environment={game.environment}>
                <div className="game-stage-banner">
                  {awaitingSong ? (
                    <span className="game-prompt">
                      <Music size={13} aria-hidden="true" /> 点歌中：想听什么歌曲呀？
                    </span>
                  ) : (
                    <span className="game-place-tag">
                      <Sparkles size={13} aria-hidden="true" /> {environment.name}
                    </span>
                  )}
                </div>
                <div
                  className={`game-bubble ${speaking ? 'is-speaking' : ''}`}
                  role="status"
                  aria-live="polite"
                >
                  {bubble}
                </div>
                {character}
                <FxLayer fx={fx} />
              </EnvironmentScene>
            </section>

            <p className="game-caption">
              <strong>{outfit.name}</strong>
              <span>{hair.name}</span>
              <span>{shoes.name}</span>
            </p>

            <section className="game-talk-card" aria-label="语音互动">
              <div className="game-talk">
                <button
                  type="button"
                  className={`mic-btn ${listenMode ? 'is-on' : ''} ${listening ? 'is-listening' : ''}`}
                  onClick={toggleListening}
                  aria-label={listenMode ? '停止语音聆听' : '开始语音聆听'}
                  aria-pressed={listenMode}
                >
                  {listenMode && !listening && !speaking ? (
                    <LoaderCircle size={26} className="spin" aria-hidden="true" />
                  ) : (
                    <Mic size={26} aria-hidden="true" />
                  )}
                  <span className="mic-btn__ring" aria-hidden="true" />
                </button>
                <div className="game-talk__text">
                  <strong>{statusTitle}</strong>
                  <span>{statusDetail}</span>
                </div>
              </div>

              <form className="game-ask" onSubmit={handleSubmit}>
                <label className="sr-only" htmlFor="game-ask-input">
                  {awaitingSong ? '输入想听的歌名' : '输入想说的话'}
                </label>
                <input
                  id="game-ask-input"
                  type="text"
                  value={draft}
                  onChange={(event) => setDraft(event.target.value)}
                  placeholder={awaitingSong ? '输入歌名，比如：青花瓷' : '打字也可以，我会重复你说的话～'}
                  maxLength={60}
                  autoComplete="off"
                />
                <button type="submit" className="game-send" disabled={!draft.trim()}>
                  说给我听
                </button>
              </form>

              <div className="game-chips" aria-label="快捷指令">
                {awaitingSong
                  ? SONG_SUGGESTIONS.map((item) => (
                      <button key={item} type="button" className="game-chip" onClick={() => handleChip(item)}>
                        {item}
                      </button>
                    ))
                  : QUICK_PROMPTS.map((item) => (
                      <button key={item} type="button" className="game-chip" onClick={() => handleChip(item)}>
                        {item}
                      </button>
                    ))}
                {awaitingSong ? (
                  <button type="button" className="game-chip game-chip--ghost" onClick={() => handleChip('取消')}>
                    取消
                  </button>
                ) : null}
              </div>
            </section>
          </div>
        ) : null}

        {tab === 'wardrobe' ? (
          <div className="wardrobe-layout">
            <section className="wardrobe-preview" aria-label="换装预览">
              <EnvironmentScene environment={game.environment} compact>
                <div className="game-bubble game-bubble--small" role="status" aria-live="polite">
                  {bubble}
                </div>
                {character}
                <FxLayer fx={fx} />
              </EnvironmentScene>
              <p className="wardrobe-now">
                {hair.name} · {outfit.name} · {shoes.name} · {environment.name}
              </p>
            </section>

            <div className="wardrobe-options">
              <section className="option-card" aria-label="发型">
                <div className="option-card__head">
                  <h2>发型</h2>
                  <span>共 {HAIR_STYLES.length} 款</span>
                </div>
                <div className="option-grid">
                  {HAIR_STYLES.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      className={`option-btn ${game.hair === item.id ? 'is-active' : ''}`}
                      aria-pressed={game.hair === item.id}
                      onClick={() => selectPart('hair', item.id)}
                    >
                      <span className="option-btn__swatch" style={{ background: item.color }} aria-hidden="true" />
                      <span className="option-btn__name">{item.name}</span>
                      <span className="option-btn__desc">{item.desc}</span>
                    </button>
                  ))}
                </div>
              </section>

              <section className="option-card" aria-label="服装">
                <div className="option-card__head">
                  <h2>服装</h2>
                  <span>共 {OUTFITS.length} 套</span>
                </div>
                <div className="option-grid">
                  {OUTFITS.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      className={`option-btn ${game.outfit === item.id ? 'is-active' : ''}`}
                      aria-pressed={game.outfit === item.id}
                      onClick={() => selectPart('outfit', item.id)}
                    >
                      <span className="option-btn__swatch" style={{ background: item.color }} aria-hidden="true" />
                      <span className="option-btn__name">{item.name}</span>
                      <span className="option-btn__desc">{item.desc}</span>
                    </button>
                  ))}
                </div>
              </section>

              <section className="option-card" aria-label="鞋子">
                <div className="option-card__head">
                  <h2>鞋子</h2>
                  <span>共 {SHOES.length} 双</span>
                </div>
                <div className="option-grid">
                  {SHOES.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      className={`option-btn ${game.shoes === item.id ? 'is-active' : ''}`}
                      aria-pressed={game.shoes === item.id}
                      onClick={() => selectPart('shoes', item.id)}
                    >
                      <span
                        className="option-btn__swatch option-btn__swatch--ring"
                        style={{ background: item.color }}
                        aria-hidden="true"
                      />
                      <span className="option-btn__name">{item.name}</span>
                      <span className="option-btn__desc">{item.desc}</span>
                    </button>
                  ))}
                </div>
              </section>

              <section className="option-card" aria-label="环境">
                <div className="option-card__head">
                  <h2>环境</h2>
                  <span>共 {ENVIRONMENTS.length} 个场景</span>
                </div>
                <div className="option-grid option-grid--env">
                  {ENVIRONMENTS.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      className={`option-btn option-btn--env env-swatch--${item.id} ${
                        game.environment === item.id ? 'is-active' : ''
                      }`}
                      aria-pressed={game.environment === item.id}
                      onClick={() => selectEnvironment(item.id)}
                    >
                      <span className="option-btn__name">{item.name}</span>
                      <span className="option-btn__desc">{item.desc}</span>
                    </button>
                  ))}
                </div>
              </section>
            </div>
          </div>
        ) : null}

        {tab === 'settings' ? (
          <div className="settings-stack">
            <section className="game-panel" aria-label="声音音色">
              <div className="game-panel__head">
                <h2>声音音色</h2>
                <span>共 {VOICE_TIMBRES.length} 种 · 当前：{timbre.name}</span>
              </div>
              <p className="game-panel__hint">点击任意音色即可切换，并会试听一句；切换后你说话我会用这个声音重复。</p>
              <div className="voice-grid" role="radiogroup" aria-label="选择音色">
                {VOICE_TIMBRES.map((voice) => (
                  <button
                    key={voice.id}
                    type="button"
                    role="radio"
                    aria-checked={voice.id === timbre.id}
                    className={`voice-option ${voice.id === timbre.id ? 'is-active' : ''}`}
                    onClick={() => selectVoice(voice)}
                  >
                    <span className="voice-option__name">{voice.name}</span>
                    <span className="voice-option__desc">{voice.desc}</span>
                    {voice.id === timbre.id ? (
                      <span className="voice-option__check" aria-hidden="true">
                        <Check size={13} strokeWidth={3} />
                      </span>
                    ) : null}
                  </button>
                ))}
              </div>
            </section>

            <section className="game-panel" aria-label="互动设置">
              <div className="game-panel__head">
                <h2>互动设置</h2>
              </div>
              <div className="game-setting-row">
                <div>
                  <strong>连续聆听</strong>
                  <span>开启后你说一句我重复一句，说完会自动继续听下一句</span>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={game.autoListen}
                  aria-label="连续聆听"
                  className={`switch ${game.autoListen ? 'is-on' : ''}`}
                  onClick={toggleAutoListen}
                >
                  <span className="switch__thumb" />
                </button>
              </div>
              <div className="game-setting-row">
                <div>
                  <strong>语音识别</strong>
                  <span>
                    {micSupported
                      ? '当前浏览器支持语音识别（Web Speech API）'
                      : '当前浏览器不支持语音识别，文字聊天与全部彩蛋仍可使用'}
                  </span>
                </div>
                <span className={`game-pill ${micSupported ? 'is-ok' : ''}`}>
                  {micSupported ? '可用' : '仅文字'}
                </span>
              </div>
            </section>

            <section className="game-panel" aria-label="彩蛋说明">
              <div className="game-panel__head">
                <h2>彩蛋与重置</h2>
                <span>{EASTER_EGG_COUNT} 个彩蛋</span>
              </div>
              <p className="game-panel__hint">
                已内置 {EASTER_EGG_COUNT} 个语音彩蛋：说「王姜东」会听到「我爱你」并冒出爱心；说「播放音乐」会先问你想听什么歌；播放古风 / 可爱 / 潮流音乐会分别换上淡青旗袍汉服、粉色 JK 洛丽塔和酷潮流外套。完整清单见仓库「彩蛋清单.md」。
              </p>
              <button type="button" className="game-reset" onClick={resetCompanion}>
                <RotateCcw size={15} aria-hidden="true" /> 恢复默认造型与设置
              </button>
            </section>
          </div>
        ) : null}
      </main>

      {music.status !== 'idle' ? (
        <div className={`music-bar ${music.status === 'playing' ? 'is-playing' : ''}`} role="status" aria-live="polite">
          <span className="music-bar__disc" aria-hidden="true">
            <Music size={17} />
          </span>
          <div className="music-bar__text">
            <strong>《{music.title || music.song}》</strong>
            <span>
              {music.status === 'loading'
                ? '正在连接音乐…'
                : music.status === 'blocked'
                  ? music.message || '点击播放继续'
                  : music.status === 'error'
                    ? music.message
                    : `${music.genre?.label || ''}${music.artist ? ` · ${music.artist}` : ''} · ${
                        music.source === 'online' ? '在线试听' : '本地旋律'
                      }`}
            </span>
          </div>
          {music.status === 'blocked' ? (
            <button type="button" className="music-bar__play" onClick={resumeBlockedMusic}>
              播放
            </button>
          ) : null}
          {music.status === 'playing' ? (
            <span className="music-bar__eq" aria-hidden="true">
              <i />
              <i />
              <i />
              <i />
            </span>
          ) : null}
          <button type="button" className="music-bar__stop" aria-label="停止音乐" onClick={() => stopMusic()}>
            <Square size={14} strokeWidth={2.6} aria-hidden="true" />
          </button>
        </div>
      ) : null}

      <nav className="game-nav" aria-label="小伴导航">
        <div className="game-nav__inner">
          {GAME_TABS.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                className={`game-nav__item ${active ? 'is-active' : ''}`}
                onClick={() => setTab(item.id)}
                aria-current={active ? 'page' : undefined}
              >
                <Icon size={20} strokeWidth={active ? 2.3 : 1.9} aria-hidden="true" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
