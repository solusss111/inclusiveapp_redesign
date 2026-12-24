import { useState } from 'react';
import type { CurriculumStore, PracticeSnapshot } from '../../curriculum/store';
import type { Locale } from '../../learning/content';
import { juniorCopy } from '../../menus/catalog';

const normalize = (value: string) => value.normalize('NFC').toLowerCase().replace(/[-‐‑–—\s]/g, '');

export function PairTools({ practice, store, locale }: { practice: PracticeSnapshot; store: CurriculumStore; locale: Locale }) {
  const [query, setQuery] = useState(''), [selected, setSelected] = useState(practice.pairBase!.id);
  const [level, setLevel] = useState('syllables'), [mode, setMode] = useState<'choice' | 'repeat'>('choice');
  const text = (kk: string, ru: string) => locale === 'ru' ? ru : kk;
  const { pairBase } = practice, wanted = normalize(query);
  const bank = store.lessons.filter(lesson => {
    if (lesson.grade !== (pairBase!.sourceGrade ?? pairBase!.grade) || !/^pair-\d+$/.test(lesson.id)) return false;
    const name = normalize(lesson.title);
    return name.includes(wanted) || (name.length === 2 && name[1] + name[0] === wanted);
  }).map(lesson => pairBase!.progressScope === 'junior-copy' ? juniorCopy(lesson) : lesson);
  /** Another choice must not leave a sample of the previous pair playing. */
  const change = <T,>(update: (value: T) => void) => (value: T) => { store.interruptSample(); update(value); };
  const pair = bank.find(lesson => lesson.id === selected) || bank[0];
  const rows = [
    ['syllables', 'Буындар', 'Слоги'], ['words', 'Сөздер', 'Слова'], ['sentences', 'Сөйлемдер', 'Предложения'],
  ];
  return <details className="curriculum-pair-tools">
    <summary>{text('Жұп пен деңгейді таңдау', 'Выбрать пару и уровень')}</summary>
    <div className="exercise-sheet">
      <label><span>{text('Жұпты іздеу', 'Поиск пары')}</span><input type="search" value={query}
        aria-label={text('Жұпты іздеу', 'Поиск пары')} aria-describedby="curriculum-pair-search-status" onChange={event => change(setQuery)(event.target.value)} /></label>
      <label><span>{text('Дыбыс жұбы', 'Пара звуков')}</span><select value={pair?.id || ''} disabled={!bank.length} aria-label={text('Дыбыс жұбы', 'Пара звуков')} onChange={event => change(setSelected)(event.target.value)}>
        {bank.map(lesson => <option key={lesson.id} value={lesson.id}>{lesson.title}</option>)}
      </select></label>
      <label><span>{text('Деңгей', 'Уровень')}</span><select value={level} aria-label={text('Деңгей', 'Уровень')} onChange={event => change(setLevel)(event.target.value)}>
        {rows.map(([value, kk, ru]) => <option key={value} value={value}>{text(kk, ru)}</option>)}
      </select></label>
      <label><span>{text('Тапсырма', 'Задание')}</span><select value={mode} aria-label={text('Тапсырма', 'Задание')} onChange={event => change(setMode)(event.target.value as typeof mode)}>
        <option value="choice">{text('Тыңда да, таңда', 'Послушай и выбери')}</option>
        <option value="repeat">{text('Қайтала', 'Повтори')}</option>
      </select></label>
      <p id="curriculum-pair-search-status" className="curriculum-pair-search-status" role="status" aria-atomic="true">
        {query.trim() && (bank.length ? text(`Табылған жұптар: ${bank.length}`, `Найдено пар: ${bank.length}`)
          : text('Дыбыс жұбы табылмады. Басқа әріптерді енгізіңіз.', 'Пара не найдена. Введите другие буквы.'))}</p>
      <div className="curriculum-pair-samples">{pair?.steps.filter(step => step.id.startsWith(level + '-')).map(step =>
        <button key={step.id} type="button" className="btn btn-secondary" lang="kk" onClick={() => void store.sample(step.audio!)}>🔊 {step.stimulus}</button>)}</div>
      <button type="button" className="btn btn-secondary" disabled={!pair} onClick={event => { event.currentTarget.closest('details')!.open = false; store.startPair(pair, level, mode); }}>{text('Бастау', 'Начать')}</button>
    </div>
  </details>;
}
