import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { extractContacts, isValidInn } from '../src/parser.js';

describe('Russian Text & Contact Parser', () => {
  it('validates official 10-digit Russian INN checksum', () => {
    assert.equal(isValidInn('7707083893'), true); // Sberbank public INN
    assert.equal(isValidInn('7707083894'), false);
    assert.equal(isValidInn('12345'), false);
  });

  it('extracts normalized phones, emails, @telegram handles, URLs, and valid INNs', () => {
    const sample = `
      Поставщик ООО Ромашка, ИНН 7707083893 (фейк: 1234567890).
      Пишите на sales@romashka.ru или в ТГ @sales_lead, @helper_bot.
      Тел: 8 (916) 111-22-33, дубль +7-916-111-22-33.
      Сайт: https://example.com/price.csv
    `;
    const res = extractContacts(sample);
    assert.deepEqual(res.phones, ['+79161112233']);
    assert.deepEqual(res.emails, ['sales@romashka.ru']);
    assert.deepEqual(res.telegramHandles, ['@sales_lead', '@helper_bot']);
    assert.deepEqual(res.urls, ['https://example.com/price.csv']);
    assert.deepEqual(res.validInns, ['7707083893']);
  });
});
