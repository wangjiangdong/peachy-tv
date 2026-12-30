import { Clapperboard, Gamepad2, MessagesSquare, Sparkles } from 'lucide-react';
import ZwlLogo from './ZwlLogo';

const CHOICES = [
  {
    id: 'video',
    label: '视频',
    en: 'VIDEO',
    desc: '韩剧 · 国产剧 · 日剧',
    icon: Clapperboard,
  },
  {
    id: 'game',
    label: '游戏',
    en: 'MUSIC',
    desc: '音乐播放器 · 听歌',
    icon: Gamepad2,
  },
  {
    id: 'record',
    label: '记录',
    en: 'VOICE',
    desc: '恶魔娘 · AI 助手',
    icon: MessagesSquare,
  },
];

export default function EntryScreen({ onSelect }) {
  return (
    <div className="entry-screen">
      <div className="entry-blob entry-blob--pink" aria-hidden="true" />
      <div className="entry-blob entry-blob--blue" aria-hidden="true" />
      <div className="entry-blob entry-blob--lilac" aria-hidden="true" />

      <header className="entry-brand">
        <ZwlLogo className="entry-brand__logo" />
        <p className="entry-brand__tag">
          <Sparkles size={13} aria-hidden="true" /> 把心动装进口袋
        </p>
      </header>

      <main className="entry-main">
        <p className="entry-kicker">ZWL MOMENTS</p>
        <h1 className="entry-title">今天想做什么呢？</h1>
        <p className="entry-sub">轻触圆形按钮，开启属于你的粉蓝时光</p>

        <div className="entry-choices" role="group" aria-label="选择要进入的页面">
          {CHOICES.map((choice) => {
            const Icon = choice.icon;
            return (
              <button
                key={choice.id}
                type="button"
                className={`entry-choice entry-choice--${choice.id}`}
                onClick={() => onSelect(choice.id)}
                data-choice={choice.id}
              >
                <span className="entry-choice__orb">
                  <span className="entry-choice__icon" aria-hidden="true">
                    <Icon size={40} strokeWidth={1.9} />
                  </span>
                  <span className="entry-choice__label">{choice.label}</span>
                  <span className="entry-choice__en">{choice.en}</span>
                </span>
                <span className="entry-choice__desc">{choice.desc}</span>
              </button>
            );
          })}
        </div>
      </main>

      <footer className="entry-foot">
        <span>视频</span>
        <i aria-hidden="true">·</i>
        <span>游戏</span>
        <i aria-hidden="true">·</i>
        <span>记录</span>
      </footer>
    </div>
  );
}
