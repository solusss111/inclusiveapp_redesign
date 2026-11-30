import { Link, useLocation } from "react-router-dom"
import { LanguageSwitcher } from "./LanguageSwitcher"
import type { Locale } from "@/lib/translations"
import { getTranslation } from "@/lib/translations"
import { Menu, X, LogOut, Home, Brain, FileText, BarChart3, UserRound } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { cn } from "@/lib/utils"
import { useAuth } from "@/contexts/AuthContext"

import ThemeToggle from "./ThemeToggle"

interface NavigationProps {
  locale: Locale
  onLanguageChange: (locale: Locale) => void
  theme: 'light' | 'dark'
  onThemeChange: () => void
}

export function LandingNavigation({ locale, onLanguageChange, theme, onThemeChange }: NavigationProps) {
  const location = useLocation()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const mobileMenuButton = useRef<HTMLButtonElement>(null)
  const { user, signOut } = useAuth()

  useEffect(() => {
    setMobileMenuOpen(false)
  }, [location.pathname])

  useEffect(() => {
    if (!mobileMenuOpen) return
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return
      setMobileMenuOpen(false)
      mobileMenuButton.current?.focus()
    }
    document.addEventListener("keydown", closeOnEscape)
    return () => document.removeEventListener("keydown", closeOnEscape)
  }, [mobileMenuOpen])

  const navItems = [
    { href: "/", label: getTranslation(locale, "home") },
    { href: "/about", label: getTranslation(locale, "about") },
    { href: "/program", label: getTranslation(locale, "program") },
    { href: "/materials", label: getTranslation(locale, "materials") },
    { href: "/methodology", label: getTranslation(locale, "methodology") },
    { href: "/results", label: getTranslation(locale, "results") },
    { href: "/contact", label: getTranslation(locale, "contact") },
    { href: "/download", label: getTranslation(locale, "download") },
  ]

  const mobileBottomItems = [
    { href: "/", label: locale === "kk" ? "Басты" : "Главная", icon: Home },
    { href: "/contact", label: locale === "kk" ? "ЖИ" : "ИИ", icon: Brain },
    { href: "/materials", label: locale === "kk" ? "Есеп" : "Отчёты", icon: FileText },
    { href: "/results", label: locale === "kk" ? "Прогресс" : "Прогресс", icon: BarChart3 },
    { href: "/practice", label: locale === "kk" ? "Профиль" : "Профиль", icon: UserRound },
  ]

  return (
    <>
    <header className="sv-site-header">
      <nav className="sv-site-nav">
        <Link to="/" className="sv-brand" aria-label={getTranslation(locale, "home")}>
          <span className="sv-brand-mark" aria-hidden="true" />
          Edu CoreX
        </Link>

        {/* Desktop Navigation: home is the brand link, so it is not repeated. */}
        <div className="sv-site-links">
          {navItems.slice(1).map((item) => (
            <Link
              key={item.href}
              to={item.href}
              className="sv-site-link"
              aria-current={location.pathname === item.href ? "page" : undefined}
            >
              {item.label}
            </Link>
          ))}
        </div>

        <div className="sv-site-actions">
          {user ? (
            <button type="button" className="sv-icon-btn sv-site-desktop" onClick={() => signOut()}
              aria-label={getTranslation(locale, "logout")} title={getTranslation(locale, "logout")}>
              <LogOut className="size-5" aria-hidden="true" />
            </button>
          ) : (
            <Link to="/login" className="sv-icon-btn sv-site-desktop"
              aria-label={getTranslation(locale, "login")} title={getTranslation(locale, "login")}>
              <UserRound className="size-5" aria-hidden="true" />
            </Link>
          )}
          <Link to="/practice" className="sv-cta sv-cta-small sv-site-desktop">{getTranslation(locale, "practice")}</Link>
          <ThemeToggle isDark={theme === 'dark'} toggleTheme={onThemeChange} />
          <LanguageSwitcher currentLocale={locale} onLanguageChange={onLanguageChange} />
          <button
            ref={mobileMenuButton}
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="sv-icon-btn sv-site-menu-btn"
            aria-label="Toggle menu"
            aria-expanded={mobileMenuOpen}
            aria-controls="landing-mobile-menu"
          >
            {mobileMenuOpen ? <X className="size-6" /> : <Menu className="size-6" />}
          </button>
        </div>
      </nav>

      {/* Mobile Menu */}
      {mobileMenuOpen && (
        <div id="landing-mobile-menu" className="min-[1440px]:hidden max-h-[calc(100dvh-160px)] overflow-y-auto border-t bg-background">
          <div className="container mx-auto px-4 py-4 flex flex-col gap-3">
            {navItems.map((item) => (
              <Link
                key={item.href}
                to={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className={cn(
                  "text-base font-bold min-h-12 flex items-center px-4 rounded-2xl transition-colors",
                  location.pathname === item.href
                    ? "bg-secondary text-foreground"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted",
                )}
              >
                {item.label}
              </Link>
            ))}
            {user ? (
              <>
                <Link
                  to="/practice"
                  onClick={() => setMobileMenuOpen(false)}
                  className="sv-cta mt-2"
                >
                  {getTranslation(locale, "practice")}
                </Link>
                <button
                  onClick={() => {
                    signOut()
                    setMobileMenuOpen(false)
                  }}
                  className="sv-cta-quiet"
                >
                  {getTranslation(locale, "logout")}
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/practice"
                  onClick={() => setMobileMenuOpen(false)}
                  className="sv-cta mt-2"
                >
                  {getTranslation(locale, "practice")}
                </Link>
                <Link
                  to="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="sv-cta-quiet"
                >
                  {getTranslation(locale, "login")}
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>

      <nav className="fixed bottom-3 left-1/2 z-50 grid w-[calc(100%-32px)] max-w-[430px] -translate-x-1/2 grid-cols-5 gap-1 rounded-3xl border bg-card/95 p-1.5 shadow-xl backdrop-blur min-[1440px]:hidden">
        {mobileBottomItems.map((item) => {
          const Icon = item.icon
          const isActive = location.pathname === item.href
          return (
            <Link
              key={`${item.href}-${item.label}`}
              to={item.href}
              className={cn(
                "flex min-h-[52px] min-w-12 flex-col items-center justify-center gap-1 rounded-[18px] text-[11px] font-bold leading-none transition-colors",
                isActive ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
            >
              <Icon className="size-5" aria-hidden="true" />
              <span>{item.label}</span>
            </Link>
          )
        })}
      </nav>
    </>
  )
}
