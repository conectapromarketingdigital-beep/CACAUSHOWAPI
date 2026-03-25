const BASE_URL = `${import.meta.env.VITE_PUBLIC_SUPABASE_URL}/functions/v1`;

export async function callEdgeFunction<T = unknown>(
  slug: string,
  body?: unknown,
  token?: string
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'apikey': import.meta.env.VITE_PUBLIC_SUPABASE_ANON_KEY,
  };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`${BASE_URL}/${slug}`, {
    method: body !== undefined ? 'POST' : 'GET',
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const data = await res.json();
  if (!res.ok) throw new Error(data?.error ?? 'Erro na requisição');
  return data as T;
}

export async function getEdgeFunction<T = unknown>(
  slug: string,
  params?: Record<string, string>,
  token?: string
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'apikey': import.meta.env.VITE_PUBLIC_SUPABASE_ANON_KEY,
  };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const url = new URL(`${BASE_URL}/${slug}`);
  if (params) {
    Object.entries(params).forEach(([k, v]) => {
      if (v) url.searchParams.set(k, v);
    });
  }

  const res = await fetch(url.toString(), { method: 'GET', headers });
  const data = await res.json();
  if (!res.ok) throw new Error(data?.error ?? 'Erro na requisição');
  return data as T;
}
