import { useEffect, useState } from "react";
import { getMyGroup } from "./lib/groups";
import dashboardStyles from "./StudentDashboard.module.css";
import styles from "./DashboardProgressCard.module.css";

type Progress = {
  total_tasks: number;
  verified_tasks: number;
  progress_percent: number;
};

type Props = {
  accessToken: string;
  onViewProgress: () => void;
};

function isProgress(value: unknown): value is Progress {
  if (typeof value !== "object" || value === null) return false;

  const data = value as Record<string, unknown>;

  return (
    typeof data.total_tasks === "number" &&
    Number.isSafeInteger(data.total_tasks) &&
    data.total_tasks >= 0 &&
    typeof data.verified_tasks === "number" &&
    Number.isSafeInteger(data.verified_tasks) &&
    data.verified_tasks >= 0 &&
    data.verified_tasks <= data.total_tasks &&
    typeof data.progress_percent === "number" &&
    Number.isFinite(data.progress_percent) &&
    data.progress_percent >= 0 &&
    data.progress_percent <= 100
  );
}

export default function DashboardProgressCard({
  accessToken,
  onViewProgress,
}: Props) {
  const [progress, setProgress] = useState<Progress | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">(
    "loading",
  );
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function loadProgress() {
      setStatus("loading");
      setProgress(null);

      try {
        const group = await getMyGroup(accessToken, controller.signal);
        const baseUrl = import.meta.env.VITE_API_BASE_URL;

        if (typeof baseUrl !== "string" || !baseUrl.trim()) {
          throw new Error("API address is missing");
        }

        const response = await fetch(
          `${baseUrl.replace(/\/+$/, "")}/groups/${group.id}/progress`,
          {
            headers: {
              Accept: "application/json",
              Authorization: `Bearer ${accessToken}`,
            },
            cache: "no-store",
            signal: controller.signal,
          },
        );

        if (!response.ok) throw new Error("Could not load progress");

        const result: unknown = await response.json();

        if (!isProgress(result)) {
          throw new Error("Unexpected progress response");
        }

        if (!controller.signal.aborted) {
          setProgress(result);
          setStatus("ready");
        }
      } catch {
        if (!controller.signal.aborted) setStatus("error");
      }
    }

    void loadProgress();

    return () => controller.abort();
  }, [accessToken, attempt]);

  const hasTasks =
    status === "ready" && progress !== null && progress.total_tasks > 0;
  const percent = hasTasks ? Math.round(progress.progress_percent) : 0;

  return (
    <section
      className={`${dashboardStyles.statCard} ${styles.card}`}
      data-dashboard-search="Overall Progress"
      tabIndex={-1}
    >
      <div className={dashboardStyles.statHeader}>
        <h2 className={dashboardStyles.statLabel}>Overall Progress</h2>

        <svg
          className={styles.headerIcon}
          width="22"
          height="22"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M4 19V13m5 6V9m5 10v-5m5 5V5" />
          <path d="m4 10 5-4 5 3 5-5" />
        </svg>
      </div>

      <div className={styles.body}>
        <div>
          <p className={styles.value}>
            {status === "loading" ? "…" : hasTasks ? `${percent}%` : "—"}
          </p>

          <p className={styles.description} role={status === "error" ? "alert" : undefined}>
            {status === "loading"
              ? "Loading progress…"
              : status === "error"
                ? "Progress unavailable"
                : hasTasks
                  ? `${progress.verified_tasks} of ${progress.total_tasks} tasks verified`
                  : "No tasks yet"}
          </p>
        </div>

        <div
          className={styles.ring}
          style={{
            background: `conic-gradient(#8b5cf6 ${percent}%, rgba(139, 92, 246, 0.16) 0)`,
          }}
          role="img"
          aria-label={
            hasTasks ? `${percent}% project progress` : "No progress data yet"
          }
        >
          <span className={styles.ringCenter}>
            {hasTasks ? `${percent}%` : "—"}
          </span>
        </div>
      </div>

      {status === "error" ? (
        <button type="button" className={styles.link} onClick={() => setAttempt(value => value + 1)}>
          Try again <span aria-hidden="true">↻</span>
        </button>
      ) : (
        <button type="button" className={styles.link} onClick={onViewProgress}>
          View progress <span aria-hidden="true">→</span>
        </button>
      )}
    </section>
  );
}
