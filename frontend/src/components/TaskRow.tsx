import { useState } from 'react';
import type { Task } from '../types/task';

interface Props {
  task: Task;
  busy: boolean;
  onToggle: () => void;
  onEdit: () => void;
  onDelete: () => Promise<boolean>;
}

const dateFormat = new Intl.DateTimeFormat('uk-UA', { day: 'numeric', month: 'long', year: 'numeric' });

export function TaskRow({ task, busy, onToggle, onEdit, onDelete }: Props) {
  const [confirming, setConfirming] = useState(false);

  return (
    <li className={task.completed ? 'task-row is-completed' : 'task-row'}>
      <input className="task-checkbox" type="checkbox" checked={task.completed} onChange={onToggle}
        disabled={busy} aria-label={`Виконано: ${task.title}`} />
      <div className="task-content">
        <h3>{task.title}</h3>
        {task.description && <p>{task.description}</p>}
        <time dateTime={task.created_at}>{dateFormat.format(new Date(task.created_at))}</time>
      </div>
      {confirming ? (
        <div className="task-actions" role="group" aria-label={`Видалення: ${task.title}`}>
          <button className="button secondary" disabled={busy} onClick={() => setConfirming(false)}>
            Скасувати
          </button>
          <button className="button danger" disabled={busy} onClick={() => void onDelete()}>
            Підтвердити видалення
          </button>
        </div>
      ) : (
        <div className="task-actions" role="group" aria-label={`Дії: ${task.title}`}>
          <button className="button secondary" disabled={busy} onClick={onEdit}>Редагувати</button>
          <button className="button danger" disabled={busy} onClick={() => setConfirming(true)}>
            Видалити
          </button>
        </div>
      )}
    </li>
  );
}
