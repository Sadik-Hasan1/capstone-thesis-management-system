import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { getMyGroup } from "./lib/groups";
import styles from "./StudentTasks.module.css";

type Task = {
  id: number;
  title: string;
  description: string;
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
    Number.isSafeInteger(task.id) &&
    typeof task.title === "string" &&
    typeof task.description === "string" &&
    typeof task.deadline === "string" &&
    !Number.isNaN(new Date(task.deadline).getTime())
  );
}

export default function StudentTasks({ accessToken }: Props) {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "error">(
    "loading",
  );
  const [attempt, setAttempt] = useState(0);
  const [expandedTaskId, setExpandedTaskId] = useState<number | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [githubUrl, setGithubUrl] = useState("");
  const [notes, setNotes] = useState("");
  const [busyTaskId, setBusyTaskId] = useState<number | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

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

        if (!controller.signal.aborted) {
          setTasks(
            [...result].sort(
              (a, b) =>
                new Date(a.deadline).getTime() - new Date(b.deadline).getTime(),
            ),
          );
          setStatus("ready");
        }
      } catch {
        if (!controller.signal.aborted) setStatus("error");
      }
    }

    void loadTasks();
    return () => controller.abort();
  }, [accessToken, attempt]);

  function openTask(taskId: number) {
    setExpandedTaskId((current) => (current === taskId ? null : taskId));
    setFile(null);
    setGithubUrl("");
    setNotes("");
    setError("");
    setMessage("");
  }

  async function submitEvidence(
    event: FormEvent<HTMLFormElement>,
    taskId: number,
  ) {
    event.preventDefault();
    setError("");
    setMessage("");

    if (!file && !githubUrl.trim() && !notes.trim()) {
      setError("Add a file, GitHub URL, or notes before submitting.");
      return;
    }

    const baseUrl = import.meta.env.VITE_API_BASE_URL;

    if (typeof baseUrl !== "string" || !baseUrl.trim()) {
      setError("API address is missing.");
      return;
    }

    const body = new FormData();
    if (file) body.append("file", file);
    if (githubUrl.trim()) body.append("github_url", githubUrl.trim());
    if (notes.trim()) body.append("notes", notes.trim());

    setBusyTaskId(taskId);

    try {
      const response = await fetch(
        `${baseUrl.replace(/\/+$/, "")}/tasks/${taskId}/submit`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
          body,
        },
      );

      if (!response.ok) {
        let detail = "";

        try {
          const result: unknown = await response.json();
          if (
            typeof result === "object" &&
            result !== null &&
            "detail" in result &&
            typeof result.detail === "string"
          ) {
            detail = result.detail;
          }
        } catch {
          // The server may return an empty or non-JSON error response.
        }

        throw new Error(detail || "Evidence could not be submitted.");
      }

      setExpandedTaskId(null);
      setFile(null);
      setGithubUrl("");
      setNotes("");
      setMessage("Evidence submitted successfully.");
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Evidence could not be submitted.",
      );
    } finally {
      setBusyTaskId(null);
    }
  }

  return (
    <section className={styles.panel} data-dashboard-search="Assigned Tasks">
      <div className={styles.header}>
        <div>
          <p className={styles.eyebrow}>YOUR PROJECT</p>
          <h2>Assigned Tasks</h2>
          <p>Review deadlines and submit work for supervisor review.</p>
        </div>

        <button
          type="button"
          className={styles.refreshButton}
          onClick={() => setAttempt((value) => value + 1)}
          disabled={status === "loading"}
        >
          Refresh
        </button>
      </div>

      {message && (
        <p className={styles.success} role="status">
          {message}
        </p>
      )}

      {status === "loading" && (
        <p className={styles.info} role="status">
          Loading tasks…
        </p>
      )}

      {status === "error" && (
        <p className={styles.info} role="alert">
          Tasks couldn’t be loaded. Try Refresh.
        </p>
      )}

      {status === "ready" && tasks.length === 0 && (
        <div className={styles.empty}>
          <span aria-hidden="true">✓</span>
          <strong>No tasks assigned yet</strong>
          <p>Your supervisor’s tasks will appear here when assigned.</p>
        </div>
      )}

      {status === "ready" && tasks.length > 0 && (
        <div className={styles.list}>
          {tasks.map((task) => (
            <article className={styles.task} key={task.id}>
              <div className={styles.taskTop}>
                <div className={styles.taskInfo}>
                  <h3>{task.title}</h3>
                  <p>{task.description}</p>
                </div>

                <span className={styles.deadline}>
                  Due{" "}
                  {new Intl.DateTimeFormat(undefined, {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  }).format(new Date(task.deadline))}
                </span>
              </div>

              <button
                type="button"
                className={styles.actionButton}
                onClick={() => openTask(task.id)}
                disabled={busyTaskId !== null}
                aria-expanded={expandedTaskId === task.id}
              >
                {expandedTaskId === task.id ? "Close form" : "Submit evidence"}
              </button>

              {expandedTaskId === task.id && (
                <form
                  className={styles.form}
                  onSubmit={(event) => void submitEvidence(event, task.id)}
                >
                  <label htmlFor={`task-file-${task.id}`}>
                    File (optional)
                  </label>
                  <input
                    id={`task-file-${task.id}`}
                    type="file"
                    onChange={(event) =>
                      setFile(event.target.files?.[0] ?? null)
                    }
                    disabled={busyTaskId !== null}
                  />

                  <label htmlFor={`task-github-${task.id}`}>
                    GitHub URL (optional)
                  </label>
                  <input
                    id={`task-github-${task.id}`}
                    type="url"
                    value={githubUrl}
                    onChange={(event) => setGithubUrl(event.target.value)}
                    placeholder="https://github.com/..."
                    disabled={busyTaskId !== null}
                  />

                  <label htmlFor={`task-notes-${task.id}`}>
                    Notes (optional)
                  </label>
                  <textarea
                    id={`task-notes-${task.id}`}
                    value={notes}
                    onChange={(event) => setNotes(event.target.value)}
                    placeholder="Briefly describe your work"
                    rows={3}
                    disabled={busyTaskId !== null}
                  />

                  {error && (
                    <p className={styles.error} role="alert">
                      {error}
                    </p>
                  )}

                  <button
                    type="submit"
                    className={styles.submitButton}
                    disabled={busyTaskId !== null}
                  >
                    {busyTaskId === task.id ? "Submitting…" : "Send evidence"}
                  </button>
                </form>
              )}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
