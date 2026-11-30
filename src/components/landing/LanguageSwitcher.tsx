import type { Locale } from "@/lib/translations"

interface LanguageSwitcherProps {
  onLanguageChange: (locale: Locale) => void
  currentLocale: Locale
}

// Two-segment control. Kazakh comes first: the course is Kazakh-first.
export function LanguageSwitcher({ onLanguageChange, currentLocale }: LanguageSwitcherProps) {
  return (
    <div className="sv-lang" role="group" aria-label={currentLocale === "kk" ? "Тіл" : "Язык"}>
      <button
        type="button"
        onClick={() => onLanguageChange("kk")}
        aria-pressed={currentLocale === "kk"}
        lang="kk"
      >
        {currentLocale === "ru" ? "КАЗ" : "ҚАЗ"}
      </button>
      <button
        type="button"
        onClick={() => onLanguageChange("ru")}
        aria-pressed={currentLocale === "ru"}
        lang="ru"
      >
        РУС
      </button>
    </div>
  )
}
