import { useLayoutEffect, useRef, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { getPracticeLocale, subscribeToPracticeLocale } from '../runtime/bridge';
import { useNavigator } from '../navigation/navigationContext';
import type { TextRecordingStore } from '../textRecording/store';

export function TextRecordingPractice({ store }: { store: TextRecordingStore }) {
  const state = useSyncExternalStore(store.subscribe, store.getSnapshot);
  const locale = useSyncExternalStore(subscribeToPracticeLocale, getPracticeLocale), navigator = useNavigator();
  const title = useRef<HTMLHeadingElement>(null), audio = useRef<HTMLAudioElement>(null);
  useLayoutEffect(() => { if (state.active) title.current?.focus(); }, [state.active]);
  useLayoutEffect(() => {
    const element = audio.current;
    return () => { if (element) { element.pause(); element.removeAttribute('src'); element.load(); } };
  }, [state.url, state.active]);
  const host = document.querySelector('[data-text-recording-root]');
  if (!state.active || !host) return null;
  const t = (kk: string, ru: string) => locale === 'ru' ? ru : kk;
  const feedback = {
    idle: '', requesting: t('Микрофон ашылуда…', 'Подключение микрофона…'),
    recording: t('Оқуыңыз жазылып жатыр.', 'Идёт запись чтения.'), stopping: t('Жазба дайындалуда…', 'Подготовка записи…'),
    review: t('Педагог жазбаны тыңдап, оқылымды бағалайды.', 'Педагог слушает запись и оценивает чтение.'),
    confirmed: t('✓ Оқылымды педагог растады.', '✓ Педагог подтвердил чтение.'),
    empty: t('Жазба бос. Қайта жазыңыз.', 'Запись пуста. Попробуйте ещё раз.'),
    error: t('Микрофон ашылмады. Рұқсатты тексеріп, қайталаңыз.', 'Не удалось записать чтение. Проверьте доступ к микрофону и повторите.'),
    playbackError: t('Жазба ойнатылмады. Қайта жазыңыз.', 'Не удалось воспроизвести запись. Запишите ещё раз.'),
  }[state.phase];
  return createPortal(<section className="task-content-wrapper" data-react-owned="true" data-i18n-managed="true" data-card-audio="true" lang={locale}>
    <div className="task-box" style={{ width: '100%', maxWidth: 760, margin: '0 auto', boxSizing: 'border-box' }}>
      <h2 id="textRecordingTitle" ref={title} tabIndex={-1}>📚 {t('Мәтін оқу', 'Чтение текста')}</h2>
      <p className="instruction">{t('Мәтінді дауыстап оқып, жазып алыңыз!', 'Прочитайте текст вслух и запишите чтение!')}</p>
      <div style={{ background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', padding: 24, borderRadius: 20, margin: '24px 0', color: 'white' }}>
        <p id="readingText" lang="kk" style={{ fontSize: 22, lineHeight: 1.8, textAlign: 'center' }}>Мен мектепке барамын.<br />Мектепте достарыммен ойнаймын.<br />Біз бірге оқимыз және жазамыз.</p>
      </div>
      <div className="learning-actions">
        <button type="button" className="btn btn-success" id="readBtn" disabled={['requesting', 'recording', 'stopping'].includes(state.phase)} onClick={() => void store.start()}>🎙️ {t('Оқуды жазу', 'Записать чтение')}</button>
        <button type="button" className="btn btn-secondary" id="stopReadBtn" disabled={state.phase !== 'recording'} onClick={store.stop}>⏹️ {t('Тоқтату', 'Остановить')}</button>
      </div>
      <audio key={state.url} ref={audio} id="g4ReadingPreview" controls hidden={!state.url} src={state.url || undefined} style={{ maxWidth: '100%' }} aria-label={t('Оқылым жазбасы', 'Запись чтения')} onEnded={() => store.heard(state.url)} onError={() => store.playbackError(state.url)} />
      <button type="button" className="btn btn-primary" id="g4ReadingConfirmed" disabled={!state.heard || state.phase !== 'review'} onClick={store.confirm}>{t('Педагог: оқылымды растау', 'Педагог: подтвердить чтение')}</button>
      <div id="g4t3Feedback" className="feedback" role="status">{feedback}</div>
      <button type="button" className="btn btn-secondary" style={{ marginTop: 20 }} onClick={() => navigator.navigate('grade4Menu')}>⬅️ {t('Артқа', 'Назад')}</button>
    </div>
  </section>, host);
}
