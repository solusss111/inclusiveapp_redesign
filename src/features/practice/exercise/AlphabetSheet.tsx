import { useState } from 'react';
import { AlphabetPanel } from '../components/AlphabetPanel';
import type { Locale } from '../learning/content';
import type { AlphabetAudio } from '../runtime/reading';

/** The alphabet over a task: it stays at hand and takes no room from the exercise. */
export function AlphabetSheet({ locale, audio }: { locale: Locale; audio: AlphabetAudio }) {
  // A letter's window opens in the frame: the task area would clip it.
  const [frame, setFrame] = useState<HTMLElement | null>(null);
  return <div className="exercise-tools"><details onToggle={event => setFrame(event.currentTarget.open ? event.currentTarget.closest<HTMLElement>('.exercise') : null)}>
    <summary>{locale === 'ru' ? 'Азбука' : 'Әліппе'}</summary>
    <div className="exercise-sheet">{frame && <AlphabetPanel key={locale} locale={locale} audio={audio} wrapper={frame} foldable={false} />}</div>
  </details></div>;
}
