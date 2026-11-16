import { readPracticeAuth } from '../profile/profileApi';
import { profileStore } from '../profile/profileRuntime';
export interface ChatMessage { role: 'system' | 'user' | 'assistant'; content: string }
export interface ContactMessage { id: string; sender: 'user' | 'admin'; text: string; createdAt: string }
export async function chat(messages: ChatMessage[], signal: AbortSignal): Promise<string> {
  const response = await fetch('/api/ai-chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ messages }), signal });
  const data = await response.json();
  if (!response.ok || typeof data.reply !== 'string' || !data.reply.trim()) throw new Error('Chat unavailable');
  return data.reply;
}
export async function evaluate(target: string, spoken: string, signal?: AbortSignal): Promise<{ score: number; feedback: string }> {
  const response = await fetch('/api/ai-evaluate', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ target, spoken }), signal });
  const data = await response.json();
  if (!response.ok || !Number.isInteger(data.score) || data.score < 0 || data.score > 100 || typeof data.feedback !== 'string' || !data.feedback.trim()) throw new Error('Evaluation unavailable');
  return data;
}
function connection() {
  const app = window as Window & { INCLUSIVE_SUPABASE_URL?: string; INCLUSIVE_SUPABASE_ANON_KEY?: string };
  if (!app.INCLUSIVE_SUPABASE_URL || !app.INCLUSIVE_SUPABASE_ANON_KEY) throw new Error('Contact unavailable');
  return { url: app.INCLUSIVE_SUPABASE_URL.replace(/\/+$/, ''), key: app.INCLUSIVE_SUPABASE_ANON_KEY, auth: readPracticeAuth() };
}
export function parseContact(data: Record<string, unknown>): { key: string; messages: ContactMessage[] } {
  const thread = data.thread as Record<string, unknown> | undefined;
  const rows: Record<string, unknown>[] = Array.isArray(data.messages) && data.messages.length ? data.messages : thread?.thread_key && thread.message ? [
    { id: `user-${thread.thread_key}`, sender: 'user', text: thread.message, created_at: thread.created_at },
    ...(Array.isArray(thread.replies) ? thread.replies.map(reply => ({ id: reply.id, sender: 'admin', text: reply.reply_text, created_at: reply.created_at })) : []),
  ] : [];
  const messages = rows.filter(row => typeof row.text === 'string' && row.text.trim()).map((row, i): ContactMessage => ({
    id: String(row.id ?? i), sender: row.sender === 'admin' ? 'admin' : 'user', text: String(row.text).trim(), createdAt: String(row.created_at || row.createdAt || ''),
  })).sort((a, b) => (Date.parse(a.createdAt) || 0) - (Date.parse(b.createdAt) || 0));
  return { key: String(data.latest_thread_key || thread?.thread_key || ''), messages: messages.filter((row, i) => messages.findIndex(other => other.id === row.id) === i) };
}
export async function loadContact(signal: AbortSignal) {
  const { url, auth } = connection(); if (!auth) return null;
  const response = await fetch(`${url}/functions/v1/send-telegram-message/thread`, { headers: { Authorization: `Bearer ${auth.access_token}` }, signal });
  if (response.status === 404) return { key: '', messages: [] };
  if (!response.ok) throw new Error('Contact unavailable');
  return parseContact(await response.json());
}
export async function sendContact(message: string, key: string, signal: AbortSignal) {
  const { url, key: apiKey, auth } = connection(), profile = profileStore.getSnapshot();
  const email = auth?.user.email || `chat-${auth?.user.id || 'guest'}@inclusiveapp.local`;
  const response = await fetch(`${url}/rest/v1/contact_messages`, { method: 'POST', signal,
    headers: { 'Content-Type': 'application/json', apikey: apiKey, Authorization: `Bearer ${auth?.access_token || apiKey}`, Prefer: 'return=minimal' },
    body: JSON.stringify({ thread_key: key, user_id: auth?.user.id || null, name: profile.name || email.split('@')[0], email, role: profile.role, message }),
  });
  if (!response.ok) throw new Error('Contact unavailable');
}
