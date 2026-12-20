# Портфолио — Захар Кошелев

**18 практических, локально проверенных проектов** на разных языках и технологиях: автоматизация таблиц (Excel / Google Таблицы), аналитика WB / Ozon, финансовый учёт (ДДС, счета), аналитический SQL, REST API, очереди вебхуков, парсинг контактов, C#/.NET 8 утилиты и PowerShell-автоматизация.

- **Telegram:** `@Suharik237`
- **GitHub:** `https://github.com/koshelevzahar9-arch`
- **Стек:** `JavaScript (Node.js 24)`, `TypeScript`, `C# (.NET 8)`, `SQL (SQLite)`, `PowerShell 5.1`, `Google Apps Script (Code.gs)`, `HTML/CSS`. *(Плюс отдельно в закреплённых репозиториях профиля: `research-browser` на Python и `product-import` на PHP.)*
- **Итог проверок:** **18/18 проектов** · `35/35` `node:test` + `17/17` C# assertions + `11/11` PowerShell assertions (**63/63 pass**, без внешних зависимостей и NuGet-пакетов).

---

## Каталог всех 18 проектов

| # | Проект | Стек | Назначение | Проверки |
|---|---|---|---|---|
| 1 | [`01-price-data-cleaner`](./01-price-data-cleaner) | JavaScript · HTML | Очистка, нормализация, дедупликация CSV-прайсов, реестр аномалий и интерактивный HTML-дашборд | `6/6` pass |
| 2 | [`02-api-data-gateway`](./02-api-data-gateway) | JavaScript · REST API | HTTP-шлюз приёма, валидации, идемпотентности и CSV-экспорта заказов (1С / WB / Ozon) | `4/4` pass |
| 3 | [`03-telegram-sheets-bot`](./03-telegram-sheets-bot) | JavaScript · Apps Script | Webhook-ядро Telegram-бота учёта доходов/расходов + мост `Code.gs` в Google Таблицы | `5/5` pass |
| 4 | [`04-wb-ozon-unit-economics`](./04-wb-ozon-unit-economics) | JavaScript · HTML | Калькулятор юнит-экономики WB / Ozon с живым симулятором цены и ДРР | `4/4` pass |
| 5 | [`05-sql-marketplace-analytics`](./05-sql-marketplace-analytics) | SQL (SQLite) | Схема БД, CTE, оконные функции (`LAG`, `DENSE_RANK`, ABC-анализ) и сверка выручки | `3/3` pass |
| 6 | [`06-typescript-etl-pipeline`](./06-typescript-etl-pipeline) | TypeScript | Типизированный ETL-пайплайн с конвертацией `RUB/USD/EUR`, дедупликацией и кодами ошибок | `2/2` pass |
| 7 | [`07-csharp-log-analyzer`](./07-csharp-log-analyzer) | C# (.NET 8) | Анализатор access-логов: p50/p95 задержка, доля 4xx/5xx, топ роутов, всплески IP | `9/9` pass |
| 8 | [`08-powershell-excel-prep`](./08-powershell-excel-prep) | PowerShell 5.1 | Сведение CSV (`;` / `,`), дедупликация по SKU, UTF-8 BOM для Excel и JSON-аудит | `8/8` pass |
| 9 | [`09-sql-rfm-segmentation`](./09-sql-rfm-segmentation) | SQL (SQLite) | **RFM-сегментация** клиентов (`Champion`, `Loyal`, `At Risk`, `New Customer`, `Hibernating`) | `2/2` pass |
| 10 | [`10-ts-invoice-generator`](./10-ts-invoice-generator) | TypeScript · HTML | Генератор счетов на оплату: скидки, НДС (`0/5/7/20%`), безопасный HTML для печати | `2/2` pass |
| 11 | [`11-csharp-csv-validator`](./11-csharp-csv-validator) | C# (.NET 8) | Валидатор CSV по схеме (`required`, `int`, `decimal`, `email`, `date`, `enum`) с JSON-отчётом | `4/4` pass |
| 12 | [`12-js-russian-text-parser`](./12-js-russian-text-parser) | JavaScript | Извлечение телефонов (`+7`), email, `@username`, URL и **ИНН с проверкой контрольной суммы** | `2/2` pass |
| 13 | [`13-js-dds-cashflow-dashboard`](./13-js-dds-cashflow-dashboard) | JavaScript · HTML | Управленческий отчёт **ДДС (Cash Flow)**: сверка остатков, помесячная динамика, HTML-дашборд | `1/1` pass |
| 14 | [`14-ts-webhook-retry-queue`](./14-ts-webhook-retry-queue) | TypeScript | Очередь доставки вебхуков: exponential backoff, идемпотентность и Dead-Letter Queue (DLQ) | `2/2` pass |
| 15 | [`15-csharp-pricing-rules`](./15-csharp-pricing-rules) | C# (.NET 8) | Движок репрайсинга маркетплейсов: подстройка под конкурента с защитой минимальной маржи и `.90` | `4/4` pass |
| 16 | [`16-powershell-backup-rotator`](./16-powershell-backup-rotator) | PowerShell 5.1 | Автоархивация папок в ZIP с SHA-256 манифестом и ротацией старых копий (`KeepLast`) | `3/3` pass |
| 17 | [`17-js-excel-diff-tool`](./17-js-excel-diff-tool) | JavaScript | Сравнение двух выгрузок каталога (`ADDED`, `REMOVED`, `PRICE_UP/DOWN`, `STOCK_OUT`, `RESTOCKED`) | `1/1` pass |
| 18 | [`18-sql-data-quality-audit`](./18-sql-data-quality-audit) | SQL (SQLite) | Автоаудит качества данных: дубли ключей, `NULL`, висячие ссылки, отрицательные суммы, будущие даты | `1/1` pass |

---

## Быстрый запуск всех проверок

```powershell
# Все 35 тестов JavaScript / TypeScript / SQL (Node.js 24)
node --test `
  01-price-data-cleaner/test/cleaner.test.js `
  02-api-data-gateway/test/gateway.test.js `
  03-telegram-sheets-bot/test/bot.test.js `
  04-wb-ozon-unit-economics/test/calculator.test.js `
  05-sql-marketplace-analytics/test/sql.test.js `
  06-typescript-etl-pipeline/test/pipeline.test.ts `
  09-sql-rfm-segmentation/test/rfm.test.js `
  10-ts-invoice-generator/test/invoice.test.ts `
  12-js-russian-text-parser/test/parser.test.js `
  13-js-dds-cashflow-dashboard/test/dds.test.js `
  14-ts-webhook-retry-queue/test/queue.test.ts `
  17-js-excel-diff-tool/test/diff.test.js `
  18-sql-data-quality-audit/test/audit.test.js

# Все 3 проекта C# (.NET 8)
dotnet run --project 07-csharp-log-analyzer/LogAnalyzer.csproj -- --self-test
dotnet run --project 11-csharp-csv-validator/CsvValidator.csproj -- --self-test
dotnet run --project 15-csharp-pricing-rules/PricingRules.csproj -- --self-test

# Оба проекта PowerShell 5.1
.\08-powershell-excel-prep\Test-MergeSupplierCsvs.ps1
.\16-powershell-backup-rotator\Test-RotateBackups.ps1
```
