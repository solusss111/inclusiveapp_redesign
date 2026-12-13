import { useState, useSyncExternalStore, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { useActiveScreen, useNavigator } from '../navigation/navigationContext';
import { useRadialMenu } from '../hooks/useRadialMenu';
import { gradeParent, type GradeStore } from '../menus/gradeStore';
import type { GradeMenuDefinition, MenuAction } from '../menus/definitions';
import type { GradeRuntime } from '../runtime/grades';
import type { CurriculumStore } from '../curriculum/store';
import { classContext, type Locale } from '../learning/content';
import { JuniorMenu } from '../junior/JuniorMenu';

function ClassContext({ store, locale }: { store: GradeStore; locale: Locale }) {
  const { current } = useSyncExternalStore(store.subscribe, store.getSnapshot);
  return <span className="junior-grade-picker" data-react-owned="true" data-i18n-managed="true">{classContext(current, locale)}</span>;
}

function GradeMenu({ definition, store, locale, active, open }: {
  definition: GradeMenuDefinition; store: GradeStore; locale: Locale; active: boolean;
  open(action: MenuAction, from: string): void;
}) {
  const navigator = useNavigator();
  const { current } = useSyncExternalStore(store.subscribe, store.getSnapshot);
  const grade = definition.grade ?? current;
  const [pages, setPages] = useState<Record<number, number>>({});
  const entries = definition.entries.filter(entry => !entry.junior || grade < 2);
  const pageCount = definition.paged ? Math.max(1, Math.ceil(entries.length / 5)) : 1;
  const page = Math.min(pages[grade] ?? 0, pageCount - 1);
  const shown = definition.paged ? entries.slice(page * 5, page * 5 + 5) : entries;
  const radial = useRadialMenu(active, true, `${grade}:${page}`);
  const language = locale === 'ru' ? 1 : 0;
  const back = definition.id === 'grade0SoundsMenu' ? gradeParent(current) : definition.back;
  const hub = definition.id === 'learningHubScreen';
  const backButton = <button type="button" className="btn btn-secondary" data-destination={back}
    data-react-owned="true" data-i18n-managed="true" tabIndex={active ? 0 : -1}
    style={!definition.paged ? { position: 'absolute', bottom: 20, left: 20, zIndex: 100 } : undefined}
    onClick={() => { if (active) navigator.navigate(back); }}>
    {hub ? (locale === 'ru' ? '⬅ Назад' : '⬅ Артқа') : (locale === 'ru' ? '⬅️ Назад' : '⬅️ Артқа')}
  </button>;
  return <>
    {hub && <div className="learning-hub-nav" data-react-owned="true" data-i18n-managed="true">
      {backButton}<ClassContext store={store} locale={locale} />
    </div>}
    <div ref={radial.menuRef} data-react-owned="true" data-i18n-managed="true"
      className={`radial-menu-container${definition.paged ? ' paged-grade-menu' : ''}${radial.geometryOpen ? ' active' : ''}${radial.morphing ? ' radial-droplet-morph' : ''}`}
      style={hub ? undefined : { width: definition.size, height: definition.size }}>
      <button type="button" className="radial-center-btn" aria-expanded={radial.expanded} tabIndex={active ? 0 : -1}
        style={hub ? undefined : { cursor: 'pointer', width: definition.centerSize, height: definition.centerSize, fontSize: definition.fontSize,
          background: `linear-gradient(135deg, ${definition.colors[0]} 0%, ${definition.colors[1]} 100%)` }} onClick={radial.toggle}>
        {definition.labels[language]}
      </button>
      {definition.entries.map(entry => {
        const position = shown.indexOf(entry), visible = position !== -1;
        const interactive = radial.interactive && visible;
        const voiceBubble = definition.id === 'grade0VoiceMenu' && ['g0Task2', 'g0TaskFrog'].includes(entry.id);
        return <button key={entry.id} type="button" className="radial-item" hidden={!visible} tabIndex={interactive ? 0 : -1}
          aria-hidden={!interactive} aria-label={entry.labels[language]}
          data-curriculum-module={entry.action.kind === 'module' ? entry.action.module : undefined} data-sound-category={entry.soundCategory}
          data-junior={entry.junior || undefined}
          data-destination={entry.action.kind === 'screen' ? entry.action.screen : undefined}
          style={{ '--angle': `${position * 360 / shown.length - 90}deg`, '--dist': '220px', ...(definition.paged && { '--orbit': '34cqw' }) } as CSSProperties}
          onClick={() => { if (interactive) open(entry.action, definition.id); }}>
          <div aria-hidden="true" className={voiceBubble ? 'voice-center-bubble' : undefined}
            style={voiceBubble ? { width: 100, height: 100, fontSize: 50 } : undefined}>{entry.icon}</div><p>{entry.labels[language]}</p>
        </button>;
      })}
    </div>
    {definition.paged && <nav className="grade-menu-pages" hidden={pageCount === 1}
      data-react-owned="true" data-i18n-managed="true" aria-label={locale === 'ru' ? 'Страницы меню' : 'Мәзір беттері'}>
      <button type="button" aria-label={locale === 'ru' ? 'Предыдущая страница' : 'Алдыңғы бет'} disabled={page === 0 || radial.animating}
        tabIndex={active ? 0 : -1} onClick={() => setPages(value => ({ ...value, [grade]: page - 1 }))}>←</button>
      <span aria-live="polite">{page + 1} / {pageCount}</span>
      <button type="button" aria-label={locale === 'ru' ? 'Следующая страница' : 'Келесі бет'} disabled={page === pageCount - 1 || radial.animating}
        tabIndex={active ? 0 : -1} onClick={() => setPages(value => ({ ...value, [grade]: page + 1 }))}>→</button>
    </nav>}
    {!hub && backButton}
  </>;
}

export function GradeMenus({ runtime, curriculum, locale, openSyllables }: { runtime: GradeRuntime; curriculum: CurriculumStore; locale: Locale; openSyllables(from: string): void }) {
  const activeScreen = useActiveScreen();
  const [hosts] = useState(() => runtime.menus.map(definition => {
    const host = document.querySelector<HTMLElement>(`#${definition.id} [data-grade-menu-root]`);
    if (!host) throw new Error(`Missing grade menu host: ${definition.id}`);
    return { definition, host };
  }));
  const open = (action: MenuAction, from: string) => {
    if (action.kind === 'module') {
      const grade = Number(/^grade(\d)Menu$/.exec(from)![1]);
      curriculum.openCatalog(grade || runtime.store.getSnapshot().junior, from, action.module);
    } else if (action.kind === 'lesson') curriculum.openLesson(action.lesson, from);
    else if (action.kind === 'syllables') openSyllables(from);
    else runtime.openExercise(action, from);
  };
  return <>{hosts.map(({ definition, host }) => {
    if (definition.id === 'grade0Menu') return createPortal(<JuniorMenu definition={definition}
      locale={locale} active={activeScreen === definition.id} open={open} />, host, definition.id);
    return createPortal(<GradeMenu definition={definition} store={runtime.store}
      locale={locale} active={activeScreen === definition.id} open={open} />, host, definition.id);
  })}</>;
}
