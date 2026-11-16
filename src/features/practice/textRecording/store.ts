export type RecordingPhase = 'idle' | 'requesting' | 'recording' | 'stopping' | 'review' | 'confirmed' | 'empty' | 'error' | 'playbackError';
export function createTextRecordingStore(deps: {
  getStream(): Promise<MediaStream>; recorder(stream: MediaStream): MediaRecorder;
  createUrl(blob: Blob): string; revokeUrl(url: string): void; stopOtherAudio(): void; reward(): void;
}) {
  let state = { active: false, phase: 'idle' as RecordingPhase, url: '', heard: false };
  let revision = 0, recorder: MediaRecorder | null = null;
  const listeners = new Set<() => void>();
  const update = (patch: Partial<typeof state>) => { state = { ...state, ...patch }; listeners.forEach(fn => fn()); };
  const release = () => {
    revision++;
    const old = recorder; recorder = null;
    if (old) {
      old.onstop = null; old.ondataavailable = null; old.onerror = null;
      try { if (old.state !== 'inactive') old.stop(); } finally { old.stream.getTracks().forEach(track => track.stop()); }
    }
    if (state.url) deps.revokeUrl(state.url);
  };
  const reset = () => { release(); update({ phase: 'idle', url: '', heard: false }); };
  return {
    subscribe(fn: () => void) { listeners.add(fn); return () => { listeners.delete(fn); }; },
    getSnapshot: () => state,
    open() { reset(); update({ active: true }); },
    close() { reset(); update({ active: false }); },
    reset,
    async start() {
      if (!state.active || ['requesting', 'recording', 'stopping'].includes(state.phase)) return;
      deps.stopOtherAudio(); reset();
      const token = revision;
      update({ phase: 'requesting' });
      let stream: MediaStream | undefined;
      try {
        stream = await deps.getStream();
        if (token !== revision) { stream.getTracks().forEach(track => track.stop()); return; }
        const current = deps.recorder(stream), chunks: Blob[] = []; recorder = current;
        current.ondataavailable = event => { if (token === revision && event.data.size) chunks.push(event.data); };
        current.onerror = () => { if (token === revision) { reset(); update({ phase: 'error' }); } };
        current.onstop = () => {
          current.stream.getTracks().forEach(track => track.stop());
          if (token !== revision) return;
          recorder = null;
          if (!chunks.length) { update({ phase: 'empty' }); return; }
          update({ phase: 'review', url: deps.createUrl(new Blob(chunks, { type: current.mimeType })) });
        };
        current.start(); update({ phase: 'recording' });
      } catch {
        stream?.getTracks().forEach(track => track.stop());
        if (token === revision) { reset(); update({ phase: 'error' }); }
      }
    },
    stop() {
      if (state.phase !== 'recording' || !recorder) return;
      update({ phase: 'stopping' });
      try { recorder.stop(); } catch { reset(); update({ phase: 'error' }); }
    },
    heard(url: string) { if (state.active && state.phase === 'review' && state.url === url) update({ heard: true }); },
    playbackError(url: string) { if (state.active && state.url === url) update({ heard: false, phase: 'playbackError' }); },
    confirm() {
      if (!state.active || state.phase !== 'review' || !state.heard) return;
      update({ phase: 'confirmed', heard: false }); deps.reward();
    },
  };
}
export type TextRecordingStore = ReturnType<typeof createTextRecordingStore>;
