import { BookHeart, Clapperboard, Flower2, Gamepad2, Sparkles } from 'lucide-react';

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
    en: 'GAME',
    desc: '学说话 · 换装 · 听音乐',
    icon: Gamepad2,
  },
  {
    id: 'record',
    label: '记录',
    en: 'DIARY',
    desc: '好心情 · 坏心情',
    icon: BookHeart,
  },
];

export default function EntryScreen({ onSelect }) {
  return (
    <div className="entry-screen">
      <div className="entry-blob entry-blob--pink" aria-hidden="true" />
      <div className="entry-blob entry-blob--blue" aria-hidden="true" />
      <div className="entry-blob entry-blob--lilac" aria-hidden="true" />

      <header className="entry-brand">
        <span className="entry-brand__mark" aria-hidden="true">
          <Flower2 size={22} strokeWidth={2.3} />
        </span>
        <div>
          <p className="entry-brand__name">
            桃气<em>TV</em>
          </p>
          <p className="entry-brand__tag">
            <Sparkles size={13} aria-hidden="true" /> 把心动装进口袋
          </p>
        </div>
      </header>

      <main className="entry-main">
        <p className="entry-kicker">PEACHY MOMENTS</p>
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
