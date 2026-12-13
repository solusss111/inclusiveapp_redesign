import { useLayoutEffect, useRef, useState, useSyncExternalStore, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { getPracticeLocale, subscribeToPracticeLocale } from '../runtime/bridge';
import { useNavigator } from '../navigation/navigationContext';
import { isCapturing, parsePoem, type Poem, type TextRecordingStore } from '../textRecording/store';
import '../textRecording/textRecording.css';

function PoemDialog({ poem, t, close, apply }: { poem: Poem | null; t(kk: string, ru: string): string; close(): void; apply(poem: Poem): void }) {
  const dialog = useRef<HTMLDialogElement>(null), text = useRef<HTMLTextAreaElement>(null), mode = useRef<HTMLSelectElement>(null);
  const [invalid, setInvalid] = useState(false);
  useLayoutEffect(() => {
    const element = dialog.current!;
    if (typeof element.showModal === 'function') element.showModal(); else element.setAttribute('open', '');
    text.current!.focus();
  }, []);
  function submit(event: FormEvent) {
    event.preventDefault();
    const lines = parsePoem(text.current!.value);
    if (lines) apply({ lines, mode: mode.current!.value === 'whole' ? 'whole' : 'lines' }); else { setInvalid(true); text.current!.focus(); }
  }
  return <dialog ref={dialog} id="g4ReadingMaterial" aria-labelledby="g4ReadingMaterialTitle" onCancel={event => { event.preventDefault(); close(); }}>
    <form id="g4ReadingMaterialForm" onSubmit={submit}>
      <h2 id="g4ReadingMaterialTitle">{t('Өлең оқу', 'Чтение стихотворения')}</h2>
      <p id="g4ReadingMaterialHint">{t('Педагог таңдаған қысқа өлеңді енгізіңіз. Мәтін тек осы экранда қалады.', 'Введите короткое стихотворение, выбранное педагогом. Текст останется только на этом экране.')}</p>
      <label htmlFor="g4ReadingPoem">{t('Өлең жолдары', 'Строки стихотворения')}</label>
      <textarea ref={text} id="g4ReadingPoem" rows={5} maxLength={480} defaultValue={poem?.lines.join('\n')} aria-invalid={invalid} aria-describedby="g4ReadingMaterialHint g4ReadingMaterialError" />
      <label htmlFor="g4ReadingMode">{t('Оқу тәсілі', 'Режим чтения')}</label>
      <select ref={mode} id="g4ReadingMode" defaultValue={poem?.mode ?? 'lines'}>
        <option value="lines">{t('Жол-жолымен', 'По строкам')}</option><option value="whole">{t('Бүтін өлең', 'Целиком')}</option>
      </select>
      <p id="g4ReadingMaterialError" role="status">{invalid && t('2–8 жол енгізіңіз. Бір жолда 60 таңбадан аспасын.', 'Введите 2–8 строк, не более 60 символов в строке.')}</p>
      <div className="learning-actions">
        <button type="submit" className="btn btn-primary" id="g4ReadingMaterialApply">{t('Өлеңді ашу', 'Открыть стихотворение')}</button>
        <button type="button" className="btn btn-secondary" id="g4ReadingMaterialCancel" onClick={close}>{t('Бас тарту', 'Отмена')}</button>
      </div>
    </form>
  </dialog>;
}

export function TextRecordingPractice({ store }: { store: TextRecordingStore }) {
  const state = useSyncExternalStore(store.subscribe, store.getSnapshot);
  const locale = useSyncExternalStore(subscribeToPracticeLocale, getPracticeLocale), navigator = useNavigator();
  const title = useRef<HTMLHeadingElement>(null), audio = useRef<HTMLAudioElement>(null);
  const record = useRef<HTMLButtonElement>(null), material = useRef<HTMLButtonElement>(null), [editing, setEditing] = useState(false);
  const returnTo = useRef<HTMLButtonElement | null>(null);
  // The page behind a modal is inert, so focus returns only after the dialog is gone.
  useLayoutEffect(() => { if (!editing) { returnTo.current?.focus(); returnTo.current = null; } }, [editing]);
  useLayoutEffect(() => { if (state.active) title.current?.focus(); else setEditing(false); }, [state.active]);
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
  const busy = isCapturing(state.phase), { poem, line } = state, byLine = poem?.mode === 'lines';
  return createPortal(<section className="task-content-wrapper" data-react-owned="true" data-i18n-managed="true" data-card-audio="true" lang={locale}>
    <div className="task-box" style={{ width: '100%', maxWidth: 760, margin: '0 auto', boxSizing: 'border-box' }}>
      <h2 id="textRecordingTitle" ref={title} tabIndex={-1}>📚 {t('Мәтін оқу', 'Чтение текста')}</h2>
      <p className="instruction">{t('Мәтінді дауыстап оқып, жазып алыңыз!', 'Прочитайте текст вслух и запишите чтение!')}</p>
      <div className="g4-reading-passage">
        {poem ? <p id="g4PoemText" className="g4-reading-text" lang="kk">{byLine ? poem.lines[line] : poem.lines.join('\n')}</p>
          : <p id="readingText" className="g4-reading-text" lang="kk">Мен мектепке барамын.<br />Мектепте достарыммен ойнаймын.<br />Біз бірге оқимыз және жазамыз.</p>}
      </div>
      {byLine && <div id="g4PoemLines" className="learning-actions">
        <button type="button" id="g4PoemBack" className="btn btn-secondary" disabled={busy || line === 0} onClick={() => store.moveLine(-1)}>{t('Алдыңғы жол', 'Предыдущая строка')}</button>
        <span id="g4PoemPosition" role="status">{line + 1} / {poem!.lines.length}</span>
        <button type="button" id="g4PoemNext" className="btn btn-secondary" disabled={busy || line === poem!.lines.length - 1} onClick={() => store.moveLine(1)}>{t('Келесі жол', 'Следующая строка')}</button>
      </div>}
      <div className="learning-actions g4-reading-controls">
        <button ref={material} type="button" className="btn btn-secondary" id="g4MaterialBtn" disabled={busy} onClick={() => setEditing(true)}>{t('Өлең қосу', 'Добавить стихотворение')}</button>
        <button ref={record} type="button" className="btn btn-success" id="readBtn" disabled={busy} onClick={() => void store.start()}>🎙️ {t('Оқуды жазу', 'Записать чтение')}</button>
        <button type="button" className="btn btn-secondary" id="stopReadBtn" disabled={state.phase !== 'recording'} onClick={store.stop}>⏹️ {t('Тоқтату', 'Остановить')}</button>
      </div>
      <audio key={state.url} ref={audio} id="g4ReadingPreview" controls hidden={!state.url} src={state.url || undefined} style={{ maxWidth: '100%' }} aria-label={t('Оқылым жазбасы', 'Запись чтения')} onEnded={() => store.heard(state.url)} onError={() => store.playbackError(state.url)} />
      <button type="button" className="btn btn-primary" id="g4ReadingConfirmed" disabled={!state.heard || state.phase !== 'review'} onClick={store.confirm}>{t('Педагог: оқылымды растау', 'Педагог: подтвердить чтение')}</button>
      <details id="g4ReadingLive">
        <summary>{t('Микрофонсыз оқу', 'Чтение без микрофона')}</summary>
        <p>{t('Мәтінді педагогке дауыстап оқыңыз. Бұл жол микрофонды қажет етпейді.', 'Прочитайте текст вслух педагогу. Для этого микрофон не нужен.')}</p>
        <button type="button" className="btn btn-secondary" id="g4ReadingOfflineHelp" disabled={busy || state.phase === 'confirmed'} onClick={store.explainOffline}>{t('Жазбасыз бағалау туралы', 'Как проходит оценка без записи')}</button>
      </details>
      <div id="g4t3Feedback" className="feedback" role="status">{state.offline ? t('Оқылымды педагог қолданбадан тыс бағалайды. Қолданба бұл оқылымды растамайды және ұпай қоспайды.', 'Педагог оценивает чтение вне приложения. Приложение не подтверждает этот результат и не начисляет баллы.') : feedback}</div>
      <button type="button" className="btn btn-secondary" style={{ marginTop: 20 }} onClick={() => navigator.navigate('grade4Menu')}>⬅️ {t('Артқа', 'Назад')}</button>
    </div>
    {editing && <PoemDialog poem={poem} t={t} close={() => { returnTo.current = material.current; setEditing(false); }}
      apply={value => { store.setPoem(value); returnTo.current = record.current; setEditing(false); }} />}
  </section>, host);
}
