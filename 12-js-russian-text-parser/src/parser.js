/**
 * Extracts and validates Russian contacts & business identifiers from raw text
 * (Telegram posts, PDF pastes, email threads, marketplace specs).
 */

export function isValidInn(raw) {
  const inn = String(raw ?? '').replace(/\D/g, '');
  if (inn.length === 10) {
    const coeffs = [2, 4, 10, 3, 5, 9, 4, 6, 8];
    const sum = coeffs.reduce((acc, c, i) => acc + c * Number(inn[i]), 0);
    return (sum % 11) % 10 === Number(inn[9]);
  }
  if (inn.length === 12) {
    const c1 = [7, 2, 4, 10, 3, 5, 9, 4, 6, 8];
    const c2 = [3, 7, 2, 4, 10, 3, 5, 9, 4, 6, 8];
    const d11 = (c1.reduce((acc, c, i) => acc + c * Number(inn[i]), 0) % 11) % 10;
    const d12 = (c2.reduce((acc, c, i) => acc + c * Number(inn[i]), 0) % 11) % 10;
    return d11 === Number(inn[10]) && d12 === Number(inn[11]);
  }
  return false;
}

export function extractContacts(text) {
  const src = String(text ?? '');

  const emails = Array.from(
    new Set(src.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g) || [])
  );

  // Exclude emails by stripping them before matching @handles
  const withoutEmails = src.replace(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, ' ');
  const telegramHandles = Array.from(
    new Set((withoutEmails.match(/(^|[\s,;(])@([a-zA-Z][a-zA-Z0-9_]{3,31})\b/g) || []).map((m) => '@' + m.split('@')[1]))
  );

  const phoneMatches = src.match(/(?:\+7|8)[\s\-()]*(?:\d[\s\-()]*){10}/g) || [];
  const phones = Array.from(
    new Set(
      phoneMatches
        .map((p) => p.replace(/\D/g, ''))
        .filter((d) => d.length === 11 && (d.startsWith('7') || d.startsWith('8')))
        .map((d) => `+7${d.slice(1)}`)
    )
  );

  const urls = Array.from(new Set(src.match(/https?:\/\/[^\s,;)<>]+/gi) || []));

  const innCandidates = src.match(/\b\d{10}(?:\d{2})?\b/g) || [];
  const validInns = Array.from(new Set(innCandidates.filter((c) => isValidInn(c))));

  return { phones, emails, telegramHandles, urls, validInns };
}
