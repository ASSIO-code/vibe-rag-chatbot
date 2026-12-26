export function parseFollowUpSuggestions(
  rawText: string,
  maxCount = 3,
): string[] {
  const trimmed = rawText.trim();
  if (!trimmed || maxCount <= 0) {
    return [];
  }

  const unfenced = trimmed
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  let candidates: string[] = [];

  const jsonArrayMatch = unfenced.match(/\[[\s\S]*\]/);
  const jsonCandidate = jsonArrayMatch ? jsonArrayMatch[0] : unfenced;

  try {
    const parsed = JSON.parse(jsonCandidate);
    if (Array.isArray(parsed)) {
      candidates = parsed
        .filter((item): item is string => typeof item === 'string')
        .map((item) => item.trim());
    }
  } catch {
    candidates = unfenced
      .split(/\r?\n/)
      .map((line) =>
        line
          .replace(/^\s*(?:[-*•]|\d+[.)])\s*/, '')
          .replace(/,$/, '')
          .trim(),
      )
      .filter((line) => line !== '[' && line !== ']' && !line.startsWith('```'));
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
