# Task Manager

Навчальний Full Stack застосунок для практики з Docker, Docker Compose, Nginx і Terraform. Інтерфейс React працює через Vite. Express обробляє запити до API, а модуль `pg` використовує пул з’єднань і параметризовані SQL-запити до PostgreSQL.

## Локальний запуск у Windows 11

Потрібні Node.js 22.12 або новіший, npm і запущений локальний PostgreSQL із клієнтом `psql`. Якщо `psql` відсутній у `PATH`, вкажіть повний шлях до `psql.exe`.

1. У корені репозиторію створіть локального користувача й базу. Якщо вони вже існують, пропустіть команди створення й використайте свої реквізити.

   ```powershell
   createuser -h 127.0.0.1 -U postgres --pwprompt task_manager
   createdb -h 127.0.0.1 -U postgres -O task_manager task_manager
   psql -h 127.0.0.1 -U task_manager -d task_manager -v ON_ERROR_STOP=1 -f .\database\init.sql
   ```

2. У першому терміналі запустіть API. У `backend/.env` встановіть `PGPASSWORD`, заданий для користувача бази, та за потреби змініть інші `PG*` параметри.

   ```powershell
   cd backend
   Copy-Item .env.example .env
   notepad .env
   npm ci
   npm run dev
   ```

3. У другому терміналі, починаючи з кореня репозиторію, запустіть інтерфейс.

   ```powershell
   cd frontend
   npm ci
   npm run dev
   ```

Інтерфейс відкривається на `http://127.0.0.1:5173`. Vite проксіює `/api` до `http://127.0.0.1:3000`. Якщо порт API змінено, скопіюйте `frontend/.env.example` у `frontend/.env` і оновіть `API_PROXY_TARGET`. Перевірка `GET /api/health` повертає `200`, коли сервер може прочитати таблицю `tasks`, і `503`, коли база або таблиця недоступна.

`npm run build` у `backend/` компілює TypeScript у `dist/`. `npm start` запускає зібраний API. `npm run build` у `frontend/` перевіряє типи й збирає статичні файли у `dist/`. Майбутній reverse proxy обслуговуватиме статичні файли та передаватиме запити `/api` до backend.

## API

| Метод і шлях | Призначення |
| --- | --- |
| `GET /api/health` | Готовність API і доступність таблиці |
| `GET /api/tasks` | Список завдань від нових до старих |
| `POST /api/tasks` | Створення за полями `title` і необов’язковим `description` |
| `PATCH /api/tasks/:id` | Редагування `title`, `description` або `completed` |
| `DELETE /api/tasks/:id` | Видалення за ідентифікатором |

## Практичні файли

На початку курсу `Dockerfile`, `.dockerignore` і `nginx.conf` у відповідних каталогах, кореневий `docker-compose.yml` та всі файли `terraform/` порожні. Для майбутнього контейнера API вкажіть `HOST=0.0.0.0` і задайте `PGHOST` відповідно до мережі Compose. У справжніх `.env` зберігайте локальні реквізити. Перед першою ініціалізацією Terraform налаштуйте правила ігнорування та перевірте статус файлів у Git. Якщо `terraform.tfvars` уже відстежується, правила ігнорування самі собою не приховають його зміни.
