import { useState } from "react";
import type { FormEvent } from "react";
import styles from "./SupervisorDashboard.module.css";

type Task = {
  id: number;
  groupId: number;
  title: string;
  description: string;
  deadline: string;
  referenceName: string;
  submissionCount: number;
};

type TaskForm = {
  groupId: string;
  title: string;
  description: string;
  deadline: string;
};

const sampleGroups = [
  { id: 9, name: "ProjectSphere", approved: false },
  { id: 12, name: "DataVision", approved: true },
];

function emptyForm(): TaskForm {
  return {
    groupId: "",
    title: "",
    description: "",
    deadline: "",
  };
}

export default function SupervisorTasks() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [form, setForm] = useState<TaskForm>(emptyForm);
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [referenceFile, setReferenceFile] = useState<File | null>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [submissionTaskId, setSubmissionTaskId] = useState<number | null>(null);
  const [filter, setFilter] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const visibleTasks = tasks.filter(
    (task) => !filter || task.groupId === Number(filter),
  );

  const submissionTask = tasks.find((task) => task.id === submissionTaskId);

  function closeForm() {
    setFormOpen(false);
    setEditingId(null);
    setReferenceFile(null);
    setError("");
  }

  function startCreate() {
    setForm(emptyForm());
    setEditingId(null);
    setReferenceFile(null);
    setError("");
    setMessage("");
    setFormOpen(true);
  }

  function startEdit(task: Task) {
    setForm({
      groupId: String(task.groupId),
      title: task.title,
      description: task.description,
      deadline: task.deadline,
    });
    setEditingId(task.id);
    setReferenceFile(null);
    setError("");
    setMessage("");
    setFormOpen(true);
  }

  function saveTask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    const group = sampleGroups.find((item) => item.id === Number(form.groupId));

    if (!group?.approved) {
      setError("Select a group with an approved proposal.");
      return;
    }

    if (!form.title.trim() || !form.description.trim()) {
      setError("Enter a task title and description.");
      return;
    }

    const deadlineTime = new Date(form.deadline).getTime();
    const existing = tasks.find((task) => task.id === editingId);
    const deadlineChanged = !existing || existing.deadline !== form.deadline;

    if (
      !Number.isFinite(deadlineTime) ||
      (deadlineChanged && deadlineTime <= Date.now())
    ) {
      setError("Choose a future deadline.");
      return;
    }

    if (editingId !== null) {
      setTasks((previous) =>
        previous.map((task) =>
          task.id === editingId
            ? {
                ...task,
                title: form.title.trim(),
                description: form.description.trim(),
                deadline: form.deadline,
              }
            : task,
        ),
      );
      setMessage("Task updated in this preview.");
    } else {
      setTasks((previous) => [
        ...previous,
        {
          id: Math.max(0, ...previous.map((task) => task.id)) + 1,
          groupId: group.id,
          title: form.title.trim(),
          description: form.description.trim(),
          deadline: form.deadline,
          referenceName: referenceFile?.name ?? "",
          submissionCount: 0,
        },
      ]);
      setMessage("Task created in this preview. No notification was sent.");
    }

    closeForm();
  }

  function deleteTask(id: number) {
    const task = tasks.find((item) => item.id === id);

    if (!task || task.submissionCount > 0) return;

    setTasks((previous) => previous.filter((item) => item.id !== id));
    setDeleteId(null);

    if (submissionTaskId === id) setSubmissionTaskId(null);

    setMessage("Task removed from this preview.");
  }

  return (
    <div className={styles.supervisorContent}>
      <div className={styles.heading}>
        <div>
          <p className={styles.eyebrow}>SUPERVISOR PORTAL</p>
          <h1>Task Management</h1>
          <p>Assign work, set deadlines, and review group submissions.</p>
        </div>

        <button
          type="button"
          className={styles.primaryButton}
          onClick={startCreate}
        >
          + Create task
        </button>
      </div>

      <p className={styles.previewNotice}>
        UI preview with sample groups. Tasks reset when you leave this page or
        reload. Files are not uploaded.
      </p>

      {message && (
        <p className={styles.reviewSuccess} role="status">
          {message}
        </p>
      )}

      {formOpen && (
        <section
          className={styles.panel}
          style={{ marginBlock: 24 }}
          aria-labelledby="task-form-heading"
        >
          <div className={styles.panelHeader}>
            <div>
              <p className={styles.eyebrow}>TASK DETAILS</p>
              <h2 id="task-form-heading">
                {editingId !== null ? "Edit task" : "Create a task"}
              </h2>
            </div>

            <button
              type="button"
              className={styles.secondaryButton}
              onClick={closeForm}
            >
              Cancel
            </button>
          </div>

          <form className={styles.reviewForm} onSubmit={saveTask}>
            <div className={styles.reviewLayout}>
              <div className={styles.reviewField}>
                <label htmlFor="task-group">Assign to group</label>
                <select
                  id="task-group"
                  value={form.groupId}
                  disabled={editingId !== null}
                  onChange={(event) =>
                    setForm({ ...form, groupId: event.target.value })
                  }
                  required
                >
                  <option value="">Select a group</option>
                  {sampleGroups.map((group) => (
                    <option
                      key={group.id}
                      value={group.id}
                      disabled={!group.approved}
                    >
                      {group.name}
                      {group.approved
                        ? " — Approved proposal"
                        : " — Proposal approval required"}
                    </option>
                  ))}
                </select>
                <small>Tasks require an approved proposal.</small>
              </div>

              <div className={styles.reviewField}>
                <label htmlFor="task-deadline">Deadline</label>
                <input
                  id="task-deadline"
                  type="datetime-local"
                  value={form.deadline}
                  onChange={(event) =>
                    setForm({ ...form, deadline: event.target.value })
                  }
                  required
                />
                <small>Uses your device’s local time.</small>
              </div>
            </div>

            <div className={styles.reviewField}>
              <label htmlFor="task-title">Task title</label>
              <input
                id="task-title"
                type="text"
                value={form.title}
                onChange={(event) =>
                  setForm({ ...form, title: event.target.value })
                }
                placeholder="For example, Prepare the literature review"
                required
              />
            </div>

            <div className={styles.reviewField}>
              <label htmlFor="task-description">Instructions</label>
              <textarea
                id="task-description"
                rows={5}
                value={form.description}
                onChange={(event) =>
                  setForm({ ...form, description: event.target.value })
                }
                placeholder="Describe the expected work and deliverables."
                required
              />
            </div>

            {editingId === null && (
              <div className={styles.reviewField}>
                <label htmlFor="task-reference">
                  Reference file · Optional
                </label>
                <input
                  id="task-reference"
                  type="file"
                  onChange={(event) =>
                    setReferenceFile(event.target.files?.[0] ?? null)
                  }
                />
                <small>Preview records the filename only.</small>
              </div>
            )}

            {error && (
              <p className={styles.reviewError} role="alert">
                {error}
              </p>
            )}

            <div className={styles.reviewActions}>
              <button
                type="button"
                className={styles.secondaryButton}
                onClick={closeForm}
              >
                Cancel
              </button>
              <button type="submit" className={styles.primaryButton}>
                {editingId !== null
                  ? "Save preview changes"
                  : "Create preview task"}
              </button>
            </div>
          </form>
        </section>
      )}

      <section className={styles.panel} style={{ marginTop: 24 }}>
        <div className={styles.panelHeader}>
          <div>
            <p className={styles.eyebrow}>ASSIGNED WORK</p>
            <h2>Tasks ({visibleTasks.length})</h2>
          </div>

          <div className={styles.reviewField}>
            <label htmlFor="task-filter">Filter by group</label>
            <select
              id="task-filter"
              value={filter}
              onChange={(event) => setFilter(event.target.value)}
            >
              <option value="">All groups</option>
              {sampleGroups.map((group) => (
                <option key={group.id} value={group.id}>
                  {group.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {visibleTasks.length === 0 ? (
          <div className={styles.emptyState}>
            <strong>No tasks to display</strong>
            <p>Create a preview task for a group with an approved proposal.</p>
          </div>
        ) : (
          <div className={styles.proposalList}>
            {visibleTasks.map((task) => (
              <article className={styles.groupCard} key={task.id}>
                <div className={styles.panelHeader}>
                  <div>
                    <p className={styles.proposalGroup}>
                      {
                        sampleGroups.find((group) => group.id === task.groupId)
                          ?.name
                      }
                    </p>
                    <h3 style={{ margin: 0 }}>{task.title}</h3>
                  </div>

                  <span className={styles.countBadge}>
                    {new Date(task.deadline).getTime() < Date.now()
                      ? "Overdue"
                      : "Open"}
                  </span>
                </div>

                <p style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>
                  {task.description}
                </p>

                <p className={styles.proposalMeta}>
                  Deadline: {new Date(task.deadline).toLocaleString()}
                </p>

                {task.referenceName && (
                  <p className={styles.proposalMeta}>
                    Reference: {task.referenceName} · Not uploaded
                  </p>
                )}

                <div className={styles.reviewActions} style={{ marginTop: 20 }}>
                  <button
                    type="button"
                    className={styles.secondaryButton}
                    onClick={() => setSubmissionTaskId(task.id)}
                  >
                    Submissions ({task.submissionCount})
                  </button>

                  <button
                    type="button"
                    className={styles.secondaryButton}
                    onClick={() => startEdit(task)}
                  >
                    Edit task
                  </button>

                  <button
                    type="button"
                    className={styles.secondaryButton}
                    disabled={task.submissionCount > 0}
                    onClick={() => setDeleteId(task.id)}
                  >
                    Delete
                  </button>
                </div>

                {deleteId === task.id && (
                  <div style={{ marginTop: 18 }}>
                    <p>Delete “{task.title}” from this preview?</p>
                    <div className={styles.reviewActions}>
                      <button
                        type="button"
                        className={styles.secondaryButton}
                        onClick={() => setDeleteId(null)}
                      >
                        Keep task
                      </button>
                      <button
                        type="button"
                        className={styles.secondaryButton}
                        onClick={() => deleteTask(task.id)}
                      >
                        Confirm delete
                      </button>
                    </div>
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </section>

      {submissionTask && (
        <section className={styles.panel} style={{ marginTop: 24 }}>
          <div className={styles.panelHeader}>
            <div>
              <p className={styles.eyebrow}>SUBMISSIONS</p>
              <h2>{submissionTask.title}</h2>
            </div>

            <button
              type="button"
              className={styles.secondaryButton}
              onClick={() => setSubmissionTaskId(null)}
            >
              Close
            </button>
          </div>

          <div className={styles.emptyState}>
            <strong>No submissions in this preview</strong>
            <p>Student evidence will appear here when connected.</p>
          </div>
        </section>
      )}
    </div>
  );
}
