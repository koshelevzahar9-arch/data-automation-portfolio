# Портфолио — Захар Кошелев

Практические pet-проекты на **нескольких языках и технологиях**, показывающие подход к автоматизации данных, таблиц (Excel / Google Таблицы), Telegram-ботам, юнит-экономике WB / Ozon, аналитическому SQL, REST API и автотестированию.

- **Telegram:** `@Suharik237`
- **GitHub:** `https://github.com/koshelevzahar9-arch`
- **Языки в этом репозитории:** JavaScript (Node.js 24), TypeScript, C# (.NET 8), SQL (SQLite), PowerShell, Google Apps Script (`Code.gs`). *(Отдельно в закреплённых репозиториях профиля: `research-browser` на Python и `product-import` на PHP.)*
- **Принцип работы:** автоматизировать рутину, покрывать крайние случаи тестами и всегда сверять контрольные суммы.

---

## Все проекты (8/8 с автотестами и локальной проверкой)

| # | Проект | Стек | Что делает | Тесты |
|---|---|---|---|---|
| 1 | [`01-price-data-cleaner`](./01-price-data-cleaner) | JavaScript (Node.js) · HTML | Очистка, нормализация, дедупликация CSV-прайсов, реестр аномалий и интерактивный HTML-дашборд | `6/6` pass |
| 2 | [`02-api-data-gateway`](./02-api-data-gateway) | JavaScript (Node.js) · REST API | HTTP-шлюз приёма, валидации, идемпотентности и CSV-экспорта заказов (1С / WB / Ozon) | `4/4` pass |
| 3 | [`03-telegram-sheets-bot`](./03-telegram-sheets-bot) | JavaScript · Google Apps Script | Webhook-ядро Telegram-бота учёта доходов/расходов + мост `Code.gs` в Google Таблицы | `5/5` pass |
| 4 | [`04-wb-ozon-unit-economics`](./04-wb-ozon-unit-economics) | JavaScript · HTML | Калькулятор юнит-экономики WB / Ozon с живым симулятором цены и рекламного ДРР | `4/4` pass |
| 5 | [`05-sql-marketplace-analytics`](./05-sql-marketplace-analytics) | SQL (SQLite) · `node:sqlite` | Реляционная схема, CTE, оконные функции (`LAG`, `DENSE_RANK`, ABC-анализ) и сверка выручки | `3/3` pass |
| 6 | [`06-typescript-etl-pipeline`](./06-typescript-etl-pipeline) | TypeScript (Node.js 24 native) | Строго типизированный ETL-пайплайн с мультивалютной конвертацией, дедупликацией и кодами ошибок | `2/2` pass |
| 7 | [`07-csharp-log-analyzer`](./07-csharp-log-analyzer) | C# (.NET 8) | Консольный анализатор access-логов: p50/p95 задержка, доля 4xx/5xx, топ медленных роутов и всплески IP | `9/9` assertions pass |
| 8 | [`08-powershell-excel-prep`](./08-powershell-excel-prep) | PowerShell 5.1 | Скрипт Windows-автоматизации: сведение CSV (`;` / `,`), дедупликация по SKU, UTF-8 BOM и JSON-аудит | `8/8` assertions pass |

---

## Быстрый запуск тестов

```powershell
# JavaScript + SQL + TypeScript (Node.js 24, без установки пакетов)
node --test `
  01-price-data-cleaner/test/cleaner.test.js `
  02-api-data-gateway/test/gateway.test.js `
  03-telegram-sheets-bot/test/bot.test.js `
  04-wb-ozon-unit-economics/test/calculator.test.js `
  05-sql-marketplace-analytics/test/sql.test.js `
  06-typescript-etl-pipeline/test/pipeline.test.ts

# C# (.NET 8)
dotnet run --project 07-csharp-log-analyzer/LogAnalyzer.csproj -- --self-test

# PowerShell 5.1
.\08-powershell-excel-prep\Test-MergeSupplierCsvs.ps1
```

Дополнительно можно запустить живые демо:
- `node 01-price-data-cleaner/src/index.js` → откройте `01-price-data-cleaner/output/dashboard.html`
- `node 04-wb-ozon-unit-economics/src/index.js` → откройте `04-wb-ozon-unit-economics/output/unit_economics_dashboard.html`
- `node 05-sql-marketplace-analytics/src/run_analytics.js` → аналитические таблицы прямо в консоли
- `dotnet run --project 07-csharp-log-analyzer/LogAnalyzer.csproj -- 07-csharp-log-analyzer/sample_data/access.log`
