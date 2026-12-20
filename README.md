# Портфолио — Захар Кошелев

Практические pet-проекты, демонстрирующие подход к **автоматизации обработки данных, таблиц (Excel / Google Таблицы), Telegram-ботам, юнит-экономике маркетплейсов (WB / Ozon), интеграциям через API и автотестированию**.

- **Telegram:** `@Suharik237`
- **GitHub:** `https://github.com/koshelevzahar9-arch`
- **Стек в проектах:** Node.js 24 (ES Modules, без сторонних зависимостей), `node:test`, Google Apps Script (`Code.gs`), REST API / HTTP, CSV (UTF-8 BOM для корректного открытия кириллицы в Excel), JSON, интерактивные HTML-дашборды.
- **Принцип работы:** автоматизировать рутину, но всегда покрывать крайние случаи тестами и выводить контрольные суммы / реестр аномалий для ручной проверки.

---

## Проекты (4/4 с автотестами)

### 1. [`01-price-data-cleaner`](./01-price-data-cleaner)
Автоматическая очистка, нормализация, дедупликация и сверка «грязных» прайс-листов от разных поставщиков (CSV/Excel).
- Автоопределение разделителя (`;` / `,`), снятие UTF-8 BOM, нормализация SKU, смешанных цен, остатков и телефонов.
- Удаление дублей (приоритет самой свежей записи), реестр аномалий (`anomalies_report.csv`), контрольная сумма и HTML-дашборд (`output/dashboard.html`).

```powershell
node --test 01-price-data-cleaner/test/cleaner.test.js
node 01-price-data-cleaner/src/index.js
```

### 2. [`02-api-data-gateway`](./02-api-data-gateway)
Лёгкий REST API-шлюз данных для приёма, валидации, нормализации и выгрузки заказов из 1С, Wildberries и Ozon.
- `GET /health`, `POST /api/v1/orders/ingest` (валидация схемы + идемпотентность), `GET /api/v1/orders`, `GET /api/v1/reports/summary`, `GET /api/v1/orders/export.csv`.

```powershell
node --test 02-api-data-gateway/test/gateway.test.js
node 02-api-data-gateway/src/demo.js
```

### 3. [`03-telegram-sheets-bot`](./03-telegram-sheets-bot)
Webhook-ядро Telegram-бота для учёта доходов/расходов с готовым мостом в **Google Таблицы** (`google-apps-script/Code.gs`).
- Парсинг команд `/start`, `/help`, `/add +15000 фриланс ...`, `/add расход 1200,50 ...`, `/stats`, `/export`.
- Проверка `X-Telegram-Bot-Api-Secret-Token`, дедупликация `update_id`, контрольная сумма баланса и CSV-выгрузка для Excel.

```powershell
node --test 03-telegram-sheets-bot/test/bot.test.js
node 03-telegram-sheets-bot/src/demo.js
```

### 4. [`04-wb-ozon-unit-economics`](./04-wb-ozon-unit-economics)
Калькулятор **юнит-экономики Wildberries / Ozon** с интерактивным HTML-симулятором цены и рекламного ДРР.
- Расчёт логистики с учётом процента выкупа, комиссии, хранения, упаковки, рекламы (ДРР), налога, чистой прибыли, маржи, ROI, точки безубыточности и максимального ДРР.
- Классификация SKU (`PROFIT` / `WARNING` / `LOSS`), Excel-выгрузка (`output/unit_economics.csv`) и живой дашборд со слайдерами (`output/unit_economics_dashboard.html`).

```powershell
node --test 04-wb-ozon-unit-economics/test/calculator.test.js
node 04-wb-ozon-unit-economics/src/index.js
```

---

## Быстрый запуск всех тестов разом

```powershell
node --test 01-price-data-cleaner/test/cleaner.test.js 02-api-data-gateway/test/gateway.test.js 03-telegram-sheets-bot/test/bot.test.js 04-wb-ozon-unit-economics/test/calculator.test.js
```

Все проекты работают локально на Node.js 22+ без установки сторонних пакетов.
