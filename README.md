# data-automation-portfolio

Набор небольших рабочих утилит и учебных проектов: обработка CSV/Excel, REST API для заказов, Telegram-бот с Google Таблицами, юнит-экономика WB/Ozon, SQL-запросы, C# (.NET 8) и скрипты PowerShell.

Telegram: `@Suharik237`  
GitHub: https://github.com/koshelevzahar9-arch (в профиле также закреплены `research-browser` на Python и `product-import` на PHP).

Все проекты запускаются локально без внешних пакетов и NuGet-зависимостей (достаточно Node.js 22+, .NET 8 SDK и PowerShell 5.1).

## Проекты

| Папка | Стек | Описание |
| --- | --- | --- |
| [`01-price-data-cleaner`](./01-price-data-cleaner) | JS, HTML | Очистка и дедупликация CSV-прайсов, реестр ошибок, HTML-дашборд |
| [`02-api-data-gateway`](./02-api-data-gateway) | JS, HTTP | REST API приёма, валидации, идемпотентности и CSV-экспорта заказов |
| [`03-telegram-sheets-bot`](./03-telegram-sheets-bot) | JS, Apps Script | Webhook-обработчик бота учёта доходов/расходов и `Code.gs` для Google Таблиц |
| [`04-wb-ozon-unit-economics`](./04-wb-ozon-unit-economics) | JS, HTML | Расчёт юнит-экономики WB/Ozon, точка безубыточности, макс. ДРР и симулятор |
| [`05-sql-marketplace-analytics`](./05-sql-marketplace-analytics) | SQL (SQLite) | Схема БД, `LAG`, ABC-анализ, рейтинг продавцов через `DENSE_RANK` |
| [`06-typescript-etl-pipeline`](./06-typescript-etl-pipeline) | TypeScript | Типизированный ETL с конвертацией валют (`RUB/USD/EUR`) и дедупликацией |
| [`07-csharp-log-analyzer`](./07-csharp-log-analyzer) | C# (.NET 8) | Парсер access-логов: p50/p95 задержка, доля 4xx/5xx, топ роутов, всплески IP |
| [`08-powershell-excel-prep`](./08-powershell-excel-prep) | PowerShell | Сведение CSV (`;` и `,`), удаление дублей по SKU, UTF-8 BOM и JSON-аудит |
| [`09-sql-rfm-segmentation`](./09-sql-rfm-segmentation) | SQL (SQLite) | RFM-сегментация клиентской базы (`Champion`, `Loyal`, `At Risk`, и т.д.) |
| [`10-ts-invoice-generator`](./10-ts-invoice-generator) | TypeScript, HTML | Расчёт счетов (скидки, НДС 0/5/7/20%) и печатный HTML |
| [`11-csharp-csv-validator`](./11-csharp-csv-validator) | C# (.NET 8) | Проверка CSV по схеме (`required`, `int`, `decimal`, `email`, `date`, `enum`) |
| [`12-js-russian-text-parser`](./12-js-russian-text-parser) | JS | Извлечение телефонов (`+7`), email, `@username`, URL и ИНН с контрольной суммой |
| [`13-js-dds-cashflow-dashboard`](./13-js-dds-cashflow-dashboard) | JS, HTML | Отчёт ДДС со сверкой остатков и графиком по месяцам |
| [`14-ts-webhook-retry-queue`](./14-ts-webhook-retry-queue) | TypeScript | Очередь доставки вебхуков с exponential backoff и dead-letter queue |
| [`15-csharp-pricing-rules`](./15-csharp-pricing-rules) | C# (.NET 8) | Репрайсер с защитой минимальной маржи и округлением `.90` |
| [`16-powershell-backup-rotator`](./16-powershell-backup-rotator) | PowerShell | Архивация папок в ZIP, SHA-256 манифест и ротация старых бэкапов |
| [`17-js-excel-diff-tool`](./17-js-excel-diff-tool) | JS | Сравнение двух выгрузок каталога: цены, остатки, новые и удалённые SKU |
| [`18-sql-data-quality-audit`](./18-sql-data-quality-audit) | SQL (SQLite) | Аудит БД: дубли ключей, `NULL`, висячие ссылки, отрицательные суммы, даты |

## Запуск тестов

```powershell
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

dotnet run --project 07-csharp-log-analyzer/LogAnalyzer.csproj -- --self-test
dotnet run --project 11-csharp-csv-validator/CsvValidator.csproj -- --self-test
dotnet run --project 15-csharp-pricing-rules/PricingRules.csproj -- --self-test

.\08-powershell-excel-prep\Test-MergeSupplierCsvs.ps1
.\16-powershell-backup-rotator\Test-RotateBackups.ps1
```
