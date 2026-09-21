import { useState } from "react";
import type { FormEvent } from "react";
import styles from "./AdminDashboard.module.css";

type Supervisor = {
  id: number;
  name: string;
  email: string;
  department: string;
  researchArea: string;
  capacity: number;
  currentLoad: number;
  capacityOverride: number;
  status: "Active" | "Invitation pending";
};

type NewSupervisorForm = {
  name: string;
  email: string;
  department: string;
  researchArea: string;
  capacity: string;
};

const initialSupervisors: Supervisor[] = [
  {
    id: 1,
    name: "Dr. Amina Rahman",
    email: "amina.rahman@example.edu",
    department: "CSE",
    researchArea: "Artificial Intelligence",
    capacity: 4,
    currentLoad: 2,
    capacityOverride: 0,
    status: "Active",
  },
  {
    id: 2,
    name: "Dr. Farhan Ahmed",
    email: "farhan.ahmed@example.edu",
    department: "CSE",
    researchArea: "Data Science",
    capacity: 3,
    currentLoad: 3,
    capacityOverride: 0,
    status: "Active",
  },
];

function emptyForm(): NewSupervisorForm {
  return {
    name: "",
    email: "",
    department: "",
    researchArea: "",
    capacity: "3",
  };
}

function initials(name: string) {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0])
      .join("")
      .toUpperCase() || "SU"
  );
}

export default function AdminSupervisorManagement() {
  const [supervisors, setSupervisors] = useState(initialSupervisors);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<NewSupervisorForm>(emptyForm);
  const [overrideDrafts, setOverrideDrafts] = useState<Record<number, string>>(
    {},
  );
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  function openForm() {
    setForm(emptyForm());
    setError("");
    setMessage("");
    setFormOpen(true);
  }

  function createSupervisor(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const capacity = Number(form.capacity);

    if (
      !form.name.trim() ||
      !form.email.trim() ||
      !form.department.trim() ||
      !form.researchArea.trim()
    ) {
      setError("Complete every supervisor field.");
      return;
    }

    if (!Number.isSafeInteger(capacity) || capacity < 1) {
      setError("Capacity must be at least 1.");
      return;
    }

    if (
      supervisors.some(
        (supervisor) =>
          supervisor.email.toLowerCase() === form.email.trim().toLowerCase(),
      )
    ) {
      setError("A supervisor with this email already exists in this preview.");
      return;
    }

    setSupervisors((previous) => [
      ...previous,
      {
        id: Math.max(0, ...previous.map((supervisor) => supervisor.id)) + 1,
        name: form.name.trim(),
        email: form.email.trim(),
        department: form.department.trim(),
        researchArea: form.researchArea.trim(),
        capacity,
        currentLoad: 0,
        capacityOverride: 0,
        status: "Invitation pending",
      },
    ]);

    setFormOpen(false);
    setMessage(
      "Supervisor added to this preview. No account or invitation email was created.",
    );
  }

  function resendInvite(supervisor: Supervisor) {
    setMessage(
      `Invite preview recorded for ${supervisor.name}. No email was sent.`,
    );
  }

  function saveOverride(supervisorId: number) {
    const override = Number(overrideDrafts[supervisorId] ?? "0");

    if (!Number.isSafeInteger(override) || override < 0) {
      setError("Capacity override must be 0 or a positive whole number.");
      return;
    }

    setSupervisors((previous) =>
      previous.map((supervisor) =>
        supervisor.id === supervisorId
          ? { ...supervisor, capacityOverride: override }
          : supervisor,
      ),
    );

    setError("");
    setMessage("Temporary capacity override saved in this preview.");
  }

  return (
    <>
      <div className={styles.heading}>
        <div>
          <p className={styles.eyebrow}>ADMIN PORTAL</p>
          <h1>Supervisor Management</h1>
          <p>Add supervisors, monitor capacity, and manage invitations.</p>
        </div>

        <button
          type="button"
          className={styles.primaryButton}
          onClick={openForm}
        >
          + Add supervisor
        </button>
      </div>

      <p className={styles.notice}>
        Sample data only. Changes stay in this browser preview and are not sent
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
              <p className={styles.eyebrow}>NEW SUPERVISOR</p>
              <h2>Create supervisor account</h2>
            </div>

            <button
              type="button"
              className={styles.secondaryButton}
              onClick={() => setFormOpen(false)}
            >
              Cancel
            </button>
          </div>

          <form className={styles.adminForm} onSubmit={createSupervisor}>
            <div className={styles.adminFormGrid}>
              <div className={styles.adminField}>
                <label htmlFor="supervisor-name">Full name</label>
                <input
                  id="supervisor-name"
                  type="text"
                  value={form.name}
                  onChange={(event) =>
                    setForm({ ...form, name: event.target.value })
                  }
                  placeholder="Dr. Full Name"
                  required
                />
              </div>

              <div className={styles.adminField}>
                <label htmlFor="supervisor-email">Email address</label>
                <input
                  id="supervisor-email"
                  type="email"
                  value={form.email}
                  onChange={(event) =>
                    setForm({ ...form, email: event.target.value })
                  }
                  placeholder="name@example.edu"
                  required
                />
              </div>

              <div className={styles.adminField}>
                <label htmlFor="supervisor-department">Department</label>
                <input
                  id="supervisor-department"
                  type="text"
                  value={form.department}
                  onChange={(event) =>
                    setForm({ ...form, department: event.target.value })
                  }
                  placeholder="CSE"
                  required
                />
              </div>

              <div className={styles.adminField}>
                <label htmlFor="supervisor-area">Research area</label>
                <input
                  id="supervisor-area"
                  type="text"
                  value={form.researchArea}
                  onChange={(event) =>
                    setForm({ ...form, researchArea: event.target.value })
                  }
                  placeholder="Data Science"
                  required
                />
              </div>

              <div className={styles.adminField}>
                <label htmlFor="supervisor-capacity">Normal capacity</label>
                <input
                  id="supervisor-capacity"
                  type="number"
                  min="1"
                  step="1"
                  value={form.capacity}
                  onChange={(event) =>
                    setForm({ ...form, capacity: event.target.value })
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
                Add preview supervisor
              </button>
            </div>
          </form>
        </section>
      )}

      <section className={styles.panel}>
        <div className={styles.panelHeader}>
          <div>
            <p className={styles.eyebrow}>SUPERVISOR DIRECTORY</p>
            <h2>All supervisors ({supervisors.length})</h2>
          </div>
        </div>

        <div className={styles.supervisorList}>
          {supervisors.map((supervisor) => {
            const totalCapacity =
              supervisor.capacity + supervisor.capacityOverride;
            const availableSlots = Math.max(
              0,
              totalCapacity - supervisor.currentLoad,
            );

            return (
              <article className={styles.supervisorRow} key={supervisor.id}>
                <div className={styles.supervisorIdentity}>
                  <span className={styles.supervisorInitials}>
                    {initials(supervisor.name)}
                  </span>

                  <div>
                    <h3>{supervisor.name}</h3>
                    <p>{supervisor.email}</p>
                    <p>
                      {supervisor.department} · {supervisor.researchArea}
                    </p>
                  </div>
                </div>

                <div className={styles.capacitySummary}>
                  <span>Current load</span>
                  <strong>
                    {supervisor.currentLoad}/{totalCapacity}
                  </strong>
                  <small>{availableSlots} slots available</small>
                </div>

                <div className={styles.supervisorTools}>
                  <span
                    className={
                      supervisor.status === "Active"
                        ? styles.statusActive
                        : styles.statusPending
                    }
                  >
                    {supervisor.status}
                  </span>

                  <div className={styles.overrideControl}>
                    <label htmlFor={`override-${supervisor.id}`}>
                      Extra slots
                    </label>

                    <div>
                      <input
                        id={`override-${supervisor.id}`}
                        type="number"
                        min="0"
                        step="1"
                        value={
                          overrideDrafts[supervisor.id] ??
                          String(supervisor.capacityOverride)
                        }
                        onChange={(event) =>
                          setOverrideDrafts((previous) => ({
                            ...previous,
                            [supervisor.id]: event.target.value,
                          }))
                        }
                      />

                      <button
                        type="button"
                        className={styles.secondaryButton}
                        onClick={() => saveOverride(supervisor.id)}
                      >
                        Save
                      </button>
                    </div>
                  </div>

                  <button
                    type="button"
                    className={styles.linkButton}
                    onClick={() => resendInvite(supervisor)}
                  >
                    Resend invite
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </>
  );
}
