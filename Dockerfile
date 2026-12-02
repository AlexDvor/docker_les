# Починаємо з готового образу з Node.js 22.
FROM node:22-bookworm-slim

# Створюємо робочу папку всередині образу.
WORKDIR /app

# Копіюємо package.json і package-lock.json у /app.
COPY package*.json ./

# Встановлюємо залежності за lock-файлом, пропускаючи devDependencies.
RUN npm ci --omit=dev

# Копіюємо код проєкту, зокрема src/index.js.
COPY . .

# Задаємо змінну середовища для Node.js.
ENV NODE_ENV=production
ENV PORT=3000

# Запускаємо застосунок від користувача node з обмеженими правами.
USER node

# Зазначаємо, що застосунок слухає порт 3000 у контейнері.
EXPOSE 3000

# Команда, яка запускає Express при старті контейнера.
CMD ["node", "src/index.js"]