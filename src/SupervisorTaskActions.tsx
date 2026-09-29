import { useState } from "react";
import styles from "./SupervisorDashboard.module.css";
import { safeSupervisorFileUrl, supervisorRequest } from "./lib/supervisorApi";

type Task = {
  id: number; group_id: number; title: string; description: string;
  deadline: string; reference_file_url: string | null;
};
type Submission = {
  id: number; task_id: number; submitted_by: number;
  file_url: string | null; github_url: string | null;
  notes: string | null; status: string;
};

function localDateTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 16);
}

export default function SupervisorTaskActions({
  task, accessToken, onChanged,
}: { task: Task; accessToken: string; onChanged: () => void }) {
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [title, setTitle] = useState(task.title);
  const [description, setDescription] = useState(task.description);
  const [deadline, setDeadline] = useState(localDateTime(task.deadline));
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function loadSubmissions() {
    setLoading(true); setError("");
    try {
      const data = await supervisorRequest<Submission[]>(
        `/tasks/${task.id}/submissions`, accessToken,
      );
      if (!Array.isArray(data)) throw new Error("Unexpected submission list.");
      setSubmissions(data);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not load submissions.");
    } finally { setLoading(false); }
  }

  async function review(id: number, approve: boolean) {
    if (!window.confirm(`${approve ? "Verify" : "Reject"} submission #${id}?`)) return;
    setBusy(true); setError(""); setMessage("");
    try {
      await supervisorRequest<unknown>(`/submissions/${id}/review`, accessToken, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ approve }),
      });
      setMessage(`Submission #${id} ${approve ? "verified" : "rejected"}.`);
      await loadSubmissions();
      onChanged();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not review submission.");
    } finally { setBusy(false); }
  }

  async function saveTask() {
    if (!title.trim() || !description.trim() || !deadline) {
      setError("Title, description, and deadline are required."); return;
    }
    const date = new Date(deadline);
    if (Number.isNaN(date.getTime())) { setError("Choose a valid deadline."); return; }
    setBusy(true); setError(""); setMessage("");
    try {
      const body = new URLSearchParams({
        title: title.trim(), description: description.trim(), deadline: date.toISOString(),
      });
      await supervisorRequest<Task>(`/tasks/${task.id}`, accessToken, {
        method: "PATCH",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body,
      });
      setEditing(false); setMessage("Task updated."); onChanged();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not update task.");
    } finally { setBusy(false); }
  }

  async function removeTask() {
    if (!window.confirm(`Delete task "${task.title}"? This cannot be undone.`)) return;
    setBusy(true); setError("");
    try {
      await supervisorRequest<unknown>(`/tasks/${task.id}`, accessToken, { method: "DELETE" });
      onChanged();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not delete task.");
    } finally { setBusy(false); }
  }

  return (
    <div className={styles.reviewForm}>
      <div className={styles.reviewActions}>
        <button type="button" className={styles.secondaryButton}
          onClick={() => { setOpen((value) => !value); if (!open) void loadSubmissions(); }}>
          {open ? "Hide submissions" : "Review submissions"}</button>
        <button type="button" className={styles.secondaryButton}
          disabled={busy} onClick={() => setEditing((value) => !value)}>Edit task</button>
        <button type="button" className={styles.secondaryButton}
          disabled={busy} onClick={() => void removeTask()}>Delete task</button>
      </div>
      {error && <p className={styles.reviewError} role="alert">{error}</p>}
      {message && <p className={styles.reviewSuccess} role="status">{message}</p>}
      {editing && (
        <div className={styles.reviewForm}>
          <div className={styles.reviewField}><label htmlFor={`edit-title-${task.id}`}>Title</label>
            <input id={`edit-title-${task.id}`} value={title} disabled={busy}
              onChange={(event) => setTitle(event.target.value)} /></div>
          <div className={styles.reviewField}><label htmlFor={`edit-desc-${task.id}`}>Description</label>
            <textarea id={`edit-desc-${task.id}`} value={description} disabled={busy}
              onChange={(event) => setDescription(event.target.value)} /></div>
          <div className={styles.reviewField}><label htmlFor={`edit-date-${task.id}`}>Deadline</label>
            <input id={`edit-date-${task.id}`} type="datetime-local" value={deadline} disabled={busy}
              onChange={(event) => setDeadline(event.target.value)} /></div>
          <button type="button" className={styles.primaryButton} disabled={busy}
            onClick={() => void saveTask()}>{busy ? "Saving…" : "Save task"}</button>
        </div>
      )}
      {open && (
        <div className={styles.reviewForm}>
          {loading ? <p>Loading submissions…</p> :
            submissions.length === 0 ? <p>No submissions yet.</p> :
            submissions.map((submission) => (
              <div key={submission.id} className={styles.groupCard}>
                <strong>Submission #{submission.id} · Student #{submission.submitted_by}</strong>
                <p>Status: {submission.status}</p>
                {submission.notes && <p>{submission.notes}</p>}
                {safeSupervisorFileUrl(submission.file_url) && (
                  <a href={safeSupervisorFileUrl(submission.file_url) ?? undefined}
                    target="_blank" rel="noopener noreferrer">Open evidence file</a>
                )}
                {safeSupervisorFileUrl(submission.github_url) && (
                  <a href={safeSupervisorFileUrl(submission.github_url) ?? undefined}
                    target="_blank" rel="noopener noreferrer">Open GitHub link</a>
                )}
                {submission.status !== "verified" && (
                  <div className={styles.reviewActions}>
                    <button type="button" className={styles.primaryButton} disabled={busy}
                      onClick={() => void review(submission.id, true)}>Verify</button>
                    <button type="button" className={styles.secondaryButton} disabled={busy}
                      onClick={() => void review(submission.id, false)}>Reject</button>
                  </div>
                )}
              </div>
            ))}
        </div>
      )}
    </div>
  );
}
