import { auth } from './firebase';

export async function apiFetch<T = any>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const headers = new Headers(options.headers);
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }
  const user = auth.currentUser;
  if (user) {
    const token = await user.getIdToken();
    headers.set('Authorization', `Bearer ${token}`);
  }

  const response = await fetch(path, {
    ...options,
    headers,
  });

  const contentType = response.headers.get('content-type') || '';
  const data = contentType.includes('application/json')
    ? await response.json().catch(() => ({}))
    : { error: await response.text().catch(() => response.statusText) };

  if (!response.ok) {
    const message = data?.error || data?.errorMessage || `Request failed (HTTP ${response.status})`;
    const err = new Error(message);
    (err as any).status = response.status;
    (err as any).payload = data;
    throw err;
  }

  return data as T;
}
