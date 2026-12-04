import { Router } from 'express';
import { create, list, remove, update } from '../controllers/tasks.js';

export const taskRoutes = Router();

taskRoutes.get('/', list);
taskRoutes.post('/', create);
taskRoutes.patch('/:id', update);
taskRoutes.delete('/:id', remove);
