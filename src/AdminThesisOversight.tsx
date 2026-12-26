import { useEffect, useState } from "react";
import styles from "./AdminDashboard.module.css";

type Thesis = {
  id: number;
  group_id: number;
  category: string;
  manuscript_url: string;
  status: string;
  feedback: string | null;
  is_published: boolean;
};

type Action = "publish" | "unpublish";

type Props = {
  accessToken: string;
};

function apiUrl(path: string) {
  const base = import.meta.env.VITE_API_BASE_URL;

  if (typeof base !== "string" || !base.trim()) {
    throw new Error("API address is missing. Check VITE_API_BASE_URL.");
  }

  const url = new URL(base);
  url.pathname = `${url.pathname.replace(/\/+$/, "")}${path}`;

  return url.toString();
}

async function request<T>(
  path: string,
  token: string,
  options: RequestInit = {},
): Promise<T> {
  const response = await fetch(apiUrl(path), {
    ...options,
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${token}`,
      ...options.headers,
    },
  });

  const data: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    const detail =
      data &&
      typeof data === "object" &&
      "detail" in data &&
      typeof data.detail === "string"
        ? data.detail
        : `Request failed (${response.status}).`;

    throw new Error(detail);
  }

  return data as T;
}

export default function AdminThesisOversight({ accessToken }: Props) {
  const [theses, setTheses] = useState<Thesis[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busyId, setBusyId] = useState<number | null>(null);
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function loadTheses() {
      setLoading(true);
      setLoadError("");

      try {
        const data = await request<Thesis[]>("/admin/theses", accessToken, {
          signal: controller.signal,
        });

        if (controller.signal.aborted) return;

        if (!Array.isArray(data)) {
          throw new Error("Unexpected thesis list from server.");
        }

        // Show only approved theses.
        setTheses(data.filter((thesis) => thesis.status === "approved"));
      } catch (cause) {
        if (controller.signal.aborted) return;

        setLoadError(
          cause instanceof Error ? cause.message : "Could not load theses.",
        );

        setTheses([]);
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void loadTheses();

    return () => controller.abort();
  }, [accessToken, refresh]);

  async function handleAction(thesis: Thesis, action: Action) {
    if (busyId !== null) return;

    const label = action === "publish" ? "publish" : "unpublish";

    if (!window.confirm(`Confirm ${label} for thesis #${thesis.id}?`)) {
      return;
    }

    setBusyId(thesis.id);
    setError("");
    setMessage("");

    try {
      await request<unknown>(`/admin/theses/${thesis.id}/action`, accessToken, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ action }),
      });

      setMessage(
        `Thesis #${thesis.id} ${action === "publish" ? "published" : "unpublished"} successfully.`,
      );

      // Refetch the list after a successful action.
      setRefresh((value) => value + 1);
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Could not save decision.",
      );
    } finally {
      setBusyId(null);
    }
  }

  return (
    <>
      <div className={styles.heading}>
        <div>
          <p className={styles.eyebrow}>ADMIN PORTAL</p>
          <h1>Thesis Oversight</h1>
          <p>Review approved theses and manage publication.</p>
        </div>
      </div>

      {message && (
        <p className={styles.successMessage} role="status">
          {message}
        </p>
      )}

      {error && (
        <p className={styles.errorMessage} role="alert">
          {error}
        </p>
      )}

      {loadError && (
        <p className={styles.errorMessage} role="alert">
          {loadError}
        </p>
      )}

      <section className={styles.panel}>
        <div className={styles.panelHeader}>
          <div>
            <p className={styles.eyebrow}>APPROVED THESIS REPOSITORY</p>
            <h2>Manuscripts ({loading ? "…" : theses.length})</h2>
          </div>
        </div>

        {loading ? (
          <div className={styles.emptyState}>
            <strong>Loading manuscripts…</strong>
          </div>
        ) : theses.length === 0 ? (
          <div className={styles.emptyState}>
            <strong>No approved manuscripts available</strong>
            <p>Supervisor-approved theses will appear here.</p>
          </div>
        ) : (
          <div className={styles.thesisList}>
            {theses.map((thesis) => {
              const isBusy = busyId === thesis.id;

              return (
                <article className={styles.thesisRow} key={thesis.id}>
                  <div>
                    <p className={styles.thesisGroup}>
                      Group #{thesis.group_id}
                    </p>

                    <h3>Thesis #{thesis.id}</h3>

                    <p className={styles.thesisMeta}>
                      {thesis.category} · {thesis.status}
                    </p>

                    {thesis.manuscript_url && (
                      <a
                        href={thesis.manuscript_url}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        View PDF ↗
                      </a>
                    )}
                  </div>

                  <div className={styles.thesisRowActions}>
                    <span
                      className={
                        thesis.is_published
                          ? styles.statusActive
                          : styles.statusPending
                      }
                    >
                      {thesis.is_published ? "Published" : "Approved"}
                    </span>

                    {thesis.is_published ? (
                      <button
                        type="button"
                        className={styles.secondaryButton}
                        disabled={busyId !== null}
                        onClick={() => void handleAction(thesis, "unpublish")}
                      >
                        {isBusy ? "Processing…" : "Unpublish"}
                      </button>
                    ) : (
                      <button
                        type="button"
                        className={styles.primaryButton}
                        disabled={busyId !== null}
                        onClick={() => void handleAction(thesis, "publish")}
                      >
                        {isBusy ? "Processing…" : "Publish"}
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </>
  );
}
