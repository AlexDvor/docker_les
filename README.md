# Task Manager

Навчальний Full Stack застосунок для практики з Docker, Docker Compose і Terraform. Інтерфейс React збирається через Vite. Express обробляє запити до API, а модуль `pg` використовує пул з’єднань і параметризовані SQL-запити до PostgreSQL.

## Локальний запуск у Windows 11

Потрібні Node.js 22.12 або новіший, npm і запущений локальний PostgreSQL із клієнтом `psql`. Якщо `psql` відсутній у `PATH`, вкажіть повний шлях до `psql.exe`.

1. У корені репозиторію створіть локального користувача й базу. Якщо вони вже існують, пропустіть команди створення й використайте свої реквізити.

   ```powershell
   createuser -h 127.0.0.1 -U postgres --pwprompt task_manager
   createdb -h 127.0.0.1 -U postgres -O task_manager task_manager
   psql -h 127.0.0.1 -U task_manager -d task_manager -v ON_ERROR_STOP=1 -f .\database\init.sql
   ```

2. У першому терміналі запустіть API. У `backend/.env` встановіть `PGHOST=127.0.0.1`, вкажіть `PGPASSWORD` користувача бази та за потреби змініть інші `PG*` параметри.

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

`npm run build` у `backend/` компілює TypeScript у `dist/`. `npm start` запускає зібраний API.

## Локальний запуск через Docker Compose

Створіть кореневий `.env` із `.env.example`, якщо він ще відсутній, і задайте в ньому реквізити PostgreSQL. Compose передає ті самі значення контейнерам API й PostgreSQL. Для наявного тому використовуйте реквізити, з якими базу було створено.

```powershell
npm --prefix backend ci
npm --prefix backend run build
docker compose up --build
```

Фронтенд збирається в образі та працює на `http://127.0.0.1:8080` через Vite Preview. Він передає запити `/api` до `http://backend:3000` через мережу Compose. Перевірити зв’язок із базою можна за адресою `http://127.0.0.1:8080/api/health`.

## Статичний фронтенд для CloudFront

У каталозі `frontend/` виконайте `npm ci` і `npm run build`. Завантажте **вміст** `frontend/dist/` у корінь S3 origin і задайте `index.html` як Default Root Object у CloudFront.

Спрямуйте стандартний CloudFront behavior до S3, а `/api/*` — до origin бекенду Express. API очікує повний шлях із префіксом `/api`. Для цього behavior виберіть `CachingDisabled` і групу методів, що включає `GET`, `POST`, `PATCH` та `DELETE`. Браузер звертатиметься до API через той самий домен CloudFront. [Налаштування cache behaviors у CloudFront](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/DownloadDistValuesCacheBehavior.html)

## API

| Метод і шлях | Призначення |
| --- | --- |
| `GET /api/health` | Готовність API і доступність таблиці |
| `GET /api/tasks` | Список завдань від нових до старих |
| `POST /api/tasks` | Створення за полями `title` і необов’язковим `description` |
| `PATCH /api/tasks/:id` | Редагування `title`, `description` або `completed` |
| `DELETE /api/tasks/:id` | Видалення за ідентифікатором |

## Практичні файли

У справжніх `.env` зберігайте локальні реквізити. Перед першою ініціалізацією Terraform налаштуйте правила ігнорування та перевірте статус файлів у Git. Якщо `terraform.tfvars` уже відстежується, правила ігнорування самі собою не приховають його зміни.
