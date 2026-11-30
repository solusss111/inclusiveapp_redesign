import type { CSSProperties } from "react"
import { useOutletContext, Link } from "react-router-dom"
import type { Locale } from "@/lib/translations"
import { getTranslation } from "@/lib/translations"
import { useAuth } from "@/contexts/AuthContext"
import {
  BookOpen, Users, FolderOpen, Lightbulb, BarChart3, Mail,
  Home, Brain, FileText, UserRound,
  Sun, Moon, LogOut, Download
} from "lucide-react"
import { LanguageSwitcher } from "@/components/landing/LanguageSwitcher"

interface OutletCtx {
  locale: Locale
  theme: 'light' | 'dark'
  toggleTheme: () => void
  onLanguageChange: (l: Locale) => void
}

const copy = {
  kk: {
    title: "Көзге көрінетін дыбыс",
    lead: "Есту және сөйлеу қабілеті бұзылған балаларға арналған ойын-жаттығулар: тыңдау, айтылым, оқу және дауыс. Дайындық тобы мен 1–4 сыныптар.",
    start: "Бастау",
    startFull: "Жаттығуларды бастау",
    loginOptional: "Кіру міндетті емес — профильге кейін де кіруге болады.",
    loginProfile: "Профильге кіру",
    welcomeBack: "Қош келдіңіз",
    logout: "Шығу",
    sections: "Курс туралы",
    aboutDesc: "Курс мақсаттары",
    programDesc: "Оқу бағдарламасы",
    materialsDesc: "Оқу ресурстары",
    methodologyDesc: "Оқыту әдістері",
    resultsDesc: "Күтілетін нәтиже",
    contactDesc: "Сұрақ қою",
    downloadDesc: "Android және Windows",
    themeLight: "Күндізгі",
    themeDark: "Түнгі",
    mobileNav: "Мобильді навигация",
  },
  ru: {
    title: "Звук, который видно",
    lead: "Игровые упражнения для детей с нарушениями слуха и речи: слушание, произношение, чтение и голос. Подготовительная группа и 1–4 классы.",
    start: "Начать",
    startFull: "Начать упражнения",
    loginOptional: "Вход необязателен — в профиль можно войти позже.",
    loginProfile: "Войти в профиль",
    welcomeBack: "С возвращением",
    logout: "Выйти",
    sections: "О курсе",
    aboutDesc: "Цели курса",
    programDesc: "Учебная программа",
    materialsDesc: "Ресурсы для занятий",
    methodologyDesc: "Как мы учим",
    resultsDesc: "Чего ждать",
    contactDesc: "Задать вопрос",
    downloadDesc: "Android и Windows",
    themeLight: "Дневная",
    themeDark: "Ночная",
    mobileNav: "Мобильная навигация",
  },
} as const

export default function LandingPage() {
  const { locale, theme, toggleTheme, onLanguageChange } = useOutletContext<OutletCtx>()
  const { user, signOut } = useAuth()
  const t = copy[locale]
  const isDark = theme === 'dark'

  // Stations sit on the second ring, clockwise from the top. Angles are fixed:
  // nothing orbits, so a child or teacher can aim at a link that stays put.
  const stations = [
    { href: "/about", label: getTranslation(locale, "about"), desc: t.aboutDesc, icon: BookOpen },
    { href: "/program", label: getTranslation(locale, "program"), desc: t.programDesc, icon: Users },
    { href: "/materials", label: getTranslation(locale, "materials"), desc: t.materialsDesc, icon: FolderOpen },
    { href: "/methodology", label: getTranslation(locale, "methodology"), desc: t.methodologyDesc, icon: Lightbulb },
    { href: "/results", label: getTranslation(locale, "results"), desc: t.resultsDesc, icon: BarChart3 },
    { href: "/contact", label: getTranslation(locale, "contact"), desc: t.contactDesc, icon: Mail },
    { href: "/download", label: getTranslation(locale, "download"), desc: t.downloadDesc, icon: Download },
  ]

  const mobileNavItems = [
    { href: "/", label: locale === "kk" ? "Басты" : "Главная", icon: Home },
    { href: "/contact", label: locale === "kk" ? "ЖИ" : "ИИ", icon: Brain },
    { href: "/materials", label: locale === "kk" ? "Есеп" : "Отчёты", icon: FileText },
    { href: "/results", label: "Прогресс", icon: BarChart3 },
    { href: "/practice", label: "Профиль", icon: UserRound },
  ]

  return (
    <div className={`landing-theme landing-home-root${isDark ? " dark" : ""}`} data-theme={theme}>
      <header className="landing-home-bar">
        <Link to="/" className="sv-brand" aria-label={getTranslation(locale, "home")}>
          <span className="sv-brand-mark" aria-hidden="true" />
          Edu CoreX
        </Link>
        <div className="landing-home-controls">
          <button className="landing-theme-toggle-btn" onClick={toggleTheme} aria-label="Toggle theme">
            {isDark ? <Moon className="landing-theme-icon" aria-hidden="true" /> : <Sun className="landing-theme-icon" aria-hidden="true" />}
            <span className="landing-theme-label">{isDark ? t.themeDark : t.themeLight}</span>
          </button>
          <LanguageSwitcher currentLocale={locale} onLanguageChange={onLanguageChange} />
        </div>
      </header>

      <main className="landing-home-layout">
        <section className="landing-home-intro" aria-labelledby="landing-home-title">
          <h1 id="landing-home-title" className="landing-home-title" lang={locale}>{t.title}</h1>
          <p className="landing-home-lead">{t.lead}</p>

          {user ? (
            <div className="landing-home-account">
              <span className="landing-auth-avatar" aria-hidden="true">{user.email?.charAt(0).toUpperCase()}</span>
              <span className="landing-home-account-text">
                {t.welcomeBack}
                <span className="landing-home-account-email">{user.email}</span>
              </span>
              <button onClick={() => signOut()} className="landing-home-text-btn">
                <LogOut size={16} aria-hidden="true" />{t.logout}
              </button>
            </div>
          ) : (
            <p className="landing-home-note">
              {t.loginOptional}{" "}
              <Link to="/login" className="landing-home-text-link">{t.loginProfile}</Link>
            </p>
          )}
        </section>

        <nav className="landing-sound-field" aria-label={t.sections}>
          <div className="landing-sound-stage">
            <span className="landing-sound-ripple" aria-hidden="true" />
            <Link to="/practice" className="landing-sound-source" aria-label={t.startFull}>
              {t.start}
            </Link>
          </div>
          <ul className="landing-stations">
            {stations.map((station, i) => {
              const Icon = station.icon
              return (
                <li
                  key={station.href}
                  className="landing-station"
                  style={{ '--angle': `${(360 / stations.length) * i - 90}deg` } as CSSProperties}
                >
                  <Link to={station.href} className="landing-station-link">
                    <span className="landing-station-icon" aria-hidden="true"><Icon size={22} /></span>
                    <span className="landing-station-label">{station.label}</span>
                    <span className="landing-station-desc">{station.desc}</span>
                  </Link>
                </li>
              )
            })}
          </ul>
        </nav>
      </main>

      <nav className="landing-mobile-bottom-nav" aria-label={t.mobileNav}>
        {mobileNavItems.map((item, index) => {
          const Icon = item.icon
          return (
            <Link
              key={`${item.href}-${item.label}`}
              to={item.href}
              className={`landing-mobile-bottom-nav-item${index === 0 ? " active" : ""}`}
              aria-current={index === 0 ? "page" : undefined}
            >
              <Icon size={20} aria-hidden="true" />
              <span>{item.label}</span>
            </Link>
          )
        })}
      </nav>
    </div>
  )
}
