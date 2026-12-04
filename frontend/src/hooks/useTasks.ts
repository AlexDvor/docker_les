import { useEffect, useRef, useState } from 'react';
import { taskApi } from '../services/tasks';
import type { Task, TaskDraft } from '../types/task';

function message(error: unknown) {
  if (error instanceof Error && !(error instanceof TypeError)) return error.message;
  return 'Не вдалося з’єднатися із сервером. Спробуйте ще раз.';
}

export function useTasks() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [actionError, setActionError] = useState('');
  const [busy, setBusy] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const saving = useRef(false);

  useEffect(() => {
    const controller = new AbortController();
    taskApi.list(controller.signal)
      .then(setTasks)
      .catch((error: unknown) => {
        if (!controller.signal.aborted) setLoadError(message(error));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [attempt]);

  async function change(operation: () => Promise<void>) {
    if (saving.current) return false;
    saving.current = true;
    setBusy(true);
    setActionError('');
    try {
      await operation();
      return true;
    } catch (error) {
      setActionError(message(error));
      return false;
    } finally {
      saving.current = false;
      setBusy(false);
    }
  }

  return {
    tasks, loading, loadError, busy, actionError,
    clearActionError: () => setActionError(''),
    reload: () => {
      setLoading(true);
      setLoadError('');
      setAttempt((value) => value + 1);
    },
    create: (draft: TaskDraft) => change(async () => {
      const task = await taskApi.create(draft);
      setTasks((current) => [task, ...current]);
    }),
    update: (id: number, draft: Partial<TaskDraft & Pick<Task, 'completed'>>) => change(async () => {
      const task = await taskApi.update(id, draft);
      setTasks((current) => current.map((item) => item.id === id ? task : item));
    }),
    remove: (id: number) => change(async () => {
      await taskApi.remove(id);
      setTasks((current) => current.filter((task) => task.id !== id));
    }),
  };
}
