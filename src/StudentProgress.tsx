import { useEffect, useState } from "react";
import { getMyGroup } from "./lib/groups";
import styles from "./StudentProgress.module.css";

type ProgressData = {
  total_tasks: number;
  verified_tasks: number;
  progress_percent: number;
};

type StudentProgressProps = {
  accessToken: string;
};

function isProgressData(value: unknown): value is ProgressData {
  if (typeof value !== "object" || value === null) return false;

  const data = value as Record<string, unknown>;

  return (
    typeof data.total_tasks === "number" &&
    typeof data.verified_tasks === "number" &&
    typeof data.progress_percent === "number" &&
    Number.isFinite(data.total_tasks) &&
    Number.isFinite(data.verified_tasks) &&
    Number.isFinite(data.progress_percent)
  );
}

function getErrorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : "Could not load your progress. Please try again.";
}

export default function StudentProgress({ accessToken }: StudentProgressProps) {
  const [progress, setProgress] = useState<ProgressData | null>(null);
  const [groupName, setGroupName] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    async function loadProgress() {
      setLoading(true);
      setError("");

      try {
        const group = await getMyGroup(accessToken, controller.signal);

        const apiBase: unknown = import.meta.env.VITE_API_BASE_URL;

        if (typeof apiBase !== "string" || !apiBase.trim()) {
          throw new Error("API address is missing. Check VITE_API_BASE_URL.");
        }

        const response = await fetch(
          `${apiBase.replace(/\/+$/, "")}/groups/${group.id}/progress`,
          {
            headers: {
              Accept: "application/json",
              Authorization: `Bearer ${accessToken}`,
            },
            signal: controller.signal,
          },
        );

        const data: unknown = await response.json().catch(() => null);

        if (!response.ok) {
          const detail =
            data &&
            typeof data === "object" &&
            "detail" in data &&
            typeof data.detail === "string"
              ? data.detail
              : `Could not load progress (${response.status}).`;

          throw new Error(detail);
        }

        if (!isProgressData(data)) {
          throw new Error("The server returned unexpected progress data.");
        }

        if (active) {
          setGroupName(group.name || `Group #${group.id}`);
          setProgress(data);
        }
      } catch (requestError) {
        if (active && !controller.signal.aborted) {
          setProgress(null);
          setError(getErrorMessage(requestError));
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadProgress();

    return () => {
      active = false;
      controller.abort();
    };
  }, [accessToken, retryKey]);

  const percentage = progress
    ? Math.round(Math.min(100, Math.max(0, progress.progress_percent)))
    : 0;

  const remaining = progress
    ? Math.max(0, progress.total_tasks - progress.verified_tasks)
    : 0;

  return (
    <section
      className={styles.page}
      data-dashboard-search="Project Progress Overall Progress"
      tabIndex={-1}
      aria-labelledby="project-progress-title"
    >
      <div className={styles.heading}>
        <div>
          <p className={styles.eyebrow}>YOUR PROJECT</p>
          <h1 id="project-progress-title">Project Progress</h1>
          <p>Track the tasks verified for your capstone or thesis group.</p>
        </div>

        {!loading && (
          <button
            type="button"
            className={styles.refreshButton}
            onClick={() => setRetryKey((previous) => previous + 1)}
          >
            Refresh progress
          </button>
        )}
      </div>

      {loading ? (
        <div className={styles.stateCard} role="status">
          Loading your progress…
        </div>
      ) : error ? (
        <div className={styles.stateCard} role="alert">
          <strong>Could not load progress</strong>
          <p>{error}</p>
          <button
            type="button"
            className={styles.retryButton}
            onClick={() => setRetryKey((previous) => previous + 1)}
          >
            Try again
          </button>
        </div>
      ) : progress ? (
        <div className={styles.widget}>
          <div className={styles.widgetTop}>
            <div>
              <p className={styles.eyebrow}>LIVE PROGRESS</p>
              <h2>{groupName}</h2>
              <p>Based on tasks verified by your supervisor.</p>
            </div>

            <span className={styles.liveBadge}>
              <span aria-hidden="true" />
              Up to date
            </span>
          </div>

          <div className={styles.mainGrid}>
            <div className={styles.ringArea}>
              <div
                className={styles.ring}
                role="progressbar"
                aria-label="Project progress"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={percentage}
                style={{
                  background: `conic-gradient(
                    from 220deg,
                    #60a5fa 0%,
                    #8b5cf6 ${percentage}%,
                    rgba(148, 163, 184, 0.2) ${percentage}% 100%
                  )`,
                }}
              >
                <div className={styles.ringCenter}>
                  <strong>
                    {progress.total_tasks === 0 ? "—" : `${percentage}%`}
                  </strong>
                  <span>
                    {progress.total_tasks === 0 ? "No tasks yet" : "Complete"}
                  </span>
                </div>
              </div>
            </div>

            <div className={styles.summary}>
              <span className={styles.summaryLabel}>TASK COMPLETION</span>
              <strong className={styles.summaryTitle}>
                {progress.total_tasks === 0
                  ? "Waiting for assigned tasks"
                  : `${progress.verified_tasks} of ${progress.total_tasks} tasks verified`}
              </strong>

              <p className={styles.summaryDescription}>
                {progress.total_tasks === 0
                  ? "Your progress will appear when tasks are assigned."
                  : "Progress updates as your supervisor verifies submitted work."}
              </p>

              <div
                className={styles.track}
                role="progressbar"
                aria-label="Verified task progress"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={percentage}
              >
                <span style={{ width: `${percentage}%` }} />
              </div>

              <div className={styles.trackLabels}>
                <span>Start</span>
                <span>
                  {progress.total_tasks === 0 ? "—" : `${percentage}%`}
                </span>
              </div>
            </div>
          </div>

          <div className={styles.metrics}>
            <div className={styles.metric}>
              <span>Total tasks</span>
              <strong>{progress.total_tasks}</strong>
            </div>

            <div className={styles.metric}>
              <span>Verified</span>
              <strong>{progress.verified_tasks}</strong>
            </div>

            <div className={styles.metric}>
              <span>Remaining</span>
              <strong>{remaining}</strong>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}
