import type { Request, Response } from 'express';
import * as tasks from '../repositories/tasks.js';
import { HttpError } from '../middlewares/errors.js';
import { readNewTask, readTaskChanges, readTaskId } from '../services/task-input.js';

export async function list(_request: Request, response: Response) {
  response.json(await tasks.listTasks());
}

export async function create(request: Request, response: Response) {
  const { title, description } = readNewTask(request.body);
  response.status(201).json(await tasks.createTask(title, description));
}

export async function update(request: Request<{ id: string }>, response: Response) {
  const task = await tasks.updateTask(readTaskId(request.params.id), readTaskChanges(request.body));
  if (!task) throw new HttpError(404, 'Завдання не знайдено.');
  response.json(task);
}

export async function remove(request: Request<{ id: string }>, response: Response) {
  const deleted = await tasks.deleteTask(readTaskId(request.params.id));
  if (!deleted) throw new HttpError(404, 'Завдання не знайдено.');
  response.status(204).end();
}
