import { HttpError } from '../middlewares/errors.js';
import type { TaskChanges } from '../types/task.js';

function readBody(value: unknown): Record<string, unknown> {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    throw new HttpError(400, 'Очікується об’єкт JSON.');
  }
  return value as Record<string, unknown>;
}

function readTitle(value: unknown) {
  if (typeof value !== 'string' || value.trim().length === 0 || value.length > 120 || value.includes('\0')) {
    throw new HttpError(400, 'Назва має містити від 1 до 120 символів.');
  }
  return value.trim();
}

function readDescription(value: unknown) {
  if (typeof value !== 'string' || value.length > 2000 || value.includes('\0')) {
    throw new HttpError(400, 'Опис має містити до 2000 символів.');
  }
  return value.trim();
}

export function readTaskId(value: string) {
  const id = Number(value);
  if (!/^[1-9]\d*$/.test(value) || !Number.isInteger(id) || id > 2_147_483_647) {
    throw new HttpError(400, 'Некоректний ідентифікатор завдання.');
  }
  return id;
}

export function readNewTask(value: unknown) {
  const body = readBody(value);
  return {
    title: readTitle(body.title),
    description: 'description' in body ? readDescription(body.description) : '',
  };
}

export function readTaskChanges(value: unknown): TaskChanges {
  const body = readBody(value);
  const changes: TaskChanges = {};
  if ('title' in body) changes.title = readTitle(body.title);
  if ('description' in body) changes.description = readDescription(body.description);
  if ('completed' in body) {
    if (typeof body.completed !== 'boolean') {
      throw new HttpError(400, 'Статус виконання має бути true або false.');
    }
    changes.completed = body.completed;
  }
  if (!Object.keys(changes).length) {
    throw new HttpError(400, 'Вкажіть назву, опис або статус виконання.');
  }
  return changes;
}
