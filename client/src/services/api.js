export async function api(path, method = "GET", body = {}, signal) {
  const response = await fetch("/api" + path, {
    method,
    signal,
    headers: { "Content-Type": "application/json", "X-Ordyn": "1" },
    body: method === "GET" ? undefined : JSON.stringify(body),
  });
  if (response.status === 204) return;
  const data = await response
    .json()
    .catch(() => ({ error: "Cannot reach the API." }));
  if (!response.ok || data.error)
    throw Object.assign(new Error(data.error), { status: response.status });
  return data;
}
