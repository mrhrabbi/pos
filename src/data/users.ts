import type { AppUser, Language, UserRole } from '../types';

export const APP_USERS: AppUser[] = [
  {
    username: 'admin',
    password: 'admin',
    role: 'super_admin',
    displayNameBn: 'সুপার এডমিন (admin)',
    displayNameEn: 'Super Admin (admin)',
  },
  {
    username: 'rabbi',
    password: 'rabbi',
    role: 'cashier',
    displayNameBn: 'রাব্বী (rabbi)',
    displayNameEn: 'Rabbi (rabbi)',
  },
];

export function authenticateUser(
  username: string,
  password: string
): AppUser | null {
  const clean = username.trim().toLowerCase();
  return (
    APP_USERS.find(
      (u) => u.username.toLowerCase() === clean && u.password === password
    ) ?? null
  );
}

export function getUserByUsername(username: string): AppUser | undefined {
  const clean = username.trim().toLowerCase();
  return APP_USERS.find((u) => u.username.toLowerCase() === clean);
}

export function getUserRole(username: string): UserRole {
  return getUserByUsername(username)?.role ?? 'cashier';
}

export function getRoleLabel(role: UserRole, lang: Language): string {
  if (role === 'super_admin') {
    return lang === 'bn' ? 'সুপার এডমিন' : 'Super Admin';
  }
  return lang === 'bn' ? 'ক্যাশিয়ার' : 'Cashier';
}
