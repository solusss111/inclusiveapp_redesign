import { describe, expect, it, vi } from 'vitest';
import { existsSync } from 'node:fs';
import { createChoiceStore } from './store';
import { exercises, exerciseItems } from './content';
describe('React choice exercises', () => {
  it('retains every local sample and valid choice', () => {
    for (const [key, exercise] of Object.entries(exercises)) {
      if (exercise.samples === 'required') continue;
      for (const item of exerciseItems(key, {})) {
        if (item.src) expect(existsSync('public/original/' + item.src), item.src).toBe(true);
        expect(exercise.choices.some(choice => choice.id === item.answer)).toBe(true);
      }
    }
  });
  it('gates answers until playback ends, permits retry, and rewards once', async () => {
    let resolve!: () => void, answer = '';
    const reward = vi.fn(), store = createChoiceStore({ play: choice => { answer = choice.id; return new Promise(done => { resolve = done; }); }, stop: vi.fn(), reward, record: vi.fn(), error: vi.fn() });
    store.open('g2Task4'); const playing = store.play(); store.answer(answer); expect(reward).not.toHaveBeenCalled();
    resolve(); await playing; store.answer(answer); store.answer(answer); expect(reward).toHaveBeenCalledTimes(1);
    store.next(); expect(store.getSnapshot().phase).toBe('idle');
  });
  it('ignores completed audio after navigation or changing the exercise mode', async () => {
    let resolve!: () => void;
    const store = createChoiceStore({ play: () => new Promise(done => { resolve = done; }), stop: vi.fn(), reward: vi.fn(), record: vi.fn(), error: vi.fn() });
    store.open('g2Task5'); const old = store.play(); store.mode('volume'); resolve(); await old;
    expect(store.getSnapshot()).toMatchObject({ mode: 'volume', phase: 'idle' });
    const late = store.play(); store.close(); resolve(); await late; expect(store.getSnapshot().screen).toBe('');
  });
  it('does not enable answers after failed playback or without dialog samples', async () => {
    const store = createChoiceStore({ play: vi.fn().mockRejectedValue(new Error()), stop: vi.fn(), reward: vi.fn(), record: vi.fn(), error: vi.fn() });
    store.open('g2Task4'); await store.play(); expect(store.getSnapshot().phase).toBe('error');
    store.open('g4Task2'); await store.play(); expect(store.getSnapshot().phase).toBe('setup');
  });
});
