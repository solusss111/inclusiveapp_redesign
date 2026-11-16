import { profileStore } from '../profile/profileRuntime';
import { getLocale, setLocale } from '../locale/store';

/** Compatibility APIs for navigation shortcuts and embedded host integrations. */
type PracticeWindow = Window & {
  setLangProfile?: (locale: 'kk' | 'ru') => void;
  getProfileLang?: () => string;
  playClick?: () => void;
  openProfileModal?: () => void;
  closeProfileModal?: () => void;
  openLeaderboardModal?: () => void;
  getSupaAuth?: () => { access_token: string } | null;
  INCLUSIVE_SUPABASE_URL?: string;
  INCLUSIVE_SUPABASE_ANON_KEY?: string;
};

export function getPracticeProfile() {
  return profileStore.getSnapshot();
}
export function subscribeToPracticeProfile(onChange: () => void) {
  return profileStore.subscribe(onChange);
}
export function setPracticeLocale(locale: 'kk' | 'ru') {
  setLocale(locale);
}

export function getPracticeLocale(): "kk" | "ru" {
  return getLocale();
}

export function subscribeToPracticeLocale(onChange: () => void) {
  window.addEventListener("profile-language-change", onChange);
  return () => window.removeEventListener("profile-language-change", onChange);
}

// Public integration APIs delegate to the React application services.
export function playPracticeClick() { (window as PracticeWindow).playClick?.(); }
export function openPracticeProfile() { (window as PracticeWindow).openProfileModal?.(); }
export function closePracticeProfile() { (window as PracticeWindow).closeProfileModal?.(); }
export function openPracticeLeaderboard() { (window as PracticeWindow).openLeaderboardModal?.(); }
export function openPracticeAssistant() { document.getElementById('aiChatToggle')?.click(); }

export function getLeaderboardConnection() {
  const app = window as PracticeWindow;
  if (!app.INCLUSIVE_SUPABASE_URL || !app.INCLUSIVE_SUPABASE_ANON_KEY) throw new Error('Practice API configuration is missing');
  return { url: app.INCLUSIVE_SUPABASE_URL, apiKey: app.INCLUSIVE_SUPABASE_ANON_KEY, accessToken: app.getSupaAuth?.()?.access_token };
}
