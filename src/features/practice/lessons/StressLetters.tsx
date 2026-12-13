import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import type { Locale } from '../learning/content';
import { LessonScreen } from './LessonScreen';
import { localized } from './localized';
import { stressTopics, type StressWord } from './stressWords';

const all = stressTopics.flatMap(topic => topic.words);
const spelling = (word: StressWord) => word.before + word.stressed + word.after;
function Word({ word }: { word: StressWord }) {
  // The length lets CSS fit the longest word into its card without measuring.
  return <span className="stress-word" lang="kk" style={{ '--letters': spelling(word).length } as CSSProperties}>
    {word.before}<span className="stress-letter">{word.stressed}</span>{word.after}</span>;
}

/** «Екпінді әріп»: picture cards that show where the stress falls, and a self-check without hints. */
export function StressLetters({ locale }: { locale: Locale }) {
  const [hidden, setHidden] = useState(false), [current, setCurrent] = useState<number | null>(null);
  const dialog = useRef<HTMLDialogElement>(null), text = localized(locale), open = current !== null;
  useLayoutEffect(() => {
    const element = dialog.current!;
    if (open && !element.open) element.showModal?.();
    if (!open && element.open) element.close();
  }, [open]);
  const move = (step: number) => setCurrent(value => value === null ? value : (value + step + all.length) % all.length);
  const word = open ? all[current] : null;
  return <LessonScreen title={text('Екпінді әріпті біл!', 'Узнай ударную букву!')} icon="🔠" locale={locale} back="sentenceModuleScreen">
    <p className="stress-rule"><Word word={all[0]} /><span>{text('Түсті әріп — екпінді әріп. Қазақ тілінде екпін көбіне соңғы буынға түседі.',
      'Цветная буква — ударная. В казахском языке ударение чаще всего падает на последний слог.')}</span></p>
    <button type="button" className="btn btn-secondary" aria-pressed={hidden} onClick={() => setHidden(!hidden)}>
      {hidden ? text('Түсті әріптерді көрсету', 'Показать цветные буквы') : text('Өзіңді тексер: әріптерді жасыру', 'Проверь себя: скрыть буквы')}</button>
    <p role="status">{hidden && text('Алдымен екпінді әріпті ойша тап, содан кейін сөзді басып тексер!', 'Сначала найди ударную букву сам, затем нажми на слово и проверь!')}</p>
    <div className={hidden ? 'stress-hidden' : undefined}>{stressTopics.map(topic => <section key={topic.icon}>
      <h3><span aria-hidden="true">{topic.icon} </span>{topic.labels[locale === 'ru' ? 1 : 0]} <small>· {topic.words.length} {text('сөз', 'слов')}</small></h3>
      <div className="stress-grid">{topic.words.map(item => <button key={spelling(item)} type="button" className="stress-card" aria-label={spelling(item)}
        onClick={() => setCurrent(all.indexOf(item))}><span className="stress-picture" aria-hidden="true">{item.picture}</span><Word word={item} /></button>)}</div>
    </section>)}</div>
    <dialog ref={dialog} className="stress-dialog" aria-label={word ? spelling(word) : undefined} onClose={() => setCurrent(null)}
      onClick={event => { if (event.target === event.currentTarget) setCurrent(null); }}
      onKeyDown={event => { if (event.key === 'ArrowLeft') move(-1); if (event.key === 'ArrowRight') move(1); }}>
      {word && <div className="stress-dialog-content">
        <button type="button" className="stress-close" aria-label={text('Жабу', 'Закрыть')} onClick={() => setCurrent(null)}>✕</button>
        <span className="stress-picture" aria-hidden="true">{word.picture}</span><Word word={word} />
        <div className="lesson-actions">
          <button type="button" className="btn btn-secondary" aria-label={text('Алдыңғы', 'Предыдущее')} onClick={() => move(-1)}>‹</button>
          <button type="button" className="btn btn-secondary" aria-label={text('Келесі', 'Следующее')} onClick={() => move(1)}>›</button>
        </div>
      </div>}
    </dialog>
  </LessonScreen>;
}
