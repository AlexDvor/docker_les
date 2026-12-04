import { pool } from '../config/database.js';
import type { Task, TaskChanges } from '../types/task.js';

export async function listTasks() {
  const result = await pool.query<Task>(
    'SELECT * FROM tasks ORDER BY created_at DESC, id DESC',
  );
  return result.rows;
}

export async function createTask(title: string, description: string) {
  const result = await pool.query<Task>(
    'INSERT INTO tasks (title, description) VALUES ($1, $2) RETURNING *',
    [title, description],
  );
  return result.rows[0];
}

export async function updateTask(id: number, changes: TaskChanges) {
  const result = await pool.query<Task>(
    `UPDATE tasks
     SET title = COALESCE($2, title),
         description = COALESCE($3, description),
         completed = COALESCE($4, completed),
         updated_at = clock_timestamp()
     WHERE id = $1
     RETURNING *`,
    [id, changes.title ?? null, changes.description ?? null, changes.completed ?? null],
  );
  return result.rows[0] as Task | undefined;
}

export async function deleteTask(id: number) {
  const result = await pool.query('DELETE FROM tasks WHERE id = $1', [id]);
  return result.rowCount === 1;
}
