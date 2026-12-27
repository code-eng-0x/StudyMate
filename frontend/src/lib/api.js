const API_BASE = import.meta.env.VITE_API_URL || "";

export async function api(path, options = {}) {
  const isFormData = typeof FormData !== "undefined" && options.body instanceof FormData;
  const response = await fetch(`${API_BASE}/api${path}`, {
    credentials: "include",
    headers: {
      ...(options.body && !isFormData ? { "Content-Type": "application/json" } : {}),
      ...options.headers
    },
    ...options
  });

  const payload = response.status === 204 ? null : await response.json().catch(() => null);
  if (!response.ok) {
    const error = new Error(payload?.message || "Something went wrong. Please try again.");
    error.status = response.status;
    throw error;
  }
  return payload;
}

export const jsonBody = (body) => JSON.stringify(body);
