export function supervisorApiUrl(path: string): string {
  const base = import.meta.env.VITE_API_BASE_URL;
  if (typeof base !== "string" || !base.trim()) {
    throw new Error("API address is missing. Check VITE_API_BASE_URL.");
  }
  const url = new URL(base);
  url.pathname = `${url.pathname.replace(/\/+$/, "")}${path}`;
  return url.toString();
}

export async function supervisorRequest<T>(
  path: string,
  accessToken: string,
  options: RequestInit = {},
): Promise<T> {
  const response = await fetch(supervisorApiUrl(path), {
    ...options,
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${accessToken}`,
      ...options.headers,
    },
  });
  const data: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const detail = data && typeof data === "object" && "detail" in data &&
      typeof data.detail === "string" ? data.detail : `Request failed (${response.status}).`;
    throw new Error(detail);
  }
  return data as T;
}

export function safeSupervisorFileUrl(value: string | null): string | null {
  if (!value) return null;
  try {
    const url = new URL(value, supervisorApiUrl("/"));
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : null;
  } catch {
    return null;
  }
}
