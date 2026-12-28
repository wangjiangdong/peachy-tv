const PETALS = Array.from({ length: 12 }, (_, index) => ({
  left: 4 + ((index * 17) % 92),
  delay: (index * 0.7) % 6,
  duration: 6 + (index % 4),
  scale: 0.7 + (index % 3) * 0.25,
}));

const STARS = Array.from({ length: 18 }, (_, index) => ({
  left: 4 + ((index * 23) % 92),
  top: 4 + ((index * 37) % 56),
  delay: (index * 0.45) % 4,
  size: 2 + (index % 3) * 1.5,
}));

const SNOW = Array.from({ length: 16 }, (_, index) => ({
  left: 4 + ((index * 19) % 92),
  delay: (index * 0.6) % 7,
  duration: 5 + (index % 4),
  size: 8 + (index % 3) * 4,
}));

const CLOUDS = [
  { left: 6, top: 12, scale: 1.1, delay: 0 },
  { left: 64, top: 22, scale: 0.8, delay: 1.6 },
  { left: 32, top: 4, scale: 0.65, delay: 3.1 },
];

const SPARKLES = Array.from({ length: 10 }, (_, index) => ({
  left: 8 + ((index * 29) % 84),
  top: 10 + ((index * 41) % 50),
  delay: (index * 0.35) % 3,
  size: 10 + (index % 3) * 5,
}));

export default function EnvironmentScene({ environment = 'sakura', children, compact = false }) {
  return (
    <div className={`env env--${environment} ${compact ? 'env--compact' : ''}`.trim()} data-environment={environment}>
      <div className="env__sky" aria-hidden="true" />
      {environment === 'sakura' && (
        <>
          <div className="env__sun env__sun--pink" aria-hidden="true" />
          <div className="env__branch env__branch--left" aria-hidden="true" />
          <div className="env__branch env__branch--right" aria-hidden="true" />
          <div className="env__ground env__ground--grass" aria-hidden="true" />
          {PETALS.map((item, index) => (
            <span
              key={index}
              className="env__petal"
              style={{
                left: `${item.left}%`,
                animationDelay: `${item.delay}s`,
                animationDuration: `${item.duration}s`,
                '--petal-scale': item.scale,
              }}
            />
          ))}
        </>
      )}
      {environment === 'night' && (
        <>
          <div className="env__moon" aria-hidden="true" />
          {STARS.map((item, index) => (
            <span
              key={index}
              className="env__star"
              style={{
                left: `${item.left}%`,
                top: `${item.top}%`,
                width: item.size,
                height: item.size,
                animationDelay: `${item.delay}s`,
              }}
            />
          ))}
          <div className="env__hill env__hill--back" aria-hidden="true" />
          <div className="env__hill env__hill--front" aria-hidden="true" />
        </>
      )}
      {environment === 'bedroom' && (
        <>
          <div className="env__window" aria-hidden="true">
            <span className="env__window-star" />
            <span className="env__window-star env__window-star--two" />
            <span className="env__window-star env__window-star--three" />
          </div>
          <div className="env__bed" aria-hidden="true">
            <span className="env__pillow" />
            <span className="env__blanket" />
          </div>
          <div className="env__lamp" aria-hidden="true" />
          <span className="env__plush" aria-hidden="true">🐻</span>
        </>
      )}
      {environment === 'cloud' && (
        <>
          <div className="env__rainbow" aria-hidden="true" />
          {CLOUDS.map((item, index) => (
            <span
              key={index}
              className="env__cloud"
              style={{
                left: `${item.left}%`,
                top: `${item.top}%`,
                transform: `scale(${item.scale})`,
                animationDelay: `${item.delay}s`,
              }}
              aria-hidden="true"
            />
          ))}
        </>
      )}
      {environment === 'stage' && (
        <>
          <div className="env__beam env__beam--one" aria-hidden="true" />
          <div className="env__beam env__beam--two" aria-hidden="true" />
          <div className="env__beam env__beam--three" aria-hidden="true" />
          <div className="env__stage-floor" aria-hidden="true" />
          {SPARKLES.map((item, index) => (
            <span
              key={index}
              className="env__sparkle"
              style={{
                left: `${item.left}%`,
                top: `${item.top}%`,
                width: item.size,
                height: item.size,
                animationDelay: `${item.delay}s`,
              }}
            />
          ))}
        </>
      )}
      {environment === 'beach' && (
        <>
          <div className="env__sun env__sun--sunset" aria-hidden="true" />
          <div className="env__sea" aria-hidden="true" />
          <div className="env__wave env__wave--one" aria-hidden="true" />
          <div className="env__wave env__wave--two" aria-hidden="true" />
          <div className="env__sand" aria-hidden="true" />
          <span className="env__shell" aria-hidden="true">🐚</span>
        </>
      )}
      {environment === 'snow' && (
        <>
          <div className="env__moon env__moon--soft" aria-hidden="true" />
          <div className="env__pine env__pine--one" aria-hidden="true" />
          <div className="env__pine env__pine--two" aria-hidden="true" />
          <div className="env__snowground" aria-hidden="true" />
          {SNOW.map((item, index) => (
            <span
              key={index}
              className="env__snowflake"
              style={{
                left: `${item.left}%`,
                fontSize: item.size,
                animationDelay: `${item.delay}s`,
                animationDuration: `${item.duration}s`,
              }}
            >
              ❄
            </span>
          ))}
        </>
      )}
      <div className="env__content">{children}</div>
    </div>
  );
}
