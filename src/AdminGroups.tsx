import { useState } from "react";
import styles from "./AdminDashboard.module.css";

type GroupRecord = {
  id: number;
  name: string;
  memberCount: number;
  locked: boolean;
  atRisk: boolean;
  assignedSupervisorId: number | null;
  preferences: string[];
  deadline: string;
};

type SupervisorOption = {
  id: number;
  name: string;
  capacity: number;
  currentLoad: number;
};

const sampleSupervisors: SupervisorOption[] = [
  { id: 1, name: "Dr. Amina Rahman", capacity: 4, currentLoad: 2 },
  { id: 2, name: "Dr. Farhan Ahmed", capacity: 3, currentLoad: 3 },
  { id: 3, name: "Dr. Nusrat Jahan", capacity: 5, currentLoad: 1 },
];

const initialGroups: GroupRecord[] = [
  {
    id: 9,
    name: "ProjectSphere",
    memberCount: 3,
    locked: true,
    atRisk: false,
    assignedSupervisorId: null,
    preferences: ["Dr. Amina Rahman", "Dr. Nusrat Jahan", "Dr. Farhan Ahmed"],
    deadline: "",
  },
  {
    id: 12,
    name: "DataVision",
    memberCount: 2,
    locked: true,
    atRisk: false,
    assignedSupervisorId: 1,
    preferences: ["Dr. Amina Rahman", "Dr. Nusrat Jahan"],
    deadline: "",
  },
  {
    id: 15,
    name: "NextGen Research",
    memberCount: 1,
    locked: false,
    atRisk: true,
    assignedSupervisorId: null,
    preferences: [],
    deadline: "",
  },
];

export default function AdminGroups() {
  const [groups, setGroups] = useState(initialGroups);
  const [selectedGroupId, setSelectedGroupId] = useState<number | null>(null);
  const [supervisorId, setSupervisorId] = useState("");
  const [deadline, setDeadline] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const selectedGroup = groups.find((group) => group.id === selectedGroupId);

  function openGroup(group: GroupRecord) {
    setSelectedGroupId(group.id);
    setSupervisorId(
      group.assignedSupervisorId ? String(group.assignedSupervisorId) : "",
    );
    setDeadline(group.deadline);
    setError("");
    setMessage("");
  }

  function toggleLock() {
    if (!selectedGroup) return;

    setGroups((previous) =>
      previous.map((group) =>
        group.id === selectedGroup.id
          ? { ...group, locked: !group.locked }
          : group,
      ),
    );

    setMessage(
      `Group ${selectedGroup.locked ? "unlocked" : "locked"} in this preview.`,
    );
  }

  function saveAssignment() {
    if (!selectedGroup) return;

    const selectedSupervisor = sampleSupervisors.find(
      (supervisor) => supervisor.id === Number(supervisorId),
    );

    if (!selectedSupervisor) {
      setError("Select a supervisor first.");
      return;
    }

    if (
      selectedSupervisor.currentLoad >= selectedSupervisor.capacity &&
      selectedGroup.assignedSupervisorId !== selectedSupervisor.id
    ) {
      setError("This sample supervisor is already at full capacity.");
      return;
    }

    setGroups((previous) =>
      previous.map((group) =>
        group.id === selectedGroup.id
          ? { ...group, assignedSupervisorId: selectedSupervisor.id }
          : group,
      ),
    );

    setError("");
    setMessage(
      `Supervisor assignment saved in this preview. No real assignment was made.`,
    );
  }

  function saveDeadline() {
    if (!selectedGroup) return;

    const deadlineTime = new Date(deadline).getTime();

    if (!Number.isFinite(deadlineTime) || deadlineTime <= Date.now()) {
      setError("Choose a future deadline.");
      return;
    }

    setGroups((previous) =>
      previous.map((group) =>
        group.id === selectedGroup.id ? { ...group, deadline } : group,
      ),
    );

    setError("");
    setMessage("Individual deadline extension saved in this preview.");
  }

  if (selectedGroup) {
    const assignedSupervisor = sampleSupervisors.find(
      (supervisor) => supervisor.id === selectedGroup.assignedSupervisorId,
    );

    return (
      <>
        <div className={styles.heading}>
          <div>
            <p className={styles.eyebrow}>ADMIN PORTAL</p>
            <h1>{selectedGroup.name}</h1>
            <p>
              Group #{selectedGroup.id} · {selectedGroup.memberCount} members
            </p>
          </div>

          <button
            type="button"
            className={styles.secondaryButton}
            onClick={() => {
              setSelectedGroupId(null);
              setError("");
              setMessage("");
            }}
          >
            ← Back to groups
          </button>
        </div>

        <p className={styles.notice}>
          Sample data only. Lock state, supervisor assignment, and deadlines are
          not sent to the server.
        </p>

        {error && (
          <p className={styles.errorMessage} role="alert">
            {error}
          </p>
        )}

        {message && (
          <p className={styles.successMessage} role="status">
            {message}
          </p>
        )}

        <div className={styles.groupDetailsGrid}>
          <section className={styles.panel}>
            <div className={styles.panelHeader}>
              <div>
                <p className={styles.eyebrow}>GROUP STATUS</p>
                <h2>Assignment and lock</h2>
              </div>

              <span
                className={
                  selectedGroup.locked
                    ? styles.statusActive
                    : styles.statusInactive
                }
              >
                {selectedGroup.locked ? "Locked" : "Open"}
              </span>
            </div>

            <div className={styles.detailList}>
              <div>
                <span>Members</span>
                <strong>{selectedGroup.memberCount}</strong>
              </div>

              <div>
                <span>Assigned supervisor</span>
                <strong>{assignedSupervisor?.name ?? "Not assigned"}</strong>
              </div>

              <div>
                <span>Risk status</span>
                <strong
                  className={
                    selectedGroup.atRisk ? styles.riskText : styles.safeText
                  }
                >
                  {selectedGroup.atRisk ? "Needs attention" : "On track"}
                </strong>
              </div>
            </div>

            <button
              type="button"
              className={styles.secondaryButton}
              onClick={toggleLock}
            >
              {selectedGroup.locked ? "Unlock group" : "Lock group"}
            </button>
          </section>

          <section className={styles.panel}>
            <div className={styles.panelHeader}>
              <div>
                <p className={styles.eyebrow}>SUPERVISOR PREFERENCES</p>
                <h2>Ranked choices</h2>
              </div>
            </div>

            {selectedGroup.preferences.length === 0 ? (
              <div className={styles.smallEmptyState}>
                No supervisor preferences submitted yet.
              </div>
            ) : (
              <ol className={styles.preferenceList}>
                {selectedGroup.preferences.map((preference, index) => (
                  <li key={preference}>
                    <span>{index + 1}</span>
                    {preference}
                  </li>
                ))}
              </ol>
            )}
          </section>
        </div>

        <div className={styles.groupDetailsGrid}>
          <section className={styles.panel}>
            <div className={styles.panelHeader}>
              <div>
                <p className={styles.eyebrow}>FINAL ASSIGNMENT</p>
                <h2>Assign supervisor</h2>
              </div>
            </div>

            <div className={styles.adminField}>
              <label htmlFor="group-supervisor">Supervisor</label>
              <select
                id="group-supervisor"
                value={supervisorId}
                onChange={(event) => {
                  setSupervisorId(event.target.value);
                  setError("");
                }}
              >
                <option value="">Select supervisor</option>

                {sampleSupervisors.map((supervisor) => {
                  const available = Math.max(
                    0,
                    supervisor.capacity - supervisor.currentLoad,
                  );

                  return (
                    <option
                      key={supervisor.id}
                      value={supervisor.id}
                      disabled={
                        available === 0 &&
                        selectedGroup.assignedSupervisorId !== supervisor.id
                      }
                    >
                      {supervisor.name} · {available} slots available
                    </option>
                  );
                })}
              </select>
            </div>

            <div className={styles.formActions}>
              <button
                type="button"
                className={styles.primaryButton}
                onClick={saveAssignment}
              >
                Save preview assignment
              </button>
            </div>
          </section>

          <section className={styles.panel}>
            <div className={styles.panelHeader}>
              <div>
                <p className={styles.eyebrow}>DEADLINE OVERRIDE</p>
                <h2>Extend deadline</h2>
              </div>
            </div>

            <div className={styles.adminField}>
              <label htmlFor="group-deadline">New deadline</label>
              <input
                id="group-deadline"
                type="datetime-local"
                value={deadline}
                onChange={(event) => {
                  setDeadline(event.target.value);
                  setError("");
                }}
              />
            </div>

            <div className={styles.formActions}>
              <button
                type="button"
                className={styles.primaryButton}
                onClick={saveDeadline}
              >
                Save preview deadline
              </button>
            </div>
          </section>
        </div>
      </>
    );
  }

  return (
    <>
      <div className={styles.heading}>
        <div>
          <p className={styles.eyebrow}>ADMIN PORTAL</p>
          <h1>Group Management</h1>
          <p>Review groups, resolve preferences, and finalize supervision.</p>
        </div>
      </div>

      <p className={styles.notice}>
        Sample group data only. Real group assignment and automation need
        backend access.
      </p>

      <section className={styles.panel}>
        <div className={styles.panelHeader}>
          <div>
            <p className={styles.eyebrow}>GROUP DIRECTORY</p>
            <h2>All groups ({groups.length})</h2>
          </div>
        </div>

        <div className={styles.adminGroupsGrid}>
          {groups.map((group) => {
            const supervisor = sampleSupervisors.find(
              (item) => item.id === group.assignedSupervisorId,
            );

            return (
              <article className={styles.adminGroupCard} key={group.id}>
                <div className={styles.groupCardHeader}>
                  <div>
                    <h3>{group.name}</h3>
                    <p>Group #{group.id}</p>
                  </div>

                  <span
                    className={
                      group.atRisk ? styles.statusPending : styles.statusActive
                    }
                  >
                    {group.atRisk ? "At risk" : "On track"}
                  </span>
                </div>

                <div className={styles.groupCardInfo}>
                  <span>{group.memberCount} members</span>
                  <span>{group.locked ? "Locked" : "Open"}</span>
                  <span>{supervisor?.name ?? "No supervisor assigned"}</span>
                </div>

                <button
                  type="button"
                  className={styles.primaryButton}
                  onClick={() => openGroup(group)}
                >
                  Manage group
                </button>
              </article>
            );
          })}
        </div>
      </section>
    </>
  );
}
