/**
 * Google Apps Script bridge for appending finance records from the
 * Telegram bot webhook straight into a Google Sheet ("Операции").
 *
 * Deployment:
 * 1. Create a Google Sheet with tab "Операции" and headers:
 *    ID | Дата | Пользователь | Тип | Сумма (₽) | Категория | Комментарий
 * 2. Extensions -> Apps Script -> paste this file.
 * 3. Deploy -> New deployment -> Web app -> Execute as: Me.
 */
function doPost(e) {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Операции');
  if (!sheet) {
    return ContentService.createTextOutput(
      JSON.stringify({ ok: false, error: 'Sheet "Операции" not found' })
    ).setMimeType(ContentService.MimeType.JSON);
  }

  var payload = JSON.parse(e.postData.contents);
  sheet.appendRow([
    payload.id || '',
    payload.date || new Date().toISOString().slice(0, 10),
    payload.user || '',
    payload.type === 'income' ? 'Доход' : 'Расход',
    Number(payload.amount_rub || 0),
    payload.category || 'Прочее',
    payload.note || '',
  ]);

  return ContentService.createTextOutput(
    JSON.stringify({ ok: true, row: sheet.getLastRow() })
  ).setMimeType(ContentService.MimeType.JSON);
}
