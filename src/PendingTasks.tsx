import { useEffect, useState } from "react";
import { getMyGroup } from "./lib/groups";
import dashboardStyles from "./StudentDashboard.module.css";
import styles from "./PendingTasks.module.css";

type Task = {
  id: number;
  title: string;
  deadline: string;
};

type Submission = {
  id: number;
  status: string;
};

type PendingTask = Task & {
  review: string;
};

type Props = {
  accessToken: string;
};

function isTask(value: unknown): value is Task {
  if (typeof value !== "object" || value === null) return false;
  const task = value as Record<string, unknown>;

  return (
    typeof task.id === "number" &&
    Number.isSafeInteger(task.id) &&
    typeof task.title === "string" &&
    typeof task.deadline === "string" &&
    !Number.isNaN(new Date(task.deadline).getTime())
  );
}

function isSubmission(value: unknown): value is Submission {
  if (typeof value !== "object" || value === null) return false;
  const submission = value as Record<string, unknown>;

  return (
    typeof submission.id === "number" && typeof submission.status === "string"
  );
}

export default function PendingTasks({ accessToken }: Props) {
  const [tasks, setTasks] = useState<PendingTask[]>([]);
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

        const base = baseUrl.replace(/\/+$/, "");
        const taskResponse = await fetch(`${base}/groups/${group.id}/tasks`, {
          headers: {
            Accept: "application/json",
            Authorization: `Bearer ${accessToken}`,
          },
          cache: "no-store",
          signal: controller.signal,
        });

        if (!taskResponse.ok) throw new Error("Could not load tasks");

        const taskData: unknown = await taskResponse.json();

        if (!Array.isArray(taskData) || !taskData.every(isTask)) {
          throw new Error("Unexpected task response");
        }

        const checked = await Promise.all(
          taskData.map(async (task): Promise<PendingTask | null> => {
            const response = await fetch(
              `${base}/tasks/${task.id}/submissions`,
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
              throw new Error("Could not check task submissions");
            }

            const result: unknown = await response.json();

            if (!Array.isArray(result) || !result.every(isSubmission)) {
              throw new Error("Unexpected submission response");
            }

            const submissions: Submission[] = result;

            if (
              submissions.some(
                (item) => item.status.toLowerCase() === "verified",
              )
            ) {
              return null;
            }

            const review = submissions.some(
              (item) => item.status.toLowerCase() === "pending",
            )
              ? "Awaiting review"
              : submissions.some(
                    (item) => item.status.toLowerCase() === "rejected",
                  )
                ? "Changes requested"
                : submissions.length > 0
                  ? "Not verified"
                  : "Not submitted";

            return { ...task, review };
          }),
        );

        const pending = checked
          .filter((task): task is PendingTask => task !== null)
          .sort(
            (a, b) =>
              new Date(a.deadline).getTime() - new Date(b.deadline).getTime(),
          );

        if (!controller.signal.aborted) {
          setTasks(pending);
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
      data-dashboard-search="Pending Tasks"
      tabIndex={-1}
    >
      <div className={styles.header}>
        <div>
          <h2 className={dashboardStyles.panelTitle}>Pending Tasks</h2>
          <p className={styles.caption}>Tasks awaiting verification</p>
        </div>
        <span className={styles.headerIcon} aria-hidden="true">
          ✓
        </span>
      </div>

      {status === "loading" && (
        <p className={styles.message} role="status">
          Loading tasks…
        </p>
      )}

      {status === "error" && (
        <div className={styles.empty}>
          <strong>Tasks couldn’t be checked</strong>
          <p>Try again in a moment.</p>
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
          <strong>No pending tasks</strong>
          <p>Assigned tasks awaiting verification will appear here.</p>
        </div>
      )}

      {status === "ready" && tasks.length > 0 && (
        <>
          <ul className={styles.list}>
            {tasks.slice(0, 4).map((task) => (
              <li className={styles.item} key={task.id}>
                <span className={styles.dot} aria-hidden="true" />
                <div className={styles.taskInfo}>
                  <strong>{task.title}</strong>
                  <small>
                    Due{" "}
                    {new Intl.DateTimeFormat(undefined, {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    }).format(new Date(task.deadline))}
                  </small>
                </div>
                <span className={styles.review}>{task.review}</span>
              </li>
            ))}
          </ul>

          {tasks.length > 4 && (
            <p className={styles.more}>{tasks.length - 4} more pending tasks</p>
          )}
        </>
      )}
    </section>
  );
}
