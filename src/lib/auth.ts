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
