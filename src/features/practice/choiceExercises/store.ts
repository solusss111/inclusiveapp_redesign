import { create } from '../learning/session';
import { exercises, exerciseKey, exerciseItems, type Choice } from './content';
type Phase = 'idle' | 'playing' | 'ready' | 'correct' | 'wrong' | 'error' | 'setup';
export function createChoiceStore(deps: { play(choice: Choice): Promise<void>; stop(): void; reward(): void; record(mode: string, result: Record<string, unknown>): void }) {
  let state = { screen: '', mode: 'duration', phase: 'idle' as Phase, samples: {} as Record<string, { src: string; fingerprint: string }>, sampleVersion: 0, uploadError: '' as '' | 'duplicate' | 'file' };
  const listeners = new Set<() => void>();
  let revision = 0, session: ReturnType<typeof create<Choice & { answer: string }>> | null = null;
  const update = (patch: Partial<typeof state>) => { state = { ...state, ...patch }; listeners.forEach(fn => fn()); };
  const stop = () => { revision++; deps.stop(); };
  const reset = () => {
    stop(); const exercise = exercises[exerciseKey(state.screen, state.mode)];
    session = exercise && (!exercise.dialog || exercise.choices.every(c => state.samples[c.id])) ? create(exerciseItems(exerciseKey(state.screen, state.mode), state.samples)) : null;
    update({ phase: session ? 'idle' : 'setup' });
  };
  return {
    getSnapshot: () => state,
    subscribe(fn: () => void) { listeners.add(fn); return () => { listeners.delete(fn); }; },
    open(screen: string) { update({ screen }); reset(); },
    close() { stop(); session = null; update({ screen: '', phase: 'idle', sampleVersion: state.sampleVersion + 1 }); },
    pause() { stop(); update({ phase: session?.state.answered ? 'correct' : session ? 'idle' : 'setup' }); },
    mode(mode: string) { update({ mode }); reset(); },
    async play() {
      if (!state.screen || !session?.current || state.phase === 'playing' || session.state.answered) return;
      stop(); const token = revision; update({ phase: 'playing' });
      try { await deps.play(session.current); if (token !== revision) return; session.markHeard(); update({ phase: 'ready' }); }
      catch { if (token === revision) update({ phase: 'error' }); }
    },
    answer(id: string) {
      if (!['ready', 'wrong'].includes(state.phase) || !session) return;
      const result = session.answer(id); if (!result.accepted) return;
      update({ phase: result.correct ? 'correct' : 'wrong' });
      if (result.correct) { if (state.screen === 'g2Task5') deps.record(state.mode, { completed: session.state.results.length, results: session.state.results, attempts: session.state.attempts }); deps.reward(); }
    },
    next() { if (!session?.next()) return; if (!session.current) session.restart(); stop(); update({ phase: 'idle' }); },
    sample(id: string, sample?: { src: string; fingerprint: string }) {
      const old = state.samples[id]; if (old) URL.revokeObjectURL(old.src);
      const samples = { ...state.samples }; delete samples[id]; if (sample) samples[id] = sample;
      update({ samples, uploadError: '' }); reset();
    },
    uploadError(uploadError: 'duplicate' | 'file') { update({ uploadError }); },
    clearSamples() { Object.values(state.samples).forEach(s => URL.revokeObjectURL(s.src)); update({ samples: {}, uploadError: '', sampleVersion: state.sampleVersion + 1 }); reset(); },
  };
}
export type ChoiceStore = ReturnType<typeof createChoiceStore>;
