import { describe, expect, it, vi } from 'vitest';
import { createTextRecordingStore } from './store';
function setup() {
  const stopTrack = vi.fn(), stream = { getTracks: () => [{ stop: stopTrack }] } as unknown as MediaStream;
  const recorder = { stream, state: 'inactive', mimeType: 'audio/webm', ondataavailable: null, onstop: null, onerror: null,
    start() { this.state = 'recording'; }, stop: vi.fn() } as unknown as MediaRecorder;
  const deps = { getStream: vi.fn(async () => stream), recorder: () => recorder, createUrl: vi.fn(() => 'blob:sample'), revokeUrl: vi.fn(), stopOtherAudio: vi.fn(), reward: vi.fn() };
  const store = createTextRecordingStore(deps); store.open();
  const finish = (data = 'sample') => {
    recorder.ondataavailable?.({ data: new Blob([data]) } as BlobEvent);
    recorder.onstop?.(new Event('stop'));
  };
  return { store, deps, recorder, stream, stopTrack, finish };
}
describe('text recording', () => {
  it('requires listening and confirms only once, releasing the sample on exit', async () => {
    const { store, deps, finish, stopTrack } = setup();
    await store.start(); store.stop(); finish();
    expect(stopTrack).toHaveBeenCalled();
    store.confirm(); expect(deps.reward).not.toHaveBeenCalled();
    store.heard('blob:old'); store.confirm(); expect(deps.reward).not.toHaveBeenCalled();
    store.heard('blob:sample'); store.confirm(); store.heard('blob:sample'); store.confirm();
    expect(deps.reward).toHaveBeenCalledTimes(1);
    store.close(); expect(deps.revokeUrl).toHaveBeenCalledWith('blob:sample');
    expect(store.getSnapshot()).toMatchObject({ active: false, url: '', heard: false });
  });
  it('releases a microphone granted after leaving without starting a recorder', async () => {
    const { store, deps, stream, stopTrack } = setup();
    let resolve!: (stream: MediaStream) => void;
    deps.getStream.mockImplementation(() => new Promise(done => { resolve = done; }));
    const pending = store.start(); store.close(); store.open(); resolve(stream); await pending;
    expect(stopTrack).toHaveBeenCalledTimes(1); expect(store.getSnapshot().phase).toBe('idle');
  });
  it('ignores a queued stop from the previous session', async () => {
    const { store, recorder, finish, deps } = setup();
    await store.start(); const oldStop = recorder.onstop;
    store.close(); store.open(); oldStop?.call(recorder, new Event('stop')); finish();
    expect(deps.createUrl).not.toHaveBeenCalled(); expect(store.getSnapshot().phase).toBe('idle');
  });
  it('handles empty samples and microphone rejection', async () => {
    const { store, deps, finish } = setup();
    await store.start(); store.stop(); finish(''); expect(store.getSnapshot().phase).toBe('empty');
    deps.getStream.mockRejectedValue(new Error('denied')); await store.start();
    expect(store.getSnapshot().phase).toBe('error'); expect(deps.reward).not.toHaveBeenCalled();
  });
  it('disables confirmation after a playback error and clears old samples on retry', async () => {
    const { store, finish, deps } = setup();
    await store.start(); store.stop(); finish(); store.heard('blob:sample'); store.playbackError('blob:sample');
    store.confirm(); expect(deps.reward).not.toHaveBeenCalled();
    await store.start(); expect(deps.revokeUrl).toHaveBeenCalledWith('blob:sample');
    expect(store.getSnapshot()).toMatchObject({ phase: 'recording', heard: false, url: '' });
  });
  it('prevents repeated microphone requests and stops tracks on reset', async () => {
    const { store, deps, stopTrack } = setup();
    const pending = store.start(); await store.start(); await pending; await store.start();
    expect(deps.getStream).toHaveBeenCalledTimes(1); store.reset(); expect(stopTrack).toHaveBeenCalled();
  });
});
