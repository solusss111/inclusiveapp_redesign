export type HomeLocale = 'kk' | 'ru';

export const homeText = {
  kk: {
    title: 'Сиқырлы дыбыстар әлемі',
    lead: 'Есту қабілеті нашар балаларға арналған интерактивті платформа',
    brandHome: 'Edu CoreX — басты бет',
    nav: 'Негізгі мәзір',
    home: 'Басты бет',
    language: 'Тіл',
    settings: 'Баптаулар',
    theme: 'Тақырып',
    darkTheme: 'Қараңғы тақырып',
    accessibility: 'Арнайы мүмкіндіктер',
    pickerTitle: ['Сыныпты', 'таңдаңыз'],
    options: {
      largeText: { label: 'Ірі мәтін', hint: 'Әріптер мен батырмалар үлкенірек' },
      highContrast: { label: 'Жоғары контраст', hint: 'Мәтін мен шекаралар анығырақ' },
      calmMotion: { label: 'Анимациясыз', hint: 'Экранда ештеңе қозғалмайды' },
    },
  },
  ru: {
    title: 'Волшебный мир звуков',
    lead: 'Интерактивная платформа для детей с нарушениями слуха',
    brandHome: 'Edu CoreX — на главную',
    nav: 'Основное меню',
    home: 'Главная',
    language: 'Язык',
    settings: 'Настройки',
    theme: 'Тема',
    darkTheme: 'Тёмная тема',
    accessibility: 'Специальные возможности',
    pickerTitle: ['Выберите', 'класс'],
    options: {
      largeText: { label: 'Крупный текст', hint: 'Буквы и кнопки крупнее' },
      highContrast: { label: 'Высокий контраст', hint: 'Чётче текст и границы' },
      calmMotion: { label: 'Без анимации', hint: 'Ничего не движется на экране' },
    },
  },
} as const;
