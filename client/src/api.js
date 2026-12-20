export async function api(path, { body, method = body ? "POST" : "GET", signal } = {}) {
  let response;
  try {
    response = await fetch("/api" + path, {
      method, signal, cache: "no-store",
      ...(body && { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }),
    });
  } catch (e) {
    if (e.name === "AbortError") throw e;
    throw new Error("Can’t reach ChitChat. Check your connection and retry.");
  }
  const data = await response.json().catch(() => null);
  if (!response.ok || !data) {
    const error = new Error(data?.error || "ChitChat is waking up. Please try again in a moment.");
    error.status = response.status;
    if (error.status === 401 && !path.startsWith("/auth/")) window.dispatchEvent(new Event("chat-expired"));
    throw error;
  }
  if (response.headers.has("X-Has-More")) return { messages: data, more: response.headers.get("X-Has-More") === "true" };
  return data;
}
