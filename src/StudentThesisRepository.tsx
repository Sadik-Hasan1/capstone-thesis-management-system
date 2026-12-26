import { useEffect, useMemo, useState } from "react";
import styles from "./StudentThesisRepository.module.css";

type Project = {
  id: number;
  group_id: number;
  category: string;
  manuscript_url: string;
  is_published: boolean;
};

type Props = {
  accessToken: string;
};

function isProject(value: unknown): value is Project {
  if (typeof value !== "object" || value === null) return false;

  const project = value as Record<string, unknown>;

  return (
    typeof project.id === "number" &&
    Number.isSafeInteger(project.id) &&
    typeof project.group_id === "number" &&
    Number.isSafeInteger(project.group_id) &&
    typeof project.category === "string" &&
    typeof project.manuscript_url === "string" &&
    typeof project.is_published === "boolean"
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

export default function StudentProjectRepository({ accessToken }: Props) {
  const [projects, setProjects] = useState<Project[]>([]);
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
          `${baseUrl.replace(/\/+$/, "")}/theses/repository?category=project`,
          {
            headers: {
              Accept: "application/json",
              Authorization: `Bearer ${accessToken}`,
            },
            cache: "no-store",
            signal: controller.signal,
          },
        );

        if (!response.ok) {
          throw new Error("Could not load project repository");
        }

        const result: unknown = await response.json();

        if (!Array.isArray(result) || !result.every(isProject)) {
          throw new Error("Unexpected repository response");
        }

        if (!controller.signal.aborted) {
          setProjects(
            result.filter(
              (item) =>
                item.is_published && item.category.toLowerCase() === "project",
            ),
          );

          setStatus("ready");
        }
      } catch {
        if (!controller.signal.aborted) {
          setStatus("error");
        }
      }
    }

    void loadRepository();

    return () => controller.abort();
  }, [accessToken, baseUrl, refresh]);

  const filtered = useMemo(() => {
    const clean = query.trim().toLowerCase();

    if (!clean) return projects;

    return projects.filter((project) =>
      `group #${project.group_id} project #${project.id}`.includes(clean),
    );
  }, [query, projects]);

  return (
    <>
      <div className={styles.heading}>
        <div>
          <p className={styles.eyebrow}>PUBLISHED WORK</p>
          <h1>Project Repository</h1>
          <p>
            Explore published project manuscripts and research documents
            submitted by other groups.
          </p>
        </div>
      </div>

      <section
        className={styles.panel}
        data-dashboard-search="Project Repository"
      >
        <div className={styles.toolbar}>
          <div>
            <h2>Published projects</h2>

            {status === "ready" && <p>{projects.length} available</p>}
          </div>

          <div className={styles.toolbarActions}>
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search group or project ID"
              aria-label="Search group or project ID"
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
            Loading published projects…
          </p>
        )}

        {status === "error" && (
          <p className={styles.message} role="alert">
            Project repository couldn’t be loaded. Try Refresh.
          </p>
        )}

        {status === "ready" && projects.length === 0 && (
          <div className={styles.empty}>
            <span aria-hidden="true">◇</span>
            <strong>No published projects yet</strong>
            <p>Approved and published project manuscripts will appear here.</p>
          </div>
        )}

        {status === "ready" && projects.length > 0 && filtered.length === 0 && (
          <p className={styles.message}>
            No project matches that group or project ID.
          </p>
        )}

        {status === "ready" && filtered.length > 0 && (
          <div className={styles.list}>
            {filtered.map((project) => {
              const fileUrl =
                typeof baseUrl === "string"
                  ? safeFileUrl(project.manuscript_url, baseUrl)
                  : null;

              return (
                <article className={styles.card} key={project.id}>
                  <span className={styles.fileIcon} aria-hidden="true">
                    ▤
                  </span>

                  <div className={styles.cardText}>
                    <h3>Group #{project.group_id}</h3>
                    <p>Project #{project.id} · Published</p>
                  </div>

                  {fileUrl ? (
                    <a
                      href={fileUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Open project ${project.id} from group ${project.group_id}`}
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
