import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { createPortal } from 'react-dom';
import { alphabet, mouthImage, type AlphabetEntry } from '../reading/alphabet';
import type { Locale } from '../learning/content';
import type { AlphabetAudio } from '../runtime/reading';
import { useActiveScreen } from '../navigation/navigationContext';

const collapsedKey = 'alippeCollapsed';
function readCollapsed() { try { return localStorage.getItem(collapsedKey) === 'true'; } catch { return false; } }

function trapTab(event: KeyboardEvent<HTMLElement>) {
  if (event.key !== 'Tab') return;
  const buttons = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('button'));
  const first = buttons[0], last = buttons[buttons.length - 1];
  if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
  else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
}

function WordPopup({ entry, locale, play, move, close, floating }: { entry: AlphabetEntry; locale: Locale; play(word: string): void; move(direction: number): void; close(): void; floating: boolean }) {
  const dialog = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    dialog.current?.querySelector('button')?.focus();
    return () => { if (previous?.isConnected) previous.focus(); };
  }, []);
  return <div id="alippeWordDisplay" className={floating ? 'alippe-popup-floating' : undefined} ref={dialog} role="dialog" aria-modal="true" aria-labelledby="alippeWordLetter"
    data-react-owned="true" data-i18n-managed="true" data-reading-audio="true"
    onClick={event => { if (event.target === event.currentTarget) close(); }}
    onKeyDown={event => { if (event.key === 'Escape') { event.stopPropagation(); close(); } else trapTab(event); }}>
    <img className="alippe-mouth" src={mouthImage(entry.letter)} alt={locale === 'ru' ? 'Положение рта' : 'Ауыз қалпы'} />
    <div className="alippe-popup-icon" aria-hidden="true">{entry.icon}</div>
    <h1 id="alippeWordLetter">{entry.letter}</h1>
    <div className="alippe-popup-words">{entry.words.map(word => <button type="button" key={word} className="alippe-popup-word" onClick={() => play(word)}>
      <span>{word}</span><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M11 5 6.5 9H3v6h3.5l4.5 4z" /><path d="M15 9a4.2 4.2 0 0 1 0 6M18 6a8.5 8.5 0 0 1 0 12" /></svg>
    </button>)}</div>
    <div className="alippe-popup-actions">
      <button type="button" className="btn btn-secondary" data-letter-move="back" aria-label={locale === 'ru' ? 'Предыдущая буква' : 'Алдыңғы әріп'} onClick={() => move(-1)}>
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="m15 5-7 7 7 7" /></svg></button>
      <button type="button" className="btn btn-secondary" data-letter-move="next" aria-label={locale === 'ru' ? 'Следующая буква' : 'Келесі әріп'} onClick={() => move(1)}>
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="m9 5 7 7-7 7" /></svg></button>
      <button type="button" className="btn btn-secondary alippe-popup-close" onClick={close}>{locale === 'ru' ? 'Закрыть' : 'Жабу'}</button>
    </div>
  </div>;
}

export function AlphabetPanel({ locale, audio, wrapper, foldable = true }: { locale: Locale; audio: AlphabetAudio; wrapper: HTMLElement | null; foldable?: boolean }) {
  const entries = alphabet[locale];
  const [index, setIndex] = useState(0), [focus, setFocus] = useState(false), [popup, setPopup] = useState(false), [failed, setFailed] = useState(false);
  const [folded, setCollapsed] = useState(readCollapsed), collapsed = foldable && folded;
  const entry = entries[index] || entries[0];
  const sequence = useRef(0), header = useRef<HTMLButtonElement>(null), card = useRef<HTMLDivElement>(null);
  const title = locale === 'ru' ? 'Азбука' : 'Әліппе';
  const collapseLabel = locale === 'ru' ? (collapsed ? 'Показать азбуку' : 'Скрыть азбуку') : (collapsed ? 'Әліппені көрсету' : 'Әліппені жасыру');
  const closePopup = () => { sequence.current++; audio.stop(); setPopup(false); setFailed(false); };
  const closeFocus = () => { sequence.current++; audio.stop(); setFocus(false); setFailed(false); };
  function play(letter: string, word?: string) {
    const token = ++sequence.current; setFailed(false);
    void (word ? audio.word(letter, word) : audio.letter(letter)).then(result => {
      if (token === sequence.current) setFailed(result === 'error');
    }).catch(() => { if (token === sequence.current) setFailed(true); });
  }
  useEffect(() => () => { sequence.current++; audio.stop(); }, [audio]);
  useEffect(() => {
    if (!focus) return;
    const button = header.current;
    document.body.classList.add('alippe-focus-active'); card.current?.querySelector('button')?.focus();
    return () => { document.body.classList.remove('alippe-focus-active'); if (button?.isConnected) button.focus(); };
  }, [focus]);
  function toggleCollapsed() {
    if (popup) closePopup();
    setCollapsed(!collapsed);
    try { localStorage.setItem(collapsedKey, String(!collapsed)); } catch { /* The choice lasts until the next screen. */ }
  }
  /** In the letter's window a Russian letter is heard in its word, as when it is opened from the grid. */
  function open(position: number) { setIndex(position); play(entries[position].letter, locale === 'ru' ? entries[position].word : undefined); }
  const neighbour = (direction: number) => (index + direction + entries.length) % entries.length;
  function move(direction: number) { const next = neighbour(direction); setIndex(next); play(entries[next].letter); }
  return <aside className={`alippe-panel${focus ? ' alippe-focus-mode' : ''}${collapsed ? ' alippe-collapsed' : ''}`} aria-label={title}
    data-react-owned="true" data-i18n-managed="true" data-reading-audio="true">
    <div className="alippe-header"><button type="button" ref={header} className="alippe-header-button" onClick={() => {
      setPopup(false); setFocus(true); play(entry.letter);
    }}><span className="alippe-title">{title}</span></button>
      {foldable && <button type="button" className="alippe-collapse-toggle" aria-expanded={!collapsed} aria-label={collapseLabel} title={collapseLabel} onClick={toggleCollapsed}>
        <span className="alippe-collapse-icon" aria-hidden="true">‹</span><span className="alippe-collapse-label" aria-hidden="true">{title}</span></button>}</div>
    <div className="alippe-grid">{entries.map((item, position) => <button type="button" key={item.letter}
      className={`alippe-item${popup && position === index ? ' expanded' : ''}`} aria-label={`${item.letter} — ${item.word}`}
      onClick={() => { setPopup(true); open(position); }}>
      <span className="alippe-item-icon" aria-hidden="true">{item.icon}</span><span className="alippe-item-letter">{item.letter}</span><span className="alippe-word">{item.word}</span>
    </button>)}</div>
    {focus && <div className="alippe-focus-card" ref={card} onKeyDown={event => {
      if (event.key === 'Escape') { event.stopPropagation(); closeFocus(); } else trapTab(event);
    }}>
      <div className="alippe-focus-main"><div className="alippe-focus-icon" aria-hidden="true">{entry.icon}</div>
        <button type="button" className="alippe-focus-letter" data-alippe-action="replay" onClick={() => play(entry.letter)}>{entry.letter}</button>
        <div className="alippe-focus-word">{entry.word}</div>
      </div>
      <div className="alippe-focus-actions">
        <button type="button" className="btn btn-secondary" data-alippe-action="back" onClick={() => move(-1)}>{locale === 'ru' ? 'Назад' : 'Артқа'}</button>
        <button type="button" className="btn btn-primary" data-alippe-action="toggle" onClick={closeFocus}>{title}</button>
        <button type="button" className="btn btn-secondary" data-alippe-action="next" onClick={() => move(1)}>{locale === 'ru' ? 'Дальше' : 'Келесі'}</button>
      </div>
    </div>}
    {failed && <p role="status" className="alippe-audio-error">{locale === 'ru' ? 'Звук не загрузился. Попробуйте ещё раз.' : 'Дыбыс жүктелмеді. Қайталап көріңіз.'}</p>}
    {popup && !focus && wrapper && createPortal(<WordPopup entry={entry} locale={locale} close={closePopup} move={direction => open(neighbour(direction))} play={word => play(entry.letter, word)}
      floating={!wrapper.querySelector('.radial-menu-container')} />, wrapper)}
  </aside>;
}

export function AlphabetPractice({ locale, audio }: { locale: Locale; audio: AlphabetAudio }) {
  const active = useActiveScreen();
  const screen = document.getElementById(active);
  const host = screen?.querySelector<HTMLElement>('.practice-alphabet-root');
  if (!host) return null;
  return createPortal(<AlphabetPanel key={`${active}:${locale}`} locale={locale} audio={audio} wrapper={screen.querySelector('.task-content-wrapper')} />, host);
}
