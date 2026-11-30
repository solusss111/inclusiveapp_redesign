import { useEffect, useRef, useSyncExternalStore, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { exercises, exerciseKey, propertyModes } from '../choiceExercises/content';
import type { ChoiceStore } from '../choiceExercises/store';
import { getPracticeLocale, subscribeToPracticeLocale } from '../runtime/bridge';
import { useNavigator } from '../navigation/navigationContext';

function SampleInput({ id, label, store }: { id: string; label: string; store: ChoiceStore }) {
  const generation = useRef(0);
  useEffect(() => () => { generation.current++; }, []);
  return <label>{label}<input type="file" accept="audio/*" data-speaker={id} style={{ display: 'block', maxWidth: '100%', minHeight: 44 }} onChange={async event => {
    const token = ++generation.current, version = store.getSnapshot().sampleVersion, input = event.currentTarget, file = input.files?.[0]; store.sample(id);
    if (!file) return;
    let context: AudioContext | undefined;
    try {
      if (file.size > 12 * 1024 * 1024) throw new Error('size');
      const buffer = await file.arrayBuffer();
      const fingerprint = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', buffer))).join('-');
      context = new AudioContext(); const decoded = await context.decodeAudioData(buffer);
      if (token !== generation.current || version !== store.getSnapshot().sampleVersion) return;
      if (!decoded.length || decoded.duration > 30) throw new Error('sample');
      if (Object.values(store.getSnapshot().samples).some(s => s.fingerprint === fingerprint)) throw new Error('duplicate');
      store.sample(id, { src: URL.createObjectURL(file), fingerprint });
    } catch (error) { if (token === generation.current && version === store.getSnapshot().sampleVersion) { input.value = ''; store.uploadError(error instanceof Error && error.message === 'duplicate' ? 'duplicate' : 'file'); } }
    finally { await context?.close().catch(() => {}); }
  }} /></label>;
}
export function ChoicePractice({ store }: { store: ChoiceStore }) {
  const state = useSyncExternalStore(store.subscribe, store.getSnapshot), locale = useSyncExternalStore(subscribeToPracticeLocale, getPracticeLocale);
  const navigator = useNavigator(), index = locale === 'ru' ? 1 : 0;
  const t = (kk: string, ru: string) => locale === 'ru' ? ru : kk;
  const host = state.screen && document.getElementById(state.screen), exercise = exercises[exerciseKey(state.screen, state.mode)];
  if (!host || !exercise) return null;
  const radial = !['g2Task5', 'g3Task2', 'g4Task2', 'g0Task1'].includes(state.screen);
  const listen = <button className={radial ? 'radial-center-btn center-circle' : 'btn btn-primary'} data-speech-play aria-label={t('Тыңдау / қайталау', 'Слушать / повторить')} disabled={['playing', 'correct', 'setup'].includes(state.phase)} aria-busy={state.phase === 'playing'} onClick={() => void store.play()}>{radial ? t('🔊 Тыңдау', '🔊 Слушать') : t('🔊 Тыңдау / қайталау', '🔊 Слушать / повторить')}</button>;
  const messages = { idle: t('Алдымен жазбаны тыңда.', 'Сначала послушай запись.'), playing: t('Тыңда…', 'Слушай…'), ready: t('Жауапты таңда.', 'Выбери ответ.'),
    correct: t('✓ Дұрыс!', '✓ Правильно!'), wrong: t('↻ Қайта көр. Жазбаны қайта тыңдауға болады.', '↻ Попробуй ещё раз. Можно прослушать запись повторно.'),
    error: t('Дыбыс ойнатылмады. Қайта тыңдап көр.', 'Запись не прозвучала. Попробуй ещё раз.'), setup: t('Педагог үш үлгіні таңдаған соң бастауға болады.', 'Можно начать, когда педагог выберет три образца.') };
  return createPortal(<section className="learning-wrap" data-react-owned="true" data-i18n-managed="true" data-card-audio="true">
    {state.screen === 'g2Task5' && <><label htmlFor="g2SoundPropertyMode" id="g2SoundPropertyLabel">{t('Жаттығуды таңда', 'Выбери упражнение')}</label>
      <select id="g2SoundPropertyMode" value={state.mode} onChange={e => store.mode(e.target.value)}>{propertyModes.map(mode => <option value={mode} key={mode}>{exercises[mode].title[index]}</option>)}</select></>}
    <section data-speech-listening={state.screen === 'g2Task5' ? '2' : state.screen === 'g3Task2' ? '3' : state.screen === 'g4Task2' ? '4' : undefined} data-mode={state.mode}>
      <h2>{exercise.title[index]}</h2><p className="instruction">{exercise.prompt[index]}</p>
      {exercise.dialog && <details open={Object.keys(state.samples).length !== 3}><summary>{t('Педагогке: үлгілерді таңдау', 'Педагогу. Выбрать образцы')}</summary>
        <p>{t('Үш бөлек аудиожазбаны таңдаңыз: бала, ересек және олардың диалогі. Әр үлгі 30 секундқа дейін. Жазбалар осы бетте ғана қолданылады.', 'Выберите три разные записи: ребёнок, взрослый и их диалог. До 30 секунд каждая. Файлы используются только на этой странице.')}</p>
        {exercise.choices.map(choice => <p key={choice.id}><SampleInput id={choice.id} label={choice.labels[index]} store={store} /></p>)}
      </details>}
      {!radial && <div className="learning-actions">{listen}</div>}
      <div className={radial ? 'learning-sound-options exercise-picture-orbit radial-menu-container exercise-orbit active' : 'learning-sound-options'}>{exercise.choices.map((choice, i) => <button key={choice.id} className={radial ? 'radial-item' : undefined} style={radial ? { '--angle': `${-90 + 360 * i / exercise.choices.length}deg`, '--orbit': '34cqw' } as CSSProperties : undefined} data-speech-answer={choice.id} disabled={!['ready', 'wrong'].includes(state.phase)} onClick={() => store.answer(choice.id)}>
        {radial ? <><span className="exercise-orbit-icon" aria-hidden="true">{choice.image ? <img src={choice.image} alt="" style={{ maxHeight: '100%', maxWidth: '100%' }} /> : choice.labels[index].split(' ')[0]}</span>
          <span className="exercise-orbit-caption">{choice.image ? choice.labels[index] : choice.labels[index].split(' ').slice(1).join(' ') || choice.labels[index]}</span></> : choice.labels[index]}</button>)}{radial && listen}</div>
      <div className="learning-feedback feedback" id={exercise.feedback} role="status">{state.uploadError === 'duplicate'
        ? t('Осы файл таңдалған. Басқа жазбаны таңдаңыз.', 'Этот файл уже выбран. Нужна другая запись.')
        : state.uploadError === 'file' ? t('Файл ашылмады. 30 секундтан аспайтын аудиожазбаны таңдаңыз.', 'Не удалось принять файл. Выберите аудиозапись длиной до 30 секунд.') : messages[state.phase]}</div>
      <div className="learning-actions"><button className="btn btn-primary" data-speech-next disabled={state.phase !== 'correct'} onClick={store.next}>{t('Келесі', 'Дальше')}</button>
        <button className="btn btn-secondary" data-destination={exercise.back} onClick={() => navigator.navigate(exercise.back)}>{t('← Артқа', '← Назад')}</button></div>
    </section>
  </section>, host);
}
