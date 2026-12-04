import { useState } from 'react';
import type { FormEvent } from 'react';
import type { TaskDraft } from '../types/task';

interface Props {
  initial?: TaskDraft;
  busy: boolean;
  onSave: (draft: TaskDraft) => Promise<boolean>;
  onCancel: () => void;
}

export function TaskForm({ initial, busy, onSave, onCancel }: Props) {
  const [title, setTitle] = useState(initial?.title ?? '');
  const [description, setDescription] = useState(initial?.description ?? '');

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (title.trim()) void onSave({ title: title.trim(), description: description.trim() });
  }

  return (
    <form className="task-form" onSubmit={submit} aria-labelledby="form-title">
      <h2 id="form-title">{initial ? 'Редагувати завдання' : 'Нове завдання'}</h2>
      <label htmlFor="task-title">Назва</label>
      <input id="task-title" value={title} onChange={(event) => setTitle(event.target.value)}
        maxLength={120} required autoFocus disabled={busy} />
      <label htmlFor="task-description">Опис <span>(необов’язково)</span></label>
      <textarea id="task-description" value={description}
        onChange={(event) => setDescription(event.target.value)} maxLength={2000}
        rows={3} disabled={busy} />
      <div className="form-actions">
        <button type="button" className="button secondary" onClick={onCancel} disabled={busy}>
          Скасувати
        </button>
        <button className="button primary" disabled={busy || !title.trim()}>
          {busy ? 'Збереження…' : initial ? 'Зберегти зміни' : 'Створити завдання'}
        </button>
      </div>
    </form>
  );
}
