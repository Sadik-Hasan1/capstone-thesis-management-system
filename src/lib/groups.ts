export type GroupMember = {
  id: number;
  name: string;
  email: string;
};

export type MyGroup = {
  id: number;
  name: string | null;
  join_code: string;
  leader_id: number;
  is_locked: boolean;
  members: GroupMember[];
};

export class GroupApiError extends Error {
  readonly status: number | null;

  constructor(message: string, status: number | null = null) {
    super(message);

    this.name = "GroupApiError";
    this.status = status;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isMember(value: unknown): value is GroupMember {
  return (
    isRecord(value) &&
    typeof value.id === "number" &&
    Number.isSafeInteger(value.id) &&
    typeof value.name === "string" &&
    typeof value.email === "string"
  );
}

function isMyGroup(value: unknown): value is MyGroup {
  return (
    isRecord(value) &&
    typeof value.id === "number" &&
    Number.isSafeInteger(value.id) &&
    (value.name === null || typeof value.name === "string") &&
    typeof value.join_code === "string" &&
    typeof value.leader_id === "number" &&
    Number.isSafeInteger(value.leader_id) &&
    typeof value.is_locked === "boolean" &&
    Array.isArray(value.members) &&
    value.members.every(isMember)
  );
}

function groupEndpoint(): string {
  const configuredUrl: unknown = import.meta.env.VITE_API_BASE_URL;

  if (typeof configuredUrl !== "string" || !configuredUrl.trim()) {
    throw new GroupApiError(
      "The API address is missing. Check VITE_API_BASE_URL.",
    );
  }

  let url: URL;

  try {
    url = new URL(configuredUrl.trim());
  } catch {
    throw new GroupApiError(
      "The API address is invalid. Check VITE_API_BASE_URL.",
    );
  }

  if (
    !["https:", "http:"].includes(url.protocol) ||
    url.username ||
    url.password ||
    url.search ||
    url.hash
  ) {
    throw new GroupApiError(
      "The API address is invalid. Check VITE_API_BASE_URL.",
    );
  }

  url.pathname = `${url.pathname.replace(/\/+$/, "")}/groups/me`;

  return url.toString();
}

export async function getMyGroup(
  accessToken: string,
  signal?: AbortSignal,
): Promise<MyGroup> {
  if (signal?.aborted) {
    throw new DOMException("Request cancelled.", "AbortError");
  }

  if (!accessToken.trim()) {
    throw new GroupApiError("Please sign in to view your group.", 401);
  }

  const endpoint = groupEndpoint();

  const controller = new AbortController();

  const cancelRequest = () => controller.abort();

  signal?.addEventListener("abort", cancelRequest, { once: true });

  let timedOut = false;

  const timeout = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, 30_000);

  try {
    const response = await fetch(endpoint, {
      method: "GET",
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${accessToken}`,
      },
      cache: "no-store",
      signal: controller.signal,
    });

    const text = await response.text();

    let data: unknown = null;

    try {
      data = JSON.parse(text);
    } catch {
      // A proxy/server may return an HTML error instead of JSON.
    }

    if (!response.ok) {
      if (response.status === 401) {
        throw new GroupApiError(
          "Your session is not valid. Please sign in again.",
          401,
        );
      }

      if (response.status >= 500) {
        throw new GroupApiError(
          "The server could not load your group. Please try again.",
          response.status,
        );
      }

      const detail =
        isRecord(data) && typeof data.detail === "string"
          ? data.detail.trim()
          : "";

      // No-group errors are not documented yet. Never treat every 404 as an empty group.
      throw new GroupApiError(
        detail || "Unable to load your group. Please try again.",
        response.status,
      );
    }

    if (!isMyGroup(data)) {
      throw new GroupApiError(
        "The server returned an unexpected group response. Please try again.",
      );
    }

    return data;
  } catch (error) {
    if (signal?.aborted) {
      throw new DOMException("Request cancelled.", "AbortError");
    }

    if (timedOut) {
      throw new GroupApiError(
        "The server took too long to respond. Please try again.",
      );
    }

    if (error instanceof GroupApiError) throw error;

    if (error instanceof TypeError) {
      throw new GroupApiError(
        "Could not connect to the server. Check your connection and try again.",
      );
    }

    throw new GroupApiError("Unable to load your group. Please try again.");
  } finally {
    clearTimeout(timeout);

    signal?.removeEventListener("abort", cancelRequest);
  }
}

function createGroupEndpoint(): string {
  const configuredUrl: unknown = import.meta.env.VITE_API_BASE_URL;

  if (typeof configuredUrl !== "string" || !configuredUrl.trim()) {
    throw new GroupApiError(
      "The API address is missing. Check VITE_API_BASE_URL.",
    );
  }

  let url: URL;

  try {
    url = new URL(configuredUrl.trim());
  } catch {
    throw new GroupApiError(
      "The API address is invalid. Check VITE_API_BASE_URL.",
    );
  }

  if (
    !["https:", "http:"].includes(url.protocol) ||
    url.username ||
    url.password ||
    url.search ||
    url.hash
  ) {
    throw new GroupApiError(
      "The API address is invalid. Check VITE_API_BASE_URL.",
    );
  }

  url.pathname = `${url.pathname.replace(/\/+$/, "")}/groups/create`;

  return url.toString();
}

export async function createGroup(accessToken: string): Promise<void> {
  if (!accessToken.trim()) {
    throw new GroupApiError("Please sign in to create a group.", 401);
  }

  const response = await fetch(createGroupEndpoint(), {
    method: "POST",
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!response.ok) {
    let message = "Unable to create group. Please try again.";

    try {
      const data: unknown = await response.json();

      if (
        isRecord(data) &&
        typeof data.detail === "string" &&
        data.detail.trim()
      ) {
        message = data.detail.trim();
      }
    } catch {
      // Keep the fallback message.
    }

    throw new GroupApiError(message, response.status);
  }
}
function joinGroupEndpoint(): string {
  const configuredUrl: unknown = import.meta.env.VITE_API_BASE_URL;

  if (typeof configuredUrl !== "string" || !configuredUrl.trim()) {
    throw new GroupApiError(
      "The API address is missing. Check VITE_API_BASE_URL.",
    );
  }

  let url: URL;

  try {
    url = new URL(configuredUrl.trim());
  } catch {
    throw new GroupApiError(
      "The API address is invalid. Check VITE_API_BASE_URL.",
    );
  }

  if (
    !["https:", "http:"].includes(url.protocol) ||
    url.username ||
    url.password ||
    url.search ||
    url.hash
  ) {
    throw new GroupApiError(
      "The API address is invalid. Check VITE_API_BASE_URL.",
    );
  }

  url.pathname = `${url.pathname.replace(/\/+$/, "")}/groups/join`;

  return url.toString();
}

export async function joinGroup(
  accessToken: string,
  joinCode: string,
): Promise<void> {
  const cleanJoinCode = joinCode.trim();

  if (!accessToken.trim()) {
    throw new GroupApiError("Please sign in to join a group.", 401);
  }

  if (!cleanJoinCode) {
    throw new GroupApiError("Enter a group join code.");
  }

  let response: Response;

  try {
    response = await fetch(joinGroupEndpoint(), {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({ join_code: cleanJoinCode }),
    });
  } catch (error) {
    if (error instanceof TypeError) {
      throw new GroupApiError(
        "Could not connect to the server. Check your connection and try again.",
      );
    }

    throw new GroupApiError("Unable to join the group. Please try again.");
  }

  if (!response.ok) {
    let message = "Unable to join the group. Please try again.";

    try {
      const data: unknown = await response.json();

      if (
        isRecord(data) &&
        typeof data.detail === "string" &&
        data.detail.trim()
      ) {
        message = data.detail.trim();
      }
    } catch {
      // Keep the fallback message.
    }

    throw new GroupApiError(message, response.status);
  }
}
function leaveGroupEndpoint(): string {
  const configuredUrl: unknown = import.meta.env.VITE_API_BASE_URL;

  if (typeof configuredUrl !== "string" || !configuredUrl.trim()) {
    throw new GroupApiError(
      "The API address is missing. Check VITE_API_BASE_URL.",
    );
  }

  let url: URL;

  try {
    url = new URL(configuredUrl.trim());
  } catch {
    throw new GroupApiError(
      "The API address is invalid. Check VITE_API_BASE_URL.",
    );
  }

  if (
    !["https:", "http:"].includes(url.protocol) ||
    url.username ||
    url.password ||
    url.search ||
    url.hash
  ) {
    throw new GroupApiError(
      "The API address is invalid. Check VITE_API_BASE_URL.",
    );
  }

  url.pathname = `${url.pathname.replace(/\/+$/, "")}/groups/leave`;

  return url.toString();
}

export async function leaveGroup(accessToken: string): Promise<void> {
  if (!accessToken.trim()) {
    throw new GroupApiError("Please sign in to leave your group.", 401);
  }

  let response: Response;

  try {
    response = await fetch(leaveGroupEndpoint(), {
      method: "POST",
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${accessToken}`,
      },
    });
  } catch (error) {
    if (error instanceof TypeError) {
      throw new GroupApiError(
        "Could not connect to the server. Check your connection and try again.",
      );
    }

    throw new GroupApiError("Unable to leave the group. Please try again.");
  }

  if (!response.ok) {
    let message = "Unable to leave the group. Please try again.";

    try {
      const data: unknown = await response.json();

      if (
        isRecord(data) &&
        typeof data.detail === "string" &&
        data.detail.trim()
      ) {
        message = data.detail.trim();
      }
    } catch {
      // Keep the fallback message.
    }

    throw new GroupApiError(message, response.status);
  }
}
function updateGroupNameEndpoint(): string {
  const configuredUrl: unknown = import.meta.env.VITE_API_BASE_URL;

  if (typeof configuredUrl !== "string" || !configuredUrl.trim()) {
    throw new GroupApiError(
      "The API address is missing. Check VITE_API_BASE_URL.",
    );
  }

  const url = new URL(configuredUrl.trim());

  url.pathname = `${url.pathname.replace(/\/+$/, "")}/groups/name`;

  return url.toString();
}

export async function updateGroupName(
  accessToken: string,
  name: string,
): Promise<void> {
  const cleanName = name.trim();

  if (!accessToken.trim()) {
    throw new GroupApiError("Please sign in to update your group.", 401);
  }

  if (!cleanName) {
    throw new GroupApiError("Enter a group name.");
  }

  let response: Response;

  try {
    response = await fetch(updateGroupNameEndpoint(), {
      method: "PATCH",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({ name: cleanName }),
    });
  } catch (error) {
    if (error instanceof TypeError) {
      throw new GroupApiError(
        "Could not connect to the server. Check your connection and try again.",
      );
    }

    throw new GroupApiError(
      "Unable to update the group name. Please try again.",
    );
  }

  if (!response.ok) {
    let message = "Unable to update the group name. Please try again.";

    try {
      const data: unknown = await response.json();

      if (
        isRecord(data) &&
        typeof data.detail === "string" &&
        data.detail.trim()
      ) {
        message = data.detail.trim();
      }
    } catch {
      // Keep the fallback message.
    }

    throw new GroupApiError(message, response.status);
  }
}
function regenerateJoinCodeEndpoint(): string {
  const configuredUrl: unknown = import.meta.env.VITE_API_BASE_URL;

  if (typeof configuredUrl !== "string" || !configuredUrl.trim()) {
    throw new GroupApiError(
      "The API address is missing. Check VITE_API_BASE_URL.",
    );
  }

  const url = new URL(configuredUrl.trim());

  url.pathname = `${url.pathname.replace(/\/+$/, "")}/groups/regenerate-code`;

  return url.toString();
}

export async function regenerateJoinCode(accessToken: string): Promise<void> {
  if (!accessToken.trim()) {
    throw new GroupApiError("Please sign in to update the join code.", 401);
  }

  let response: Response;

  try {
    response = await fetch(regenerateJoinCodeEndpoint(), {
      method: "POST",
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${accessToken}`,
      },
    });
  } catch (error) {
    if (error instanceof TypeError) {
      throw new GroupApiError(
        "Could not connect to the server. Check your connection and try again.",
      );
    }

    throw new GroupApiError(
      "Unable to generate a new join code. Please try again.",
    );
  }

  if (!response.ok) {
    let message = "Unable to generate a new join code. Please try again.";

    try {
      const data: unknown = await response.json();

      if (
        isRecord(data) &&
        typeof data.detail === "string" &&
        data.detail.trim()
      ) {
        message = data.detail.trim();
      }
    } catch {
      // Keep the fallback message.
    }

    throw new GroupApiError(message, response.status);
  }
}
function lockGroupEndpoint(): string {
  const configuredUrl: unknown = import.meta.env.VITE_API_BASE_URL;

  if (typeof configuredUrl !== "string" || !configuredUrl.trim()) {
    throw new GroupApiError(
      "The API address is missing. Check VITE_API_BASE_URL.",
    );
  }

  const url = new URL(configuredUrl.trim());

  url.pathname = `${url.pathname.replace(/\/+$/, "")}/groups/lock`;

  return url.toString();
}

export async function lockGroup(accessToken: string): Promise<void> {
  if (!accessToken.trim()) {
    throw new GroupApiError("Please sign in to lock your group.", 401);
  }

  let response: Response;

  try {
    response = await fetch(lockGroupEndpoint(), {
      method: "POST",
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${accessToken}`,
      },
    });
  } catch (error) {
    if (error instanceof TypeError) {
      throw new GroupApiError(
        "Could not connect to the server. Check your connection and try again.",
      );
    }

    throw new GroupApiError("Unable to lock the group. Please try again.");
  }

  if (!response.ok) {
    let message = "Unable to lock the group. Please try again.";

    try {
      const data: unknown = await response.json();

      if (
        isRecord(data) &&
        typeof data.detail === "string" &&
        data.detail.trim()
      ) {
        message = data.detail.trim();
      }
    } catch {
      // Keep the fallback message.
    }

    throw new GroupApiError(message, response.status);
  }
}

function submitSupervisorPreferencesEndpoint(): string {
  const configuredUrl: unknown = import.meta.env.VITE_API_BASE_URL;

  if (typeof configuredUrl !== "string" || !configuredUrl.trim()) {
    throw new GroupApiError(
      "The API address is missing. Check VITE_API_BASE_URL.",
    );
  }

  const url = new URL(configuredUrl.trim());

  url.pathname = `${url.pathname.replace(/\/+$/, "")}/groups/supervisor-preferences`;

  return url.toString();
}

export async function submitSupervisorPreferences(
  accessToken: string,
  supervisorIds: number[],
): Promise<void> {
  if (!accessToken.trim()) {
    throw new GroupApiError(
      "Please sign in to submit supervisor preferences.",
      401,
    );
  }

  const uniqueIds = [...new Set(supervisorIds)];

  if (uniqueIds.length !== 3) {
    throw new GroupApiError("Please select exactly 3 different supervisors.");
  }

  let response: Response;

  try {
    response = await fetch(submitSupervisorPreferencesEndpoint(), {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({
        supervisor_ids: uniqueIds,
      }),
    });
  } catch (error) {
    if (error instanceof TypeError) {
      throw new GroupApiError(
        "Could not connect to the server. Check your connection and try again.",
      );
    }

    throw new GroupApiError(
      "Unable to submit supervisor preferences. Please try again.",
    );
  }

  if (!response.ok) {
    let message = "Unable to submit supervisor preferences. Please try again.";

    try {
      const data: unknown = await response.json();

      if (
        isRecord(data) &&
        typeof data.detail === "string" &&
        data.detail.trim()
      ) {
        message = data.detail.trim();
      }
    } catch {
      // Keep the fallback message.
    }

    throw new GroupApiError(message, response.status);
  }
}
