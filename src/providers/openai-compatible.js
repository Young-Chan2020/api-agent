function required(name, value) {
  if (!value) throw new Error(`Missing environment variable: ${name}`);
  return value;
}

export async function createChatCompletion(messages, tools) {
  const baseUrl = required("LLM_BASE_URL", process.env.LLM_BASE_URL).replace(/\/+$/, "");
  const apiKey = required("LLM_API_KEY", process.env.LLM_API_KEY);
  const model = required("LLM_MODEL", process.env.LLM_MODEL);

  const response = await fetch(`${baseUrl}/chat/completions`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "Authorization": `Bearer ${apiKey}` },
    body: JSON.stringify({ model, messages, tools, tool_choice: "auto", parallel_tool_calls: false, temperature: 0.2 }),
    signal: AbortSignal.timeout(Number(process.env.REQUEST_TIMEOUT_MS || 15000))
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.error?.message || `LLM request failed (${response.status})`);
  return body.choices?.[0]?.message;
}
