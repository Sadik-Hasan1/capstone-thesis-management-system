import { useState } from "react";
import type { FormEvent } from "react";
import styles from "./AdminDashboard.module.css";

type Semester = {
  id: number;
  name: string;
  groupDeadline: string;
  finalDeadline: string;
  autoDeleteDays: number;
  active: boolean;
};

type SemesterForm = {
  name: string;
  groupDeadline: string;
  finalDeadline: string;
  autoDeleteDays: string;
};

const initialSemesters: Semester[] = [
  {
    id: 1,
    name: "Spring 2026",
    groupDeadline: "2026-10-15T23:59",
    finalDeadline: "2026-12-20T23:59",
    autoDeleteDays: 30,
    active: true,
  },
  {
    id: 2,
    name: "Fall 2025",
    groupDeadline: "2025-04-15T23:59",
    finalDeadline: "2025-06-20T23:59",
    autoDeleteDays: 30,
    active: false,
  },
];

function emptyForm(): SemesterForm {
  return {
    name: "",
    groupDeadline: "",
    finalDeadline: "",
    autoDeleteDays: "30",
  };
}

function formatDate(value: string) {
  return new Date(value).toLocaleString();
}

export default function AdminSemesters() {
  const [semesters, setSemesters] = useState(initialSemesters);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<SemesterForm>(emptyForm);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  function openForm() {
    setForm(emptyForm());
    setError("");
    setMessage("");
    setFormOpen(true);
  }

  function createSemester(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const groupTime = new Date(form.groupDeadline).getTime();
    const finalTime = new Date(form.finalDeadline).getTime();
    const autoDeleteDays = Number(form.autoDeleteDays);

    if (!form.name.trim()) {
      setError("Enter a semester name.");
      return;
    }

    if (!Number.isFinite(groupTime) || !Number.isFinite(finalTime)) {
      setError("Choose both deadlines.");
      return;
    }

    if (finalTime <= groupTime) {
      setError(
        "Final submission deadline must be after group formation deadline.",
      );
      return;
    }

    if (!Number.isSafeInteger(autoDeleteDays) || autoDeleteDays < 1) {
      setError("Auto-delete days must be at least 1.");
      return;
    }

    setSemesters((previous) => [
      ...previous,
      {
        id: Math.max(0, ...previous.map((semester) => semester.id)) + 1,
        name: form.name.trim(),
        groupDeadline: form.groupDeadline,
        finalDeadline: form.finalDeadline,
        autoDeleteDays,
        active: false,
      },
    ]);

    setFormOpen(false);
    setMessage(
      "Semester created in this preview. It is inactive until you activate it.",
    );
  }

  function activateSemester(id: number) {
    setSemesters((previous) =>
      previous.map((semester) => ({
        ...semester,
        active: semester.id === id,
      })),
    );

    const semester = semesters.find((item) => item.id === id);

    if (semester) {
      setMessage(`${semester.name} is the active semester in this preview.`);
    }
  }

  return (
    <>
      <div className={styles.heading}>
        <div>
          <p className={styles.eyebrow}>ADMIN PORTAL</p>
          <h1>Semester Management</h1>
          <p>
            Create semesters, set deadlines, and select the active semester.
          </p>
        </div>

        <button
          type="button"
          className={styles.primaryButton}
          onClick={openForm}
        >
          + Create semester
        </button>
      </div>

      <p className={styles.notice}>
        Sample semester data only. Deadline and activation changes are not sent
        to the server.
      </p>

      {message && (
        <p className={styles.successMessage} role="status">
          {message}
        </p>
      )}

      {formOpen && (
        <section className={styles.panel}>
          <div className={styles.panelHeader}>
            <div>
              <p className={styles.eyebrow}>NEW SEMESTER</p>
              <h2>Configure semester deadlines</h2>
            </div>

            <button
              type="button"
              className={styles.secondaryButton}
              onClick={() => setFormOpen(false)}
            >
              Cancel
            </button>
          </div>

          <form className={styles.adminForm} onSubmit={createSemester}>
            <div className={styles.adminFormGrid}>
              <div className={styles.adminField}>
                <label htmlFor="semester-name">Semester name</label>
                <input
                  id="semester-name"
                  type="text"
                  value={form.name}
                  onChange={(event) =>
                    setForm({ ...form, name: event.target.value })
                  }
                  placeholder="Spring 2027"
                  required
                />
              </div>

              <div className={styles.adminField}>
                <label htmlFor="semester-delete-days">Auto-delete days</label>
                <input
                  id="semester-delete-days"
                  type="number"
                  min="1"
                  step="1"
                  value={form.autoDeleteDays}
                  onChange={(event) =>
                    setForm({ ...form, autoDeleteDays: event.target.value })
                  }
                  required
                />
              </div>

              <div className={styles.adminField}>
                <label htmlFor="semester-group-deadline">
                  Group formation deadline
                </label>
                <input
                  id="semester-group-deadline"
                  type="datetime-local"
                  value={form.groupDeadline}
                  onChange={(event) =>
                    setForm({ ...form, groupDeadline: event.target.value })
                  }
                  required
                />
              </div>

              <div className={styles.adminField}>
                <label htmlFor="semester-final-deadline">
                  Final submission deadline
                </label>
                <input
                  id="semester-final-deadline"
                  type="datetime-local"
                  value={form.finalDeadline}
                  onChange={(event) =>
                    setForm({ ...form, finalDeadline: event.target.value })
                  }
                  required
                />
              </div>
            </div>

            {error && (
              <p className={styles.errorMessage} role="alert">
                {error}
              </p>
            )}

            <div className={styles.formActions}>
              <button
                type="button"
                className={styles.secondaryButton}
                onClick={() => setFormOpen(false)}
              >
                Cancel
              </button>

              <button type="submit" className={styles.primaryButton}>
                Create preview semester
              </button>
            </div>
          </form>
        </section>
      )}

      <section className={styles.panel}>
        <div className={styles.panelHeader}>
          <div>
            <p className={styles.eyebrow}>SEMESTER DIRECTORY</p>
            <h2>All semesters ({semesters.length})</h2>
          </div>
        </div>

        <div className={styles.semesterList}>
          {semesters.map((semester) => (
            <article className={styles.semesterRow} key={semester.id}>
              <div>
                <div className={styles.semesterTitle}>
                  <h3>{semester.name}</h3>
                  <span
                    className={
                      semester.active
                        ? styles.statusActive
                        : styles.statusInactive
                    }
                  >
                    {semester.active ? "Active" : "Inactive"}
                  </span>
                </div>

                <div className={styles.semesterDates}>
                  <div>
                    <span>Group formation</span>
                    <strong>{formatDate(semester.groupDeadline)}</strong>
                  </div>

                  <div>
                    <span>Final submission</span>
                    <strong>{formatDate(semester.finalDeadline)}</strong>
                  </div>

                  <div>
                    <span>Auto-delete</span>
                    <strong>{semester.autoDeleteDays} days</strong>
                  </div>
                </div>
              </div>

              <button
                type="button"
                className={styles.secondaryButton}
                disabled={semester.active}
                onClick={() => activateSemester(semester.id)}
              >
                {semester.active ? "Current semester" : "Activate"}
              </button>
            </article>
          ))}
        </div>
      </section>
    </>
  );
}
