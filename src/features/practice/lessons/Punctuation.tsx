import { useEffect, useRef, useState } from 'react';
import { shuffle } from '../learning/session';
import type { Locale } from '../learning/content';
import { errorDialog, rewardDialog } from '../rewards/runtime';
import { LessonScreen } from './LessonScreen';
import { localized } from './localized';
import { praiseMs, sentences, signs, type Sign } from './sentenceSigns';

const begin = () => ({ tasks: shuffle(sentences), index: 0, score: 0, tried: [] as Sign[], answered: false });

/** «Тыныс белгілерін тап!»: choose the mark that ends the sentence. */
export function Punctuation({ locale }: { locale: Locale }) {
  const [state, setState] = useState(begin), text = localized(locale);
  const sentence = useRef<HTMLParagraphElement>(null), timer = useRef<number | undefined>(undefined);
  const { tasks, index, score, tried, answered } = state, done = index === tasks.length;
  useEffect(() => () => window.clearTimeout(timer.current), []);
  useEffect(() => { if (index) sentence.current?.focus({ preventScroll: true }); }, [index]);
  function choose(sign: Sign) {
    if (done || answered || tried.includes(sign)) return;
    if (tasks[index][1] !== sign) { setState({ ...state, tried: [...tried, sign] }); errorDialog.show('.punctuation-choice'); return; }
    setState({ ...state, score: score + Number(!tried.length), answered: true });
    rewardDialog.show(() => {
      window.clearTimeout(timer.current);
      setState(current => ({ ...current, index: current.index + 1, tried: [], answered: false }));
    });
    timer.current = window.setTimeout(() => rewardDialog.close(), praiseMs);
  }
  return <LessonScreen title={done ? text('Жарайсың!', 'Молодец!') : text('Тыныс белгілерін тап!', 'Найди знак препинания!')} icon="❓" locale={locale} className="punctuation">
    {!done && <p>{text('Сөйлемді оқы да, соңына тиісті тыныс белгісін таңда.', 'Прочитай предложение и выбери знак в конце.')}</p>}
    <div className="lesson-stats"><span>{text('Тапсырма', 'Задание')}: {Math.min(index + 1, tasks.length)} / {tasks.length}</span>
      <span role="status">{text('Бірінші әрекетте', 'С первой попытки')}: {score} / {tasks.length}</span></div>
    <progress className="lesson-progress" max={tasks.length} value={index} aria-label={text('Ойын барысы', 'Ход упражнения')} />
    {done ? <div className="lesson-actions"><button type="button" className="btn btn-success" onClick={() => setState(begin())}>{text('Қайта ойнау', 'Сыграть ещё раз')}</button></div>
      : <div className="punctuation-orbit" role="group" aria-label={text('Тыныс белгілері', 'Знаки препинания')}>
        <p ref={sentence} className="punctuation-sentence" lang="kk" tabIndex={-1}>{tasks[index][0]}{answered && tasks[index][1]}</p>
        {signs.map(({ sign, labels }, position) => <button key={sign} type="button" className={`punctuation-choice${answered && tasks[index][1] === sign ? ' is-correct' : ''}`}
          data-sign={sign} data-position={position} aria-label={text(...labels)} disabled={answered || tried.includes(sign)} onClick={() => choose(sign)}>{sign}</button>)}
      </div>}
  </LessonScreen>;
}
