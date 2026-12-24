import { useCallback, useEffect, useRef, useState } from 'react';
import { recordingPath } from '../articulation/content';
import type { Locale } from '../learning/content';
import { rewardDialog } from '../rewards/runtime';
import { LessonScreen } from './LessonScreen';
import { localized } from './localized';
import { pairGroups, quizRounds, soundHints, soundKind, soundPairs, vowelPairs } from './closeSounds';
import { useRecording } from './useRecording';

/** `asking` plays the sound to recognise, `playing` a sample. */
type Status = 'asking' | 'playing' | 'choose' | 'correct' | 'wrong' | 'error' | 'stopped' | 'done';
const statuses: Record<Status, [string, string]> = {
  asking: ['Тыңдаңыз…', 'Слушайте…'], playing: ['Тыңдаңыз…', 'Слушайте…'], choose: ['Тыңда да, дұрыс картаны бас', 'Послушай и нажми на нужную карточку'],
  correct: ['✓ Дұрыс!', '✓ Правильно!'], wrong: ['Қате', 'Ошибка'],
  error: ['Дыбыс жүктелмеді. Қайта тыңдап көріңіз.', 'Звук не загрузился. Попробуйте ещё раз.'],
  stopped: ['Ойнату тоқтатылды. Қайта тыңдауға болады.', 'Воспроизведение остановлено. Можно послушать снова.'],
  done: ['⭐ ⭐ ⭐ Жарайсың!', '⭐ ⭐ ⭐ Молодец!'],
};

/** «Дыбыс ажырату»: compare two close sounds, then recognise them four times. */
export function SoundPairs({ locale }: { locale: Locale }) {
  const text = localized(locale), { play, stop } = useRecording(), language = locale === 'ru' ? 1 : 0;
  const [level, setLevel] = useState(0);
  const [quiz, setQuiz] = useState({ stars: 0, target: 0, heard: false, answered: false });
  const [status, setStatus] = useState<Status>('asking');
  const timer = useRef<number | undefined>(undefined);
  const letters = soundPairs[level], vowel = level < vowelPairs;

  const ask = useCallback(async (letter: string) => {
    setStatus('asking');
    const result = await play(recordingPath(letter));
    if (result === 'cancelled') return;
    if (result === 'ended') setQuiz(value => ({ ...value, heard: true }));
    setStatus(result === 'ended' ? 'choose' : result === 'error' ? 'error' : 'stopped');
  }, [play]);
  const round = useCallback((stars: number, pair: [string, string]) => {
    const target = Math.floor(Math.random() * 2);
    setQuiz({ stars, target, heard: false, answered: false });
    void ask(pair[target]);
  }, [ask]);
  const open = useCallback((index: number) => {
    window.clearTimeout(timer.current); stop(); setLevel(index); round(0, soundPairs[index]);
  }, [round, stop]);
  // The first question starts with the screen; the timer never outlives it.
  useEffect(() => { open(0); return () => window.clearTimeout(timer.current); }, [open]);

  const locked = quiz.answered || !(quiz.heard || status === 'asking');
  async function sample(letter: string) {
    if (quiz.answered) return;
    setStatus('playing');
    const result = await play(recordingPath(letter));
    if (result !== 'cancelled') setStatus(result === 'error' ? 'error' : quiz.heard ? 'choose' : 'stopped');
  }
  function answer(index: number) {
    if (locked) return;
    stop();
    if (index !== quiz.target) { setQuiz({ ...quiz, heard: true }); setStatus('wrong'); (window as Window & { playError?(): void }).playError?.(); return; }
    const stars = quiz.stars + 1;
    setQuiz({ ...quiz, stars, heard: true, answered: true });
    if (stars < quizRounds) { setStatus('correct'); timer.current = window.setTimeout(() => round(stars, letters), 900); return; }
    setStatus('done');
    rewardDialog.show(() => open((level + 1) % soundPairs.length));
  }
  return <LessonScreen title={text('Дыбыс ажырату', 'Различение звуков')} icon="🎧" locale={locale} className="sound-pairs">
    <div className="sound-pairs-current">
      <button type="button" className="btn btn-secondary" aria-label={text('Алдыңғы жұп', 'Предыдущая пара')} disabled={level === 0} onClick={() => open(level - 1)}>‹</button>
      <strong lang="kk">{letters.join(' — ').toUpperCase()}</strong>
      <button type="button" className="btn btn-secondary" aria-label={text('Келесі жұп', 'Следующая пара')} disabled={level === soundPairs.length - 1} onClick={() => open(level + 1)}>›</button>
    </div>
    <details className="curriculum-support"><summary>{text('Дыбыс жұбын таңдау', 'Выбрать пару звуков')}</summary>
      {pairGroups.map(group => <div key={group.from}><h3>{group.labels[language]}</h3><div className="sound-pairs-menu">
        {soundPairs.slice(group.from, group.to).map((pair, offset) => <button key={pair.join()} type="button" lang="kk" aria-pressed={group.from + offset === level}
          onClick={() => open(group.from + offset)}>{pair.join('–').toUpperCase()}</button>)}</div></div>)}
    </details>
    <h3>{text('Дыбыстарды тыңда', 'Послушай звуки')}</h3>
    <div className="sound-pairs-cards">{letters.map(letter => {
      const kind = soundKind(letter, vowel);
      return <button key={letter} type="button" className="sound-pairs-card" data-kind={kind} onClick={() => void sample(letter)}
        aria-label={`${text('Тыңдау', 'Слушать')}: ${letter.toUpperCase()}. ${soundHints[kind][language]}`}>
        <span className="sound-pairs-letter" lang="kk">{letter.toUpperCase()}{!vowel && <span aria-hidden="true"> {kind === 'voiced' ? '🔔' : '🔕'}</span>}</span>
        <span>{soundHints[kind][language]}</span><span aria-hidden="true">🔊</span>
      </button>;
    })}</div>
    <h3>{text('Қай дыбыс естілді?', 'Какой звук прозвучал?')} <span role="img" aria-label={`${quiz.stars} / ${quizRounds}`}>{'⭐'.repeat(quiz.stars)}{'☆'.repeat(quizRounds - quiz.stars)}</span></h3>
    <button type="button" className="btn btn-secondary sound-pairs-listen" disabled={status === 'asking' || status === 'playing' || quiz.answered} onClick={() => void ask(letters[quiz.target])}>🔊 {text('Тағы тыңдау', 'Послушать ещё раз')}</button>
    <p className="curriculum-feedback" role="status">{text(...statuses[status])}</p>
    <div className="sound-pairs-cards">{letters.map((letter, index) => <button key={letter} type="button" className="sound-pairs-card" data-answer={letter}
      disabled={locked} aria-pressed={quiz.answered && index === quiz.target} onClick={() => answer(index)}><span className="sound-pairs-letter" lang="kk">{letter.toUpperCase()}</span></button>)}</div>
  </LessonScreen>;
}
