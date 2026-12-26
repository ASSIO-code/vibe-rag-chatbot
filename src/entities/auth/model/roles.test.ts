import { describe, expect, it } from 'vitest';

import { canAccessAdminRoute, isAdminRole } from './roles';

describe('auth role helpers', () => {
  it('allows admin role to access admin route', () => {
    expect(isAdminRole('admin')).toBe(true);
    expect(canAccessAdminRoute('admin')).toBe(true);
  });

  it('denies employee and missing roles from admin route', () => {
    expect(isAdminRole('employee')).toBe(false);
    expect(canAccessAdminRoute('employee')).toBe(false);
    expect(isAdminRole(null)).toBe(false);
    expect(canAccessAdminRoute(undefined)).toBe(false);
  });
});
