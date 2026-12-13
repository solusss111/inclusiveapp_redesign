import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import type { Locale } from '../learning/content';
import { LessonScreen } from './LessonScreen';
import { localized } from './localized';
import { createLocalSpeech, sentenceChains, type SpeechResult } from './sentenceChains';

const statuses: Record<SpeechResult | 'playing', [string, string]> = {
  playing: ['Тыңдаңыз…', 'Слушайте…'], ended: ['', ''],
  error: ['Дыбыс ойналмады. Қайта тыңдап көріңіз.', 'Не удалось воспроизвести звук. Попробуйте ещё раз.'],
  missing: ['Бұл құрылғыда жергілікті қазақша дауыс жоқ. Сөйлемді мәтіннен оқуға болады.', 'На устройстве нет локального казахского голоса. Предложение можно прочитать на экране.'],
};

/** «Сөйлем құрау»: a sentence grows word by word. */
export function SpeechPyramids({ locale }: { locale: Locale }) {
  const text = localized(locale), speech = useMemo(() => createLocalSpeech(window), []);
  const [selected, setSelected] = useState(-1), [step, setStep] = useState(0);
  const [speaking, setSpeaking] = useState<number | null>(null), [status, setStatus] = useState<keyof typeof statuses>('ended');
  const chain = sentenceChains[selected];
  useEffect(() => {
    const silence = () => { speech.stop(); setSpeaking(null); setStatus('ended'); };
    const hidden = () => { if (document.hidden) silence(); };
    document.addEventListener('visibilitychange', hidden); window.addEventListener('pagehide', silence);
    return () => { document.removeEventListener('visibilitychange', hidden); window.removeEventListener('pagehide', silence); speech.stop(); };
  }, [speech]);
  async function say(chainIndex: number, index: number) {
    const pending = speech.speak(sentenceChains[chainIndex][index]);
    setSpeaking(index); setStatus('playing');
    const result = await pending;
    // A newer sentence has already taken over the screen.
    if (result === 'cancelled') return;
    setSpeaking(null); setStatus(result);
  }
  function stop() { speech.stop(); setSpeaking(null); setStatus('ended'); }
  function show(chainIndex: number, index: number) { setSelected(chainIndex); setStep(index); void say(chainIndex, index); }
  return <LessonScreen title={text('Сөйлем құрау', 'Составляем предложения')} icon="🧩" locale={locale} className="speech-pyramids" actions={<>
    <button type="button" className="btn btn-secondary" onClick={() => { stop(); setSelected(-1); setStep(0); }}>{text('Қайта бастау', 'Начать заново')}</button>
    <button type="button" className="btn btn-secondary" disabled={speaking === null} onClick={stop}>{text('Тоқтату', 'Остановить')}</button></>}>
    <p>{text('Сөзді таңдаңыз. Әр жолды басып тыңдаңыз. «Келесі» сөйлемді толықтырады.', 'Выберите слово. Нажмите на строку, чтобы прослушать её. «Далее» дополняет предложение.')}</p>
    <div className="radial-menu-container exercise-orbit active" role="group" aria-label={text('Сөйлемдерді таңдау', 'Выбор предложения')}>
      {sentenceChains.map((item, index) => <button key={item[0]} type="button" className="radial-item" lang="kk" aria-pressed={index === selected} data-chain={index}
        style={{ '--angle': `${-90 + index * 360 / sentenceChains.length}deg`, '--orbit': '34cqw' } as CSSProperties} onClick={() => show(index, 0)}>{item[0]}</button>)}
      <button type="button" className="radial-center-btn" disabled={!chain} onClick={() => show(selected, (step + 1) % chain.length)}>
        {!chain ? text('Сөзді таңда', 'Выберите слово') : step === chain.length - 1 ? text('Қайтадан', 'Сначала') : text('Келесі', 'Далее')}</button>
    </div>
    <p className="speech-pyramids-status" role="status">{text(...statuses[status])}</p>
    <ol className="speech-pyramids-rows">{chain?.slice(0, step + 1).map((sentence, index) => {
      const previous = (chain[index - 1] ?? '').split(' ');
      return <li key={sentence}><button type="button" lang="kk" aria-label={sentence} className={speaking === index ? 'is-speaking' : undefined} onClick={() => void say(selected, index)}>
        {sentence.split(' ').map(word => previous.includes(word) ? <span key={word}>{word}</span> : <mark key={word}>{word}</mark>)}</button></li>;
    })}</ol>
  </LessonScreen>;
}
