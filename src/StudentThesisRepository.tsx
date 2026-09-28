import { useEffect, useMemo, useState } from "react";
import styles from "./StudentThesisRepository.module.css";

type Thesis = {
  id: number;
  group_id: number;
  category: string;
  manuscript_url: string;
  is_published: boolean;
};

type Props = {
  accessToken: string;
};

function isThesis(value: unknown): value is Thesis {
  if (typeof value !== "object" || value === null) return false;
  const thesis = value as Record<string, unknown>;

  return (
    typeof thesis.id === "number" &&
    Number.isSafeInteger(thesis.id) &&
    typeof thesis.group_id === "number" &&
    Number.isSafeInteger(thesis.group_id) &&
    typeof thesis.category === "string" &&
    typeof thesis.manuscript_url === "string" &&
    typeof thesis.is_published === "boolean"
  );
}

function safeFileUrl(path: string, base: string): string | null {
  try {
    const url = new URL(path, `${base.replace(/\/+$/, "")}/`);
    return url.protocol === "https:" || url.protocol === "http:"
      ? url.toString()
      : null;
  } catch {
    return null;
  }
}

export default function StudentThesisRepository({ accessToken }: Props) {
  const [theses, setTheses] = useState<Thesis[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "error">(
    "loading",
  );
  const [refresh, setRefresh] = useState(0);
  const [query, setQuery] = useState("");

  const baseUrl = import.meta.env.VITE_API_BASE_URL;

  useEffect(() => {
    const controller = new AbortController();

    async function loadRepository() {
      setStatus("loading");

      try {
        if (typeof baseUrl !== "string" || !baseUrl.trim()) {
          throw new Error("API address is missing");
        }

        const response = await fetch(
          `${baseUrl.replace(/\/+$/, "")}/theses/repository?category=thesis`,
          {
            headers: {
              Accept: "application/json",
              Authorization: `Bearer ${accessToken}`,
            },
            cache: "no-store",
            signal: controller.signal,
          },
        );

        if (!response.ok) throw new Error("Could not load repository");

        const result: unknown = await response.json();

        if (!Array.isArray(result) || !result.every(isThesis)) {
          throw new Error("Unexpected repository response");
        }

        if (!controller.signal.aborted) {
          setTheses(
            result.filter(
              (item) =>
                item.is_published && item.category.toLowerCase() === "thesis",
            ),
          );
          setStatus("ready");
        }
      } catch {
        if (!controller.signal.aborted) setStatus("error");
      }
    }

    void loadRepository();
    return () => controller.abort();
  }, [accessToken, baseUrl, refresh]);

  const filtered = useMemo(() => {
    const clean = query.trim().toLowerCase();
    if (!clean) return theses;

    return theses.filter((thesis) =>
      `group #${thesis.group_id} thesis #${thesis.id}`.includes(clean),
    );
  }, [query, theses]);

  return (
    <>
      <div className={styles.heading}>
        <div>
          <p className={styles.eyebrow}>PUBLISHED WORK</p>
          <h1>Thesis Repository</h1>
          <p>Explore published thesis manuscripts from other groups.</p>
        </div>
      </div>

      <section
        className={styles.panel}
        data-dashboard-search="Thesis Repository"
      >
        <div className={styles.toolbar}>
          <div>
            <h2>Published theses</h2>
            {status === "ready" && <p>{theses.length} available</p>}
          </div>

          <div className={styles.toolbarActions}>
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search group or thesis ID"
              aria-label="Search group or thesis ID"
            />

            <button
              type="button"
              onClick={() => setRefresh((value) => value + 1)}
              disabled={status === "loading"}
            >
              Refresh
            </button>
          </div>
        </div>

        {status === "loading" && (
          <p className={styles.message} role="status">
            Loading published theses…
          </p>
        )}

        {status === "error" && (
          <p className={styles.message} role="alert">
            Repository couldn’t be loaded. Try Refresh.
          </p>
        )}

        {status === "ready" && theses.length === 0 && (
          <div className={styles.empty}>
            <span aria-hidden="true">◇</span>
            <strong>No published theses yet</strong>
            <p>Approved and published theses will appear here.</p>
          </div>
        )}

        {status === "ready" && theses.length > 0 && filtered.length === 0 && (
          <p className={styles.message}>
            No thesis matches that group or thesis ID.
          </p>
        )}

        {status === "ready" && filtered.length > 0 && (
          <div className={styles.list}>
            {filtered.map((thesis) => {
              const fileUrl =
                typeof baseUrl === "string"
                  ? safeFileUrl(thesis.manuscript_url, baseUrl)
                  : null;

              return (
                <article className={styles.card} key={thesis.id}>
                  <span className={styles.fileIcon} aria-hidden="true">
                    ▤
                  </span>

                  <div className={styles.cardText}>
                    <h3>Group #{thesis.group_id}</h3>
                    <p>Thesis #{thesis.id} · Published</p>
                  </div>

                  {fileUrl ? (
                    <a
                      href={fileUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Open thesis ${thesis.id} from group ${thesis.group_id}`}
                    >
                      Open manuscript ↗
                    </a>
                  ) : (
                    <span className={styles.unavailable}>
                      File link unavailable
                    </span>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>
    </>
  );
}
