import { Moon, Sun } from "lucide-react"

interface ThemeToggleProps {
  isDark: boolean;
  toggleTheme: () => void;
}

// Icon button: shows the current theme, pressing switches it.
const ThemeToggle = ({ isDark, toggleTheme }: ThemeToggleProps) => (
  <button
    type="button"
    className="sv-icon-btn"
    aria-label="Dark theme"
    aria-pressed={isDark}
    onClick={toggleTheme}
  >
    {isDark ? <Moon className="size-5" aria-hidden="true" /> : <Sun className="size-5" aria-hidden="true" />}
  </button>
);

export default ThemeToggle;
