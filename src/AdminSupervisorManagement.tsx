import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import styles from "./AdminDashboard.module.css";

type Supervisor = {
  id: number;
  user_id: number;
  name: string;
  email: string;
  department: string;
  research_areas: string;
  capacity: number;
  current_load: number;
  is_active: boolean;
};

type NewSupervisorForm = {
  name: string;
  email: string;
  department: string;
  researchArea: string;
};

type Props = {
  accessToken: string;
};

function emptyForm(): NewSupervisorForm {
  return {
    name: "",
    email: "",
    department: "",
    researchArea: "",
  };
}

function initials(name: string) {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0])
      .join("")
      .toUpperCase() || "SU"
  );
}

function apiUrl(path: string): string {
  const base = import.meta.env.VITE_API_BASE_URL;

  if (typeof base !== "string" || !base.trim()) {
    throw new Error("API address is missing. Check VITE_API_BASE_URL.");
  }

  const url = new URL(base);
  url.pathname = `${url.pathname.replace(/\/+$/, "")}${path}`;
  return url.toString();
}

async function apiRequest<T>(
  path: string,
  accessToken: string,
  options: RequestInit = {},
): Promise<T> {
  const response = await fetch(apiUrl(path), {
    ...options,
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${accessToken}`,
      ...options.headers,
    },
  });

  const data: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    if (response.status === 401) {
      throw new Error("Session expired. Sign out and sign in again.");
    }

    if (response.status === 403) {
      throw new Error("This account does not have admin access.");
    }

    const detail =
      data &&
      typeof data === "object" &&
      "detail" in data &&
      typeof data.detail === "string"
        ? data.detail
        : `Request failed (${response.status}). Please try again.`;

    throw new Error(detail);
  }

  return data as T;
}

export default function AdminSupervisorManagement({ accessToken }: Props) {
  const [supervisors, setSupervisors] = useState<Supervisor[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<NewSupervisorForm>(emptyForm);
  const [overrideDrafts, setOverrideDrafts] = useState<Record<number, string>>(
    {},
  );
  const [busyAction, setBusyAction] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function loadSupervisors() {
      setLoading(true);
      setLoadError("");

      try {
        const result = await apiRequest<Supervisor[]>(
          "/admin/supervisors",
          accessToken,
          { signal: controller.signal },
        );

        if (!Array.isArray(result)) {
          throw new Error("The server returned an unexpected supervisor list.");
        }

        setSupervisors(result);
      } catch (cause) {
        if (controller.signal.aborted) return;

        setLoadError(
          cause instanceof Error
            ? cause.message
            : "Could not load supervisors.",
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void loadSupervisors();

    return () => controller.abort();
  }, [accessToken, refreshKey]);

  function openForm() {
    setForm(emptyForm());
    setError("");
    setMessage("");
    setFormOpen(true);
  }

  async function createSupervisor(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");

    if (
      !form.name.trim() ||
      !form.email.trim() ||
      !form.department.trim() ||
      !form.researchArea.trim()
    ) {
      setError("Complete every supervisor field.");
      return;
    }

    setBusyAction("create");

    try {
      await apiRequest("/admin/supervisors", accessToken, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name.trim(),
          email: form.email.trim(),
          department: form.department.trim(),
          research_areas: form.researchArea.trim(),
        }),
      });

      setFormOpen(false);
      setMessage(
        "Supervisor account created. An invitation email has been requested.",
      );
      setRefreshKey((previous) => previous + 1);
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Could not create supervisor.",
      );
    } finally {
      setBusyAction("");
    }
  }

  async function resendInvite(supervisor: Supervisor) {
    setError("");
    setMessage("");
    setBusyAction(`invite-${supervisor.id}`);

    try {
      await apiRequest(
        `/admin/supervisors/${supervisor.id}/resend-invite`,
        accessToken,
        { method: "POST" },
      );

      setMessage(`New invitation requested for ${supervisor.name}.`);
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Could not resend invitation.",
      );
    } finally {
      setBusyAction("");
    }
  }

  async function saveOverride(supervisor: Supervisor) {
    setError("");
    setMessage("");

    const extraSlots = Number(overrideDrafts[supervisor.id] ?? "");

    if (
      overrideDrafts[supervisor.id] === undefined ||
      !Number.isSafeInteger(extraSlots) ||
      extraSlots < 0
    ) {
      setError("Extra slots must be 0 or a positive whole number.");
      return;
    }

    setBusyAction(`override-${supervisor.id}`);

    try {
      await apiRequest("/admin/supervisor-capacity-override", accessToken, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          supervisor_id: supervisor.id,
          extra_slots: extraSlots,
        }),
      });

      setMessage(`Extra slots updated for ${supervisor.name}.`);
      setRefreshKey((previous) => previous + 1);
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Could not update extra slots.",
      );
    } finally {
      setBusyAction("");
    }
  }

  return (
    <>
      <div className={styles.heading}>
        <div>
          <p className={styles.eyebrow}>ADMIN PORTAL</p>
          <h1>Supervisor Management</h1>
          <p>Add supervisors, monitor capacity, and manage invitations.</p>
        </div>

        <button
          type="button"
          className={styles.primaryButton}
          onClick={openForm}
        >
          + Add supervisor
        </button>
      </div>

      {message && (
        <p className={styles.successMessage} role="status">
          {message}
        </p>
      )}

      {error && !formOpen && (
        <p className={styles.errorMessage} role="alert">
          {error}
        </p>
      )}

      {formOpen && (
        <section className={styles.panel}>
          <div className={styles.panelHeader}>
            <div>
              <p className={styles.eyebrow}>NEW SUPERVISOR</p>
              <h2>Create supervisor account</h2>
            </div>

            <button
              type="button"
              className={styles.secondaryButton}
              onClick={() => setFormOpen(false)}
              disabled={busyAction === "create"}
            >
              Cancel
            </button>
          </div>

          <form className={styles.adminForm} onSubmit={createSupervisor}>
            <div className={styles.adminFormGrid}>
              <div className={styles.adminField}>
                <label htmlFor="supervisor-name">Full name</label>
                <input
                  id="supervisor-name"
                  type="text"
                  value={form.name}
                  onChange={(event) =>
                    setForm({ ...form, name: event.target.value })
                  }
                  placeholder="Dr. Full Name"
                  required
                />
              </div>

              <div className={styles.adminField}>
                <label htmlFor="supervisor-email">Email address</label>
                <input
                  id="supervisor-email"
                  type="email"
                  value={form.email}
                  onChange={(event) =>
                    setForm({ ...form, email: event.target.value })
                  }
                  placeholder="name@example.edu"
                  required
                />
              </div>

              <div className={styles.adminField}>
                <label htmlFor="supervisor-department">Department</label>
                <input
                  id="supervisor-department"
                  type="text"
                  value={form.department}
                  onChange={(event) =>
                    setForm({ ...form, department: event.target.value })
                  }
                  placeholder="CSE"
                  required
                />
              </div>

              <div className={styles.adminField}>
                <label htmlFor="supervisor-area">Research area</label>
                <input
                  id="supervisor-area"
                  type="text"
                  value={form.researchArea}
                  onChange={(event) =>
                    setForm({ ...form, researchArea: event.target.value })
                  }
                  placeholder="Data Science"
                  required
                />
              </div>
            </div>

            {error && (
              <p className={styles.errorMessage} role="alert">
                {error}
              </p>
            )}

            <div className={styles.formActions}>
              <button
                type="button"
                className={styles.secondaryButton}
                onClick={() => setFormOpen(false)}
                disabled={busyAction === "create"}
              >
                Cancel
              </button>

              <button
                type="submit"
                className={styles.primaryButton}
                disabled={busyAction === "create"}
              >
                {busyAction === "create" ? "Creating…" : "Create supervisor"}
              </button>
            </div>
          </form>
        </section>
      )}

      <section className={styles.panel}>
        <div className={styles.panelHeader}>
          <div>
            <p className={styles.eyebrow}>SUPERVISOR DIRECTORY</p>
            <h2>All supervisors ({loading ? "…" : supervisors.length})</h2>
          </div>
        </div>

        {loading ? (
          <div className={styles.emptyState}>
            <strong>Loading supervisors…</strong>
          </div>
        ) : loadError ? (
          <div className={styles.emptyState} role="alert">
            <strong>Could not load supervisors</strong>
            <p>{loadError}</p>
            <button
              type="button"
              className={styles.secondaryButton}
              onClick={() => setRefreshKey((previous) => previous + 1)}
            >
              Try again
            </button>
          </div>
        ) : supervisors.length === 0 ? (
          <div className={styles.emptyState}>
            <strong>No supervisors yet</strong>
            <p>Supervisors you add will appear here.</p>
          </div>
        ) : (
          <div className={styles.supervisorList}>
            {supervisors.map((supervisor) => (
              <article className={styles.supervisorRow} key={supervisor.id}>
                <div className={styles.supervisorIdentity}>
                  <span className={styles.supervisorInitials}>
                    {initials(supervisor.name)}
                  </span>

                  <div>
                    <h3>{supervisor.name}</h3>
                    <p>{supervisor.email}</p>
                    <p>
                      {supervisor.department} · {supervisor.research_areas}
                    </p>
                  </div>
                </div>

                <div className={styles.capacitySummary}>
                  <span>Assigned groups</span>
                  <strong>
                    {supervisor.current_load} / {supervisor.capacity}
                  </strong>
                  <small>Current load / capacity</small>
                </div>

                <div className={styles.supervisorTools}>
                  <span
                    className={
                      supervisor.is_active
                        ? styles.statusActive
                        : styles.statusInactive
                    }
                  >
                    {supervisor.is_active ? "Active" : "Inactive"}
                  </span>

                  <button
                    type="button"
                    className={styles.linkButton}
                    disabled={Boolean(busyAction)}
                    onClick={() => resendInvite(supervisor)}
                  >
                    {busyAction === `invite-${supervisor.id}`
                      ? "Sending…"
                      : "Resend invite"}
                  </button>

                  <div className={styles.overrideControl}>
                    <label htmlFor={`extra-slots-${supervisor.id}`}>
                      Extra slots
                    </label>
                    <div>
                      <input
                        id={`extra-slots-${supervisor.id}`}
                        type="number"
                        min="0"
                        step="1"
                        value={overrideDrafts[supervisor.id] ?? ""}
                        onChange={(event) =>
                          setOverrideDrafts((previous) => ({
                            ...previous,
                            [supervisor.id]: event.target.value,
                          }))
                        }
                        placeholder="0"
                      />

                      <button
                        type="button"
                        className={styles.secondaryButton}
                        disabled={Boolean(busyAction)}
                        onClick={() => saveOverride(supervisor)}
                      >
                        {busyAction === `override-${supervisor.id}`
                          ? "Saving…"
                          : "Save"}
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </>
  );
}
