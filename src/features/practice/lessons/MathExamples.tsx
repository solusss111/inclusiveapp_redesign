import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { shuffle } from '../learning/session';
import type { Locale } from '../learning/content';
import { LessonScreen } from './LessonScreen';
import { localized } from './localized';
import { mathExamples, tryAgain } from './mathTasks';

const cards = (index: number) => shuffle([mathExamples[index].answer, ...mathExamples[index].wrong]);
const effects = () => window as Window & { playSuccess?(): void; playError?(): void };
interface Drag { value: number; x: number; y: number; width: number; height: number }

/** «Математика мысалдары»: drag or press the card with the right answer. */
export function MathExamples({ locale }: { locale: Locale }) {
  const text = localized(locale), total = mathExamples.length;
  const [round, setRound] = useState(() => ({ index: 0, cards: cards(0), mistakes: 0, solved: false }));
  const [score, setScore] = useState(0), [drag, setDrag] = useState<Drag | null>(null), [over, setOver] = useState(false);
  const slot = useRef<HTMLSpanElement>(null), next = useRef<HTMLButtonElement>(null), release = useRef<(() => void) | null>(null), suppressClick = useRef(false);
  useEffect(() => () => release.current?.(), []);
  useEffect(() => { if (round.solved) next.current?.focus({ preventScroll: true }); }, [round.solved]);
  const done = round.index === total, example = mathExamples[round.index];
  function open(index: number) { setRound({ index, cards: index < total ? cards(index) : [], mistakes: 0, solved: false }); }
  function restart() { setScore(0); open(0); }
  function check(value: number) {
    if (done || round.solved) return;
    if (value !== example.answer) { effects().playError?.(); setRound({ ...round, mistakes: round.mistakes + 1 }); return; }
    effects().playSuccess?.();
    if (!round.mistakes) setScore(score + 1);
    setRound({ ...round, solved: true });
  }
  function insideSlot(event: PointerEvent) {
    const box = slot.current?.getBoundingClientRect(), gap = 24;
    return Boolean(box) && event.clientX > box!.left - gap && event.clientX < box!.right + gap && event.clientY > box!.top - gap && event.clientY < box!.bottom + gap;
  }
  function startDrag(event: ReactPointerEvent<HTMLButtonElement>, value: number) {
    if (round.solved || event.button) return;
    release.current?.();
    const box = event.currentTarget.getBoundingClientRect(), startX = event.clientX, startY = event.clientY;
    let moved = false;
    suppressClick.current = false;
    const move = (current: PointerEvent) => {
      if (!moved && Math.hypot(current.clientX - startX, current.clientY - startY) <= 6) return;
      moved = true;
      setDrag({ value, x: box.left + current.clientX - startX, y: box.top + current.clientY - startY, width: box.width, height: box.height });
      setOver(insideSlot(current));
    };
    const up = (current: PointerEvent) => {
      release.current?.();
      if (!moved) return;
      suppressClick.current = true;
      if (current.type === 'pointerup' && insideSlot(current)) check(value);
    };
    release.current = () => {
      release.current = null; setDrag(null); setOver(false);
      window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up);
    };
    window.addEventListener('pointermove', move); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
  }
  const message = round.solved ? (round.mistakes ? text('✅ Дұрыс! Енді дұрыс таптың.', '✅ Верно! Теперь всё правильно.') : text('✅ Дұрыс! Жарайсың! 🎉', '✅ Верно! Молодец! 🎉'))
    : round.mistakes ? '❌ ' + text(...tryAgain[(round.mistakes - 1) % tryAgain.length])
      : text('Дұрыс жауап карточкасын жолаққа сүйреңіз', 'Перетащите карточку с правильным ответом в окошко');
  return <LessonScreen title={text('Математика мысалдары', 'Математические примеры')} icon="🧮" locale={locale} className="math-examples">
    {!done && <p>{text('Карталарды жолаққа сүйреп әкеліңіз немесе басыңыз!', 'Перетащите карточку в окошко или нажмите на неё!')}</p>}
    <div className="lesson-stats"><span>{done ? text('Аяқталды', 'Завершено') : `${text('Мысал', 'Пример')} ${round.index + 1} / ${total}`}</span>
      <span>⭐ {text('Ұпай', 'Очки')}: {score}</span></div>
    <progress className="lesson-progress" max={total} value={round.index + Number(round.solved)} aria-label={text('Ойын барысы', 'Ход упражнения')} />
    {done ? <div className="lesson-done"><h3>🏆 {text('Тамаша жұмыс!', 'Отличная работа!')}</h3>
      <p>{text('Бірден дұрыс жауап', 'Верно с первого раза')}: {score} / {total}</p>
      <button type="button" className="btn btn-success" onClick={restart}>🔄 {text('Қайтадан бастау', 'Начать заново')}</button></div> : <>
      <div className="math-cards" role="group" aria-label={text('Карталар', 'Карточки')}>{round.cards.map(value => <button key={value} type="button"
        className={`math-card${drag?.value === value || (round.solved && value === example.answer) ? ' is-taken' : ''}`} disabled={round.solved} data-value={value}
        onPointerDown={event => startDrag(event, value)}
        onClick={() => { if (suppressClick.current) suppressClick.current = false; else check(value); }}>{value}</button>)}</div>
      <p className="math-equation">{example.task} = <span ref={slot} key={round.mistakes}
        className={`math-slot${over ? ' is-over' : ''}${round.solved ? ' is-correct' : round.mistakes ? ' is-wrong' : ''}`}>{round.solved ? example.answer : ''}</span></p>
      <p className={`math-message${round.solved ? ' is-correct' : round.mistakes ? ' is-wrong' : ''}`} role="status">{message}</p>
      <div className="lesson-actions">
        <button type="button" className="btn btn-secondary" onClick={restart}>🔄 {text('Қайталау', 'Повторить')}</button>
        {round.solved && <button ref={next} type="button" className="btn btn-success" onClick={() => open(round.index + 1)}>
          {round.index < total - 1 ? text('Келесі мысал ➜', 'Следующий пример ➜') : text('Нәтижені көру ➜', 'Посмотреть результат ➜')}</button>}
      </div></>}
    {drag && <span className="math-card math-ghost" aria-hidden="true" style={{ left: drag.x, top: drag.y, width: drag.width, height: drag.height }}>{drag.value}</span>}
  </LessonScreen>;
}
