import express from 'express';
import { pool } from './config/database.js';
import { handleError } from './middlewares/errors.js';
import { taskRoutes } from './routes/tasks.js';

export const app = express();

app.disable('x-powered-by');
app.use(express.json({ limit: '32kb' }));

app.get('/api/health', async (_request, response) => {
  try {
    await pool.query('SELECT 1 FROM tasks LIMIT 1');
    response.json({ status: 'ok' });
  } catch {
    response.status(503).json({ status: 'unavailable' });
  }
});

app.use('/api/tasks', taskRoutes);
app.use((_request, response) => {
  response.status(404).json({ error: 'Маршрут не знайдено.' });
});
app.use(handleError);
