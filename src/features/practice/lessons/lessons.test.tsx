import type { ReactElement } from 'react';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ScreenNavigator } from '../navigation/screenNavigator';
import { NavigationContext } from '../navigation/navigationContext';
import { errorDialog, rewardDialog } from '../rewards/runtime';
import { pairGroups, soundPairs } from './closeSounds';
import { MathExamples } from './MathExamples';
import { mathExamples } from './mathTasks';
import { Punctuation } from './Punctuation';
import { createLocalSpeech, sentenceChains } from './sentenceChains';
import { praiseMs, sentences } from './sentenceSigns';
import { stressTopics } from './stressWords';

const navigate = vi.fn();
const show = (element: ReactElement) => render(<NavigationContext.Provider value={{ navigate } as unknown as ScreenNavigator}>{element}</NavigationContext.Provider>);
afterEach(() => { cleanup(); rewardDialog.close(false); errorDialog.close(); vi.useRealTimers(); navigate.mockClear(); });

describe('lesson content', () => {
  it('has one correct answer among distinct maths cards', () => {
    for (const { task, answer, wrong } of mathExamples) {
      const [left, sign, right] = task.split(' '), a = Number(left), b = Number(right);
      expect(answer).toBe(sign === '+' ? a + b : sign === '−' ? a - b : sign === '×' ? a * b : a / b);
      expect(new Set([answer, ...wrong]).size).toBe(4);
    }
  });
  it('builds every sentence from the words of the previous one', () => {
    for (const chain of sentenceChains) chain.slice(1).forEach((sentence, index) => {
      const words = sentence.split(' '); expect(chain[index].split(' ').every(word => words.includes(word))).toBe(true);
    });
  });
  it('covers all sound pairs in three groups and marks one stressed letter per word', () => {
    expect(soundPairs).toHaveLength(31); expect(pairGroups.map(group => group.to - group.from).reduce((a, b) => a + b)).toBe(31);
    for (const { words } of stressTopics) for (const word of words) expect([...word.stressed]).toHaveLength(1);
  });
});

describe('maths examples', () => {
  it('lets the learner retry, then shows the next example and counts only first tries', () => {
    const { container } = show(<MathExamples locale="kk" />);
    const card = (value: number) => container.querySelector<HTMLButtonElement>(`[data-value="${value}"]`)!;
    fireEvent.click(card(mathExamples[0].wrong[0]));
    expect(screen.queryByRole('button', { name: /Келесі мысал/ })).toBeNull(); expect(container.querySelector('.math-slot')).toBeEmptyDOMElement();
    fireEvent.click(card(mathExamples[0].answer));
    expect(container.querySelector('.math-slot')).toHaveTextContent('4'); expect(container.querySelector('.lesson-stats')).toHaveTextContent('Ұпай: 0');
    for (const { answer } of mathExamples.slice(1)) { fireEvent.click(screen.getByRole('button', { name: /Келесі мысал/ })); fireEvent.click(card(answer)); }
    fireEvent.click(screen.getByRole('button', { name: /Нәтижені көру/ }));
    expect(container.querySelector('.lesson-done')).toHaveTextContent('9 / 10');
    fireEvent.click(screen.getByRole('button', { name: /Қайтадан бастау/ })); expect(container.querySelector('.lesson-stats')).toHaveTextContent('1 / 10');
  });
  it('returns to the catalog', () => {
    show(<MathExamples locale="ru" />); fireEvent.click(screen.getByRole('button', { name: /Назад/ })); expect(navigate).toHaveBeenCalledWith('curriculumCatalog');
  });
});

describe('punctuation', () => {
  const current = (root: Element) => sentences.find(([text]) => root.querySelector('.punctuation-sentence')!.textContent!.startsWith(text))!;
  it('reports a mistake, praises one correct answer and continues by itself', () => {
    vi.useFakeTimers(); const { container, unmount } = show(<Punctuation locale="kk" />), [, sign] = current(container);
    const wrong = ['?', '!', '.'].find(value => value !== sign)!;
    const choice = (value: string) => container.querySelector<HTMLButtonElement>(`[data-sign="${value}"]`)!;
    fireEvent.click(choice(wrong)); expect(errorDialog.getSnapshot().open).toBe(true); expect(choice(wrong)).toBeDisabled(); errorDialog.close();
    fireEvent.click(choice(sign)); expect(rewardDialog.getSnapshot()).toBe(true); expect(container.querySelector('.lesson-stats')).toHaveTextContent('1 / 10');
    act(() => vi.advanceTimersByTime(praiseMs));
    expect(rewardDialog.getSnapshot()).toBe(false); expect(container.querySelector('.lesson-stats')).toHaveTextContent('2 / 10');
    fireEvent.click(choice(current(container)[1])); unmount(); expect(vi.getTimerCount()).toBe(0);
  });
});

describe('device speech', () => {
  class Utterance { onend: (() => void) | null = null; onerror: (() => void) | null = null; constructor(public text: string) {} }
  function setup(voices: { lang: string; localService: boolean }[]) {
    const spoken: Utterance[] = [], synth = { getVoices: () => voices, speak: (value: Utterance) => { spoken.push(value); }, cancel: vi.fn() };
    const app = { speechSynthesis: synth, SpeechSynthesisUtterance: Utterance, setTimeout: window.setTimeout.bind(window), clearTimeout: window.clearTimeout.bind(window) };
    return { speech: createLocalSpeech(app as unknown as Window & typeof globalThis), spoken, synth };
  }
  it('uses only a Kazakh voice that works on the device', async () => {
    const h = setup([{ lang: 'ru-RU', localService: true }, { lang: 'kk-KZ', localService: false }]);
    expect(await h.speech.speak('Бала')).toBe('missing'); expect(h.spoken).toHaveLength(0);
  });
  it('settles a replaced sentence and a silent engine', async () => {
    vi.useFakeTimers(); const h = setup([{ lang: 'kk-KZ', localService: true }]);
    const first = h.speech.speak('Бала'), second = h.speech.speak('Қыз');
    expect(await first).toBe('cancelled'); h.spoken[1].onend!(); expect(await second).toBe('ended');
    const silent = h.speech.speak('Құс'); await vi.advanceTimersByTimeAsync(15000); expect(await silent).toBe('error');
    expect(vi.getTimerCount()).toBe(0);
  });
});
