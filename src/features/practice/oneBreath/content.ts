import type { Locale } from '../learning/content';

export const breathPresets = ['ТА', 'МА', 'ПА', 'КО', 'БА', 'КА', 'НА', 'ЗА', 'ЛА', 'РА'] as const;
export const breathColors = ['#ff8fab', '#ffb86b', '#ffe066', '#8be28b', '#7fd3ff', '#c4a1ff'] as const;
export const breathLevels = breathColors.length;
export const breathRows = [3, breathLevels] as const;

/** One to three letters, Kazakh ones included; anything else gives an empty string. */
export function normalizeSyllable(value: string) {
  const syllable = value.trim().toUpperCase();
  return /^[А-ЯЁӘІҢҒҮҰҚӨҺA-Z]{1,3}$/.test(syllable) ? syllable : '';
}

const kk = {
  title: 'Бір тыныспен оқу', subtitle: 'Буындарды ыңғайлы тыныспен оқу', choose: 'Буынды таңдау',
  nextSyllable: 'Келесі буын', random: 'Кездейсоқ', own: 'Өз буыныңыз', apply: 'Қолдану',
  hint: 'Ыңғайлы тыныс алыңыз. Қиналмай оқыңыз; қажет болса тоқтаңыз. Микрофон қажет емес.',
  note: 'Жолдарды қарау — айтылым бағасы емес. Педагог белгісі бөлек сақталады. Әдістемелік қабылдау қажет.',
  rows: 'Жол саны', rowCount: (count: number) => `${count} жол`, back: 'Артқа', start: '▶ Бастау', next: 'Келесі ➡️', repeat: 'Қайта қарау',
  review: 'Педагог: тыңдап тексердім', reviewed: '✓ Педагог белгісі бар',
  saved: 'Осы құрылғыда сақталды.', unsaved: 'Сақталмады: сақтау қолжетімсіз.',
  empty: 'Буын енгізіңіз (1–3 әріп).', pyramid: 'Буындар пирамидасы', row: 'Жол', read: 'Оқылған жол',
};
const ru: typeof kk = {
  title: 'Чтение на одном выдохе', subtitle: 'Читаем слоги на комфортном выдохе', choose: 'Выбор слога',
  nextSyllable: 'Следующий слог', random: 'Случайный', own: 'Свой слог', apply: 'Применить',
  hint: 'Вдохните спокойно. Читайте без усилия; при необходимости остановитесь. Микрофон не требуется.',
  note: 'Просмотр строк не оценивает произношение. Отметка педагога сохраняется отдельно. Требуется методическая приёмка.',
  rows: 'Количество строк', rowCount: count => count === 3 ? '3 строки' : `${count} строк`, back: 'Назад', start: '▶ Начать', next: 'Далее ➡️', repeat: 'Посмотреть снова',
  review: 'Педагог: прослушал и проверил', reviewed: '✓ Отметка педагога сохранена',
  saved: 'Сохранено на этом устройстве.', unsaved: 'Не сохранено: хранилище недоступно.',
  empty: 'Введите слог (1–3 буквы).', pyramid: 'Пирамида слогов', row: 'Строка', read: 'Прочитанная строка',
};
export const breathCopy: Record<Locale, typeof kk> = { kk, ru };
