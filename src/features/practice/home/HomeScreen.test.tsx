import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { HomeScreen } from './HomeScreen';
import { installAccessibility } from '../settings/accessibility';

afterEach(() => {
  cleanup(); vi.useRealTimers(); localStorage.clear();
  document.body.className = ''; document.documentElement.className = '';
  installAccessibility();
});

describe('home screen', () => {
  it('shows the brand, one home link and the four grades in reading order', () => {
    const navigate = vi.fn();
    const { container } = render(<HomeScreen locale="kk" active onNavigate={navigate} />);
    expect(screen.getByRole('link', { name: 'Edu CoreX — басты бет' })).toBeInTheDocument();
    const nav = screen.getByRole('navigation', { name: 'Негізгі мәзір' });
    expect(nav.querySelectorAll('a')).toHaveLength(1);
    expect(screen.getByRole('link', { name: 'Басты бет' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Сиқырлы дыбыстар әлемі');
    expect(screen.getByRole('region', { name: 'Сыныпты таңдаңыз' })).toBeInTheDocument();

    const cards = Array.from(container.querySelectorAll<HTMLButtonElement>('.grade-card'));
    expect(cards.map(card => card.dataset.destination)).toEqual(['grade0Menu', 'grade2Menu', 'grade3Menu', 'grade4Menu']);
    expect(cards[0]).toHaveAccessibleName('Дайындық және 1-сынып');
    expect(cards[1]).toHaveAccessibleName('2-сынып');
    cards.forEach(card => expect(card).toHaveAttribute('tabindex', '0'));

    fireEvent.click(cards[2]);
    expect(navigate).toHaveBeenCalledWith('grade3Menu');
    fireEvent.click(screen.getByRole('link', { name: 'Басты бет' }));
    expect(navigate).toHaveBeenLastCalledWith('levelsScreen');
    expect(navigate).toHaveBeenCalledTimes(2);
  });

  it('switches language from the top bar and renders the Russian text', () => {
    const { rerender } = render(<HomeScreen locale="kk" active onNavigate={vi.fn()} />);
    const listener = vi.fn();
    window.addEventListener('profile-language-change', listener);
    fireEvent.click(screen.getByRole('button', { name: 'РУС' }));
    window.removeEventListener('profile-language-change', listener);
    expect(listener).toHaveBeenCalledOnce();
    expect(localStorage.getItem('locale')).toBe('ru');

    rerender(<HomeScreen locale="ru" active onNavigate={vi.fn()} />);
    expect(screen.getByRole('button', { name: 'РУС' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'ҚАЗ' })).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Волшебный мир звуков');
    expect(screen.getByRole('button', { name: 'Подготовка и 1 класс' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '4 класс' })).toBeInTheDocument();
  });

  it('keeps grades out of the tab order while the screen is hidden', () => {
    const { container } = render(<HomeScreen locale="ru" active={false} onNavigate={vi.fn()} />);
    container.querySelectorAll('.grade-card').forEach(card => expect(card).toHaveAttribute('tabindex', '-1'));
    // The exercise screens' TopControls own these ids while home is hidden.
    expect(container.querySelector('#top-lang-btn-ru, #top-lang-btn-kk')).toBeNull();
  });

  it('opens settings with theme and accessibility switches that persist', () => {
    const { rerender } = render(<HomeScreen locale="ru" active onNavigate={vi.fn()} />);
    const button = screen.getByRole('button', { name: 'Настройки' });
    expect(button).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(button);
    expect(button).toHaveAttribute('aria-expanded', 'true');
    const panel = screen.getByRole('dialog', { name: 'Настройки' });

    const theme = screen.getByRole('checkbox', { name: 'Тёмная тема' });
    expect(theme).toHaveFocus();
    fireEvent.click(theme);
    expect(document.body).toHaveClass('theme-dark');
    expect(localStorage.getItem('theme')).toBe('dark');

    const large = screen.getByRole('switch', { name: /Крупный текст/ });
    const contrast = screen.getByRole('switch', { name: /Высокий контраст/ });
    const calm = screen.getByRole('switch', { name: /Без анимации/ });
    expect([large, contrast, calm].map(option => option.getAttribute('aria-checked'))).toEqual(['false', 'false', 'false']);
    fireEvent.click(large);
    fireEvent.click(calm);
    expect(large).toHaveAttribute('aria-checked', 'true');
    expect(document.documentElement).toHaveClass('sv-large-text', 'sv-calm-motion');
    expect(document.documentElement).not.toHaveClass('sv-high-contrast');
    expect(JSON.parse(localStorage.getItem('practiceAccessibility')!)).toEqual({ largeText: true, highContrast: false, calmMotion: true });

    // Escape closes and returns focus; leaving the screen closes it too.
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(panel).not.toBeInTheDocument();
    expect(button).toHaveFocus();
    fireEvent.click(button);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    fireEvent.pointerDown(document.body);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    fireEvent.click(button);
    rerender(<HomeScreen locale="ru" active={false} onNavigate={vi.fn()} />);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('charges the cards when the source is tapped and clears its timer', () => {
    vi.useFakeTimers();
    const { container, unmount } = render(<HomeScreen locale="ru" active onNavigate={vi.fn()} />);
    const stage = container.querySelector('#gradePicker')!;
    fireEvent.click(container.querySelector('.home-orb')!);
    expect(stage).toHaveClass('is-charging');
    expect(container.querySelectorAll('.grade-card-charge')).toHaveLength(4);
    act(() => { vi.advanceTimersByTime(1200); });
    // A second tap restarts the effect instead of being cut short by the first timer.
    fireEvent.click(container.querySelector('.home-orb')!);
    act(() => { vi.advanceTimersByTime(1300); });
    expect(stage).toHaveClass('is-charging');
    act(() => { vi.advanceTimersByTime(1100); });
    expect(stage).not.toHaveClass('is-charging');
    expect(container.querySelector('.grade-card-charge')).toBeNull();
    fireEvent.click(container.querySelector('.home-orb')!);
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });
});
