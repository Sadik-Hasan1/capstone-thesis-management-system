export type Supervisor = {
  id: number;
  name: string;
  email: string;
  department: string;
  research_areas: string;
  capacity: number;
  current_load: number;
};

export class SupervisorApiError extends Error {
  readonly status: number | null;

  constructor(message: string, status: number | null = null) {
    super(message);
    this.name = "SupervisorApiError";
    this.status = status;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isSupervisor(value: unknown): value is Supervisor {
  return (
    isRecord(value) &&
    typeof value.id === "number" &&
    Number.isSafeInteger(value.id) &&
    typeof value.name === "string" &&
    typeof value.email === "string" &&
    typeof value.department === "string" &&
    typeof value.research_areas === "string" &&
    typeof value.capacity === "number" &&
    Number.isSafeInteger(value.capacity) &&
    typeof value.current_load === "number" &&
    Number.isSafeInteger(value.current_load)
  );
}

function supervisorsEndpoint(area?: string): string {
  const configuredUrl: unknown = import.meta.env.VITE_API_BASE_URL;

  if (typeof configuredUrl !== "string" || !configuredUrl.trim()) {
    throw new SupervisorApiError(
      "The API address is missing. Check VITE_API_BASE_URL.",
    );
  }

  let url: URL;

  try {
    url = new URL(configuredUrl.trim());
  } catch {
    throw new SupervisorApiError(
      "The API address is invalid. Check VITE_API_BASE_URL.",
    );
  }

  url.pathname = `${url.pathname.replace(/\/+$/, "")}/supervisors`;

  const cleanArea = area?.trim();

  if (cleanArea) {
    url.searchParams.set("area", cleanArea);
  }

  return url.toString();
}

export async function getSupervisors(
  accessToken: string,
  area?: string,
): Promise<Supervisor[]> {
  if (!accessToken.trim()) {
    throw new SupervisorApiError("Please sign in to view supervisors.", 401);
  }

  let response: Response;

  try {
    response = await fetch(supervisorsEndpoint(area), {
      method: "GET",
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${accessToken}`,
      },
      cache: "no-store",
    });
  } catch (error) {
    if (error instanceof TypeError) {
      throw new SupervisorApiError(
        "Could not connect to the server. Check your connection and try again.",
      );
    }

    throw new SupervisorApiError(
      "Unable to load supervisors. Please try again.",
    );
  }

  const text = await response.text();

  let data: unknown = null;

  try {
    data = JSON.parse(text);
  } catch {
    // A proxy/server may return HTML instead of JSON.
  }

  if (!response.ok) {
    const detail =
      isRecord(data) && typeof data.detail === "string"
        ? data.detail.trim()
        : "";

    throw new SupervisorApiError(
      detail || "Unable to load supervisors. Please try again.",
      response.status,
    );
  }

  if (!Array.isArray(data) || !data.every(isSupervisor)) {
    throw new SupervisorApiError(
      "The server returned an unexpected supervisor response.",
    );
  }

  return data;
}

export async function setInterestedArea(
  accessToken: string,
  area: string,
): Promise<void> {
  if (!accessToken.trim()) {
    throw new SupervisorApiError(
      "Please sign in to save your research area.",
      401,
    );
  }

  const cleanArea = area.trim();

  if (!cleanArea || cleanArea === "All areas") {
    throw new SupervisorApiError("Please select a research area.");
  }

  const configuredUrl: unknown = import.meta.env.VITE_API_BASE_URL;

  if (typeof configuredUrl !== "string" || !configuredUrl.trim()) {
    throw new SupervisorApiError(
      "The API address is missing. Check VITE_API_BASE_URL.",
    );
  }

  let url: URL;

  try {
    url = new URL(configuredUrl.trim());
  } catch {
    throw new SupervisorApiError(
      "The API address is invalid. Check VITE_API_BASE_URL.",
    );
  }

  url.pathname = `${url.pathname.replace(/\/+$/, "")}/groups/interested-area`;

  let response: Response;

  try {
    response = await fetch(url.toString(), {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({ area: cleanArea }),
    });
  } catch {
    throw new SupervisorApiError(
      "Could not connect to the server. Check your connection and try again.",
    );
  }

  const text = await response.text();

  let data: unknown = null;

  try {
    data = JSON.parse(text);
  } catch {
    // Server response may be empty or non-JSON.
  }

  if (!response.ok) {
    const detail =
      isRecord(data) && typeof data.detail === "string"
        ? data.detail.trim()
        : "";

    throw new SupervisorApiError(
      detail || "Unable to save your research area. Please try again.",
      response.status,
    );
  }
}
