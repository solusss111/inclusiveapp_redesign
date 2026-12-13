import { Fragment, useLayoutEffect, useRef, type CSSProperties } from 'react';
import type { CurriculumStore, Feedback, PracticeSnapshot } from '../../curriculum/store';
import type { Locale } from '../../learning/content';
import { comparisonResults } from '../../curriculum/session';
import { PairTools } from './PairTools';
import { CurriculumResponses } from './CurriculumResponses';

const feedback: Record<Exclude<Feedback, 'prompt' | 'correct' | 'explain'>, [string, string]> = {
  listening: ['Тыңдаңыз…', 'Слушайте…'], choose: ['Енді тапсырманы орындаңыз.', 'Теперь выполните задание.'],
  wrong: ['Қате', 'Ошибка'], done: ['✓ Орындалды.', '✓ Выполнено.'],
  model: ['Үлгі көрсетілді. Енді қайталаңыз.', 'Образец показан. Теперь повторите.'],
  error: ['Дыбыс жүктелмеді. Қайта тыңдап көріңіз.', 'Не удалось воспроизвести звук. Повторите прослушивание.'],
  interrupted: ['Ойнату тоқтатылды. Қайта тыңдауға болады.', 'Воспроизведение остановлено. Можно послушать снова.'],
  stopped: ['Тоқтатылды. Қайта тыңдауға болады.', 'Остановлено. Можно прослушать снова.'],
};

function Display({ practice, store }: { practice: PracticeSnapshot; store: CurriculumStore }) {
  const { step, state, breathSyllable } = practice;
  return <div className="curriculum-display" lang="kk" hidden={!step?.display && !step?.promptImage}>
    {step?.promptImage ? <img className="curriculum-prompt-image" src={step.promptImage.file} alt={step.promptImage.alt} lang="kk" width={320} height={170} /> : step?.repetitions ? <>
      <div className="breath-presets">{['та', 'ма', 'па', 'ко'].map(syllable => <button key={syllable} type="button" className="btn btn-secondary"
        aria-pressed={syllable === breathSyllable} disabled={state.heard || state.solved} onClick={() => store.setSyllable(syllable)}>{syllable}</button>)}</div>
      <ol className="breath-pyramid">{[1, 2, 3].map(count => <li key={count} aria-current={count === step.repetitions ? 'step' : undefined}>{breathSyllable.repeat(count)}</li>)}</ol>
    </> : step?.stressedWordIndex !== undefined ? step.words?.map((word, index) => index === step.stressedWordIndex ? <mark key={index}>{word} </mark> : <span key={index}>{word} </span>)
      : step?.stressedSyllableIndex !== undefined ? step.syllables?.map((syllable, index) => <Fragment key={index}>{index > 0 && '–'}{index === step.stressedSyllableIndex ? <mark>{syllable}</mark> : <span>{syllable}</span>}</Fragment>)
      : step?.groups ? step.groups.join(' / ') : step?.display}
  </div>;
}

/** The solved word, shown syllable by syllable; screen readers get the sentence in the status line. */
function SyllableBreakdown({ parts, animate }: { parts: string[]; animate: boolean }) {
  return <div className="curriculum-syllable-breakdown" lang="kk" aria-hidden="true">{parts.map((part, index) => <Fragment key={index}>
    {index > 0 && <span className="curriculum-syllable-separator">–</span>}
    <span className={`curriculum-syllable-part${animate ? ' curriculum-syllable-animate' : ''}`}
      style={{ '--syllable-delay': `${index * 450}ms` } as CSSProperties}>{part}</span>
  </Fragment>)}</div>;
}
/** The comparison lessons report word meaning and calculation separately. */
function comparisonSummary({ lesson, state }: PracticeSnapshot, text: (kk: string, ru: string) => string) {
  const results = comparisonResults(lesson, state.records);
  if (!results) return '';
  const { recognition: r, calculation: c } = results, meaning = lesson.grade === 3;
  return ' ' + text(
    `${meaning ? 'Сөз мағынасы' : 'Амалды таңдау'}: ${r.completed}/${r.total}, бірінші әрекетте: ${r.firstTry}. Есептеу: ${c.completed}/${c.total}, бірінші әрекетте: ${c.firstTry}.`,
    `${meaning ? 'Значение слова' : 'Выбор действия'}: ${r.completed}/${r.total}, с первой попытки: ${r.firstTry}. Вычисление: ${c.completed}/${c.total}, с первой попытки: ${c.firstTry}.`);
}

export function CurriculumLesson({ practice, store, locale }: { practice: PracticeSnapshot; store: CurriculumStore; locale: Locale }) {
  const { lesson, state, step, playing, paused } = practice;
  const title = useRef<HTMLHeadingElement>(null);
  useLayoutEffect(() => { title.current?.focus({ preventScroll: true }); window.scrollTo(0, 0); }, [practice.round]);
  const text = (kk: string, ru: string) => locale === 'ru' ? ru : kk;
  const syllables = lesson.id === 'g2-syllable-count' && lesson.grade === 2 && lesson.table === 10 && state.solved && step?.syllables?.length ? step.syllables : null;
  const status = practice.feedback === 'correct'
    ? (step?.kind === 'teacher' ? text('✓ Педагог орындауды белгіледі.', '✓ Выполнение отмечено педагогом.') : text('✓ Дұрыс!', '✓ Правильно!')) + (step?.reveal && !syllables ? ' ' + step.reveal : '')
    : practice.feedback === 'explain' ? text('Енді тапсырманы орындаңыз.', 'Теперь выполните задание.') + ' ' + text(`Дыбыста «${practice.explanation}» деп айтылды. Осы сөйлемді таңдаңыз.`, `В записи прозвучало «${practice.explanation}». Выберите это предложение.`)
    : practice.feedback === 'prompt' ? state.solved ? text(...feedback.done) : step?.teacherModel
      ? text('Педагог үлгіні көрсетеді. Тыңдап, қайталаңыз.', 'Педагог показывает образец. Послушайте и повторите.')
      : text('Алдымен үлгіні толық тыңдаңыз.', 'Сначала полностью прослушайте образец.')
    : text(...feedback[practice.feedback]);
  const automated = state.records.filter(record => record.assessment === 'choice').length;
  const manual = state.records.filter(record => record.assessment === 'teacher').length;
  const attempts = state.records.reduce((sum, record) => sum + record.attempts, 0);
  const support = state.records.filter(record => record.supportUsed).length;
  return <div className="curriculum-panel" data-react-owned="true" data-i18n-managed="true">
    <div className="curriculum-toolbar">
      <button type="button" className="btn btn-secondary" onClick={store.back}>{text('⬅ Тапсырмалар', '⬅ К заданиям')}</button>
      <button type="button" className="btn btn-secondary" hidden={!state.complete} onClick={store.restart}>{text('Қайта бастау', 'Начать заново')}</button>
    </div>
    <h2 ref={title} tabIndex={-1} lang="kk">{lesson.title}</h2>
    {practice.pairBase && <PairTools key={practice.pairKey} practice={practice} store={store} locale={locale} />}
    <p className="curriculum-progress">{state.complete ? state.total : state.index + 1} / {state.total}</p>
    {step && <div key={practice.round}>
      <p lang="kk">{step.level || step.speaker || ''}</p>
      <p className="curriculum-step-title" lang="kk">{step.prompt}</p>
      <Display practice={practice} store={store} />
      <div className="curriculum-mode" hidden={step.kind !== 'teacher'}>
        <button type="button" aria-pressed={practice.participation === 'together'} onClick={() => store.setParticipation('together')}>{text('Бірге', 'Вместе')}</button>
        <button type="button" aria-pressed={practice.participation === 'independent'} onClick={() => store.setParticipation('independent')}>{text('Өздігінен', 'Самостоятельно')}</button>
      </div>
      <div className="curriculum-actions">
        <button type="button" className="btn btn-secondary curriculum-listen" hidden={!step.audio} disabled={playing} onClick={() => void store.listen()}>{text('🔊 Тыңдау', '🔊 Слушать')}</button>
        <button type="button" className="btn btn-secondary curriculum-question" hidden={!step.questionAudio} disabled={playing} onClick={() => void store.question()}>{text('🔊 Сұрақты тыңдау', '🔊 Послушать вопрос')}</button>
        <button type="button" className="btn btn-secondary" hidden={!playing} aria-pressed={paused} onClick={store.togglePause}>
          {paused ? text('▶ Жалғастыру', '▶ Продолжить') : text('⏸ Кідірту', '⏸ Пауза')}</button>
        <button type="button" className="btn btn-secondary" hidden={!playing} onClick={store.stop}>{text('⏹ Тоқтату', '⏹ Остановить')}</button>
      </div>
      <CurriculumResponses practice={practice} store={store} locale={locale} />
      <details className="curriculum-support" hidden={!step.supportText} onToggle={event => { if (event.currentTarget.open) store.support(); }}>
        <summary>{text('Мәтінді көмек ретінде көрсету', 'Показать текст для помощи')}</summary><p lang="kk">{step.supportText}</p>
      </details>
      <p className="curriculum-feedback" role="status" aria-live="polite">{status}{syllables && step?.reveal && <span className="exercise-sr-only" lang="kk"> {step.reveal}</span>}</p>
      {syllables && <SyllableBreakdown parts={syllables} animate={practice.feedback === 'correct'} />}
      <button type="button" className="btn btn-secondary curriculum-next" hidden={!state.solved} disabled={playing} onClick={store.next}>{text('Келесі', 'Далее')}</button>
    </div>}
    <p className="curriculum-summary" role="status" hidden={!state.complete}>
      {state.complete && text(`Орындалды: ${state.total}. Таңдау: ${automated}. Педагог белгісі: ${manual}. Әрекет: ${attempts}. Көмек қолданылды: ${support}.`,
        `Выполнено: ${state.total}. Выбор: ${automated}. Отметка педагога: ${manual}. Попыток: ${attempts}. С помощью: ${support}.`)}
      {state.complete && comparisonSummary(practice, text)}
      {state.complete && !practice.persisted && text(' Нәтиже осы экранда көрсетіледі.', ' Результат доступен на этом экране.')}
    </p>
  </div>;
}
