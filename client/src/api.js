// Sends a request to our server. If something is wrong, it throws an error
// whose message is a short code like "note_needed" (see "errors" in text.js).
export async function api(path, body) {
  let res;
  try {
    res = await fetch('/api' + path, {
      method: body ? 'POST' : 'GET',
      headers: { 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error('no_internet');
  }

  const data = await res.json().catch(() => ({ error: 'server_error' }));
  if (!res.ok) throw new Error(data.error || 'server_error');
  return data;
}
