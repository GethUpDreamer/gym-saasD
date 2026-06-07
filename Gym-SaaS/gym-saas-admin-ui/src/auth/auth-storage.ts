const TOKEN_KEY = 'accessToken';
const USER_KEY = 'user';
const ORG_ID_KEY = 'organizationId';

export function getAccessToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setAccessToken(token: string) {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearAccessToken() {
  localStorage.removeItem(TOKEN_KEY);
}

export function setUser(user: unknown) {
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function getUser<T>(): T | null {
  const raw = localStorage.getItem(USER_KEY);
  return raw ? (JSON.parse(raw) as T) : null;
}

export function clearUser() {
  localStorage.removeItem(USER_KEY);
}

export function setOrganizationId(organizationId: string) {
  localStorage.setItem(ORG_ID_KEY, organizationId);
}

export function getOrganizationId(): string | null {
  return localStorage.getItem(ORG_ID_KEY);
}

export function clearOrganizationId() {
  localStorage.removeItem(ORG_ID_KEY);
}

