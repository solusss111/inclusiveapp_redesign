import { useEffect, useId, useRef, useState, useSyncExternalStore, type MouseEvent } from 'react';
import { ThemeSwitch } from '../components/ThemeSwitch';
import { usePracticeTheme } from '../hooks/usePracticeTheme';
import { setPracticeLocale } from '../runtime/bridge';
import { languageName } from '../locale/store';
import { accessibilityOptions, getAccessibility, setAccessibility, subscribeToAccessibility } from '../settings/accessibility';
import { homeText, type HomeLocale } from './homeText';

const homeHref = '/';

function BrandMark() {
  return (
    <svg className="home-brand-mark" viewBox="0 0 60 48" aria-hidden="true" focusable="false">
      <rect x="3" y="16" width="10" height="16" rx="5" fill="#4c7dff" />
      <path d="M22 11a15 15 0 0 1 0 26" stroke="#7b6cf6" />
      <path d="M32 5a23 23 0 0 1 0 38" stroke="#ff9f43" />
      <path d="M42 1a30 30 0 0 1 0 46" stroke="#ffc233" />
    </svg>
  );
}

/** «Баптаулар»: theme and accessibility. Shared by the home and grade top bars. */
export function SettingsMenu({ locale, active, buttonId }: { locale: HomeLocale; active: boolean; buttonId: string }) {
  const text = homeText[locale];
  const [open, setOpen] = useState(false);
  const { dark, changeTheme } = usePracticeTheme();
  const access = useSyncExternalStore(subscribeToAccessibility, getAccessibility);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const panelId = useId();
  const titleId = useId();

  useEffect(() => { if (!active) setOpen(false); }, [active]);

  useEffect(() => {
    if (!open) return;
    panelRef.current?.querySelector<HTMLElement>('input, button')?.focus();
    const closeOutside = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setOpen(false);
      buttonRef.current?.focus();
    };
    document.addEventListener('pointerdown', closeOutside);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('pointerdown', closeOutside);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [open]);

  return (
    <div className="home-settings" ref={rootRef}>
      <button ref={buttonRef} type="button" id={buttonId} className="home-settings-button"
        aria-expanded={open} aria-controls={panelId} aria-label={text.settings}
        onClick={() => setOpen(value => !value)}>
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <path d="M4 7h9m4 0h3M4 17h3m4 0h9" />
          <circle cx="15" cy="7" r="2.3" />
          <circle cx="9" cy="17" r="2.3" />
        </svg>
        <span className="home-settings-label" aria-hidden="true">{text.settings}</span>
      </button>
      {open && (
        <div ref={panelRef} id={panelId} className="home-settings-panel" role="dialog" aria-labelledby={titleId}>
          <h2 id={titleId} className="home-settings-title">{text.settings}</h2>
          <div className="home-settings-group">
            <h3>{text.theme}</h3>
            <div className="home-setting-row">
              <span className="home-setting-text"><b>{text.darkTheme}</b></span>
              <ThemeSwitch id="theme_toggle_input" dark={dark} onChange={changeTheme} locale={locale} />
            </div>
          </div>
          <div className="home-settings-group">
            <h3>{text.accessibility}</h3>
            {accessibilityOptions.map(option => (
              <button key={option} type="button" role="switch" aria-checked={access[option]}
                className="home-setting-row home-setting-switch" data-accessibility={option}
                onClick={() => setAccessibility(option, !access[option])}>
                <span className="home-setting-text">
                  <b>{text.options[option].label}</b>
                  <small>{text.options[option].hint}</small>
                </span>
                <span className="home-switch-track" aria-hidden="true"><span /></span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/** ҚАЗ / РУС. The `top-lang-btn-*` ids belong to whichever bar is on screen. */
export function LanguageToggle({ locale, active }: { locale: HomeLocale; active: boolean }) {
  const text = homeText[locale];
  return (
    <div className="home-lang" role="group" aria-label={text.language}>
      {(['kk', 'ru'] as const).map(lang => (
        // The ids move to TopControls on the other screens; never both at once.
        <button key={lang} type="button" id={active ? `top-lang-btn-${lang}` : undefined} data-lang={lang}
          lang={lang} title={languageName(lang, locale)} aria-pressed={locale === lang} onClick={() => setPracticeLocale(lang)}>
          {lang === 'kk' ? 'ҚАЗ' : 'РУС'}
        </button>
      ))}
    </div>
  );
}

export function HomeTopBar({ locale, active, onHome }: { locale: HomeLocale; active: boolean; onHome: () => void }) {
  const text = homeText[locale];
  const goHome = (event: MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault();
    onHome();
  };

  return (
    <header className="home-bar">
      <a className="home-brand" href={homeHref} aria-label={text.brandHome} onClick={goHome}>
        <BrandMark />
        <span className="home-brand-name" aria-hidden="true">Edu CoreX</span>
      </a>
      <span className="home-divider" aria-hidden="true" />
      <nav className="home-nav" aria-label={text.nav}>
        <a className="home-nav-link" href={homeHref} aria-current="page" onClick={goHome}>
          <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <path d="M3.5 10.6 12 3.5l8.5 7.1V20a1 1 0 0 1-1 1H15v-6H9v6H4.5a1 1 0 0 1-1-1z" />
          </svg>
          <span>{text.home}</span>
        </a>
      </nav>
      <div className="home-actions">
        <LanguageToggle locale={locale} active={active} />
        <SettingsMenu locale={locale} active={active} buttonId="homeSettingsButton" />
      </div>
    </header>
  );
}
