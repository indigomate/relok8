const WORD_PATTERN = /[\p{L}\p{N}]+/gu;

function words(value: string): string[] {
  return value.toLocaleLowerCase().match(WORD_PATTERN) || [];
}

/**
 * Rejects model degeneration without judging whether a translation is
 * linguistically perfect. This is deliberately conservative: when output is
 * suspicious the UI keeps the user's original text instead.
 */
export function isAcceptableTranslation(source: string, translated: string): boolean {
  const original = source.trim();
  const candidate = translated.trim();
  if (!original || !candidate || candidate.length > 20_000) return false;
  if (candidate.length > Math.max(240, original.length * 10)) return false;

  const sourceWords = words(original);
  const translatedWords = words(candidate);
  if (translatedWords.length === 0) return false;

  // A greeting or other short message should never expand into a sentence of
  // repeated fragments. This catches degeneration such as "Hie Hie Hiem...".
  if (sourceWords.length <= 4 && translatedWords.length > Math.max(6, sourceWords.length * 3)) {
    return false;
  }

  if (translatedWords.length >= 6) {
    const counts = new Map<string, number>();
    for (const word of translatedWords) counts.set(word, (counts.get(word) || 0) + 1);
    const highestCount = Math.max(...counts.values());
    if (highestCount >= 3 && highestCount / translatedWords.length > 0.5) return false;
    if (counts.size <= 2) return false;
  }

  if (translatedWords.length >= 9) {
    const trigrams = new Map<string, number>();
    for (let index = 0; index <= translatedWords.length - 3; index += 1) {
      const trigram = translatedWords.slice(index, index + 3).join('\u0000');
      trigrams.set(trigram, (trigrams.get(trigram) || 0) + 1);
    }
    if ([...trigrams.values()].some((count) => count >= 3)) return false;
  }

  return true;
}
