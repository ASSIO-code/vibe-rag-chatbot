import { describe, expect, it } from 'vitest';

import { getSafeNextPath } from './redirect';

describe('getSafeNextPath', () => {
  it('returns root when nextPath is missing', () => {
    expect(getSafeNextPath(null)).toBe('/');
    expect(getSafeNextPath(undefined)).toBe('/');
    expect(getSafeNextPath('')).toBe('/');
  });

  it('allows relative internal paths', () => {
    expect(getSafeNextPath('/')).toBe('/');
    expect(getSafeNextPath('/admin')).toBe('/admin');
    expect(getSafeNextPath('/admin?tab=docs')).toBe('/admin?tab=docs');
  });

  it('rejects external or malformed redirect paths', () => {
    expect(getSafeNextPath('https://evil.com')).toBe('/');
    expect(getSafeNextPath('http://evil.com/admin')).toBe('/');
    expect(getSafeNextPath('//evil.com')).toBe('/');
    expect(getSafeNextPath('/\\evil.com')).toBe('/');
    expect(getSafeNextPath('admin')).toBe('/');
    expect(getSafeNextPath('javascript:alert(1)')).toBe('/');
  });
});
