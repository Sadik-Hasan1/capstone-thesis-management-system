type LoginResponse = {
  access_token: string;
  token_type: string;
};

export async function login(
  email: string,
  password: string,
): Promise<LoginResponse> {
  const baseUrl = import.meta.env.VITE_API_BASE_URL;

  if (!baseUrl) {
    throw new Error("Backend address is missing.");
  }

  const response = await fetch(`${baseUrl.replace(/\/+$/, "")}/auth/login`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      email: email.trim(),
      password,
    }),
  });

  const data: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    let message = "Unable to sign in. Please try again.";

    if (
      typeof data === "object" &&
      data !== null &&
      "detail" in data &&
      typeof data.detail === "string"
    ) {
      message = data.detail;
    }

    throw new Error(message);
  }

  if (
    typeof data !== "object" ||
    data === null ||
    !("access_token" in data) ||
    typeof data.access_token !== "string" ||
    !data.access_token ||
    !("token_type" in data) ||
    typeof data.token_type !== "string"
  ) {
    throw new Error("The server returned an unexpected response.");
  }

  return {
    access_token: data.access_token,
    token_type: data.token_type,
  };
}

export type RegisterData = {
  name: string;
  email: string;
  password: string;
  student_id: string;
  department: string;
  level: string;
  term: string;
  section: string;
};

export async function registerAccount(values: RegisterData): Promise<void> {
  const baseUrl = import.meta.env.VITE_API_BASE_URL;

  if (!baseUrl) {
    throw new Error("Backend address is missing.");
  }

  const response = await fetch(`${baseUrl.replace(/\/+$/, "")}/auth/register`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      name: values.name.trim(),
      email: values.email.trim(),
      password: values.password,
      student_id: values.student_id.trim(),
      department: values.department.trim(),
      level: values.level.trim(),
      term: values.term.trim(),
      section: values.section.trim(),
    }),
  });

  if (!response.ok) {
    const data: unknown = await response.json().catch(() => null);

    let message = "Could not create your account. Please try again.";

    if (typeof data === "object" && data !== null && "detail" in data) {
      if (typeof data.detail === "string") {
        message = data.detail;
      } else if (Array.isArray(data.detail)) {
        message = "Please check your registration details.";
      }
    }

    throw new Error(message);
  }
}

export async function verifyEmail(email: string, code: string): Promise<void> {
  const baseUrl = import.meta.env.VITE_API_BASE_URL;

  if (!baseUrl) {
    throw new Error("Backend address is missing.");
  }

  const response = await fetch(
    `${baseUrl.replace(/\/+$/, "")}/auth/verify-email`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        email: email.trim(),
        code: code.trim(),
      }),
    },
  );

  const data: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    let message = "Could not verify your email. Please try again.";

    if (
      typeof data === "object" &&
      data !== null &&
      "detail" in data &&
      typeof data.detail === "string"
    ) {
      message = data.detail;
    }

    throw new Error(message);
  }
}

export async function resendVerification(email: string): Promise<string> {
  const baseUrl = import.meta.env.VITE_API_BASE_URL;

  if (!baseUrl) {
    throw new Error("Backend address is missing.");
  }

  const response = await fetch(
    `${baseUrl.replace(/\/+$/, "")}/auth/resend-verification`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        email: email.trim(),
      }),
    },
  );

  const data: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    let message = "Could not resend the code. Please try again.";

    if (
      typeof data === "object" &&
      data !== null &&
      "detail" in data &&
      typeof data.detail === "string"
    ) {
      message = data.detail;
    }

    throw new Error(message);
  }

  if (
    typeof data !== "object" ||
    data === null ||
    !("message" in data) ||
    typeof data.message !== "string"
  ) {
    throw new Error("The server returned an unexpected response.");
  }

  return data.message;
}

export async function forgotPassword(email: string): Promise<string> {
  const baseUrl = import.meta.env.VITE_API_BASE_URL;

  if (!baseUrl) {
    throw new Error("Backend address is missing.");
  }

  const response = await fetch(
    `${baseUrl.replace(/\/+$/, "")}/auth/forgot-password`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        email: email.trim(),
      }),
    },
  );

  const data: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    let message = "Could not request a password reset. Please try again.";

    if (
      typeof data === "object" &&
      data !== null &&
      "detail" in data &&
      typeof data.detail === "string"
    ) {
      message = data.detail;
    }

    throw new Error(message);
  }

  if (
    typeof data !== "object" ||
    data === null ||
    !("message" in data) ||
    typeof data.message !== "string"
  ) {
    throw new Error("The server returned an unexpected response.");
  }

  return data.message;
}

export async function resetPassword(
  token: string,
  newPassword: string,
): Promise<string> {
  const baseUrl = import.meta.env.VITE_API_BASE_URL;

  if (!baseUrl) {
    throw new Error("Backend address is missing.");
  }

  if (!token.trim()) {
    throw new Error("Reset link is missing a token. Request a new link.");
  }

  const response = await fetch(
    `${baseUrl.replace(/\/+$/, "")}/auth/reset-password`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        token: token.trim(),
        new_password: newPassword,
      }),
    },
  );

  const data: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    let message = "Could not reset your password. Please try again.";

    if (
      typeof data === "object" &&
      data !== null &&
      "detail" in data &&
      typeof data.detail === "string"
    ) {
      message = data.detail;
    }

    throw new Error(message);
  }

  if (
    typeof data !== "object" ||
    data === null ||
    !("message" in data) ||
    typeof data.message !== "string"
  ) {
    throw new Error("The server returned an unexpected response.");
  }

  return data.message;
}

// Set password for invited users (e.g. Supervisors)
export async function setPassword(
  token: string,
  password: string,
): Promise<string> {
  const baseUrl = import.meta.env.VITE_API_BASE_URL;

  if (!baseUrl) {
    throw new Error("Backend address is missing.");
  }

  if (!token.trim()) {
    throw new Error("Invitation link is missing a token.");
  }

  const response = await fetch(
    `${baseUrl.replace(/\/+$/, "")}/auth/set-password`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        token: token.trim(),
        password,
      }),
    },
  );

  const data: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    let message = "Could not set your password. Please try again.";

    if (
      typeof data === "object" &&
      data !== null &&
      "detail" in data &&
      typeof data.detail === "string"
    ) {
      message = data.detail;
    }

    throw new Error(message);
  }

  if (
    typeof data !== "object" ||
    data === null ||
    !("message" in data) ||
    typeof data.message !== "string"
  ) {
    throw new Error("The server returned an unexpected response.");
  }

  return data.message;
}

export type UserProfile = {
  id: number;
  name: string;
  email: string;
  role: string;
  photo_url: string | null;
};

function profilePhotoUrl(value: string | null, baseUrl: string): string | null {
  if (!value) return null;
  try {
    return new URL(value, `${baseUrl.replace(/\/+$/, "")}/`).toString();
  } catch {
    return null;
  }
}

export async function getProfile(accessToken: string): Promise<UserProfile> {
  const baseUrl = import.meta.env.VITE_API_BASE_URL;

  if (!baseUrl) {
    throw new Error("Backend address is missing.");
  }

  if (!accessToken) {
    throw new Error("Please sign in again.");
  }

  const response = await fetch(
    `${baseUrl.replace(/\/+$/, "")}/settings/profile`,
    {
      method: "GET",
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${accessToken}`,
      },
    },
  );

  const data: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    if (response.status === 401) {
      throw new Error("Your session has expired. Please sign in again.");
    }

    let message = "Could not load your profile. Please try again.";

    if (
      typeof data === "object" &&
      data !== null &&
      "detail" in data &&
      typeof data.detail === "string"
    ) {
      message = data.detail;
    }

    throw new Error(message);
  }

  if (
    typeof data !== "object" ||
    data === null ||
    !("id" in data) ||
    typeof data.id !== "number" ||
    !("name" in data) ||
    typeof data.name !== "string" ||
    !("email" in data) ||
    typeof data.email !== "string" ||
    !("role" in data) ||
    typeof data.role !== "string" ||
    !("photo_url" in data) ||
    (data.photo_url !== null && typeof data.photo_url !== "string")
  ) {
    throw new Error("The server returned an unexpected profile.");
  }

  return {
    id: data.id,
    name: data.name,
    email: data.email,
    role: data.role,
    photo_url: profilePhotoUrl(data.photo_url, baseUrl),
  };
}
