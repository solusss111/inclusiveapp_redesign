import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { homeText, type HomeLocale } from './homeText';

export type GradeDestination = 'grade0Menu' | 'grade2Menu' | 'grade3Menu' | 'grade4Menu';

interface Grade {
  destination: GradeDestination;
  icon: string;
  tone: 'green' | 'blue' | 'purple' | 'orange';
  kk: { title: string; note?: string };
  ru: { title: string; note?: string };
}

// Order is the reading order on every layout: tests and keyboard users rely on it.
const grades: readonly Grade[] = [
  { destination: 'grade0Menu', icon: '🌱', tone: 'green', kk: { title: 'Дайындық', note: 'және 1-сынып' }, ru: { title: 'Подготовка', note: 'и 1 класс' } },
  { destination: 'grade2Menu', icon: '🧩', tone: 'blue', kk: { title: '2-сынып' }, ru: { title: '2 класс' } },
  { destination: 'grade3Menu', icon: '📖', tone: 'purple', kk: { title: '3-сынып' }, ru: { title: '3 класс' } },
  { destination: 'grade4Menu', icon: '🎓', tone: 'orange', kk: { title: '4-сынып' }, ru: { title: '4 класс' } },
];

interface Link { destination: GradeDestination; d: string }

/** Length of the whole charge effect; keep in step with the `home-energy-*` keyframes in home.css. */
const CHARGE_MS = 2400;

function linkPath(stage: DOMRect, orb: DOMRect, card: DOMRect) {
  const cx = orb.left + orb.width / 2 - stage.left;
  const cy = orb.top + orb.height / 2 - stage.top;
  const radius = orb.width / 2 + 6;
  const vertical = card.bottom <= orb.top || card.top >= orb.bottom;
  let ex: number, ey: number;
  if (vertical) {
    // Phones: cards sit above and below the source; meet them at the inner edge.
    ex = card.left + card.width / 2 - stage.left;
    ey = (card.bottom <= orb.top ? card.bottom - 14 : card.top + 14) - stage.top;
  } else {
    const left = card.left + card.width / 2 < orb.left + orb.width / 2;
    ex = (left ? card.right - 22 : card.left + 22) - stage.left;
    ey = card.top + card.height / 2 - stage.top;
  }
  const angle = Math.atan2(ey - cy, ex - cx);
  const sx = cx + Math.cos(angle) * radius;
  const sy = cy + Math.sin(angle) * radius;
  const f = (value: number) => value.toFixed(1);
  if (vertical) {
    const dy = (ey - sy) * 0.55;
    return `M${f(sx)},${f(sy)} C${f(sx)},${f(sy + dy)} ${f(ex)},${f(ey - dy)} ${f(ex)},${f(ey)}`;
  }
  const dx = (ex - sx) * 0.55;
  return `M${f(sx)},${f(sy)} C${f(sx + dx)},${f(sy)} ${f(ex - dx)},${f(ey)} ${f(ex)},${f(ey)}`;
}

export function GradePicker({ locale, active, onNavigate }: {
  locale: HomeLocale; active: boolean; onNavigate: (destination: GradeDestination) => void;
}) {
  const text = homeText[locale];
  const stageRef = useRef<HTMLElement>(null);
  const orbRef = useRef<HTMLDivElement>(null);
  const [links, setLinks] = useState<{ width: number; height: number; paths: Link[] }>({ width: 0, height: 0, paths: [] });
  const [focus, setFocus] = useState<GradeDestination | null>(null);
  // A tap on the source sends a burst of energy along every link; each new tap
  // gets a new key, so the effect elements remount and the animation restarts.
  const [burst, setBurst] = useState(0);
  const [charging, setCharging] = useState(false);

  const measure = useCallback(() => {
    const stage = stageRef.current, orb = orbRef.current;
    if (!stage || !orb) return;
    const stageBox = stage.getBoundingClientRect();
    if (!stageBox.width || !stageBox.height) return; // hidden screen
    const orbBox = orb.getBoundingClientRect();
    const paths = Array.from(stage.querySelectorAll<HTMLElement>('.grade-card')).map(card => ({
      destination: card.dataset.destination as GradeDestination,
      d: linkPath(stageBox, orbBox, card.getBoundingClientRect()),
    }));
    setLinks({ width: stageBox.width, height: stageBox.height, paths });
  }, []);

  useLayoutEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    measure();
    let alive = true;
    const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(() => measure()) : null;
    observer?.observe(stage);
    stage.querySelectorAll('.grade-card, .home-orb').forEach(element => observer?.observe(element));
    window.addEventListener('resize', measure);
    void document.fonts?.ready.then(() => { if (alive) measure(); });
    return () => { alive = false; observer?.disconnect(); window.removeEventListener('resize', measure); };
  }, [measure, locale, active]);

  useEffect(() => {
    if (!charging) return;
    const timer = window.setTimeout(() => setCharging(false), CHARGE_MS);
    return () => window.clearTimeout(timer);
  }, [charging, burst]);

  const charge = () => {
    setBurst(value => value + 1);
    setCharging(true);
  };

  return (
    <section ref={stageRef} id="gradePicker" className={`home-stage${charging ? ' is-charging' : ''}`}
      aria-labelledby="gradePickerTitle" data-react-owned="true">
      <svg className="home-links" aria-hidden="true" focusable="false"
        viewBox={`0 0 ${links.width || 1} ${links.height || 1}`} preserveAspectRatio="none">
        {links.paths.map(link => (
          <path key={link.destination} d={link.d} className={focus === link.destination ? 'is-active' : undefined} />
        ))}
        {charging && links.paths.map(link => (
          <g key={`${link.destination}-${burst}`} className="home-energy">
            {/* The line lights up behind the pulse, then fades back. */}
            <path className="home-energy-trail-glow" d={link.d} pathLength={1} />
            <path className="home-energy-trail" d={link.d} pathLength={1} />
            {/* The pulse itself: a soft halo, a coloured body and a white-hot core. */}
            <path className="home-energy-pulse home-energy-pulse-halo" d={link.d} pathLength={1} />
            <path className="home-energy-pulse home-energy-pulse-body" d={link.d} pathLength={1} />
            <path className="home-energy-pulse home-energy-pulse-core" d={link.d} pathLength={1} />
          </g>
        ))}
      </svg>
      {grades.map((grade, index) => (
        <button key={grade.destination} type="button" className="grade-card"
          data-destination={grade.destination} data-tone={grade.tone} data-slot={index}
          tabIndex={active ? 0 : -1}
          aria-label={grade[locale].note ? `${grade[locale].title} ${grade[locale].note}` : undefined}
          onClick={() => onNavigate(grade.destination)}
          onPointerEnter={() => setFocus(grade.destination)} onPointerLeave={() => setFocus(null)}
          onFocus={() => setFocus(grade.destination)} onBlur={() => setFocus(null)}>
          {charging && <span key={burst} className="grade-card-charge" aria-hidden="true" />}
          <span className="grade-card-icon" aria-hidden="true">{grade.icon}</span>
          <span className="grade-card-text">
            <b>{grade[locale].title}</b>
            {grade[locale].note && <small>{grade[locale].note}</small>}
          </span>
        </button>
      ))}
      {/* The sound source: it names the choice; a tap sends energy to the cards. */}
      <div ref={orbRef} className="home-orb" onClick={charge}>
        <span className="home-orb-ripple" aria-hidden="true" />
        <span className="home-orb-ripple home-orb-ripple-late" aria-hidden="true" />
        {charging && <span key={burst} className="home-orb-burst" aria-hidden="true" />}
        <div className="home-orb-disc">
          <svg className="home-orb-icon" viewBox="0 0 48 48" aria-hidden="true" focusable="false">
            <path d="M8 31v-7a16 16 0 0 1 32 0v7" fill="none" stroke="#1b2559" strokeWidth="3.6" strokeLinecap="round" />
            <rect x="5.5" y="27" width="10" height="15" rx="4.5" fill="#5c6b9f" stroke="#1b2559" strokeWidth="3" />
            <rect x="32.5" y="27" width="10" height="15" rx="4.5" fill="#5c6b9f" stroke="#1b2559" strokeWidth="3" />
          </svg>
          <h2 id="gradePickerTitle" className="home-orb-title">{text.pickerTitle[0]}<br />{text.pickerTitle[1]}</h2>
        </div>
      </div>
    </section>
  );
}
