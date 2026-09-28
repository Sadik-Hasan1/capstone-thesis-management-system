import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { getMyGroup } from "./lib/groups";
import styles from "./StudentEvidence.module.css";

type Task = {
  id: number;
  title: string;
  deadline: string;
};

type Submission = {
  id: number;
  status: string;
  notes: string | null;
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
    typeof task.deadline === "string"
  );
}

function isSubmission(value: unknown): value is Submission {
  if (typeof value !== "object" || value === null) return false;
  const submission = value as Record<string, unknown>;

  return (
    typeof submission.id === "number" &&
    typeof submission.status === "string" &&
    (submission.notes === null || typeof submission.notes === "string")
  );
}

function readableStatus(value: string) {
  return value
    .replaceAll("_", " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export default function StudentEvidence({ accessToken }: Props) {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [tasksStatus, setTasksStatus] = useState<"loading" | "ready" | "error">(
    "loading",
  );
  const [selectedTaskId, setSelectedTaskId] = useState<number | null>(null);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [historyStatus, setHistoryStatus] = useState<
    "loading" | "ready" | "error"
  >("loading");
  const [historyRefresh, setHistoryRefresh] = useState(0);
  const [file, setFile] = useState<File | null>(null);
  const [fileKey, setFileKey] = useState(0);
  const [githubUrl, setGithubUrl] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function loadTasks() {
      setTasksStatus("loading");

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
          setTasks(result);
          setSelectedTaskId(result[0]?.id ?? null);
          setTasksStatus("ready");
        }
      } catch {
        if (!controller.signal.aborted) setTasksStatus("error");
      }
    }

    void loadTasks();
    return () => controller.abort();
  }, [accessToken]);

  useEffect(() => {
    if (selectedTaskId === null) {
      setSubmissions([]);
      return;
    }

    const controller = new AbortController();

    async function loadSubmissions() {
      setHistoryStatus("loading");

      try {
        const baseUrl = import.meta.env.VITE_API_BASE_URL;

        if (typeof baseUrl !== "string" || !baseUrl.trim()) {
          throw new Error("API address is missing");
        }

        const response = await fetch(
          `${baseUrl.replace(/\/+$/, "")}/tasks/${selectedTaskId}/submissions`,
          {
            headers: {
              Accept: "application/json",
              Authorization: `Bearer ${accessToken}`,
            },
            cache: "no-store",
            signal: controller.signal,
          },
        );

        if (!response.ok) throw new Error("Could not load submissions");

        const result: unknown = await response.json();

        if (!Array.isArray(result) || !result.every(isSubmission)) {
          throw new Error("Unexpected submission response");
        }

        if (!controller.signal.aborted) {
          setSubmissions(result);
          setHistoryStatus("ready");
        }
      } catch {
        if (!controller.signal.aborted) setHistoryStatus("error");
      }
    }

    void loadSubmissions();
    return () => controller.abort();
  }, [accessToken, selectedTaskId, historyRefresh]);

  function chooseTask(taskId: number) {
    setSelectedTaskId(taskId);
    setFile(null);
    setFileKey((value) => value + 1);
    setGithubUrl("");
    setNotes("");
    setMessage("");
    setError("");
  }

  async function submitEvidence(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");

    if (selectedTaskId === null) {
      setError("Choose a task first.");
      return;
    }

    if (!file && !githubUrl.trim() && !notes.trim()) {
      setError("Add a file, GitHub URL, or notes.");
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

    setSubmitting(true);

    try {
      const response = await fetch(
        `${baseUrl.replace(/\/+$/, "")}/tasks/${selectedTaskId}/submit`,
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
          // Use the fallback message for a non-JSON error response.
        }

        throw new Error(detail || "Evidence could not be submitted.");
      }

      setFile(null);
      setFileKey((value) => value + 1);
      setGithubUrl("");
      setNotes("");
      setMessage("Evidence submitted successfully.");
      setHistoryRefresh((value) => value + 1);
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Evidence could not be submitted.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <div className={styles.heading}>
        <h1>Evidence Submission</h1>
        <p>Submit work for a specific task and follow its review.</p>
      </div>

      <div className={styles.grid}>
        <section
          className={styles.panel}
          data-dashboard-search="Evidence Submission"
        >
          <p className={styles.eyebrow}>YOUR WORK</p>
          <h2>Submit evidence</h2>

          {tasksStatus === "loading" && (
            <p className={styles.info} role="status">
              Loading tasks…
            </p>
          )}

          {tasksStatus === "error" && (
            <p className={styles.info} role="alert">
              Tasks couldn’t be loaded. Reopen this page to retry.
            </p>
          )}

          {tasksStatus === "ready" && tasks.length === 0 && (
            <div className={styles.empty}>
              <strong>No tasks assigned yet</strong>
              <p>Evidence can be submitted after a task is assigned.</p>
            </div>
          )}

          {tasksStatus === "ready" && tasks.length > 0 && (
            <form
              className={styles.form}
              onSubmit={(event) => void submitEvidence(event)}
            >
              <label htmlFor="evidence-task">Select task</label>
              <select
                id="evidence-task"
                value={selectedTaskId ?? ""}
                onChange={(event) => chooseTask(Number(event.target.value))}
                disabled={submitting}
              >
                {tasks.map((task) => (
                  <option value={task.id} key={task.id}>
                    {task.title}
                  </option>
                ))}
              </select>

              <label htmlFor="evidence-file">File (optional)</label>
              <input
                key={fileKey}
                id="evidence-file"
                type="file"
                onChange={(event) => setFile(event.target.files?.[0] ?? null)}
                disabled={submitting}
              />

              <label htmlFor="evidence-github">GitHub URL (optional)</label>
              <input
                id="evidence-github"
                type="url"
                value={githubUrl}
                onChange={(event) => setGithubUrl(event.target.value)}
                placeholder="https://github.com/..."
                disabled={submitting}
              />

              <label htmlFor="evidence-notes">Notes (optional)</label>
              <textarea
                id="evidence-notes"
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                placeholder="Briefly describe your work"
                rows={4}
                disabled={submitting}
              />

              {error && (
                <p className={styles.error} role="alert">
                  {error}
                </p>
              )}

              {message && (
                <p className={styles.success} role="status">
                  {message}
                </p>
              )}

              <button type="submit" disabled={submitting}>
                {submitting ? "Submitting…" : "Submit evidence"}
              </button>
            </form>
          )}
        </section>

        <section
          className={styles.panel}
          data-dashboard-search="Evidence Status"
        >
          <p className={styles.eyebrow}>SUPERVISOR REVIEW</p>
          <h2>Task submissions</h2>

          {selectedTaskId === null ? (
            <p className={styles.info}>Choose a task to see its submissions.</p>
          ) : historyStatus === "loading" ? (
            <p className={styles.info} role="status">
              Loading submissions…
            </p>
          ) : historyStatus === "error" ? (
            <p className={styles.info} role="alert">
              Review history isn’t available for this task.
            </p>
          ) : submissions.length === 0 ? (
            <div className={styles.empty}>
              <strong>No submissions found</strong>
              <p>Submitted evidence will appear here.</p>
            </div>
          ) : (
            <div className={styles.submissions}>
              {submissions.map((submission) => (
                <div className={styles.submission} key={submission.id}>
                  <span className={styles.badge}>
                    {readableStatus(submission.status)}
                  </span>
                  {submission.notes && <p>{submission.notes}</p>}
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </>
  );
}
