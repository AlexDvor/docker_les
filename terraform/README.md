# Task Manager в AWS

Task Manager — навчальний застосунок на React, Express і PostgreSQL. Terraform створює інфраструктуру в `eu-west-1`. Для першого запуску використовуємо AWS IAM і локальний Terraform state. Коли потрібен повноцінний вхід у браузері, можна увімкнути OIDC.

## Як це працює

```text
Браузер → CloudFront → приватний S3 → файли React
          CloudFront → API Gateway → Lambda (Express) → приватний RDS PostgreSQL
```

- **Фронтенд.** Vite збирає React у `frontend/dist/`. Ми завантажуємо цю папку в S3. CloudFront читає приватний bucket і відкриває сайт по HTTPS.
- **Бекенд.** Скрипт збирає Express і його залежності в `backend.zip`. Terraform завантажує ZIP у Lambda. API Gateway викликає її для запитів `/api/*`. CloudFront передає ці запити без кешування.
- **База.** RDS доступна всередині VPC. Express підключається до PostgreSQL через IAM і TLS. Під час першого запуску окрема тимчасова Lambda з `migration.zip` створює таблицю та права для застосунку.

У режимі `iam` сайт відкривається в браузері, а API перевіряємо окремим підписаним запитом. Щоб створювати й редагувати завдання з браузера, увімкни [режим JWT](#вхід-у-браузері-через-oidc).

Для запуску на своєму комп’ютері скористайся [інструкцією Docker Compose](../README.md#локальний-запуск-через-docker-compose).

## Перший деплой

Усі приклади PowerShell нижче запускай із **кореня репозиторію**, де є папки `frontend/`, `backend/` і `terraform/`. Потрібні Terraform 1.10+, AWS CLI v2 з налаштованим профілем і Node.js 22.12+ з npm. Для збірки ZIP потрібен Linux x86_64 через WSL або Docker Desktop.

### 1. Вибери AWS-акаунт і підготуй параметри

```powershell
$env:AWS_PROFILE = "terraform"
aws sts get-caller-identity
```

Заміни `terraform` на назву свого AWS-профілю, якщо вона інша. Перевір, що команда показує навчальний акаунт.

У свіжому checkout скопіюй параметри та вкажи свою адресу в `budget_email`. Наявний `terraform.tfvars` використовуй як є.

```powershell
Copy-Item terraform/terraform.tfvars.example terraform/terraform.tfvars
```

Для першого запуску в `terraform.tfvars` мають бути `api_auth_mode = "iam"`, `backend_zip_path = "artifacts/backend.zip"` і `migration_zip_path = "artifacts/migration.zip"`. Бюджет надсилає сповіщення про витрати. Terraform зберігатиме state у `terraform/terraform.tfstate`. Збережи цей файл для наступних оновлень і видалення ресурсів та тримай його поза Git.

### 2. Збери бекенд і міграцію

У Linux або WSL із Node.js 22.12+, `curl` і `zip`:

```bash
bash terraform/build-backend.sh
```

<details>
<summary>Збірка з PowerShell через Docker Desktop</summary>

Запусти Docker Desktop у режимі Linux containers. Контейнер встановить `curl` і `zip`, а готові файли запише в локальну папку артефактів.

```powershell
$repoPath = (Get-Location).Path
New-Item -ItemType Directory -Force terraform/artifacts | Out-Null
$artifactPath = Join-Path $repoPath 'terraform/artifacts'
$dockerArgs = @(
    'run', '--rm', '--platform', 'linux/amd64',
    '--mount', "type=bind,source=$repoPath,target=/repo,readonly",
    '--mount', "type=bind,source=$artifactPath,target=/repo/terraform/artifacts",
    '--workdir', '/repo',
    'node:22-bookworm', 'bash', '-c',
    'set -e; apt-get update -qq; apt-get install -y -qq curl zip; bash terraform/build-backend.sh'
)
docker @dockerArgs
```

</details>

Мають з’явитися `terraform/artifacts/backend.zip` і `terraform/artifacts/migration.zip`. Збірка сама нічого не завантажує в AWS.

### 3. Переглянь план і створи інфраструктуру

```powershell
terraform "-chdir=terraform" init
terraform "-chdir=terraform" validate
terraform "-chdir=terraform" plan "-out=artifacts/dev.tfplan"
terraform "-chdir=terraform" show "artifacts/dev.tfplan"
```

Переглянь план. Коли готовий створити ресурси, застосуй збережений файл:

```powershell
terraform "-chdir=terraform" apply "artifacts/dev.tfplan"
```

Планування читає конфігурацію та ZIP. Застосування плану створює AWS-ресурси й завантажує ZIP у Lambda. Між цими двома кроками збережи ті самі файли ZIP.

### Ініціалізація БД

Після першого створення інфраструктури виклич тимчасову Lambda й перевір її відповідь:

```powershell
$migration = terraform "-chdir=terraform" output -raw migration_function_name
aws lambda invoke --function-name $migration --region eu-west-1 --cli-read-timeout 75 --cli-binary-format raw-in-base64-out --payload '{}' terraform/artifacts/migration-result.json
Get-Content terraform/artifacts/migration-result.json
```

Очікувана відповідь функції — `{"status":"ok"}`. Далі перевір, що Express читає таблицю:

```powershell
./terraform/check-api.ps1 -Profile $env:AWS_PROFILE
```

Скрипт підписує запит `GET /api/health` до API Gateway. Для нього профілю потрібен дозвіл `execute-api:Invoke`. Коли перевірка пройде, прибери рядок `migration_zip_path` із локального `terraform.tfvars` і переглянь новий план. Він має прибрати тимчасову Lambda і мережевий endpoint для Secrets Manager. Endpoint оплачується, поки існує. [IAM для HTTP API](https://docs.aws.amazon.com/apigateway/latest/developerguide/http-api-access-control-iam.html)

### Публікація та перевірка

Збери React у PowerShell:

```powershell
npm --prefix frontend ci
npm --prefix frontend run build
```

Потім завантаж збірку. Спочатку йдуть файли JS і CSS, потім `index.html`, який на них посилається.

```powershell
$bucket = terraform "-chdir=terraform" output -raw frontend_bucket_name
if ($LASTEXITCODE -ne 0 -or -not $bucket) { throw "Не вдалося отримати frontend_bucket_name." }

aws s3 sync frontend/dist/ "s3://$bucket/" --no-follow-symlinks --exclude 'index.html' --exclude '.*' --exclude '*/.*'
if ($LASTEXITCODE -ne 0) { throw "Не вдалося завантажити файли фронтенду." }

aws s3 cp frontend/dist/index.html "s3://$bucket/index.html" --content-type "text/html; charset=utf-8" --cache-control "no-cache"
if ($LASTEXITCODE -ne 0) { throw "Не вдалося завантажити index.html." }
terraform "-chdir=terraform" output -raw frontend_url
```

Відкрий отриману HTTPS-адресу. У Bash ці самі дії із завантаження виконує `bash terraform/deploy-frontend.sh`. У цьому середовищі мають бути доступні Terraform, AWS CLI та той самий state.

## Як оновлювати

| Що змінилося | Що робити |
| --- | --- |
| React, CSS або інші файли фронтенду | Повтори `npm --prefix frontend run build` і [завантаження в S3](#публікація-та-перевірка). |
| Express або його залежності | Перезбери ZIP, створи й переглянь новий Terraform plan, застосуй його та перевір `/api/health`. Terraform бачить новий хеш ZIP і оновлює Lambda. |
| Terraform або параметри AWS | Виконай `validate`, переглянь новий `plan` і застосуй його. Коли змінюються модулі, provider або backend, спочатку запусти `init`. |
| Схема PostgreSQL | Підготуй окрему міграцію для наявної бази. `init.sql` створює початкову таблицю. |

CloudFront використовує версійовані імена файлів Vite під `/assets/`, а `index.html` віддає без кешування. Порядок завантаження вище дозволяє браузерам зі старою сторінкою дочитати старі файли.

## Вхід у браузері через OIDC

Для роботи із завданнями через React зміни `api_auth_mode` на `"jwt"` і вкажи `jwt_issuer`, `jwt_audiences` та `jwt_scopes` у `terraform.tfvars`. У провайдера створи публічний SPA-клієнт із Authorization Code + PKCE, додай `frontend_url` із кінцевим `/` як callback і дозволь браузеру доступ до discovery та token endpoint. Scope має бути доступним лише користувачам, яким дозволено працювати зі спільним списком завдань.

Скопіюй `frontend/.env.aws.example` у `frontend/.env.aws.local` і заповни issuer, публічний client ID та scopes. `VITE_OIDC_AUDIENCE` потрібен, якщо провайдер вимагає параметр audience. Усі `VITE_`-параметри потрапляють у публічну збірку.

Переглянь і застосуй новий Terraform plan. Збери React командою `npm --prefix frontend run build:aws` та опублікуй через той самий крок завантаження в S3. Увійди на сайті й перевір створення, читання, редагування та видалення завдання. [JWT в API Gateway](https://docs.aws.amazon.com/apigateway/latest/developerguide/http-api-jwt-authorizer.html)

## Якщо AWS зупинив деплой

- **CloudFront просить верифікувати акаунт.** Відкрий звернення типу **Account and billing** у [AWS Support Center](https://console.aws.amazon.com/support/home#/). Додай повідомлення про помилку й `RequestID`. Створення CloudFront продовжиться після верифікації AWS.
- **RDS відхилив строк зберігання резервних копій.** Для навчального середовища задано один день автоматичних резервних копій. Після зміни конфігурації створи новий план. [Резервні копії RDS](https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/USER_WorkingWithAutomatedBackups.BackupRetention.html)
- **RDS відхилив розмір інстансу.** Для PostgreSQL на AWS Free Plan встанови `db_instance_class = "db.t4g.micro"` у локальному `terraform.tfvars` і створи новий план. [Amazon RDS Free Tier](https://aws.amazon.com/rds/free/)

Після часткового `apply` збережи `terraform/terraform.tfstate`. Новий план використає вже створені ресурси. [Поведінка Terraform при помилках apply](https://developer.hashicorp.com/terraform/cli/commands/apply)

## Коли закінчиш навчання

Експортуй потрібні дані. Перед видаленням Terraform має окремо вимкнути захист RDS через `db_deletion_protection`. Врахуй фінальний snapshot і вміст S3, який треба зберегти або прибрати. Переглянь `terraform plan -destroy` перед видаленням. Після завершення перевір залишкові snapshots, логи та витрати.

<details>
<summary>Спільний Terraform state у S3</summary>

Коли над проєктом працює кілька людей, можна перенести state у спільний S3 bucket. Окремий модуль [bootstrap/state](bootstrap/state) описує захищений bucket із версіонуванням. Після створення bucket заміни локальний блок у `backend.tf` вмістом [backend.tf.example](backend.tf.example) і заповни локальний `state.s3.tfbackend` за [прикладом](state.s3.tfbackend.example). Збережи резервну копію локального state й перенеси його командою `terraform "-chdir=terraform" init -migrate-state "-backend-config=state.s3.tfbackend"`. [Terraform state у S3](https://developer.hashicorp.com/terraform/language/backend/s3)

</details>
