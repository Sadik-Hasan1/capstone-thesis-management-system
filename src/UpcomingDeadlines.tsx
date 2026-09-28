import { useEffect, useState } from "react";
import { getMyGroup } from "./lib/groups";
import dashboardStyles from "./StudentDashboard.module.css";
import styles from "./UpcomingDeadlines.module.css";

type Task = {
  id: number;
  title: string;
  deadline: string;
};

type Props = {
  accessToken: string;
};

function isTask(value: unknown): value is Task {
  if (typeof value !== "object" || value === null) return false;

  const task = value as Record<string, unknown>;

  return (
    typeof task.id === "number" &&
    typeof task.title === "string" &&
    typeof task.deadline === "string" &&
    !Number.isNaN(new Date(task.deadline).getTime())
  );
}

export default function UpcomingDeadlines({ accessToken }: Props) {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "error">(
    "loading",
  );
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function loadTasks() {
      setStatus("loading");

      try {
        const group = await getMyGroup(accessToken, controller.signal);
        const baseUrl = import.meta.env.VITE_API_BASE_URL;

        if (typeof baseUrl !== "string" || !baseUrl.trim()) {
          throw new Error("API address is missing");
        }

        const response = await fetch(
          `${baseUrl.replace(/\/+$/, "")}/groups/${group.id}/tasks`,
          {
            headers: {
              Accept: "application/json",
              Authorization: `Bearer ${accessToken}`,
            },
            cache: "no-store",
            signal: controller.signal,
          },
        );

        if (!response.ok) throw new Error("Could not load tasks");

        const result: unknown = await response.json();

        if (!Array.isArray(result) || !result.every(isTask)) {
          throw new Error("Unexpected task response");
        }

        const now = Date.now();
        const upcoming = result
          .filter((task) => new Date(task.deadline).getTime() >= now)
          .sort(
            (a, b) =>
              new Date(a.deadline).getTime() - new Date(b.deadline).getTime(),
          )
          .slice(0, 3);

        if (!controller.signal.aborted) {
          setTasks(upcoming);
          setStatus("ready");
        }
      } catch {
        if (!controller.signal.aborted) setStatus("error");
      }
    }

    void loadTasks();

    return () => controller.abort();
  }, [accessToken, attempt]);

  return (
    <section
      className={`${dashboardStyles.panel} ${styles.panel}`}
      data-dashboard-search="Upcoming Deadlines"
      tabIndex={-1}
    >
      <div className={styles.header}>
        <div>
          <h2 className={dashboardStyles.panelTitle}>Upcoming Deadlines</h2>
          <p className={styles.caption}>Your next group task deadlines</p>
        </div>
        <span className={styles.headerIcon} aria-hidden="true">
          ↗
        </span>
      </div>

      {status === "loading" && (
        <p className={styles.message} role="status">
          Loading deadlines…
        </p>
      )}

      {status === "error" && (
        <div className={styles.empty}>
          <p>Couldn’t load deadlines.</p>
          <button
            type="button"
            onClick={() => setAttempt((value) => value + 1)}
          >
            Try again
          </button>
        </div>
      )}

      {status === "ready" && tasks.length === 0 && (
        <div className={styles.empty}>
          <span className={styles.emptyIcon} aria-hidden="true">
            ✓
          </span>
          <strong>No upcoming task deadlines</strong>
          <p>New group tasks will appear here when assigned.</p>
        </div>
      )}

      {status === "ready" && tasks.length > 0 && (
        <ul className={styles.list}>
          {tasks.map((task) => (
            <li className={styles.item} key={task.id}>
              <span className={styles.dot} aria-hidden="true" />
              <span className={styles.taskTitle}>{task.title}</span>
              <time className={styles.date} dateTime={task.deadline}>
                {new Intl.DateTimeFormat(undefined, {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                }).format(new Date(task.deadline))}
              </time>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
