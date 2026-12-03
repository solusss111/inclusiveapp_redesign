import { useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { rewardDialog } from '../rewards/runtime';
import { getPracticeLocale, subscribeToPracticeLocale, playPracticeClick } from '../runtime/bridge';
import { useNavigator } from '../navigation/navigationContext';
export function PracticeNotices() {
  const reward = useSyncExternalStore(rewardDialog.subscribe, rewardDialog.getSnapshot);
  const locale = useSyncExternalStore(subscribeToPracticeLocale, getPracticeLocale), navigator = useNavigator();
  const [character, setCharacter] = useState('fox');
  const t = (kk: string, ru: string) => locale === 'ru' ? ru : kk;
  return <>
    <div id="rewardModal" className={`modal${reward ? ' active' : ''}`} style={reward ? { display: 'flex' } : undefined} role="dialog" aria-modal="true" aria-labelledby="rewardTitle">
      <div className="modal-content"><h2 id="rewardTitle">{t('Жарайсың! 🎉', 'Молодец! 🎉')}</h2><div className="emoji">⭐</div>
        <p>{t('Сен тапсырманы сәтті орындадың!', 'Ты успешно выполнил задание!')}</p><p style={{ fontSize: 24, color: '#f6d365', margin: '10px 0' }}>+10 🪙</p>
        <button className="btn btn-success" onClick={() => { playPracticeClick(); rewardDialog.close(); }}>{t('Жалғастыру', 'Продолжить')}</button></div>
    </div>
    {navigator.getActiveScreen() === 'homeScreen' && createPortal(<div className="task-box"><h2>{t('Қош келдіңіз! 👋', 'Добро пожаловать! 👋')}</h2>
      <p>{t('Ойындар мен тапсырмалар арқылы есту қабілетіңізді дамытасыз!', 'Развивайте слух с помощью игр и заданий!')}</p>
      <h3>{t('Көмекшіңізді таңдаңыз:', 'Выберите помощника:')}</h3><div className="character-selection">{[['fox', '🦊'], ['rabbit', '🐰'], ['robot', '🤖']].map(([id, icon]) =>
        <button key={id} className={`character${character === id ? ' selected' : ''}`} aria-pressed={character === id} onClick={() => setCharacter(id)}>{icon}</button>)}</div>
      <button className="btn btn-success" onClick={() => navigator.navigate('levelsScreen')}>{t('▶️ Оқуды бастау', '▶️ Начать обучение')}</button></div>, document.getElementById('homeScreen')!)}
  </>;
}
