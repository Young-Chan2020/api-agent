export async function callFixedApi({ method, path, body }) {
  const baseUrl = process.env.API_BASE_URL;
  if (!baseUrl) throw new Error("API_BASE_URL is not configured.");

  const url = new URL(path, baseUrl);
  const allowedOrigin = new URL(baseUrl).origin;
  if (url.origin !== allowedOrigin) {
    throw new Error("API URL is outside the configured API host.");
  }

  const headers = { Accept: "application/json" };
  if (process.env.API_TOKEN) headers.Authorization = `Bearer ${process.env.API_TOKEN}`;
  if (body !== undefined) headers["Content-Type"] = "application/json";

  const response = await fetch(url, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(Number(process.env.REQUEST_TIMEOUT_MS || 15000))
  });

  const text = await response.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }

  if (!response.ok) {
    throw new Error(`Target API returned HTTP ${response.status}: ${typeof data === "string" ? data : JSON.stringify(data)}`);
  }

  return { status: response.status, data };
}
