export type UserRole = 'employee' | 'admin';

export function isAdminRole(role: UserRole | null | undefined): boolean {
  return role === 'admin';
}

export function canAccessAdminRoute(role: UserRole | null | undefined): boolean {
  return isAdminRole(role);
}
