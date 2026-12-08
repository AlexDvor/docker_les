# Task Manager — інфраструктура AWS

Навчальне середовище `dev` у регіоні `eu-west-1`. Terraform описуватиме інфраструктуру для React, Express і PostgreSQL.

## Як запити проходять через Task Manager

```text
GET /                Браузер → CloudFront → приватний S3 → index.html
GET /api/tasks       Браузер → CloudFront → API Gateway → Lambda (Express) → RDS → JSON
POST /api/tasks      Браузер → CloudFront → API Gateway → Lambda (Express) → RDS → нове завдання
```

CloudFront відправляє `/api/*` до API Gateway зі збереженням шляху й методу. Для цього маршруту кешування вимкнене. Решта запитів іде до приватного S3, звідки CloudFront читає `frontend/dist/` після завантаження збірки в bucket. Доступ до S3 надає Origin Access Control (OAC).

## Як Lambda підключається до PostgreSQL

```text
API Gateway → виклик функції Lambda
Lambda (Express) → мережевий інтерфейс у VPC → приватний RDS PostgreSQL (TCP 5432, TLS)
```

Lambda виконується в керованому середовищі AWS і підключається до VPC через мережевий інтерфейс. API Gateway викликає функцію через сервіс Lambda. У вихідному з’єднанні з БД `SG-Lambda` дозволяє TCP 5432 до `SG-RDS`, а `SG-RDS` приймає TCP 5432 від `SG-Lambda`. Для цього маршруту вхідне правило в `SG-Lambda` не потрібне.

VPC використовує `10.0.0.0/16` і дві зони доступності.

| Призначення | Зона A | Зона B |
| --- | --- | --- |
| Приватні підмережі для Lambda | `10.0.11.0/24` | `10.0.12.0/24` |
| Ізольовані підмережі для RDS | `10.0.21.0/24` | `10.0.22.0/24` |

Обидві підмережі RDS входять до DB subnet group. Інстанс Single-AZ працює в одній зоні. Базова схема використовує локальний маршрут VPC між підмережами й тримає RDS приватною.

## Порядок роботи

1. `versions.tf` задає вимоги до Terraform CLI й AWS provider.
2. `providers.tf` налаштовує AWS provider для `eu-west-1`.
3. Далі описуємо змінні, `main.tf` і модулі, починаючи з VPC.

Під час підготовки перевіряємо конфігурацію локально. Перед створенням AWS-ресурсів погоджуємо автентифікацію користувача API, спосіб доступу застосунку до RDS і запуск SQL-міграцій. Реальний deployment починається після перевірки вартості, перегляду Terraform Plan і явного підтвердження.
