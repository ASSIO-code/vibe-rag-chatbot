export function parseFollowUpSuggestions(
  rawText: string,
  maxCount = 3,
): string[] {
  const trimmed = rawText.trim();
  if (!trimmed || maxCount <= 0) {
    return [];
  }

  let candidates: string[] = [];

  try {
    const parsed = JSON.parse(trimmed);
    if (Array.isArray(parsed)) {
      candidates = parsed
        .filter((item): item is string => typeof item === 'string')
        .map((item) => item.trim());
    }
  } catch {
    candidates = trimmed
      .split(/\r?\n/)
      .map((line) => line.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, '').trim());
  }

  const seen = new Set<string>();
  const result: string[] = [];

  for (const item of candidates) {
    const cleaned = item.replace(/^["']|["']$/g, '').trim();
    if (!cleaned || seen.has(cleaned)) {
      continue;
    }
    seen.add(cleaned);
    result.push(cleaned);
    if (result.length >= maxCount) {
      break;
    }
  }

  return result;
}
