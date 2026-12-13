import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import type { AudioWindow } from '../audio/types';
import type { Locale } from '../learning/content';
import { create, shuffle, type LearningState } from '../learning/session';
import { useNavigator } from '../navigation/navigationContext';
import { errorDialog, rewardDialog } from '../rewards/runtime';
import { createClipPlayer } from './clips';
import './soundQuiz.css';

export interface QuizClip { id: string; answer: string; labels: [string, string]; src: string; image?: string; illustration?: boolean; fallback: string }
type Text = [kk: string, ru: string];
export interface QuizTexts {
  title: Text; icon: string; hint: Text; group: Text;
  first: Text; playing: Text; choose: Text; again: Text; done: Text;
}
type Status = 'first' | 'playing' | 'choose' | 'again' | 'correct' | 'error' | 'done';

const clock = (seconds: number) => `${Math.floor(Math.round(seconds) / 60)}:${String(Math.round(seconds) % 60).padStart(2, '0')}`;
/** A stable decorative outline for a clip; it shows progress, not the real signal. */
function outline(seed: string) {
  let value = 0;
  for (const char of seed) value = (value * 31 + char.codePointAt(0)!) >>> 0;
  return Array.from({ length: 44 }, (_, index) => {
    value = (value * 1103515245 + 12345) >>> 0;
    return Math.round(18 + 82 * (.45 + .55 * Math.abs(Math.sin(index / 5.5))) * ((value >>> 16) % 100) / 100);
  });
}
function Picture({ clip }: { clip: QuizClip }) {
  const [failed, setFailed] = useState(false);
  return <span className={`sound-quiz-picture${clip.illustration ? ' is-illustration' : ''}`} aria-hidden="true">
    {clip.image && !failed ? <img src={clip.image} alt="" draggable={false} decoding="async" onError={() => setFailed(true)} /> : clip.fallback}</span>;
}

/** Listen to the whole clip, choose a card, then confirm the answer. A mistake starts from a new listen. */
export function SoundQuiz({ clips, texts, locale, back, choices: choiceCount = clips.length, autoPlay = false, onProgress, children }: {
  clips: QuizClip[]; texts: QuizTexts; locale: Locale; back: string; choices?: number; autoPlay?: boolean;
  /** Saves the series; false means the result stays on this screen only. */
  onProgress?(state: LearningState): boolean; children?: ReactNode;
}) {
  const navigator = useNavigator(), text = (value: Text) => value[locale === 'ru' ? 1 : 0];
  const player = useMemo(() => createClipPlayer(window as AudioWindow), []);
  const session = useMemo(() => create(clips), [clips]);
  const [state, setState] = useState(session.state), [status, setStatus] = useState<Status>('first');
  const [selected, setSelected] = useState<string | null>(null), [wrong, setWrong] = useState<string | null>(null);
  const [position, setPosition] = useState({ seconds: 0, duration: 0 }), [persisted, setPersisted] = useState(true);
  const mounted = useRef(false), listen = useRef<HTMLButtonElement>(null), restart = useRef<HTMLButtonElement>(null);
  const target = session.current;
  const cards = useMemo(() => target ? shuffle([target, ...shuffle(clips.filter(clip => clip !== target)).slice(0, choiceCount - 1)]) : [], [clips, target, choiceCount]);
  const bars = useMemo(() => outline(target?.src ?? ''), [target]);

  const play = useCallback(async () => {
    if (!session.current) return;
    setSelected(null); setWrong(null); setPosition({ seconds: 0, duration: 0 }); setStatus('playing');
    const result = await player.play(session.current.src, (seconds, duration) => { if (mounted.current) setPosition({ seconds, duration }); });
    if (!mounted.current || result === 'cancelled') return;
    if (result === 'ended') session.markHeard();
    setState(session.state); setStatus(result === 'ended' ? 'choose' : 'error');
  }, [player, session]);
  const silence = useCallback(() => {
    player.stop(); setStatus(current => current === 'playing' ? 'again' : current);
  }, [player]);
  useEffect(() => {
    mounted.current = true;
    if (autoPlay) void play();
    const hidden = () => { if (document.hidden) silence(); };
    document.addEventListener('visibilitychange', hidden); window.addEventListener('pagehide', silence);
    return () => {
      mounted.current = false; player.stop();
      document.removeEventListener('visibilitychange', hidden); window.removeEventListener('pagehide', silence);
    };
  }, [autoPlay, play, player, silence]);
  // Another language names the cards anew; an unfinished recording must be heard again.
  const heardLocale = useRef(locale);
  useEffect(() => { if (heardLocale.current !== locale) { heardLocale.current = locale; silence(); } }, [locale, silence]);
  useEffect(() => {
    if (state.complete) restart.current?.focus({ preventScroll: true });
    else if (state.index) listen.current?.focus({ preventScroll: true });
  }, [state.complete, state.index]);

  function begin() {
    setState(session.state); setSelected(null); setPosition({ seconds: 0, duration: 0 });
    setStatus(session.state.complete ? 'done' : 'first');
    if (autoPlay && session.current) void play();
  }
  function submit() {
    if (status !== 'choose' || !selected) return;
    const verdict = session.answer(selected);
    if (!verdict.accepted) return;
    setState(session.state);
    if (!verdict.correct) {
      setWrong(selected); setSelected(null); setPosition({ seconds: 0, duration: 0 }); setStatus('again');
      errorDialog.show('.sound-quiz-listen');
      return;
    }
    if (onProgress) setPersisted(onProgress(session.state));
    setStatus('correct');
    rewardDialog.show(() => { if (session.next()) begin(); });
  }
  const messages: Record<Status, Text> = {
    first: texts.first, playing: texts.playing, choose: texts.choose, again: texts.again, done: texts.done, correct: ['Дұрыс!', 'Верно!'],
    error: ['Дыбыс ойналмады. Қайта тыңдап көріңіз.', 'Не удалось воспроизвести звук. Попробуйте ещё раз.'],
  };
  const lit = position.duration ? Math.round(position.seconds / position.duration * bars.length) : 0;
  return <div className="sound-quiz" data-react-owned="true" data-i18n-managed="true">
    <header><button type="button" className="btn btn-secondary" onClick={() => navigator.navigate(back)}>{text(['⬅ Артқа', '⬅ Назад'])}</button>
      <h2><span aria-hidden="true">{texts.icon} </span>{text(texts.title)}</h2></header>
    <p className="sound-quiz-hint"><span aria-hidden="true">🎧 </span>{text(texts.hint)}</p>
    {state.complete ? <div className="sound-quiz-done"><div aria-hidden="true">🎉</div>
      <h3>{text(['Аяқталды', 'Завершено'])}: {state.total} / {state.total}</h3>
      <p>{text(['Әрекет саны', 'Попыток'])}: {state.attempts}{!persisted && text(['. Нәтиже осы экранда ғана көрсетіледі.', '. Результат доступен только на этом экране.'])}</p>
      <button ref={restart} type="button" className="btn btn-success" onClick={() => { session.restart(); begin(); }}>{text(['Қайта бастау', 'Начать заново'])}</button>
    </div> : <>
      <div className="sound-quiz-progress"><span>{state.index + 1} / {state.total}</span>
        <progress max={state.total} value={state.index + 1} aria-label={text(['Сұрақ', 'Вопрос'])} /></div>
      <div className={`sound-quiz-player${status === 'playing' ? ' is-playing' : ''}`}>
        <button ref={listen} type="button" className="sound-quiz-listen" data-no-ru-voiceover="" disabled={status === 'correct'}
          aria-label={text(['Тыңдау / қайталау', 'Слушать / повторить'])} onClick={() => void play()}><span aria-hidden="true">▶</span></button>
        <div className="sound-quiz-wave" aria-hidden="true">{bars.map((height, index) => <span key={index} className={index < lit ? 'is-played' : undefined}
          style={{ '--h': `${height}%`, '--i': index % 7 } as CSSProperties} />)}</div>
        <span className="sound-quiz-time">{clock(position.seconds)}</span>
      </div>
      <div className="sound-quiz-cards" role="group" aria-label={text(texts.group)}>{cards.map(clip => <button key={clip.id} type="button" data-answer={clip.id} data-no-ru-voiceover=""
        className={`sound-quiz-card${status === 'correct' && clip.id === selected ? ' is-correct' : ''}${wrong === clip.id ? ' is-wrong' : ''}`}
        disabled={status !== 'choose'} aria-pressed={selected === clip.id} onClick={() => setSelected(clip.id)}>
        <Picture clip={clip} /><span className="sound-quiz-name">{text(clip.labels)}</span></button>)}</div>
      <button type="button" className="btn btn-success sound-quiz-submit" disabled={status !== 'choose' || !selected} onClick={submit}>{text(['Жауап беру', 'Ответить'])} ➜</button>
    </>}
    <p className="sound-quiz-feedback" role="status">{text(messages[status])}</p>
    {children}
  </div>;
}
