function round2(n) {
  return Math.round(n * 100) / 100;
}

function escapeCsvCell(value) {
  const str = String(value ?? '');
  if (str.includes(';') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function parseAmount(raw) {
  if (!raw) return null;
  const cleaned = String(raw)
    .replace(/[\u00A0\s]/g, '')
    .replace(/₽|руб\.?|RUB/gi, '')
    .replace(',', '.');
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return null;
  const num = Number(cleaned);
  return Number.isFinite(num) && num > 0 ? round2(num) : null;
}

export function parseAddCommand(argsText) {
  const tokens = String(argsText || '').trim().split(/\s+/).filter(Boolean);
  if (tokens.length < 2) {
    return {
      ok: false,
      error: 'Формат: /add <доход|расход|+сумма|-сумма> <сумма> <категория> [комментарий]',
    };
  }

  let type = null;
  let amountToken = null;
  let restStart = 2;

  const first = tokens[0].toLowerCase();
  if (first.startsWith('+') || first.startsWith('-')) {
    type = first.startsWith('+') ? 'income' : 'expense';
    amountToken = first.slice(1);
    restStart = 1;
  } else if (['доход', 'income', 'приход'].includes(first)) {
    type = 'income';
    amountToken = tokens[1];
  } else if (['расход', 'expense', 'трата'].includes(first)) {
    type = 'expense';
    amountToken = tokens[1];
  } else {
    return {
      ok: false,
      error: 'Укажите тип операции: доход/расход или сумму со знаком +/- (например: +15000 фриланс бот)',
    };
  }

  const amount = parseAmount(amountToken);
  if (amount === null) {
    return { ok: false, error: `Некорректная сумма: "${amountToken}"` };
  }

  const category = (tokens[restStart] || 'Прочее').trim();
  const note = tokens.slice(restStart + 1).join(' ').trim();

  return {
    ok: true,
    entry: {
      type,
      amount_rub: amount,
      category,
      note,
    },
  };
}

export class FinanceBotEngine {
  constructor() {
    this.entries = [];
    this.processedUpdateIds = new Set();
    this.nextId = 1;
  }

  handleUpdate(update) {
    if (!update || typeof update !== 'object') {
      return { ok: false, reply: 'Некорректное обновление.' };
    }

    if (update.update_id !== undefined) {
      if (this.processedUpdateIds.has(update.update_id)) {
        return { ok: true, duplicate: true, reply: null };
      }
      this.processedUpdateIds.add(update.update_id);
    }

    const msg = update.message || update.edited_message;
    if (!msg || typeof msg.text !== 'string') {
      return { ok: true, ignored: true, reply: null };
    }

    const chatId = msg.chat?.id ?? 0;
    const username = msg.from?.username || msg.from?.first_name || 'user';
    const text = msg.text.trim();

    if (text === '/start' || text === '/help') {
      return {
        ok: true,
        chatId,
        reply: [
          'Привет! Я бот учёта доходов и расходов с выгрузкой в Google Таблицы и Excel.',
          '',
          'Команды:',
          '• /add +15000 фриланс Telegram-бот',
          '• /add расход 1200,50 реклама Пост в канале',
          '• /stats — сводка баланса и категорий',
          '• /export — CSV для Excel (UTF-8 BOM)',
        ].join('\n'),
      };
    }

    if (text.startsWith('/add')) {
      const args = text.slice(4).trim();
      const parsed = parseAddCommand(args);
      if (!parsed.ok) {
        return { ok: true, chatId, reply: parsed.error };
      }

      const record = {
        id: this.nextId++,
        date: new Date().toISOString().slice(0, 10),
        user: username,
        ...parsed.entry,
      };
      this.entries.push(record);

      const sign = record.type === 'income' ? '+' : '−';
      const label = record.type === 'income' ? 'Доход' : 'Расход';
      return {
        ok: true,
        chatId,
        record,
        reply: `Записано #${record.id}: ${label} ${sign}${record.amount_rub} ₽ · ${record.category}${record.note ? ` (${record.note})` : ''}`,
      };
    }

    if (text === '/stats') {
      const stats = this.getStats();
      const lines = [
        'Сводка операций:',
        `• Доходы: ${stats.total_income_rub} ₽`,
        `• Расходы: ${stats.total_expense_rub} ₽`,
        `• Баланс: ${stats.net_balance_rub} ₽`,
        `• Всего записей: ${stats.count}`,
        `• Сверка: ${stats.checksum_verified ? 'OK ✓' : 'ОШИБКА ✗'}`,
      ];
      return { ok: true, chatId, stats, reply: lines.join('\n') };
    }

    if (text === '/export') {
      return {
        ok: true,
        chatId,
        csv: this.toExcelCsv(),
        reply: `Готов CSV-экспорт (${this.entries.length} записей).`,
      };
    }

    return {
      ok: true,
      chatId,
      reply: 'Неизвестная команда. Напишите /help для списка команд.',
    };
  }

  getStats() {
    let totalIncome = 0;
    let totalExpense = 0;
    const byCategory = {};

    for (const e of this.entries) {
      if (e.type === 'income') totalIncome += e.amount_rub;
      else totalExpense += e.amount_rub;

      const key = `${e.type}:${e.category}`;
      byCategory[key] = round2((byCategory[key] || 0) + e.amount_rub);
    }

    const rInc = round2(totalIncome);
    const rExp = round2(totalExpense);
    const rNet = round2(rInc - rExp);

    return {
      count: this.entries.length,
      total_income_rub: rInc,
      total_expense_rub: rExp,
      net_balance_rub: rNet,
      checksum_verified: Math.abs(rInc - rExp - rNet) < 0.01,
      by_category: byCategory,
    };
  }

  toExcelCsv() {
    const columns = ['id', 'date', 'user', 'type', 'amount_rub', 'category', 'note'];
    const header = columns.map(escapeCsvCell).join(';');
    const body = this.entries.map((row) => columns.map((c) => escapeCsvCell(row[c])).join(';'));
    return '\uFEFF' + [header, ...body].join('\r\n');
  }
}
