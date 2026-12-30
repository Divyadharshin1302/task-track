const BASE = import.meta.env.VITE_API_URL || '';
export const TOKEN_KEY = 'token';

// Small fetch wrapper: adds the token and turns error responses into Errors.
export async function api(path, { method = 'GET', body, signal } = {}) {
  const token = localStorage.getItem(TOKEN_KEY);
  const headers = {};
  if (body) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;

  let res;
  try {
    res = await fetch(`${BASE}/api${path}`, {
      method,
      headers,
      signal,
      body: body && JSON.stringify(body),
    });
  } catch (err) {
    if (err.name === 'AbortError') throw err;
    throw new Error('Cannot reach the server. Check your connection.');
  }

  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    // An expired token on any request sends the user back to login
    if (res.status === 401 && token) window.dispatchEvent(new Event('session-expired'));
    const details = data.errors?.map((e) => e.message).join('. ');
    throw new Error(details || data.message || `Request failed (${res.status})`);
  }
  return data;
}
