import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from 'react';
import { useNavigator } from '../navigation/navigationContext';
import { playPracticeClick } from '../runtime/bridge';
import { LanguageToggle, SettingsMenu } from '../home/HomeTopBar';
import type { GradeStore } from '../menus/gradeStore';
import type { GradeMenuDefinition, MenuAction } from '../menus/definitions';
import type { Locale } from '../learning/content';
import { juniorText } from './juniorText';
import '../home/home.css';
import './junior.css';

type Tone = 'blue' | 'purple' | 'pink' | 'coral' | 'green' | 'orange' | 'teal';

// One colour per section, in orbit order (clockwise from the top).
const tones: Record<string, Tone> = {
  grade0SoundsMenu: 'blue',
  grade0DauyspenmMenu: 'purple',
  grade0TynysByMenu: 'pink',
  articulation: 'coral',
  sentenceModuleScreen: 'green',
  grade0SpatialMatrixScreen: 'orange',
  learningHubScreen: 'teal',
};

interface Link { id: string; tone: Tone; d: string }

/** A soft curve from the edge of the source to the middle of a card. */
function linkPath(stage: DOMRect, orb: DOMRect, card: DOMRect) {
  const cx = orb.left + orb.width / 2 - stage.left, cy = orb.top + orb.height / 2 - stage.top;
  const ex = card.left + card.width / 2 - stage.left, ey = card.top + card.height / 2 - stage.top;
  const angle = Math.atan2(ey - cy, ex - cx);
  const radius = orb.width / 2 + 4;
  const sx = cx + Math.cos(angle) * radius, sy = cy + Math.sin(angle) * radius;
  // Bend every line the same way round the source, like a ripple turning.
  const mx = (sx + ex) / 2, my = (sy + ey) / 2, length = Math.hypot(ex - sx, ey - sy);
  const bend = Math.min(36, length * 0.18);
  const qx = mx + Math.cos(angle + Math.PI / 2) * bend, qy = my + Math.sin(angle + Math.PI / 2) * bend;
  const f = (value: number) => value.toFixed(1);
  return `M${f(sx)},${f(sy)} Q${f(qx)},${f(qy)} ${f(ex)},${f(ey)}`;
}

function JuniorBackdrop() {
  return (
    <div className="junior-backdrop" aria-hidden="true">
      <span className="junior-blob junior-blob-1" />
      <span className="junior-blob junior-blob-2" />
      <span className="junior-blob junior-blob-3" />
      <span className="junior-hill" />
      <svg className="junior-leaves" viewBox="0 0 240 260" focusable="false">
        <defs>
          <linearGradient id="juniorLeafGradient" x1="0" y1="1" x2="1" y2="0">
            <stop offset="0" stopColor="#4f9435" />
            <stop offset="1" stopColor="#b6df78" />
          </linearGradient>
        </defs>
        <path d="M118 262C116 200 114 140 104 70" stroke="#5c9c3c" strokeWidth="5" fill="none" strokeLinecap="round" />
        <path className="junior-leaf" d="M110 150Q40 140 40 70Q110 80 110 150Z" />
        <path className="junior-leaf" d="M112 112Q120 40 196 28Q186 100 112 112Z" />
        <path className="junior-leaf" d="M116 196Q150 146 220 150Q192 208 116 196Z" />
      </svg>
    </div>
  );
}

function Arrow({ back = false }: { back?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d={back ? 'M19 12H5m6-6-6 6 6 6' : 'M5 12h14m-6-6 6 6-6 6'} />
    </svg>
  );
}

/**
 * «Дайындық және 1-сынып»: the alphabet column (rendered by AlphabetPractice),
 * a top bar with language and settings, and the seven
 * sections laid out round one sun-yellow source.
 *
 * Contracts kept from the radial menu: `.radial-menu-container` and
 * `.radial-item[data-destination]` and the back
 * `.btn-secondary` as a direct child of the menu root.
 */
export function JuniorMenu({ definition, store, locale, active, open }: {
  definition: GradeMenuDefinition; store: GradeStore; locale: Locale; active: boolean;
  open(action: MenuAction, from: string): void;
}) {
  const navigator = useNavigator();
  const { junior, current } = useSyncExternalStore(store.subscribe, store.getSnapshot);
  const text = juniorText[locale];
  const language = locale === 'ru' ? 1 : 0;
  const entries = definition.entries.filter(entry => (!entry.junior || current < 2) && (entry.grade === undefined || entry.grade === current));

  const stageRef = useRef<HTMLDivElement>(null);
  const orbRef = useRef<HTMLDivElement>(null);
  const [links, setLinks] = useState<{ width: number; height: number; paths: Link[] }>({ width: 0, height: 0, paths: [] });
  const [focus, setFocus] = useState<string | null>(null);
  const [nudging, setNudging] = useState(false);

  const measure = useCallback(() => {
    const stage = stageRef.current, orb = orbRef.current;
    if (!stage || !orb) return;
    const stageBox = stage.getBoundingClientRect();
    if (!stageBox.width || !stageBox.height) return; // hidden screen
    const orbBox = orb.getBoundingClientRect();
    const paths = Array.from(stage.querySelectorAll<HTMLElement>(':scope > .radial-item')).map(card => ({
      id: card.dataset.entry!, tone: card.dataset.tone as Tone,
      d: linkPath(stageBox, orbBox, card.getBoundingClientRect()),
    }));
    setLinks({ width: stageBox.width, height: stageBox.height, paths });
  }, []);

  useLayoutEffect(() => {
    const stage = stageRef.current;
    if (!stage || !active) return;
    measure();
    let alive = true;
    const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(() => measure()) : null;
    observer?.observe(stage);
    window.addEventListener('resize', measure);
    void document.fonts?.ready.then(() => { if (alive) measure(); });
    return () => { alive = false; observer?.disconnect(); window.removeEventListener('resize', measure); };
  }, [measure, locale, active]);

  useEffect(() => {
    if (!nudging) return;
    const timer = window.setTimeout(() => setNudging(false), 700);
    return () => window.clearTimeout(timer);
  }, [nudging]);
  useEffect(() => { if (!active) setNudging(false); }, [active]);

  const tab = active ? 0 : -1;
  return <>
    <JuniorBackdrop />
    <header className="junior-bar" data-react-owned="true" data-i18n-managed="true">
      <div className="junior-actions">
        <LanguageToggle locale={locale} active={active} />
        <SettingsMenu locale={locale} active={active} buttonId="juniorSettingsButton" />
      </div>
    </header>

    <nav ref={stageRef} aria-labelledby="juniorMenuTitle" data-react-owned="true" data-i18n-managed="true"
      className={`radial-menu-container junior-stage active${nudging ? ' is-nudging' : ''}`}>
      <svg className="junior-links" aria-hidden="true" focusable="false"
        viewBox={`0 0 ${links.width || 1} ${links.height || 1}`} preserveAspectRatio="none">
        {links.paths.map(link => (
          <path key={link.id} d={link.d} data-tone={link.tone} className={focus === link.id ? 'is-active' : undefined} />
        ))}
      </svg>
      {/* The source names the class; a tap makes the sections wave back. */}
      <div ref={orbRef} className="junior-orb" onClick={() => setNudging(true)}>
        <span className="junior-orb-ripple" aria-hidden="true" />
        <span className="junior-orb-ripple junior-orb-ripple-late" aria-hidden="true" />
        <div className="junior-orb-disc">
          <h2 id="juniorMenuTitle" className="junior-orb-title" style={{ '--chars': text.grades[junior].length } as CSSProperties}>{text.grades[junior]}</h2>
          <p className="junior-orb-lead">{text.tagline}</p>
          <span className="junior-orb-star" aria-hidden="true">⭐</span>
        </div>
      </div>
      {entries.map((entry, index) => {
        const tone = tones[entry.id] ?? 'blue';
        const label = entry.labels[language];
        return (
          <button key={entry.id} type="button" className="radial-item junior-card" tabIndex={tab}
            aria-label={label} data-entry={entry.id} data-tone={tone} data-slot={index}
            data-destination={entry.action.kind === 'screen' ? entry.action.screen : undefined}
            style={{ '--angle': `${index * 360 / entries.length - 90}deg`, '--delay': `${index * 55}ms` } as CSSProperties}
            onClick={() => { if (active) open(entry.action, definition.id); }}
            onPointerEnter={() => setFocus(entry.id)} onPointerLeave={() => setFocus(null)}
            onFocus={() => setFocus(entry.id)} onBlur={() => setFocus(null)}>
            <span className="junior-card-icon" aria-hidden="true">{entry.icon}</span>
            <span className="junior-card-label">{label}</span>
            <span className="junior-card-arrow" aria-hidden="true"><Arrow /></span>
          </button>
        );
      })}
    </nav>

    <button type="button" className="btn btn-secondary junior-back" data-destination={definition.back}
      data-react-owned="true" data-i18n-managed="true" tabIndex={tab}
      onClick={() => { if (active) { playPracticeClick(); navigator.navigate(definition.back); } }}>
      <span className="junior-back-icon" aria-hidden="true"><Arrow back /></span>
      <span className="junior-back-text">
        <b>{text.back}</b>
        <small>{text.backNote}</small>
      </span>
    </button>
  </>;
}
