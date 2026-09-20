export class ProposalApiError extends Error {
  readonly status: number | null;

  constructor(message: string, status: number | null = null) {
    super(message);
    this.name = "ProposalApiError";
    this.status = status;
  }
}

function getProposalsUrl(): string {
  const baseUrl = import.meta.env.VITE_API_BASE_URL;

  if (typeof baseUrl !== "string" || !baseUrl.trim()) {
    throw new ProposalApiError(
      "The API address is missing. Check VITE_API_BASE_URL.",
    );
  }

  return `${baseUrl.replace(/\/+$/, "")}/proposals/submit`;
}

export async function submitProposal(
  accessToken: string,
  title: string,
  files: File[],
): Promise<unknown> {
  if (!accessToken.trim()) {
    throw new ProposalApiError("Please sign in first.", 401);
  }

  const formData = new FormData();

  files.forEach((file) => {
    formData.append("files", file);
  });

  formData.append("titles", title);

  const response = await fetch(getProposalsUrl(), {
    method: "POST",
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${accessToken}`,
    },
    body: formData,
  });

  const text = await response.text();

  let data: unknown = null;

  try {
    data = JSON.parse(text);
  } catch {
    // Non-JSON response
  }

  if (!response.ok) {
    const detail =
      typeof data === "object" &&
      data !== null &&
      "detail" in data &&
      typeof data.detail === "string"
        ? data.detail
        : "";

    throw new ProposalApiError(
      detail || `Unable to submit proposal. HTTP ${response.status}`,
      response.status,
    );
  }

  return data;
}
export type MyProposalTopic = {
  id: number;
  title: string;
  file_url: string;
  assigned_by_supervisor: boolean;
};

export type MyProposal = {
  id: number;
  group_id: number;
  round_number: number;
  status: string;
  feedback: string;
  resubmission_deadline: string | null;
  suggested_area: string;
  topics: MyProposalTopic[];
  duplicate_warning: string;
};

export async function getMyProposal(
  accessToken: string,
): Promise<MyProposal | null> {
  if (!accessToken.trim()) {
    throw new ProposalApiError("Please sign in first.", 401);
  }

  const baseUrl = import.meta.env.VITE_API_BASE_URL;

  if (typeof baseUrl !== "string" || !baseUrl.trim()) {
    throw new ProposalApiError(
      "The API address is missing. Check VITE_API_BASE_URL.",
    );
  }

  const response = await fetch(
    `${baseUrl.replace(/\/+$/, "")}/proposals/mine`,
    {
      method: "GET",
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${accessToken}`,
      },
      cache: "no-store",
    },
  );

  if (response.status === 404) {
    return null;
  }

  const text = await response.text();

  let data: unknown = null;

  try {
    data = JSON.parse(text);
  } catch {
    // Non-JSON response
  }

  if (!response.ok) {
    const detail =
      typeof data === "object" &&
      data !== null &&
      "detail" in data &&
      typeof data.detail === "string"
        ? data.detail
        : "";

    throw new ProposalApiError(
      detail || `Unable to load proposal. HTTP ${response.status}`,
      response.status,
    );
  }

  return data as MyProposal;
}
