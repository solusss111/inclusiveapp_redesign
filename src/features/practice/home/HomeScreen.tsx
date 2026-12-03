import { GradePicker, type GradeDestination } from './GradePicker';
import { HomeTopBar } from './HomeTopBar';
import { homeText, type HomeLocale } from './homeText';
import './home.css';

export type { GradeDestination } from './GradePicker';

function HomeBackdrop() {
  const arcs = ['M216 109A90 90 0 0 0 216 191', 'M167 75A150 150 0 0 0 167 225', 'M118 40A210 210 0 0 0 118 260', 'M78 12A260 260 0 0 0 78 288'];
  return (
    <div className="home-backdrop" aria-hidden="true">
      <span className="home-blob home-blob-1" />
      <span className="home-blob home-blob-2" />
      <span className="home-blob home-blob-3" />
      <span className="home-hill" />
      {(['left', 'right'] as const).map(side => (
        <svg key={side} className={`home-waves home-waves-${side}`} viewBox="0 0 300 300" focusable="false">
          {arcs.map((d, index) => <path key={d} d={d} className={`home-wave home-wave-${index + 1}`} />)}
        </svg>
      ))}
      <svg className="home-leaves" viewBox="0 0 240 260" focusable="false">
        <defs>
          <linearGradient id="homeLeafGradient" x1="0" y1="1" x2="1" y2="0">
            <stop offset="0" stopColor="#4f9435" />
            <stop offset="1" stopColor="#b6df78" />
          </linearGradient>
        </defs>
        <path d="M118 262C116 200 114 140 104 70" stroke="#5c9c3c" strokeWidth="5" fill="none" strokeLinecap="round" />
        <path className="home-leaf" d="M110 150Q40 140 40 70Q110 80 110 150Z" />
        <path className="home-leaf" d="M112 112Q120 40 196 28Q186 100 112 112Z" />
        <path className="home-leaf" d="M116 196Q150 146 220 150Q192 208 116 196Z" />
        <path className="home-leaf" d="M114 214Q70 172 22 186Q64 234 114 214Z" />
      </svg>
    </div>
  );
}

/** The class picker («Edu CoreX» home): top bar, welcome title and the four grades. */
export function HomeScreen({ locale, active, onNavigate }: {
  locale: HomeLocale; active: boolean; onNavigate: (destination: GradeDestination | 'levelsScreen') => void;
}) {
  const text = homeText[locale];
  return (
    <div className="home" data-react-owned="true" data-i18n-managed="true" lang={locale}>
      <HomeBackdrop />
      <HomeTopBar locale={locale} active={active} onHome={() => onNavigate('levelsScreen')} />
      <main className="home-main">
        <div className="home-hero">
          <h1 className="home-title">
            <span className="home-spark" aria-hidden="true" />
            <span>{text.title}</span>
            <span className="home-spark home-spark-end" aria-hidden="true" />
          </h1>
          <p className="home-lead">{text.lead}</p>
        </div>
        <GradePicker locale={locale} active={active} onNavigate={onNavigate} />
      </main>
    </div>
  );
}
