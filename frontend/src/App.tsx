import { useState } from 'react';
import { TaskForm } from './components/TaskForm';
import { TaskRow } from './components/TaskRow';
import { useTasks } from './hooks/useTasks';
import type { Task, TaskDraft, TaskFilter } from './types/task';

const filters = [
  { value: 'all', label: 'Усі' },
  { value: 'active', label: 'Невиконані' },
  { value: 'completed', label: 'Виконані' },
] as const;

export default function App({ onSignOut, authError }: {
  onSignOut?: () => Promise<void>;
  authError?: string;
}) {
  const model = useTasks();
  const [filter, setFilter] = useState<TaskFilter>('all');
  const [editor, setEditor] = useState<Task | 'new' | null>(null);
  const completed = model.tasks.filter((task) => task.completed).length;
  const counts = { all: model.tasks.length, active: model.tasks.length - completed, completed };
  const visible = model.tasks.filter((task) => filter === 'all' || task.completed === (filter === 'completed'));

  function openEditor(next: Task | 'new' | null) {
    model.clearActionError();
    setEditor(next);
  }

  async function save(draft: TaskDraft) {
    if (!editor) return false;
    const saved = await (editor === 'new' ? model.create(draft) : model.update(editor.id, draft));
    if (saved) {
      if (editor === 'new' && filter === 'completed') setFilter('all');
      setEditor(null);
    }
    return saved;
  }

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand"><span className="brand-icon" aria-hidden="true">✓</span>Task Manager</div>
        <h2 id="filter-title">Статус</h2>
        <div className="filters" role="group" aria-labelledby="filter-title">
          {filters.map(({ value, label }) => (
            <button key={value} aria-pressed={filter === value} onClick={() => setFilter(value)}>
              <span>{label}</span>
              <span className="count">{model.loading || model.loadError ? '–' : counts[value]}</span>
            </button>
          ))}
        </div>
        {onSignOut && (
          <button className="button secondary" onClick={() => void onSignOut()}>Вийти</button>
        )}
      </aside>
      <main className="workspace">
        <header className="page-header">
          <h1>Завдання</h1>
          <button className="button primary" onClick={() => openEditor('new')}
            disabled={Boolean(editor || model.busy || model.loading || model.loadError)}>
            <span aria-hidden="true">+</span> Нове завдання
          </button>
        </header>
        {model.actionError && <p className="error" role="alert">{model.actionError}</p>}
        {authError && <p className="error" role="alert">{authError}</p>}
        {editor && (
          <TaskForm key={editor === 'new' ? 'new' : editor.id}
            initial={editor === 'new' ? undefined : editor} busy={model.busy}
            onSave={save} onCancel={() => openEditor(null)} />
        )}
        {model.loading ? (
          <p className="empty" role="status">Завантаження завдань…</p>
        ) : model.loadError ? (
          <div className="empty">
            <p role="alert">{model.loadError}</p>
            <button className="button secondary" onClick={model.reload}>Спробувати ще раз</button>
          </div>
        ) : visible.length === 0 ? (
          <p className="empty">
            {filter === 'all' ? 'У вас ще немає завдань.' :
              filter === 'active' ? 'Немає невиконаних завдань.' : 'Немає виконаних завдань.'}
          </p>
        ) : (
          <ul className="task-list" aria-label="Список завдань">
            {visible.map((task) => (
              <TaskRow key={task.id} task={task} busy={Boolean(model.busy || editor)}
                onToggle={() => void model.update(task.id, { completed: !task.completed })}
                onEdit={() => openEditor(task)} onDelete={() => model.remove(task.id)} />
            ))}
          </ul>
        )}
      </main>
    </div>
  );
}
