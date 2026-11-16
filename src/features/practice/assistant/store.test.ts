import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createAssistantStore } from './store';
import * as api from './api';
const mocks = vi.hoisted(() => ({ stop: vi.fn(), speak: vi.fn().mockResolvedValue({ ok: true }), recognize: vi.fn(), stopRecognition: vi.fn() }));
vi.mock('./api', () => ({ chat: vi.fn(), evaluate: vi.fn(), loadContact: vi.fn(), sendContact: vi.fn() }));
vi.mock('./recognition', () => ({ createRecognition: () => ({ start: mocks.recognize, stop: mocks.stopRecognition }) }));
vi.mock('../audio/ttsClient', () => ({ createTtsClient: () => ({ speakText: mocks.speak, stop: mocks.stop, dispose: vi.fn() }) }));
beforeEach(() => { vi.clearAllMocks(); localStorage.setItem('profileLang', 'ru'); });
afterEach(() => { vi.useRealTimers(); localStorage.clear(); });
describe('assistant lifecycle', () => {
  it('ignores a server reply after closing, even if transport ignores abort', async () => {
    let resolve!: (value: string) => void;
    vi.mocked(api.chat).mockImplementation(() => new Promise(done => { resolve = done; }));
    const store = createAssistantStore(); store.open('chat'); store.draft('Question');
    const request = store.send(); store.close(); resolve('Late response'); await request;
    expect(store.getSnapshot()).toMatchObject({ panel: '', busy: false, lastReply: '' });
    expect(store.getSnapshot().messages).toHaveLength(1); expect(mocks.speak).not.toHaveBeenCalled(); store.dispose();
  });
  it('keeps a failed chat retryable without inventing a successful response', async () => {
    vi.mocked(api.chat).mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce('Answer');
    const store = createAssistantStore(); store.open('chat'); await store.send('First');
    expect(store.getSnapshot().busy).toBe(false); expect(store.getSnapshot().status).not.toBe('');
    await store.send('Try again'); expect(store.getSnapshot().lastReply).toBe('Answer'); store.dispose();
  });
  it('clears conversation and contact data on identity change', async () => {
    vi.mocked(api.chat).mockResolvedValue('Answer');
    const store = createAssistantStore(); store.open('chat'); await store.send('Question'); store.resetIdentity();
    expect(store.getSnapshot()).toMatchObject({ panel: '', messages: [], contactMessages: [], draft: '', lastReply: '' }); store.dispose();
  });
  it('does not show speech evaluation for a different word', async () => {
    let resolve!: (result: { score: number; feedback: string }) => void;
    vi.mocked(api.evaluate).mockImplementation(() => new Promise(done => { resolve = done; }));
    const store = createAssistantStore(); store.open('speech'); store.listen();
    const onResult = mocks.recognize.mock.calls[0][1]; onResult('Раушан', true);
    expect(store.getSnapshot().busy).toBe(true); store.next(); resolve({ score: 100, feedback: 'Old result' }); await Promise.resolve();
    expect(store.getSnapshot()).toMatchObject({ word: 1, evaluation: null, busy: false }); expect(mocks.speak).not.toHaveBeenCalled(); store.dispose();
  });
  it('stops polling and discards a contact reply after closing', async () => {
    vi.useFakeTimers(); let resolve!: (result: { key: string; messages: [] }) => void;
    vi.mocked(api.loadContact).mockImplementation(() => new Promise(done => { resolve = done; }));
    const store = createAssistantStore(); store.open('contact'); store.close(); resolve({ key: 'old', messages: [] }); await Promise.resolve();
    await vi.advanceTimersByTimeAsync(10000); expect(api.loadContact).toHaveBeenCalledTimes(1);
    expect(store.getSnapshot().contactKey).toBe(''); store.dispose();
  });
});
