import type { Task, TaskDraft } from '../types/task';
import { getAccessToken } from './auth';

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const headers = new Headers(options?.headers);
  const token = await getAccessToken();
  if (token) headers.set('Authorization', `Bearer ${token}`);
  const response = await fetch(`/api/tasks${path}`, { ...options, headers });
  if (!response.ok) {
    const payload = await response.json().catch(() => null);
    throw new Error(payload?.error || 'Сервер не зміг виконати запит.');
  }
  if (response.status === 204) return undefined as T;
  return response.json();
}

const jsonHeaders = { 'Content-Type': 'application/json' };

export const taskApi = {
  list: (signal: AbortSignal) => request<Task[]>('', { signal }),
  create: (draft: TaskDraft) =>
    request<Task>('', { method: 'POST', headers: jsonHeaders, body: JSON.stringify(draft) }),
  update: (id: number, draft: Partial<TaskDraft & Pick<Task, 'completed'>>) =>
    request<Task>(`/${id}`, { method: 'PATCH', headers: jsonHeaders, body: JSON.stringify(draft) }),
  remove: (id: number) => request<void>(`/${id}`, { method: 'DELETE' }),
};
