export function getSafeNextPath(nextPath: string | null | undefined): string {
  if (!nextPath) return '/';
  if (
    !nextPath.startsWith('/') ||
    nextPath.startsWith('//') ||
    nextPath.includes('\\')
  ) {
    return '/';
  }
  return nextPath;
}
