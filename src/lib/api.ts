const BASE = import.meta.env.VITE_API_BASE_URL;

interface ApiFetchOptions extends RequestInit {
  multipart?: boolean;
}

export async function apiFetch<T>(path: string, options?: ApiFetchOptions): Promise<T> {
  const headers = new Headers(options?.headers);

  if (options?.multipart) {
    headers.delete('Content-Type');
  } else if (!headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const res = await fetch(`${BASE}${path}`, {
    ...options,
    headers,
  });

  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
